//! Thin, explicit Win32 bindings (no wrapper crates): keyboard injection,
//! foreground window, window styles, global hotkeys, MIDI in, Recycle Bin.
#![allow(non_snake_case, non_camel_case_types, clippy::upper_case_acronyms)]

use std::ffi::c_void;

pub type HWND = isize;

// ------------------------------------------------------------------ structs
#[repr(C)]
#[derive(Clone, Copy)]
struct KEYBDINPUT {
    wVk: u16,
    wScan: u16,
    dwFlags: u32,
    time: u32,
    dwExtraInfo: usize,
}

#[repr(C)]
#[derive(Clone, Copy)]
struct MOUSEINPUT {
    dx: i32,
    dy: i32,
    mouseData: u32,
    dwFlags: u32,
    time: u32,
    dwExtraInfo: usize,
}

#[repr(C)]
#[derive(Clone, Copy)]
union INPUT_U {
    ki: KEYBDINPUT,
    mi: MOUSEINPUT,
    pad: [u64; 4], // MOUSEINPUT is the largest member (32 bytes on x64)
}

#[repr(C)]
#[derive(Clone, Copy)]
struct INPUT {
    r#type: u32,
    u: INPUT_U,
}

#[repr(C)]
struct POINT {
    x: i32,
    y: i32,
}

#[repr(C)]
pub struct MSG {
    hwnd: HWND,
    message: u32,
    wParam: usize,
    lParam: isize,
    time: u32,
    pt: POINT,
    lPrivate: u32,
}

#[repr(C)]
pub struct MIDIINCAPSW {
    wMid: u16,
    wPid: u16,
    vDriverVersion: u32,
    szPname: [u16; 32],
    dwSupport: u32,
}

#[repr(C)]
struct SHFILEOPSTRUCTW {
    hwnd: HWND,
    wFunc: u32,
    pFrom: *const u16,
    pTo: *const u16,
    fFlags: u16,
    fAnyOperationsAborted: i32,
    hNameMappings: *mut c_void,
    lpszProgressTitle: *const u16,
}

#[link(name = "user32")]
extern "system" {
    fn SendInput(c: u32, inputs: *const INPUT, size: i32) -> u32;
    fn GetKeyState(vk: i32) -> i16;
    fn GetForegroundWindow() -> HWND;
    fn GetWindowThreadProcessId(hwnd: HWND, pid: *mut u32) -> u32;
    fn InternalGetWindowText(hwnd: HWND, buf: *mut u16, max: i32) -> i32;
    fn GetWindowLongPtrW(hwnd: HWND, index: i32) -> isize;
    fn SetWindowLongPtrW(hwnd: HWND, index: i32, value: isize) -> isize;
    fn SetLayeredWindowAttributes(hwnd: HWND, key: u32, alpha: u8, flags: u32) -> i32;
    fn RegisterHotKey(hwnd: HWND, id: i32, mods: u32, vk: u32) -> i32;
    fn UnregisterHotKey(hwnd: HWND, id: i32) -> i32;
    fn GetMessageW(msg: *mut MSG, hwnd: HWND, min: u32, max: u32) -> i32;
    fn PostThreadMessageW(tid: u32, msg: u32, w: usize, l: isize) -> i32;
    fn SetForegroundWindow(hwnd: HWND) -> i32;
    fn BringWindowToTop(hwnd: HWND) -> i32;
    fn AttachThreadInput(attach: u32, to: u32, on: i32) -> i32;
    fn SwitchToThisWindow(hwnd: HWND, alt_tab: i32);
    fn GetAncestor(hwnd: HWND, flags: u32) -> HWND;
    fn IsIconic(hwnd: HWND) -> i32;
    fn IsWindow(hwnd: HWND) -> i32;
    fn ShowWindowAsync(hwnd: HWND, cmd: i32) -> i32;
    fn SetWindowPos(hwnd: HWND, after: HWND, x: i32, y: i32, cx: i32, cy: i32, flags: u32) -> i32;
}

#[link(name = "kernel32")]
extern "system" {
    fn GetCurrentThreadId() -> u32;
    fn GetCurrentProcessId() -> u32;
    fn OpenProcess(access: u32, inherit: i32, pid: u32) -> isize;
    fn CloseHandle(h: isize) -> i32;
    fn QueryFullProcessImageNameW(h: isize, flags: u32, buf: *mut u16, size: *mut u32) -> i32;
    fn FindFirstChangeNotificationW(path: *const u16, subtree: i32, filter: u32) -> isize;
    fn FindNextChangeNotification(h: isize) -> i32;
    fn FindCloseChangeNotification(h: isize) -> i32;
    fn WaitForSingleObject(h: isize, ms: u32) -> u32;
}

#[link(name = "winmm")]
extern "system" {
    fn timeBeginPeriod(ms: u32) -> u32;
    fn timeEndPeriod(ms: u32) -> u32;
    fn midiInGetNumDevs() -> u32;
    fn midiInGetDevCapsW(id: usize, caps: *mut MIDIINCAPSW, size: u32) -> u32;
    fn midiInOpen(h: *mut isize, id: u32, cb: usize, inst: usize, flags: u32) -> u32;
    fn midiInStart(h: isize) -> u32;
    fn midiInStop(h: isize) -> u32;
    fn midiInReset(h: isize) -> u32;
    fn midiInClose(h: isize) -> u32;
}

#[link(name = "shell32")]
extern "system" {
    fn SHFileOperationW(op: *mut SHFILEOPSTRUCTW) -> i32;
}

// ----------------------------------------------------------------- keyboard
const INPUT_KEYBOARD: u32 = 1;
const KEYEVENTF_EXTENDEDKEY: u32 = 0x1;
const KEYEVENTF_KEYUP: u32 = 0x2;
const KEYEVENTF_SCANCODE: u32 = 0x8;
const VK_NUMLOCK: u16 = 0x90;

/// Send scan-code key events as one atomic batch (clean chords).
pub fn send_scancodes(events: &[(u16, bool)]) {
    if events.is_empty() {
        return;
    }
    let inputs: Vec<INPUT> = events
        .iter()
        .map(|&(scan, down)| INPUT {
            r#type: INPUT_KEYBOARD,
            u: INPUT_U {
                ki: KEYBDINPUT {
                    wVk: 0,
                    wScan: scan,
                    dwFlags: KEYEVENTF_SCANCODE | if down { 0 } else { KEYEVENTF_KEYUP },
                    time: 0,
                    dwExtraInfo: 0,
                },
            },
        })
        .collect();
    unsafe {
        SendInput(inputs.len() as u32, inputs.as_ptr(), std::mem::size_of::<INPUT>() as i32);
    }
}

pub fn numlock_on() -> bool {
    unsafe { GetKeyState(VK_NUMLOCK as i32) & 1 == 1 }
}

pub fn toggle_numlock() {
    let mk = |up: bool| INPUT {
        r#type: INPUT_KEYBOARD,
        u: INPUT_U {
            ki: KEYBDINPUT {
                wVk: VK_NUMLOCK,
                wScan: 0,
                dwFlags: KEYEVENTF_EXTENDEDKEY | if up { KEYEVENTF_KEYUP } else { 0 },
                time: 0,
                dwExtraInfo: 0,
            },
        },
    };
    let inputs = [mk(false), mk(true)];
    unsafe {
        SendInput(2, inputs.as_ptr(), std::mem::size_of::<INPUT>() as i32);
    }
}

pub fn high_res_timer(on: bool) {
    unsafe {
        if on {
            timeBeginPeriod(1);
        } else {
            timeEndPeriod(1);
        }
    }
}

// ------------------------------------------------------- foreground window
const ROBLOX_EXES: [&str; 3] = ["robloxplayerbeta.exe", "windows10universal.exe", "robloxplayer.exe"];

fn process_name(pid: u32) -> String {
    unsafe {
        let h = OpenProcess(0x1000, 0, pid); // PROCESS_QUERY_LIMITED_INFORMATION
        if h == 0 {
            return String::new();
        }
        let mut buf = [0u16; 1024];
        let mut size = buf.len() as u32;
        let ok = QueryFullProcessImageNameW(h, 0, buf.as_mut_ptr(), &mut size);
        CloseHandle(h);
        if ok == 0 {
            return String::new();
        }
        let full = String::from_utf16_lossy(&buf[..size as usize]);
        full.rsplit('\\').next().unwrap_or("").to_lowercase()
    }
}

/// What is in front right now.
#[derive(Clone, Copy, Default)]
pub struct Fg {
    /// The foreground window (0 while Windows is switching).
    pub hwnd: HWND,
    /// Nocturne itself, its dialogs or a popup owned by it.
    pub own: bool,
    /// A Roblox game window.
    pub roblox: bool,
}

const GA_ROOTOWNER: u32 = 3;

/// Who is in front. Never sends messages to any window, so it is safe from any
/// thread and can't deadlock with our GUI.
pub fn foreground(own_hwnd: HWND) -> Fg {
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd == 0 {
            return Fg::default();
        }
        let mut pid = 0u32;
        GetWindowThreadProcessId(hwnd, &mut pid);
        if pid == GetCurrentProcessId() || (own_hwnd != 0 && GetAncestor(hwnd, GA_ROOTOWNER) == own_hwnd) {
            return Fg { hwnd, own: true, roblox: false };
        }
        if ROBLOX_EXES.contains(&process_name(pid).as_str()) {
            return Fg { hwnd, own: false, roblox: true };
        }
        let mut buf = [0u16; 256];
        let n = InternalGetWindowText(hwnd, buf.as_mut_ptr(), 256);
        Fg { hwnd, own: false, roblox: n > 0 && String::from_utf16_lossy(&buf[..n as usize]) == "Roblox" }
    }
}

pub fn is_window(hwnd: HWND) -> bool {
    hwnd != 0 && unsafe { IsWindow(hwnd) } != 0
}

pub fn is_minimized(hwnd: HWND) -> bool {
    hwnd != 0 && unsafe { IsIconic(hwnd) } != 0
}

const SW_SHOWNOACTIVATE: i32 = 4;
const SW_SHOWMINNOACTIVE: i32 = 7;

/// Minimize without touching which window is active. Async: safe from any thread.
pub fn minimize_quiet(hwnd: HWND) {
    unsafe {
        ShowWindowAsync(hwnd, SW_SHOWMINNOACTIVE);
    }
}

/// Restore from minimized without taking focus from the game. Async: safe from any thread.
pub fn restore_quiet(hwnd: HWND) {
    unsafe {
        ShowWindowAsync(hwnd, SW_SHOWNOACTIVATE);
    }
}

const WS_EX_TOPMOST: isize = 0x8;
const HWND_TOPMOST: HWND = -1;
const HWND_NOTOPMOST: HWND = -2;
const SWP_NOSIZE: u32 = 0x1;
const SWP_NOMOVE: u32 = 0x2;
const SWP_NOACTIVATE: u32 = 0x10;
const SWP_NOOWNERZORDER: u32 = 0x200;
const SWP_ASYNCWINDOWPOS: u32 = 0x4000;

/// Make the window topmost or not, reading the real state first so it only
/// acts on a change. When dropping "on top" it also tucks the window behind
/// `behind` (the app you switched to), otherwise it would stay above it.
pub fn sync_topmost(hwnd: HWND, on: bool, behind: HWND) {
    if hwnd == 0 {
        return;
    }
    unsafe {
        let is_top = GetWindowLongPtrW(hwnd, GWL_EXSTYLE) & WS_EX_TOPMOST != 0;
        if is_top == on {
            return;
        }
        let flags = SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_ASYNCWINDOWPOS;
        if on {
            SetWindowPos(hwnd, HWND_TOPMOST, 0, 0, 0, 0, flags);
        } else {
            SetWindowPos(hwnd, HWND_NOTOPMOST, 0, 0, 0, 0, flags);
            if behind != 0 && behind != hwnd {
                SetWindowPos(hwnd, behind, 0, 0, 0, 0, flags);
            }
        }
    }
}

// ------------------------------------------------------------ window style
const GWL_EXSTYLE: i32 = -20;
const WS_EX_NOACTIVATE: isize = 0x0800_0000;
const WS_EX_APPWINDOW: isize = 0x0004_0000;
const WS_EX_LAYERED: isize = 0x0008_0000;
const LWA_ALPHA: u32 = 0x2;

/// Clicks on the window won't take focus from the game.
pub fn set_no_activate(hwnd: HWND, on: bool) {
    unsafe {
        let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        let new = if on { style | WS_EX_NOACTIVATE | WS_EX_APPWINDOW } else { style & !WS_EX_NOACTIVATE };
        if new != style {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, new);
        }
    }
}

pub fn is_foreground(hwnd: HWND) -> bool {
    hwnd != 0 && unsafe { GetForegroundWindow() } == hwnd
}

const INPUT_MOUSE: u32 = 0;
const MOUSEEVENTF_MOVE: u32 = 0x1;
const VK_MENU: u16 = 0x12;

fn send(inputs: &[INPUT]) {
    unsafe {
        SendInput(inputs.len() as u32, inputs.as_ptr(), std::mem::size_of::<INPUT>() as i32);
    }
}

/// Make our window the foreground window. Windows refuses SetForegroundWindow
/// from a process that didn't receive the latest input, so this walks through the
/// known ways around the lock and verifies each one with GetForegroundWindow
/// (the return value of SetForegroundWindow can't be trusted).
/// Returns which step worked (1..=5) or 0 if Windows refused every time.
/// Must be called on the thread that owns `hwnd`.
pub fn bring_to_front(hwnd: HWND) -> u8 {
    if hwnd == 0 {
        return 0;
    }
    if is_foreground(hwnd) {
        return 1;
    }
    unsafe {
        // 2. A zero-distance mouse move makes us the source of the latest input.
        let nudge = INPUT {
            r#type: INPUT_MOUSE,
            u: INPUT_U { mi: MOUSEINPUT { dx: 0, dy: 0, mouseData: 0, dwFlags: MOUSEEVENTF_MOVE, time: 0, dwExtraInfo: 0 } },
        };
        send(&[nudge]);
        SetForegroundWindow(hwnd);
        if is_foreground(hwnd) {
            return 2;
        }
        // 3. Share input state with the foreground thread for a moment.
        let fg = GetForegroundWindow();
        let fg_tid = GetWindowThreadProcessId(fg, std::ptr::null_mut());
        let me = GetCurrentThreadId();
        let attached = fg_tid != 0 && fg_tid != me && AttachThreadInput(me, fg_tid, 1) != 0;
        BringWindowToTop(hwnd);
        SetForegroundWindow(hwnd);
        if attached {
            AttachThreadInput(me, fg_tid, 0);
        }
        if is_foreground(hwnd) {
            return 3;
        }
        // 4. "The system enables SetForegroundWindow if the user presses ALT"
        //    (LockSetForegroundWindow docs). The tap finishes before we take over,
        //    so our window never sees a lone Alt release (no menu mode).
        let alt = |up: bool| INPUT {
            r#type: INPUT_KEYBOARD,
            u: INPUT_U { ki: KEYBDINPUT { wVk: VK_MENU, wScan: 0, dwFlags: if up { KEYEVENTF_KEYUP } else { 0 }, time: 0, dwExtraInfo: 0 } },
        };
        send(&[alt(false), alt(true)]);
        SetForegroundWindow(hwnd);
        if is_foreground(hwnd) {
            return 4;
        }
        // 5. What the shell itself uses for Alt+Tab.
        SwitchToThisWindow(hwnd, 1);
        if is_foreground(hwnd) {
            5
        } else {
            0
        }
    }
}

pub fn set_opacity(hwnd: HWND, opacity: f64) {
    unsafe {
        let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        if opacity >= 0.999 {
            if style & WS_EX_LAYERED != 0 {
                SetWindowLongPtrW(hwnd, GWL_EXSTYLE, style & !WS_EX_LAYERED);
            }
            return;
        }
        if style & WS_EX_LAYERED == 0 {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, style | WS_EX_LAYERED);
        }
        SetLayeredWindowAttributes(hwnd, 0, (opacity.clamp(0.2, 1.0) * 255.0) as u8, LWA_ALPHA);
    }
}

// ----------------------------------------------------------------- hotkeys
pub const WM_HOTKEY: u32 = 0x0312;
const WM_QUIT: u32 = 0x0012;
const MOD_NOREPEAT: u32 = 0x4000;

pub fn hotkey_register(id: i32, mods: u32, vk: u32) -> bool {
    unsafe { RegisterHotKey(0, id, mods | MOD_NOREPEAT, vk) != 0 }
}

pub fn hotkey_unregister(id: i32) {
    unsafe {
        UnregisterHotKey(0, id);
    }
}

pub fn current_thread_id() -> u32 {
    unsafe { GetCurrentThreadId() }
}

pub fn quit_thread(tid: u32) {
    unsafe {
        PostThreadMessageW(tid, WM_QUIT, 0, 0);
    }
}

/// Blocks for the next message; None on WM_QUIT. Returns (message, wParam).
pub fn next_message() -> Option<(u32, usize)> {
    unsafe {
        let mut msg: MSG = std::mem::zeroed();
        if GetMessageW(&mut msg, 0, 0, 0) > 0 {
            Some((msg.message, msg.wParam))
        } else {
            None
        }
    }
}

// ----------------------------------------------------------------- MIDI in
const MIM_DATA: u32 = 0x3C3;
const CALLBACK_FUNCTION: u32 = 0x0003_0000;

pub fn midi_devices() -> Vec<String> {
    unsafe {
        (0..midiInGetNumDevs())
            .map(|i| {
                let mut caps: MIDIINCAPSW = std::mem::zeroed();
                if midiInGetDevCapsW(i as usize, &mut caps, std::mem::size_of::<MIDIINCAPSW>() as u32) == 0 {
                    let end = caps.szPname.iter().position(|&c| c == 0).unwrap_or(32);
                    String::from_utf16_lossy(&caps.szPname[..end])
                } else {
                    format!("MIDI device {i}")
                }
            })
            .collect()
    }
}

extern "system" fn midi_callback(_h: isize, msg: u32, inst: usize, p1: usize, _p2: usize) {
    if msg == MIM_DATA && inst != 0 {
        // Keep it tiny: only hand the 3 bytes to our worker thread.
        let tx = unsafe { &*(inst as *const std::sync::mpsc::SyncSender<u32>) };
        let _ = tx.try_send(p1 as u32);
    }
}

pub struct MidiIn {
    handle: isize,
    tx: *mut std::sync::mpsc::SyncSender<u32>,
}

unsafe impl Send for MidiIn {}

impl MidiIn {
    pub fn open(index: u32, tx: std::sync::mpsc::SyncSender<u32>) -> Option<MidiIn> {
        let tx = Box::into_raw(Box::new(tx));
        let mut h: isize = 0;
        let res = unsafe { midiInOpen(&mut h, index, midi_callback as *const () as usize, tx as usize, CALLBACK_FUNCTION) };
        if res != 0 || h == 0 {
            unsafe { drop(Box::from_raw(tx)) };
            return None;
        }
        unsafe { midiInStart(h) };
        Some(MidiIn { handle: h, tx })
    }
}

impl Drop for MidiIn {
    fn drop(&mut self) {
        unsafe {
            midiInStop(self.handle);
            midiInReset(self.handle);
            midiInClose(self.handle); // no callbacks after this returns
            drop(Box::from_raw(self.tx));
        }
    }
}

// ------------------------------------------------------------- Recycle Bin
/// Move a file to the Recycle Bin (recoverable). True if it is gone now.
// ------------------------------------------------------------ folder watch
const FILE_NOTIFY_CHANGE_FILE_NAME: u32 = 0x1;
const FILE_NOTIFY_CHANGE_DIR_NAME: u32 = 0x2;
const FILE_NOTIFY_CHANGE_SIZE: u32 = 0x8;
const FILE_NOTIFY_CHANGE_LAST_WRITE: u32 = 0x10;
const WAIT_OBJECT_0: u32 = 0;
const INVALID_HANDLE: isize = -1;

/// Watches a folder (and its subfolders) with the plain Win32 change
/// notification. Bursts of changes (a file being copied, a whole batch
/// dropped in) are merged: `on_change` runs once things have been quiet for
/// `settle`. Dropping the watcher stops its thread.
pub struct DirWatch {
    stop: std::sync::Arc<std::sync::atomic::AtomicBool>,
    thread: Option<std::thread::JoinHandle<()>>,
}

impl DirWatch {
    pub fn start(dir: &std::path::Path, settle: std::time::Duration, on_change: impl Fn() + Send + 'static) -> Option<DirWatch> {
        use std::sync::atomic::Ordering;
        let mut w: Vec<u16> = dir.as_os_str().to_string_lossy().encode_utf16().collect();
        w.push(0);
        let filter = FILE_NOTIFY_CHANGE_FILE_NAME | FILE_NOTIFY_CHANGE_DIR_NAME | FILE_NOTIFY_CHANGE_SIZE | FILE_NOTIFY_CHANGE_LAST_WRITE;
        let h = unsafe { FindFirstChangeNotificationW(w.as_ptr(), 1, filter) };
        if h == INVALID_HANDLE || h == 0 {
            return None;
        }
        let stop = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));
        let stop2 = stop.clone();
        let thread = std::thread::Builder::new()
            .name("library-watch".into())
            .spawn(move || {
                let mut last_change: Option<std::time::Instant> = None;
                while !stop2.load(Ordering::Relaxed) {
                    // short waits so a stop request is noticed quickly
                    if unsafe { WaitForSingleObject(h, 150) } == WAIT_OBJECT_0 {
                        last_change = Some(std::time::Instant::now());
                        if unsafe { FindNextChangeNotification(h) } == 0 {
                            break;
                        }
                    } else if last_change.is_some_and(|t| t.elapsed() >= settle) {
                        last_change = None;
                        on_change();
                    }
                }
                unsafe { FindCloseChangeNotification(h) };
            })
            .ok()?;
        Some(DirWatch { stop, thread: Some(thread) })
    }
}

impl Drop for DirWatch {
    fn drop(&mut self) {
        self.stop.store(true, std::sync::atomic::Ordering::Relaxed);
        if let Some(t) = self.thread.take() {
            let _ = t.join();
        }
    }
}

#[cfg(test)]
mod watch_tests {
    use super::DirWatch;
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Arc;
    use std::time::Duration;

    #[test]
    fn sees_new_renamed_and_deleted_files_once_per_burst() {
        let dir = std::env::temp_dir().join(format!("nocturne-watch-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("midi")).unwrap();
        let hits = Arc::new(AtomicUsize::new(0));
        let h2 = hits.clone();
        let w = DirWatch::start(&dir, Duration::from_millis(300), move || {
            h2.fetch_add(1, Ordering::SeqCst);
        })
        .expect("watch starts");
        let wait = |n: usize| {
            for _ in 0..40 {
                if hits.load(Ordering::SeqCst) >= n {
                    return true;
                }
                std::thread::sleep(Duration::from_millis(50));
            }
            false
        };
        // a burst of three files in a subfolder -> one notification
        for i in 0..3 {
            std::fs::write(dir.join("midi").join(format!("song{i}.mid")), b"x").unwrap();
        }
        assert!(wait(1), "new files not seen");
        std::thread::sleep(Duration::from_millis(500));
        assert_eq!(hits.load(Ordering::SeqCst), 1, "a burst must be merged into one refresh");
        std::fs::rename(dir.join("midi").join("song0.mid"), dir.join("midi").join("Song Zero.mid")).unwrap();
        assert!(wait(2), "rename not seen");
        std::fs::remove_file(dir.join("midi").join("song1.mid")).unwrap();
        assert!(wait(3), "delete not seen");
        drop(w); // stops promptly
        let _ = std::fs::remove_dir_all(&dir);
    }
}

pub fn send_to_trash(path: &str) -> bool {
    if !std::path::Path::new(path).exists() {
        return true;
    }
    let mut from: Vec<u16> = path.encode_utf16().collect();
    from.push(0);
    from.push(0); // double-null terminated list
    let mut op = SHFILEOPSTRUCTW {
        hwnd: 0,
        wFunc: 3, // FO_DELETE
        pFrom: from.as_ptr(),
        pTo: std::ptr::null(),
        fFlags: 0x0040 | 0x0010 | 0x0004 | 0x0400, // ALLOWUNDO | NOCONFIRMATION | SILENT | NOERRORUI
        fAnyOperationsAborted: 0,
        hNameMappings: std::ptr::null_mut(),
        lpszProgressTitle: std::ptr::null(),
    };
    let res = unsafe { SHFileOperationW(&mut op) };
    res == 0 && op.fAnyOperationsAborted == 0 && !std::path::Path::new(path).exists()
}
