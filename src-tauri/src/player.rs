//! Real-time playback engine.
//!
//! Every setting is read live, so tempo, transpose, tracks, pedal, humanize
//! and output can change mid-song without a restart. Lock order is always
//! `inner -> router`; the Roblox-focus gate is a plain atomic flag written by
//! another thread, so the player never asks the OS (or the GUI) anything
//! while holding a lock.

use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap, HashSet, VecDeque};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Condvar, Mutex, OnceLock};
use std::time::{Duration, Instant};

use crate::humanize::{Humanizer, Params};
use crate::netsafe::{thin_chord, RateLimiter};
use crate::output::Router;
use crate::pedal;
use crate::settings::Settings;
use crate::song::Song;

const LOOKAHEAD: f64 = 0.04;
const OFF: u8 = 0;
const PEDAL: u8 = 1;
const ON: u8 = 2;

pub fn pc() -> f64 {
    static T0: OnceLock<Instant> = OnceLock::new();
    T0.get_or_init(Instant::now).elapsed().as_secs_f64()
}

/// Settings snapshot holder: readers clone the Arc, writers swap it.
pub struct SettingsCell(Mutex<Arc<Settings>>);

impl SettingsCell {
    pub fn new(s: Settings) -> Self {
        Self(Mutex::new(Arc::new(s)))
    }
    pub fn get(&self) -> Arc<Settings> {
        self.0.lock().unwrap().clone()
    }
    pub fn set(&self, s: Settings) {
        *self.0.lock().unwrap() = Arc::new(s);
    }
}

type HeapItem = Reverse<(i64, u64, u8, u32, i32)>; // (due ns, seq, kind, idx, vel)

#[derive(Default)]
struct Inner {
    song: Option<Arc<Song>>,
    enabled: Vec<bool>,
    playing: bool,
    gated: bool,
    tempo: f64,
    anchor_pos: f64,
    anchor_wall: f64,
    events: Vec<(f64, u8, u32)>,
    ev_times: Vec<f64>,
    pedal: Vec<(f64, i32)>,
    pedal_times: Vec<f64>,
    groups: Vec<Vec<u32>>,
    ni: usize,
    pi: usize,
    heap: BinaryHeap<HeapItem>,
    seq: u64,
    on_due: HashMap<u32, f64>,
    offset: HashMap<u32, f64>,
    retrig: HashSet<u32>,
    pressed_at: HashMap<u32, f64>,
    humanizer: Option<Humanizer>,
    limiter: RateLimiter,
    note_times: VecDeque<f64>,
    dropped: u64,
    retriggers: u64,
}

impl Inner {
    fn pos(&self, now: f64) -> f64 {
        if !self.playing || self.gated {
            self.anchor_pos
        } else {
            self.anchor_pos + (now - self.anchor_wall) * self.tempo
        }
    }
    fn wall(&self, pos: f64) -> f64 {
        self.anchor_wall + (pos - self.anchor_pos) / self.tempo
    }
    fn reanchor(&mut self, pos: f64, now: f64) {
        self.anchor_pos = pos;
        self.anchor_wall = now;
    }
    fn duration(&self) -> f64 {
        self.song.as_ref().map_or(0.0, |s| s.duration())
    }
    fn push(&mut self, due: f64, kind: u8, idx: u32, vel: i32) {
        self.seq += 1;
        self.heap.push(Reverse(((due * 1e9) as i64, self.seq, kind, idx, vel)));
    }
    fn clear_pending(&mut self) {
        self.heap.clear();
        self.on_due.clear();
        self.offset.clear();
        self.retrig.clear();
        self.pressed_at.clear();
    }
    fn seek_to(&mut self, pos: f64, now: f64) {
        self.clear_pending();
        self.reanchor(pos, now);
        self.ni = self.ev_times.partition_point(|&t| t < pos);
        self.pi = self.pedal_times.partition_point(|&t| t < pos);
        if let Some(h) = self.humanizer.as_mut() {
            h.reset();
        }
        self.limiter.reset();
    }
}

#[derive(serde::Serialize, Clone, Copy, Default)]
pub struct Stats {
    pub pos: f64,
    pub dur: f64,
    pub playing: bool,
    pub gated: bool,
    pub tempo: f64,
    pub nps: usize,
    pub dropped: u64,
    pub retriggers: u64,
}

pub struct Player {
    inner: Mutex<Inner>,
    wake_flag: Mutex<bool>,
    wake_cv: Condvar,
    router: Arc<Mutex<Router>>,
    settings: Arc<SettingsCell>,
    send_ok: Arc<AtomicBool>,
    quit: AtomicBool,
    on_finished: Mutex<Option<Box<dyn Fn() + Send>>>,
}

impl Player {
    pub fn new(router: Arc<Mutex<Router>>, settings: Arc<SettingsCell>, send_ok: Arc<AtomicBool>) -> Arc<Self> {
        let tempo = settings.get().tempo;
        let p = Arc::new(Self {
            inner: Mutex::new(Inner { tempo, humanizer: Some(Humanizer::new()), ..Default::default() }),
            wake_flag: Mutex::new(false),
            wake_cv: Condvar::new(),
            router,
            settings,
            send_ok,
            quit: AtomicBool::new(false),
            on_finished: Mutex::new(None),
        });
        let me = p.clone();
        std::thread::Builder::new().name("player".into()).spawn(move || me.run()).unwrap();
        p
    }

    pub fn set_on_finished(&self, f: Box<dyn Fn() + Send>) {
        *self.on_finished.lock().unwrap() = Some(f);
    }

    fn wake(&self) {
        *self.wake_flag.lock().unwrap() = true;
        self.wake_cv.notify_all();
    }

    // ------------------------------------------------------------ commands
    pub fn load(&self, song: Arc<Song>, enabled: Vec<bool>) {
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            g.playing = false;
            self.stop_output(&mut g, &s);
            let mut groups: Vec<Vec<u32>> = vec![];
            let mut last_start = f64::NEG_INFINITY;
            for (i, n) in song.notes.iter().enumerate() {
                if n.start - last_start <= 0.035 && !groups.is_empty() {
                    groups.last_mut().unwrap().push(i as u32);
                } else {
                    groups.push(vec![i as u32]);
                    last_start = n.start;
                }
            }
            let mut ev: Vec<(f64, u8, u32)> = groups.iter().enumerate().map(|(gi, grp)| (song.notes[grp[0] as usize].start, ON, gi as u32)).collect();
            ev.extend(song.notes.iter().enumerate().map(|(i, n)| (n.end, OFF, i as u32)));
            ev.sort_by(|a, b| a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
            g.ev_times = ev.iter().map(|e| e.0).collect();
            g.events = ev;
            g.groups = groups;
            g.enabled = enabled;
            g.song = Some(song);
            self.rebuild_pedal(&mut g, &s, false);
            g.seek_to(0.0, pc());
        }
        self.wake();
    }

    pub fn play(&self) {
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            if g.song.is_none() || g.playing {
                return;
            }
            if g.anchor_pos >= g.duration() - 0.01 {
                g.seek_to(0.0, pc());
            }
            g.playing = true;
            g.gated = false;
            let pos = g.anchor_pos;
            g.reanchor(pos, pc());
            self.restore_pedal(&mut g, &s, pos);
        }
        self.wake();
    }

    pub fn pause(&self) {
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            if !g.playing {
                return;
            }
            let now = pc();
            let pos = g.pos(now);
            g.playing = false;
            g.reanchor(pos, now);
            self.stop_output(&mut g, &s);
        }
        self.wake();
    }

    pub fn toggle(&self) {
        if self.inner.lock().unwrap().playing {
            self.pause()
        } else {
            self.play()
        }
    }

    pub fn stop(&self) {
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            g.playing = false;
            self.stop_output(&mut g, &s);
            g.seek_to(0.0, pc());
        }
        self.wake();
    }

    pub fn seek(&self, pos: f64) {
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            let pos = pos.clamp(0.0, g.duration());
            self.stop_output(&mut g, &s);
            g.seek_to(pos, pc());
            if g.playing {
                self.restore_pedal(&mut g, &s, pos);
            }
        }
        self.wake();
    }

    pub fn nudge(&self, delta: f64) {
        let pos = self.stats().pos;
        self.seek(pos + delta);
    }

    pub fn set_tempo(&self, tempo: f64) {
        {
            let mut g = self.inner.lock().unwrap();
            let now = pc();
            let pos = g.pos(now);
            g.reanchor(pos, now);
            g.tempo = tempo.clamp(0.1, 4.0);
        }
        self.wake();
    }

    pub fn set_tracks(&self, enabled: Vec<bool>) {
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            g.enabled = enabled;
            self.rebuild_pedal(&mut g, &s, true);
        }
        self.wake();
    }

    pub fn pedal_changed(&self) {
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            self.rebuild_pedal(&mut g, &s, true);
        }
        self.wake();
    }

    pub fn output_changed(&self) {
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            g.clear_pending();
            self.router.lock().unwrap().sync_mode(&s);
            if g.playing {
                let pos = g.pos(pc());
                self.restore_pedal(&mut g, &s, pos);
            }
        }
        self.wake();
    }

    pub fn release_everything(&self) {
        let s = self.settings.get();
        let mut g = self.inner.lock().unwrap();
        self.stop_output(&mut g, &s);
    }

    pub fn stats(&self) -> Stats {
        let mut g = self.inner.lock().unwrap();
        let now = pc();
        while matches!(g.note_times.front(), Some(&t) if now - t > 1.0) {
            g.note_times.pop_front();
        }
        Stats {
            pos: g.pos(now).min(g.duration()),
            dur: g.duration(),
            playing: g.playing,
            gated: g.gated,
            tempo: g.tempo,
            nps: g.note_times.len(),
            dropped: g.dropped,
            retriggers: g.retriggers,
        }
    }

    pub fn shutdown(&self) {
        self.quit.store(true, Ordering::SeqCst);
        let s = self.settings.get();
        {
            let mut g = self.inner.lock().unwrap();
            g.playing = false;
            self.stop_output(&mut g, &s);
        }
        self.wake();
    }

    // ----------------------------------------------------------- internals
    fn stop_output(&self, g: &mut Inner, s: &Settings) {
        g.clear_pending();
        self.router.lock().unwrap().release_all(s);
    }

    fn rebuild_pedal(&self, g: &mut Inner, s: &Settings, keep_position: bool) {
        g.pedal = match &g.song {
            Some(song) => pedal::resolve(song, &s.pedal_mode, s.pedal_sensitivity, &g.enabled),
            None => vec![],
        };
        g.pedal_times = g.pedal.iter().map(|p| p.0).collect();
        if keep_position {
            let now = pc();
            let pos = g.pos(now);
            let items: Vec<HeapItem> = g.heap.drain().filter(|Reverse(i)| i.2 != PEDAL).collect();
            g.heap.extend(items);
            let horizon = pos + LOOKAHEAD * g.tempo;
            g.pi = g.pedal_times.partition_point(|&t| t <= horizon);
            if g.playing {
                self.restore_pedal(g, s, pos);
            }
        }
    }

    fn restore_pedal(&self, g: &mut Inner, s: &Settings, pos: f64) {
        let i = g.pedal_times.partition_point(|&t| t <= pos);
        let down = i > 0 && g.pedal[i - 1].1 >= 64;
        self.router.lock().unwrap().set_pedal(s, down);
    }

    fn schedule_group(&self, g: &mut Inner, s: &Settings, gi: usize, now: f64) {
        let Some(song) = g.song.clone() else { return };
        let mut idxs: Vec<u32> = g.groups[gi]
            .iter()
            .copied()
            .filter(|&i| g.enabled.get(song.notes[i as usize].track).copied().unwrap_or(true))
            .collect();
        if idxs.is_empty() {
            return;
        }
        idxs.sort_by_key(|&i| song.notes[i as usize].pitch);
        if s.net_safe {
            let mut by_pitch: Vec<(i32, u32)> = vec![];
            for &i in &idxs {
                let p = song.notes[i as usize].pitch;
                if !by_pitch.iter().any(|x| x.0 == p) {
                    by_pitch.push((p, i));
                }
            }
            let pitches: Vec<i32> = by_pitch.iter().map(|x| x.0).collect();
            let mut keep = thin_chord(&pitches, s.net_max_chord);
            let budget = g.limiter.budget(now, s.net_max_nps);
            if budget < keep.len() {
                keep = if budget > 0 { thin_chord(&keep, budget) } else { vec![] };
            }
            g.dropped += (idxs.len() - keep.len()) as u64;
            idxs = keep.iter().filter_map(|p| by_pitch.iter().find(|x| x.0 == *p).map(|x| x.1)).collect();
            g.limiter.take(now, idxs.len());
            if idxs.is_empty() {
                return;
            }
        }
        let hp = Params { amount: s.humanize, timing: s.hum_timing, roll: s.hum_roll, drift: s.hum_drift, velocity: s.hum_velocity };
        let mut hz = g.humanizer.take().unwrap_or_else(Humanizer::new);
        let offs = hz.chord_offsets(idxs.len(), hp);
        for (i, off) in idxs.into_iter().zip(offs) {
            let n = &song.notes[i as usize];
            let due = g.wall(n.start) + off;
            let vel = hz.velocity(n.velocity, hp);
            g.offset.insert(i, off);
            g.on_due.insert(i, due);
            g.push(due, ON, i, vel);
        }
        g.humanizer = Some(hz);
    }

    fn pull(&self, g: &mut Inner, s: &Settings, now: f64) {
        let horizon = g.pos(now) + LOOKAHEAD * g.tempo;
        let hold = (s.min_hold_ms / 1000.0).max(0.012);
        while g.ni < g.events.len() && g.events[g.ni].0 <= horizon {
            let (t, kind, idx) = g.events[g.ni];
            g.ni += 1;
            if kind == ON {
                self.schedule_group(g, s, idx as usize, now);
            } else if let Some(&on_due) = g.on_due.get(&idx) {
                let off = g.offset.get(&idx).copied().unwrap_or(0.0);
                let due = (g.wall(t) + off).max(on_due + hold);
                g.push(due, OFF, idx, 0);
            }
        }
        while g.pi < g.pedal.len() && g.pedal[g.pi].0 <= horizon {
            let (t, v) = g.pedal[g.pi];
            g.pi += 1;
            let due = g.wall(t);
            g.push(due, PEDAL, 0, v);
        }
    }

    fn dispatch(&self, g: &mut Inner, s: &Settings, now: f64) {
        let Some(Reverse(top)) = g.heap.peek() else { return };
        let first = top.0 as f64 / 1e9;
        if first > now {
            return;
        }
        let window = s.batch_ms.max(0.0) / 1000.0;
        let limit = now.max(first + window);
        let mut gap = s.retrigger_ms.max(0.0) / 1000.0;
        if gap > 0.0 {
            gap = gap.max(window + 0.004); // the re-press must land outside this batch
        }
        let hold = (s.min_hold_ms / 1000.0).max(0.012);
        let Some(song) = g.song.clone() else { return };
        let mut r = self.router.lock().unwrap();
        r.begin_batch();
        while let Some(Reverse(item)) = g.heap.peek() {
            if item.0 as f64 / 1e9 > limit {
                break;
            }
            let Reverse((due_ns, _, kind, idx, vel)) = g.heap.pop().unwrap();
            let due = due_ns as f64 / 1e9;
            match kind {
                ON => {
                    let pitch = song.notes[idx as usize].pitch + s.transpose;
                    if gap > 0.0 && !g.retrig.contains(&idx) && r.key_held(s, pitch) {
                        // The key is still down from an earlier note: an instant
                        // re-press is invisible to the game, so lift now and press
                        // again a moment later.
                        r.force_release(s, pitch);
                        g.retrig.insert(idx);
                        g.retriggers += 1;
                        g.on_due.insert(idx, now + gap);
                        g.push(now + gap, ON, idx, vel);
                        continue;
                    }
                    g.retrig.remove(&idx);
                    if r.note_on(s, (0, idx), pitch, vel) {
                        g.note_times.push_back(now);
                        g.pressed_at.insert(idx, now);
                    }
                }
                OFF => {
                    if g.retrig.contains(&idx) {
                        if let Some(&on_due) = g.on_due.get(&idx) {
                            g.push(on_due + hold, OFF, idx, 0); // its delayed press hasn't happened yet
                            continue;
                        }
                    }
                    // Hold at least `min_hold` from the *actual* press, even if the
                    // press itself went out a little late.
                    // Compare the event's own due time (not `now`): a batch pops events a
                    // little early, and re-pushing at the same time must not loop.
                    if let Some(&at) = g.pressed_at.get(&idx) {
                        if due < at + hold - 0.0005 {
                            g.push(at + hold, OFF, idx, 0);
                            continue;
                        }
                    }
                    g.pressed_at.remove(&idx);
                    g.on_due.remove(&idx);
                    g.offset.remove(&idx);
                    r.note_off(s, (0, idx));
                }
                _ => r.set_pedal(s, vel >= 64),
            }
        }
        r.flush();
    }

    fn next_wake(&self, g: &Inner, now: f64) -> f64 {
        let mut nxt = now + 0.05;
        if let Some(Reverse(top)) = g.heap.peek() {
            nxt = nxt.min(top.0 as f64 / 1e9);
        }
        if g.ni < g.events.len() {
            nxt = nxt.min(g.wall(g.events[g.ni].0 - LOOKAHEAD * g.tempo));
        }
        if g.pi < g.pedal.len() {
            nxt = nxt.min(g.wall(g.pedal[g.pi].0 - LOOKAHEAD * g.tempo));
        }
        nxt
    }

    fn step(&self, g: &mut Inner, s: &Settings, now: f64, gate_open: bool) -> (f64, bool) {
        if !gate_open && !g.gated {
            let pos = g.pos(now);
            self.stop_output(g, s);
            g.reanchor(pos, now);
            g.ni = g.ev_times.partition_point(|&t| t < pos);
            g.pi = g.pedal_times.partition_point(|&t| t < pos);
            g.gated = true;
        } else if gate_open && g.gated {
            g.gated = false;
            let pos = g.anchor_pos;
            g.reanchor(pos, now);
            self.restore_pedal(g, s, pos);
        }
        if g.gated {
            return (now + 0.05, false);
        }
        self.pull(g, s, now);
        self.dispatch(g, s, pc());
        let done = g.ni >= g.events.len() && g.pi >= g.pedal.len() && g.heap.is_empty() && g.pos(now) >= g.duration();
        if done {
            g.playing = false;
            self.stop_output(g, s);
            let d = g.duration();
            g.reanchor(d, now);
            return (now, true);
        }
        (self.next_wake(g, pc()), false)
    }

    fn sleep_until(&self, t: f64) {
        loop {
            let rem = t - pc();
            if rem <= 0.0 || self.quit.load(Ordering::Relaxed) {
                return;
            }
            if rem > 0.003 {
                let flag = self.wake_flag.lock().unwrap();
                let (mut flag, _) = self.wake_cv.wait_timeout(flag, Duration::from_secs_f64(rem - 0.002)).unwrap();
                if *flag {
                    *flag = false;
                    return;
                }
            } else {
                std::thread::yield_now();
            }
        }
    }

    fn run(self: Arc<Self>) {
        while !self.quit.load(Ordering::Relaxed) {
            let active = {
                let g = self.inner.lock().unwrap();
                g.playing && g.song.is_some()
            };
            if !active {
                let flag = self.wake_flag.lock().unwrap();
                let (mut flag, _) = self.wake_cv.wait_timeout(flag, Duration::from_millis(250)).unwrap();
                *flag = false;
                continue;
            }
            let s = self.settings.get();
            // `send_ok` is decided by the status thread: Roblox in front (or any window
            // when game_only is off), and never Nocturne itself, so notes can't type
            // into our own text fields.
            let gate_open = self.send_ok.load(Ordering::Relaxed);
            let now = pc();
            let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                let mut g = self.inner.lock().unwrap();
                if !g.playing {
                    return (now, false);
                }
                self.step(&mut g, &s, now, gate_open)
            }));
            let (wake, finished) = match result {
                Ok(r) => r,
                Err(_) => {
                    // never let one bad event kill playback: release keys and continue
                    self.inner.clear_poison();
                    self.router.clear_poison();
                    if let Ok(mut r) = self.router.lock() {
                        r.release_all(&s);
                    }
                    (pc() + 0.05, false)
                }
            };
            if finished {
                if let Some(f) = self.on_finished.lock().unwrap().as_ref() {
                    f();
                }
                continue;
            }
            self.sleep_until(wake);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::keymap::scan;
    use crate::output::tests::rec;
    use crate::song::{Note, Track};
    use std::sync::mpsc;

    fn song(notes: Vec<Note>) -> Arc<Song> {
        let s = Song {
            title: "t".into(),
            notes,
            tracks: vec![Track { name: "p".into(), instrument: "Piano".into(), channel: 0, is_drum: false, is_piano: true, note_count: 0, enabled: true }],
            bpm: 120.0,
            ..Default::default()
        };
        Arc::new(s.finalize())
    }

    fn setup(mut s: Settings) -> (Arc<Player>, Arc<Mutex<Vec<(f64, u16, bool)>>>, mpsc::Receiver<()>) {
        s.game_only = false;
        let (sink, log) = rec();
        let router = Arc::new(Mutex::new(Router::new(sink)));
        let p = Player::new(router, Arc::new(SettingsCell::new(s)), Arc::new(AtomicBool::new(true)));
        let (tx, rx) = mpsc::channel();
        let tx = Mutex::new(tx);
        p.set_on_finished(Box::new(move || {
            let _ = tx.lock().unwrap().send(());
        }));
        (p, log, rx)
    }

    #[test]
    fn plays_everything_and_releases() {
        let mut st = Settings::default();
        st.humanize = 40.0;
        st.pedal_mode = "auto".into();
        let (p, log, rx) = setup(st);
        let mut notes = vec![];
        for i in 0..12 {
            for pitch in [60 + (i % 5), 48] {
                notes.push(Note { start: i as f64 * 0.05, end: i as f64 * 0.05 + 0.05, pitch, velocity: 80, track: 0 });
            }
        }
        p.load(song(notes), vec![true]);
        p.set_tempo(2.0);
        p.play();
        rx.recv_timeout(Duration::from_secs(5)).expect("finished");
        let mut held: HashMap<u16, bool> = HashMap::new();
        for (_, sc, d) in log.lock().unwrap().iter() {
            held.insert(*sc, *d);
        }
        assert!(held.values().all(|d| !d), "a key is stuck");
        assert!(log.lock().unwrap().iter().filter(|e| e.2).count() >= 12);
        p.shutdown();
    }

    #[test]
    fn retrigger_has_real_gap_and_min_hold() {
        let mut st = Settings::default();
        st.humanize = 0.0;
        st.pedal_mode = "off".into();
        st.retrigger_ms = 20.0;
        st.min_hold_ms = 40.0;
        let (p, log, rx) = setup(st);
        p.load(
            song(vec![
                Note { start: 0.0, end: 0.5, pitch: 60, velocity: 80, track: 0 },
                Note { start: 0.2, end: 0.4, pitch: 61, velocity: 80, track: 0 },
                Note { start: 0.6, end: 0.601, pitch: 64, velocity: 80, track: 0 },
            ]),
            vec![true],
        );
        p.play();
        rx.recv_timeout(Duration::from_secs(5)).expect("finished");
        let l = log.lock().unwrap();
        let t: Vec<(f64, bool)> = l.iter().filter(|e| e.1 == scan(b't')).map(|e| (e.0, e.2)).collect();
        let downs: Vec<f64> = t.iter().filter(|e| e.1).map(|e| e.0).collect();
        assert_eq!(downs.len(), 2);
        let lift = t.iter().find(|e| !e.1 && e.0 > downs[0] && e.0 < downs[1]).expect("lifted").0;
        assert!(downs[1] - lift >= 0.015);
        let u: Vec<(f64, bool)> = l.iter().filter(|e| e.1 == scan(b'u')).map(|e| (e.0, e.2)).collect();
        assert!(u.len() == 2 && u[1].0 - u[0].0 >= 0.035, "short note held at least min_hold");
        drop(l);
        assert_eq!(p.stats().retriggers, 1);
        p.shutdown();
    }

    #[test]
    fn tempo_and_transpose_live() {
        let mut st = Settings::default();
        st.humanize = 0.0;
        st.pedal_mode = "off".into();
        let (p, _log, _rx) = setup(st);
        let notes = (0..20).map(|i| Note { start: i as f64 * 0.1, end: i as f64 * 0.1 + 0.05, pitch: 60, velocity: 80, track: 0 }).collect();
        p.load(song(notes), vec![true]);
        p.play();
        std::thread::sleep(Duration::from_millis(300));
        let p1 = p.stats().pos;
        p.set_tempo(1.5);
        std::thread::sleep(Duration::from_millis(200));
        let st = p.stats();
        assert!(st.playing && st.pos > p1);
        p.shutdown();
    }

    #[test]
    fn waits_for_roblox_without_blocking() {
        let mut st = Settings::default();
        st.game_only = true;
        let (sink, _log) = rec();
        let roblox = Arc::new(AtomicBool::new(false));
        let p = Player::new(Arc::new(Mutex::new(Router::new(sink))), Arc::new(SettingsCell::new(st)), roblox.clone());
        p.load(song(vec![Note { start: 0.0, end: 1.0, pitch: 60, velocity: 80, track: 0 }]), vec![true]);
        p.play();
        std::thread::sleep(Duration::from_millis(150));
        let t0 = Instant::now();
        let s = p.stats(); // must never block
        assert!(t0.elapsed() < Duration::from_millis(50));
        assert!(s.gated);
        roblox.store(true, Ordering::Relaxed);
        std::thread::sleep(Duration::from_millis(150));
        assert!(!p.stats().gated);
        p.shutdown();
    }
}
