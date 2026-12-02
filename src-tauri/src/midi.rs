//! Load .mid files, splitting tracks by (track, channel).

use std::collections::{HashMap, VecDeque};

use midly::{MetaMessage, MidiMessage, Smf, Timing, TrackEventKind};

use crate::song::{title_from_path, Note, Song, Track};

const GM_FAMILIES: [&str; 16] = [
    "Piano", "Chromatic Perc.", "Organ", "Guitar", "Bass", "Strings", "Ensemble", "Brass",
    "Reed", "Pipe", "Synth Lead", "Synth Pad", "Synth FX", "Ethnic", "Percussive", "Sound FX",
];
const DRUM_WORDS: [&str; 9] = ["drum", "snare", "kick", "hat", "crash", "cymbal", "tom", "perc", "ride"];

struct TempoMap {
    ticks: Vec<u64>,
    secs: Vec<f64>,
    tempos: Vec<f64>, // microseconds per beat
    tpb: f64,
    fixed_tps: Option<f64>, // SMPTE timing: ticks per second
}

impl TempoMap {
    fn new(tpb: f64, fixed_tps: Option<f64>, mut changes: Vec<(u64, f64)>) -> Self {
        changes.sort_by(|a, b| a.0.cmp(&b.0));
        if changes.first().map(|c| c.0) != Some(0) {
            changes.insert(0, (0, 500_000.0));
        }
        let (mut ticks, mut secs, mut tempos) = (vec![], vec![], vec![]);
        let (mut sec, mut last_tick, mut last_tempo) = (0.0, 0u64, changes[0].1);
        for (tick, tempo) in changes {
            sec += (tick - last_tick) as f64 * last_tempo / 1e6 / tpb;
            ticks.push(tick);
            secs.push(sec);
            tempos.push(tempo);
            last_tick = tick;
            last_tempo = tempo;
        }
        Self { ticks, secs, tempos, tpb, fixed_tps }
    }

    fn seconds(&self, tick: u64) -> f64 {
        if let Some(tps) = self.fixed_tps {
            return tick as f64 / tps;
        }
        let i = match self.ticks.binary_search(&tick) {
            Ok(i) => i,
            Err(i) => i.saturating_sub(1),
        };
        self.secs[i] + (tick - self.ticks[i]) as f64 * self.tempos[i] / 1e6 / self.tpb
    }
}

fn make_track(name: &str, channel: u8, program: Option<u8>) -> Track {
    let lower = name.to_lowercase();
    let is_drum = channel == 9 || DRUM_WORDS.iter().any(|w| lower.contains(w));
    let family = GM_FAMILIES[(program.unwrap_or(0) / 8) as usize];
    Track {
        name: if name.is_empty() { format!("Channel {}", channel + 1) } else { name.to_string() },
        instrument: if is_drum { "Drums".into() } else { family.into() },
        channel,
        is_drum,
        is_piano: !is_drum && program.map_or(true, |p| p < 8),
        note_count: 0,
        enabled: !is_drum,
    }
}

pub fn load_midi(path: &str) -> Result<Song, String> {
    let data = std::fs::read(path).map_err(|e| e.to_string())?;
    let smf = Smf::parse(&data).map_err(|e| e.to_string())?;
    let (tpb, fixed) = match smf.header.timing {
        Timing::Metrical(t) => (t.as_int() as f64, None),
        Timing::Timecode(fps, sub) => (480.0, Some(fps.as_f32() as f64 * sub as f64)),
    };

    let mut changes = vec![];
    for track in &smf.tracks {
        let mut tick = 0u64;
        for ev in track {
            tick += ev.delta.as_int() as u64;
            if let TrackEventKind::Meta(MetaMessage::Tempo(t)) = ev.kind {
                changes.push((tick, t.as_int() as f64));
            }
        }
    }
    let tmap = TempoMap::new(tpb.max(1.0), fixed, changes);
    let bpm = (60_000_000.0 / tmap.tempos[0] * 10.0).round() / 10.0;

    let mut song = Song { title: title_from_path(path), path: path.into(), kind: "midi".into(), bpm, ..Default::default() };
    let mut track_ids: HashMap<(usize, u8), usize> = HashMap::new();

    for (ti, track) in smf.tracks.iter().enumerate() {
        let mut name = String::new();
        let mut programs: HashMap<u8, u8> = HashMap::new();
        let mut open: HashMap<(u8, u8), VecDeque<(u64, u8)>> = HashMap::new();
        let mut tick = 0u64;
        for ev in track {
            tick += ev.delta.as_int() as u64;
            match ev.kind {
                TrackEventKind::Meta(MetaMessage::TrackName(bytes)) if name.is_empty() => {
                    name = String::from_utf8_lossy(bytes).trim().to_string();
                }
                TrackEventKind::Midi { channel, message } => {
                    let ch = channel.as_int();
                    match message {
                        MidiMessage::ProgramChange { program } => {
                            programs.insert(ch, program.as_int());
                        }
                        MidiMessage::Controller { controller, value } if controller.as_int() == 64 && ch != 9 => {
                            song.pedal.push((tmap.seconds(tick), value.as_int() as i32));
                        }
                        MidiMessage::NoteOn { key, vel } if vel.as_int() > 0 => {
                            open.entry((ch, key.as_int())).or_default().push_back((tick, vel.as_int()));
                        }
                        MidiMessage::NoteOn { key, .. } | MidiMessage::NoteOff { key, .. } => {
                            if let Some((start_tick, vel)) = open.get_mut(&(ch, key.as_int())).and_then(|q| q.pop_front()) {
                                let id = *track_ids.entry((ti, ch)).or_insert_with(|| {
                                    song.tracks.push(make_track(&name, ch, programs.get(&ch).copied()));
                                    song.tracks.len() - 1
                                });
                                let start = tmap.seconds(start_tick);
                                let end = tmap.seconds(tick).max(start + 0.02);
                                song.notes.push(Note { start, end, pitch: key.as_int() as i32, velocity: vel as i32, track: id });
                            }
                        }
                        _ => {}
                    }
                }
                _ => {}
            }
        }
        // notes that never got a note-off
        for ((ch, pitch), q) in open {
            for (start_tick, vel) in q {
                let id = *track_ids.entry((ti, ch)).or_insert_with(|| {
                    song.tracks.push(make_track(&name, ch, programs.get(&ch).copied()));
                    song.tracks.len() - 1
                });
                let start = tmap.seconds(start_tick);
                song.notes.push(Note { start, end: start + 0.5, pitch: pitch as i32, velocity: vel as i32, track: id });
            }
        }
    }
    let song = song.finalize();
    let end = song.duration();
    let mut song = song;
    song.pedal.retain(|(t, _)| *t <= end + 1.0);
    if song.notes.is_empty() {
        return Err("no notes in file".into());
    }
    Ok(song)
}
