//! Notes -> game input: QWERTY keys (61/88) or the MidiConnect protocol.
//!
//! One Router is shared (behind a Mutex) by the autoplayer and the live piano.
//! begin_batch()/flush() wrap a group of events into one SendInput call.

use std::collections::{HashMap, HashSet};

use crate::keymap::{effective_note, note_to_stroke, pedal_scan, scan, Stroke, SC_CTRL, SC_SHIFT};
use crate::settings::Settings;
use crate::velocity;

/// (source, index): source 0 = autoplayer note index, 1 = live piano key.
pub type NoteId = (u8, u32);

pub trait Sink: Send {
    fn send(&mut self, events: &[(u16, bool)]);
    fn numlock_on(&self) -> bool {
        true
    }
    fn toggle_numlock(&mut self) {}
}

pub struct WinSink;

impl Sink for WinSink {
    fn send(&mut self, events: &[(u16, bool)]) {
        crate::win::send_scancodes(events);
    }
    fn numlock_on(&self) -> bool {
        crate::win::numlock_on()
    }
    fn toggle_numlock(&mut self) {
        crate::win::toggle_numlock();
    }
}

// MidiConnect: numpad "*" then four base-12 digits (note, value).
const MC_STAR: u16 = 0x37;
const MC_DIGITS: [u16; 12] = [0x52, 0x4F, 0x50, 0x51, 0x4B, 0x4C, 0x4D, 0x47, 0x48, 0x49, 0x4A, 0x4E];
const MC_PEDAL_NOTE: i32 = 143;

pub fn mc_frame(a: i32, b: i32) -> Vec<(u16, bool)> {
    let keys = [MC_STAR, MC_DIGITS[(a / 12) as usize], MC_DIGITS[(a % 12) as usize], MC_DIGITS[(b / 12) as usize], MC_DIGITS[(b % 12) as usize]];
    keys.iter().flat_map(|&k| [(k, true), (k, false)]).collect()
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Mode {
    Keys,
    MidiConnect,
}

pub struct Router {
    sink: Box<dyn Sink>,
    mode: Mode,
    batch: Option<Vec<(u16, bool)>>,
    down: HashMap<u8, u32>,
    strokes: HashMap<NoteId, Stroke>,
    fresh: HashSet<u8>,
    held: HashMap<i32, u32>,
    pub active: HashMap<NoteId, i32>,
    pub pedal_down: bool,
    pub last_velocity: Option<(i32, i32)>,
    pub velocity_seq: u64,
    restore_numlock: bool,
}

impl Router {
    pub fn new(sink: Box<dyn Sink>) -> Self {
        Self {
            sink,
            mode: Mode::Keys,
            batch: None,
            down: HashMap::new(),
            strokes: HashMap::new(),
            fresh: HashSet::new(),
            held: HashMap::new(),
            active: HashMap::new(),
            pedal_down: false,
            last_velocity: None,
            velocity_seq: 0,
            restore_numlock: false,
        }
    }

    fn send(&mut self, ev: Vec<(u16, bool)>) {
        if ev.is_empty() {
            return;
        }
        match &mut self.batch {
            Some(b) => b.extend(ev),
            None => self.sink.send(&ev),
        }
    }

    pub fn begin_batch(&mut self) {
        if self.batch.is_none() {
            self.batch = Some(vec![]);
        }
    }

    pub fn flush(&mut self) {
        self.fresh.clear();
        if let Some(ev) = self.batch.take() {
            if !ev.is_empty() {
                self.sink.send(&ev);
            }
        }
    }

    /// Switch output mode without breaking anything that is held.
    pub fn sync_mode(&mut self, s: &Settings) {
        let want = if s.output_mode == "midiconnect" { Mode::MidiConnect } else { Mode::Keys };
        if want == self.mode {
            return;
        }
        self.release_all(s);
        if self.mode == Mode::MidiConnect && self.restore_numlock {
            self.sink.toggle_numlock();
            self.restore_numlock = false;
        }
        self.mode = want;
        if want == Mode::MidiConnect && !self.sink.numlock_on() {
            self.sink.toggle_numlock(); // numpad digits only work with NumLock on
            self.restore_numlock = true;
        }
    }

    pub fn shutdown(&mut self, s: &Settings) {
        self.release_all(s);
        if self.restore_numlock {
            self.sink.toggle_numlock();
            self.restore_numlock = false;
        }
    }

    pub fn active_pitches(&self) -> Vec<i32> {
        let mut v: Vec<i32> = self.active.values().copied().collect();
        v.sort_unstable();
        v.dedup();
        v
    }

    pub fn note_on(&mut self, s: &Settings, id: NoteId, pitch: i32, velocity: i32) -> bool {
        if self.active.contains_key(&id) {
            self.note_off(s, id);
        }
        match self.mode {
            Mode::Keys => {
                let Some(st) = note_to_stroke(pitch, s.keys88, s.fold_out_of_range) else { return false };
                let k = st.key;
                let held = self.down.get(&k).copied().unwrap_or(0);
                let mut ev = vec![];
                if !(held > 0 && self.fresh.contains(&k)) {
                    if held > 0 {
                        ev.push((scan(k), false)); // instant retrigger (the player adds a real gap)
                    }
                    let m = if st.shift { Some(SC_SHIFT) } else if st.ctrl { Some(SC_CTRL) } else { None };
                    if let Some(m) = m {
                        ev.push((m, true));
                    }
                    ev.push((scan(k), true));
                    if let Some(m) = m {
                        ev.push((m, false));
                    }
                    if self.batch.is_some() {
                        self.fresh.insert(k);
                    }
                }
                *self.down.entry(k).or_insert(0) += 1;
                self.strokes.insert(id, st);
                self.active.insert(id, effective_note(pitch, s.keys88, true).unwrap_or(pitch));
                self.send(ev);
                true
            }
            Mode::MidiConnect => {
                let p = if (0..=127).contains(&pitch) {
                    pitch
                } else if s.fold_out_of_range {
                    effective_note(pitch, true, true).unwrap_or(60)
                } else {
                    return false;
                };
                let vel = velocity::apply(velocity, &s.velocity_curve, s.fixed_velocity, &s.custom_curve);
                self.last_velocity = Some((velocity.clamp(1, 127), vel));
                self.velocity_seq += 1;
                let mut ev = vec![];
                if self.held.get(&p).copied().unwrap_or(0) > 0 {
                    ev.extend(mc_frame(p, 0));
                }
                ev.extend(mc_frame(p, vel));
                *self.held.entry(p).or_insert(0) += 1;
                self.active.insert(id, p);
                self.send(ev);
                true
            }
        }
    }

    pub fn note_off(&mut self, _s: &Settings, id: NoteId) {
        match self.mode {
            Mode::Keys => {
                self.active.remove(&id);
                let Some(st) = self.strokes.remove(&id) else { return };
                let k = st.key;
                if let Some(c) = self.down.get_mut(&k) {
                    *c = c.saturating_sub(1);
                    if *c == 0 {
                        self.down.remove(&k);
                        self.send(vec![(scan(k), false)]);
                    }
                }
            }
            Mode::MidiConnect => {
                let Some(p) = self.active.remove(&id) else { return };
                if let Some(c) = self.held.get_mut(&p) {
                    *c = c.saturating_sub(1);
                    if *c == 0 {
                        self.held.remove(&p);
                        self.send(mc_frame(p, 0));
                    }
                }
            }
        }
    }

    pub fn set_pedal(&mut self, s: &Settings, down: bool) {
        if down == self.pedal_down {
            return;
        }
        self.pedal_down = down;
        match self.mode {
            Mode::Keys => {
                let sc = pedal_scan(&s.pedal_key);
                if s.pedal_style == "tap" {
                    self.send(vec![(sc, true), (sc, false)]);
                } else {
                    self.send(vec![(sc, down)]);
                }
            }
            Mode::MidiConnect => self.send(mc_frame(MC_PEDAL_NOTE, if down { 127 } else { 0 })),
        }
    }

    /// Is the physical key for this pitch still held by an earlier note?
    pub fn key_held(&self, s: &Settings, pitch: i32) -> bool {
        if self.mode != Mode::Keys {
            return false;
        }
        match note_to_stroke(pitch, s.keys88, s.fold_out_of_range) {
            Some(st) => self.down.get(&st.key).copied().unwrap_or(0) > 0 && !self.fresh.contains(&st.key),
            None => false,
        }
    }

    /// Lift that key now; the notes holding it end silently.
    pub fn force_release(&mut self, s: &Settings, pitch: i32) {
        let Some(st) = note_to_stroke(pitch, s.keys88, s.fold_out_of_range) else { return };
        if self.down.remove(&st.key).is_none() {
            return;
        }
        let ids: Vec<NoteId> = self.strokes.iter().filter(|(_, v)| v.key == st.key).map(|(k, _)| *k).collect();
        for id in ids {
            self.strokes.remove(&id);
            self.active.remove(&id);
        }
        self.send(vec![(scan(st.key), false)]);
    }

    pub fn release_source(&mut self, s: &Settings, source: u8) {
        let ids: Vec<NoteId> = self.active.keys().filter(|k| k.0 == source).copied().collect();
        for id in ids {
            self.note_off(s, id);
        }
    }

    pub fn release_all(&mut self, s: &Settings) {
        let mut ev: Vec<(u16, bool)> = vec![];
        match self.mode {
            Mode::Keys => {
                ev.extend(self.down.keys().map(|&k| (scan(k), false)));
                if self.pedal_down && s.pedal_style != "tap" {
                    ev.push((pedal_scan(&s.pedal_key), false));
                }
                ev.push((SC_SHIFT, false));
                ev.push((SC_CTRL, false));
            }
            Mode::MidiConnect => {
                for &p in self.held.keys() {
                    ev.extend(mc_frame(p, 0));
                }
                if self.pedal_down {
                    ev.extend(mc_frame(MC_PEDAL_NOTE, 0));
                }
            }
        }
        self.down.clear();
        self.strokes.clear();
        self.held.clear();
        self.active.clear();
        self.fresh.clear();
        self.pedal_down = false;
        self.batch = None;
        if !ev.is_empty() {
            self.sink.send(&ev);
        }
    }
}

#[cfg(test)]
pub mod tests {
    use super::*;
    use std::sync::{Arc, Mutex};
    use std::time::Instant;

    pub struct RecSink(pub Arc<Mutex<Vec<(f64, u16, bool)>>>, pub Instant);

    impl Sink for RecSink {
        fn send(&mut self, events: &[(u16, bool)]) {
            let t = self.1.elapsed().as_secs_f64();
            self.0.lock().unwrap().extend(events.iter().map(|&(s, d)| (t, s, d)));
        }
    }

    pub fn rec() -> (Box<dyn Sink>, Arc<Mutex<Vec<(f64, u16, bool)>>>) {
        let log = Arc::new(Mutex::new(vec![]));
        (Box::new(RecSink(log.clone(), Instant::now())), log)
    }

    #[test]
    fn shift_and_shared_key() {
        let (sink, log) = rec();
        let s = Settings::default();
        let mut r = Router::new(sink);
        r.note_on(&s, (0, 1), 61, 80);
        let l: Vec<(u16, bool)> = log.lock().unwrap().iter().map(|e| (e.1, e.2)).collect();
        assert_eq!(l, vec![(SC_SHIFT, true), (0x14, true), (SC_SHIFT, false)]);
        assert!(r.key_held(&s, 60));
        r.force_release(&s, 60);
        assert!(!r.key_held(&s, 60));
        assert_eq!(log.lock().unwrap().last().map(|e| (e.1, e.2)), Some((0x14, false)));
    }

    #[test]
    fn midiconnect_frame() {
        let (sink, log) = rec();
        let mut s = Settings::default();
        s.output_mode = "midiconnect".into();
        let mut r = Router::new(sink);
        r.sync_mode(&s);
        log.lock().unwrap().clear();
        r.note_on(&s, (0, 1), 60, 100);
        let downs: Vec<u16> = log.lock().unwrap().iter().filter(|e| e.2).map(|e| e.1).collect();
        assert_eq!(downs, vec![MC_STAR, MC_DIGITS[5], MC_DIGITS[0], MC_DIGITS[8], MC_DIGITS[4]]);
    }
}
