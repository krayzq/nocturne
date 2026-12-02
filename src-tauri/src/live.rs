//! Live MIDI piano -> game, through the same Router as the autoplayer.

use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::mpsc::{sync_channel, RecvTimeoutError};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;
use std::time::Duration;

use crate::output::Router;
use crate::player::{pc, SettingsCell};
use crate::win::{midi_devices, MidiIn};

pub struct Live {
    router: Arc<Mutex<Router>>,
    settings: Arc<SettingsCell>,
    send_ok: Arc<AtomicBool>,
    running: Option<(MidiIn, Arc<AtomicBool>, JoinHandle<()>)>,
    pub nps: Arc<AtomicUsize>,
}

impl Live {
    pub fn new(router: Arc<Mutex<Router>>, settings: Arc<SettingsCell>, send_ok: Arc<AtomicBool>) -> Self {
        Self { router, settings, send_ok, running: None, nps: Arc::new(AtomicUsize::new(0)) }
    }

    pub fn devices() -> Vec<String> {
        midi_devices()
    }

    pub fn is_running(&self) -> bool {
        self.running.is_some()
    }

    pub fn start(&mut self, device: &str) -> bool {
        self.stop();
        let Some(index) = midi_devices().iter().position(|d| d == device) else { return false };
        let (tx, rx) = sync_channel::<u32>(4096);
        let Some(midi) = MidiIn::open(index as u32, tx) else { return false };
        let stop = Arc::new(AtomicBool::new(false));
        let (router, settings, send_ok, nps, stop2) =
            (self.router.clone(), self.settings.clone(), self.send_ok.clone(), self.nps.clone(), stop.clone());
        let handle = std::thread::Builder::new()
            .name("live-midi".into())
            .spawn(move || {
                let mut times: std::collections::VecDeque<f64> = Default::default();
                while !stop2.load(Ordering::Relaxed) {
                    let msg = match rx.recv_timeout(Duration::from_millis(200)) {
                        Ok(m) => m,
                        Err(RecvTimeoutError::Timeout) => {
                            let now = pc();
                            while matches!(times.front(), Some(&t) if now - t > 1.0) {
                                times.pop_front();
                            }
                            nps.store(times.len(), Ordering::Relaxed);
                            continue;
                        }
                        Err(RecvTimeoutError::Disconnected) => break,
                    };
                    let s = settings.get();
                    if !send_ok.load(Ordering::Relaxed) {
                        continue; // never type into other windows
                    }
                    let (status, d1, d2) = ((msg & 0xFF) as u8, ((msg >> 8) & 0x7F) as i32, ((msg >> 16) & 0x7F) as i32);
                    let (kind, ch) = (status & 0xF0, (status & 0x0F) as i32);
                    if s.live_channel >= 0 && ch != s.live_channel {
                        continue;
                    }
                    let Ok(mut r) = router.lock() else { continue };
                    match kind {
                        0x90 if d2 > 0 => {
                            if r.note_on(&s, (1, d1 as u32), d1 + s.live_transpose, d2) {
                                let now = pc();
                                times.push_back(now);
                                while matches!(times.front(), Some(&t) if now - t > 1.0) {
                                    times.pop_front();
                                }
                                nps.store(times.len(), Ordering::Relaxed);
                            }
                        }
                        0x80 | 0x90 => r.note_off(&s, (1, d1 as u32)),
                        0xB0 if d1 == 64 && s.live_pedal => r.set_pedal(&s, d2 >= 64),
                        _ => {}
                    }
                }
            })
            .unwrap();
        self.running = Some((midi, stop, handle));
        true
    }

    pub fn stop(&mut self) {
        if let Some((midi, stop, handle)) = self.running.take() {
            drop(midi); // closes the device: no more callbacks
            stop.store(true, Ordering::Relaxed);
            let _ = handle.join();
            let s = self.settings.get();
            if let Ok(mut r) = self.router.lock() {
                r.release_source(&s, 1);
            }
            self.nps.store(0, Ordering::Relaxed);
        }
    }
}
