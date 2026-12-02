//! Global hotkeys via RegisterHotKey (no keyboard hook, antivirus friendly).
//! Bindings like "F1", "Ctrl+F5", "Alt+Shift+Home". Only keys the piano never
//! presses are allowed, otherwise the hotkey would swallow our own notes.

use std::collections::BTreeMap;
use std::sync::mpsc;
use std::thread::JoinHandle;

use crate::win;

pub fn parse(text: &str) -> Option<(u32, u32)> {
    let parts: Vec<&str> = text.split('+').map(str::trim).filter(|p| !p.is_empty()).collect();
    let key = *parts.last()?;
    let vk = match key {
        k if k.len() >= 2 && k.starts_with('F') && k[1..].parse::<u32>().map_or(false, |n| (1..=24).contains(&n)) => {
            0x6F + k[1..].parse::<u32>().unwrap()
        }
        "Insert" => 0x2D,
        "Home" => 0x24,
        "End" => 0x23,
        "PageUp" => 0x21,
        "PageDown" => 0x22,
        "Pause" => 0x13,
        "ScrollLock" => 0x91,
        _ => return None,
    };
    let mut mods = 0;
    for m in &parts[..parts.len() - 1] {
        mods |= match *m {
            "Alt" => 1,
            "Ctrl" => 2,
            "Shift" => 4,
            _ => return None,
        };
    }
    Some((mods, vk))
}

pub struct Hotkeys {
    thread: Option<(u32, JoinHandle<()>)>,
}

impl Hotkeys {
    pub fn new() -> Self {
        Self { thread: None }
    }

    /// (Re)register; returns the bindings that could not be taken.
    pub fn start(&mut self, bindings: &BTreeMap<String, String>, on_hotkey: impl Fn(String) + Send + 'static) -> Vec<String> {
        self.stop();
        let binds: Vec<(String, String)> = bindings.iter().map(|(a, k)| (a.clone(), k.clone())).collect();
        let (tx, rx) = mpsc::channel::<(u32, Vec<String>)>();
        let handle = std::thread::Builder::new()
            .name("hotkeys".into())
            .spawn(move || {
                let mut ids: BTreeMap<usize, String> = BTreeMap::new();
                let mut failed = vec![];
                for (i, (action, key)) in binds.iter().enumerate() {
                    match parse(key) {
                        Some((mods, vk)) if win::hotkey_register(i as i32 + 1, mods, vk) => {
                            ids.insert(i + 1, action.clone());
                        }
                        _ if !key.is_empty() => failed.push(key.clone()),
                        _ => {}
                    }
                }
                let _ = tx.send((win::current_thread_id(), failed));
                while let Some((msg, wparam)) = win::next_message() {
                    if msg == win::WM_HOTKEY {
                        if let Some(a) = ids.get(&wparam) {
                            on_hotkey(a.clone());
                        }
                    }
                }
                for id in ids.keys() {
                    win::hotkey_unregister(*id as i32);
                }
            })
            .unwrap();
        let (tid, failed) = rx.recv().unwrap_or((0, vec![]));
        self.thread = Some((tid, handle));
        failed
    }

    pub fn stop(&mut self) {
        if let Some((tid, handle)) = self.thread.take() {
            win::quit_thread(tid);
            let _ = handle.join();
        }
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn parsing() {
        assert_eq!(super::parse("F1"), Some((0, 0x70)));
        assert_eq!(super::parse("Ctrl+Shift+F5"), Some((6, 0x74)));
        assert_eq!(super::parse("A"), None);
        assert_eq!(super::parse("Home"), Some((0, 0x24)));
    }
}
