//! Song model shared by the MIDI and TXT loaders.

use serde::Serialize;

#[derive(Clone, Debug)]
pub struct Note {
    pub start: f64,
    pub end: f64,
    pub pitch: i32,
    pub velocity: i32,
    pub track: usize,
}

#[derive(Clone, Debug, Serialize)]
pub struct Track {
    pub name: String,
    pub instrument: String,
    pub channel: u8,
    pub is_drum: bool,
    pub is_piano: bool,
    pub note_count: usize,
    pub enabled: bool,
}

#[derive(Clone, Debug, Default)]
pub struct Song {
    pub title: String,
    pub path: String,
    pub kind: String,
    pub notes: Vec<Note>,
    /// (time, CC64 value)
    pub pedal: Vec<(f64, i32)>,
    pub tracks: Vec<Track>,
    pub bpm: f64,
}

impl Song {
    /// Last note end, never the raw file length (broken files claim hours).
    pub fn duration(&self) -> f64 {
        self.notes.iter().map(|n| n.end).fold(0.0, f64::max)
    }

    pub fn has_file_pedal(&self) -> bool {
        self.pedal.iter().filter(|(_, v)| *v >= 64).count() >= 2
    }

    pub fn finalize(mut self) -> Self {
        self.notes.sort_by(|a, b| a.start.total_cmp(&b.start).then(a.pitch.cmp(&b.pitch)));
        self.pedal.sort_by(|a, b| a.0.total_cmp(&b.0));
        for t in &mut self.tracks {
            t.note_count = 0;
        }
        for n in &self.notes {
            if let Some(t) = self.tracks.get_mut(n.track) {
                t.note_count += 1;
            }
        }
        self
    }
}

pub fn title_from_path(path: &str) -> String {
    std::path::Path::new(path)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| "Song".into())
}
