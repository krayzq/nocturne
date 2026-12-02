//! Nocturne: Tauri app wiring. Commands for the UI, a status thread that
//! streams playback state at ~30 fps, global hotkeys and crash logging.

mod hotkeys;
mod humanize;
mod keymap;
mod live;
mod midi;
mod netsafe;
mod output;
mod pedal;
mod player;
mod settings;
mod song;
mod txt;
mod velocity;
mod win;

use std::collections::BTreeMap;
use std::io::Write as _;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicIsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager, State};

use crate::hotkeys::Hotkeys;
use crate::live::Live;
use crate::output::{Router, WinSink};
use crate::player::{Player, SettingsCell};
use crate::settings::{app_dir, Settings};
use crate::song::Song;

const MIDI_EXT: [&str; 3] = ["mid", "midi", "kar"];

pub struct AppState {
    settings: Arc<SettingsCell>,
    router: Arc<Mutex<Router>>,
    player: Arc<Player>,
    live: Mutex<Live>,
    hotkeys: Mutex<Hotkeys>,
    /// a Roblox window is in front (for the status pill and focus handling)
    roblox: Arc<AtomicBool>,
    /// the player / live piano may send keys right now (read by their threads)
    send_ok: Arc<AtomicBool>,
    /// you clicked a text field: Nocturne keeps the keyboard until you leave it
    typing: AtomicBool,
    /// WS_EX_NOACTIVATE currently applied to our window
    no_activate: AtomicBool,
    song: Arc<Mutex<Option<Arc<Song>>>>,
    enabled: Mutex<Vec<bool>>,
    dirty: AtomicBool,
    hwnd: AtomicIsize,
    /// watches the library folder so the song list updates by itself
    watch: Mutex<Option<win::DirWatch>>,
}

/// (Re)start watching the library folder: any file added, renamed or removed
/// there (midi/ and sheets/ included) tells the UI to refresh its list.
fn watch_library(app: &AppHandle) {
    let state = app.state::<AppState>();
    let s = state.settings.get();
    s.ensure_dirs();
    let handle = app.clone();
    let w = win::DirWatch::start(Path::new(&s.library_dir), Duration::from_millis(350), move || {
        let _ = handle.emit("library_changed", ());
    });
    if w.is_none() {
        log_line(&format!("[library] can't watch {}: the list updates when the window is focused", s.library_dir));
    }
    let old = std::mem::replace(&mut *state.watch.lock().unwrap(), w);
    drop(old); // stops the previous watcher; the lock was already released at the end of the line above
}

impl AppState {
    fn update<F: FnOnce(&mut Settings)>(&self, f: F) -> Settings {
        let mut s = (*self.settings.get()).clone();
        f(&mut s);
        self.settings.set(s.clone());
        self.dirty.store(true, Ordering::Relaxed);
        s
    }
}

fn log_line(text: &str) {
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(app_dir().join("crash.log")) {
        let _ = writeln!(f, "{text}");
    }
}

// ------------------------------------------------------------------ views
#[derive(Serialize)]
struct Entry {
    path: String,
    name: String,
    fav: bool,
}

#[derive(Serialize)]
struct SongInfo {
    title: String,
    path: String,
    kind: String,
    bpm: f64,
    duration: f64,
    has_file_pedal: bool,
    tracks: Vec<song::Track>,
    /// [start, end, pitch, track] for the visualizer
    notes: Vec<[f32; 4]>,
}

#[derive(Serialize)]
struct InitInfo {
    settings: Settings,
    version: String,
    devices: Vec<String>,
    hotkeys_failed: Vec<String>,
    settings_path: String,
}

#[derive(Serialize, Clone)]
struct Tick {
    #[serde(flatten)]
    stats: player::Stats,
    roblox: bool,
    active: Vec<i32>,
    pedal: bool,
    live: bool,
    live_nps: usize,
    vel: Option<(i32, i32)>,
    vel_seq: u64,
}

// --------------------------------------------------------------- commands
#[tauri::command]
fn init(state: State<AppState>, app: AppHandle) -> InitInfo {
    let s = state.settings.get();
    s.ensure_dirs();
    let failed = start_hotkeys(&app, &state, &s.hotkeys);
    InitInfo {
        settings: (*s).clone(),
        version: app.package_info().version.to_string(),
        devices: Live::devices(),
        hotkeys_failed: failed,
        settings_path: Settings::path().to_string_lossy().to_string(),
    }
}

#[tauri::command]
fn set_setting(state: State<AppState>, app: AppHandle, key: String, value: Value) -> Result<(), String> {
    let cur = state.settings.get();
    let mut v = serde_json::to_value(&*cur).map_err(|e| e.to_string())?;
    v[&key] = value;
    let new: Settings = serde_json::from_value(v).map_err(|e| e.to_string())?;
    state.settings.set(new.clone());
    state.dirty.store(true, Ordering::Relaxed);
    match key.as_str() {
        "tempo" => state.player.set_tempo(new.tempo),
        "output_mode" => state.player.output_changed(),
        "pedal_mode" | "pedal_sensitivity" => state.player.pedal_changed(),
        "pedal_key" | "pedal_style" | "keys88" => state.player.release_everything(),
        "always_on_top" => {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.set_always_on_top(new.always_on_top);
            }
        }
        "opacity" => win::set_opacity(state.hwnd.load(Ordering::Relaxed), new.opacity),
        "library_dir" => watch_library(&app),
        _ => {}
    }
    Ok(())
}

#[tauri::command]
fn library(state: State<AppState>, tab: String) -> Vec<Entry> {
    let s = state.settings.get();
    s.ensure_dirs();
    let favs: std::collections::HashSet<&String> = s.favorites.iter().collect();
    let mut paths: Vec<PathBuf> = vec![];
    if tab == "fav" {
        paths = s.favorites.iter().map(PathBuf::from).filter(|p| p.is_file()).collect();
    } else {
        let (dir, exts): (PathBuf, &[&str]) = if tab == "txt" { (s.txt_dir(), &["txt"]) } else { (s.midi_dir(), &MIDI_EXT) };
        let mut stack = vec![dir];
        while let Some(d) = stack.pop() {
            if let Ok(rd) = std::fs::read_dir(&d) {
                for e in rd.flatten() {
                    let p = e.path();
                    if p.is_dir() {
                        stack.push(p);
                    } else if p.extension().map_or(false, |x| exts.contains(&x.to_string_lossy().to_lowercase().as_str())) {
                        paths.push(p);
                    }
                }
            }
        }
        paths.sort_by_key(|p| p.file_name().map(|n| n.to_string_lossy().to_lowercase()));
    }
    paths
        .into_iter()
        .map(|p| {
            let path = p.to_string_lossy().to_string();
            Entry { name: song::title_from_path(&path), fav: favs.contains(&path), path }
        })
        .collect()
}

fn load_any(path: &str, txt_bpm: f64) -> Result<Song, String> {
    let ext = Path::new(path).extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default();
    if MIDI_EXT.contains(&ext.as_str()) {
        midi::load_midi(path)
    } else if ext == "txt" {
        txt::load_txt(path, txt_bpm)
    } else {
        Err(format!("unsupported file: .{ext}"))
    }
}

#[tauri::command]
fn load(state: State<AppState>, path: String) -> Result<SongInfo, String> {
    let s = state.settings.get();
    let song = Arc::new(load_any(&path, s.txt_bpm)?);
    let enabled: Vec<bool> = song.tracks.iter().map(|t| !(t.is_drum && s.auto_mute_drums)).collect();
    let mut tracks = song.tracks.clone();
    for (t, e) in tracks.iter_mut().zip(&enabled) {
        t.enabled = *e;
    }
    state.player.load(song.clone(), enabled.clone());
    *state.enabled.lock().unwrap() = enabled;
    *state.song.lock().unwrap() = Some(song.clone());
    Ok(SongInfo {
        title: song.title.clone(),
        path: song.path.clone(),
        kind: song.kind.clone(),
        bpm: song.bpm,
        duration: song.duration(),
        has_file_pedal: song.has_file_pedal(),
        tracks,
        notes: song.notes.iter().map(|n| [n.start as f32, n.end as f32, n.pitch as f32, n.track as f32]).collect(),
    })
}

#[derive(Serialize)]
struct PreviewInfo {
    duration: f64,
    /// [start, sounding end (sustain pedal applied), pitch, velocity]; drums left out
    notes: Vec<[f32; 4]>,
}

/// Notes for the in-app audio preview of a library song. Leaves the loaded song
/// and the player alone, and nothing is ever sent to the game. Runs off the UI
/// thread so a big MIDI file can't freeze the window.
#[tauri::command(async)]
fn preview(state: State<'_, AppState>, path: String) -> Result<PreviewInfo, String> {
    let s = state.settings.get();
    let song = load_any(&path, s.txt_bpm)?;
    let enabled: Vec<bool> = song.tracks.iter().map(|t| !t.is_drum).collect();
    let pedal = pedal::resolve(&song, &s.pedal_mode, s.pedal_sensitivity, &enabled);
    Ok(PreviewInfo { duration: song.duration(), notes: preview_notes(&song, &enabled, pedal) })
}

/// Notes as they would ring with the sustain pedal: a key released while the
/// pedal is down keeps sounding until the pedal comes up (at most 6 s more).
fn preview_notes(song: &Song, enabled: &[bool], mut pedal: Vec<(f64, i32)>) -> Vec<[f32; 4]> {
    pedal.sort_by(|a, b| a.0.total_cmp(&b.0));
    let sounding_end = |end: f64| {
        let i = pedal.partition_point(|e| e.0 <= end);
        if i == 0 || pedal[i - 1].1 < 64 {
            return end;
        }
        pedal[i..].iter().find(|e| e.1 < 64).map_or(end + 6.0, |e| e.0).min(end + 6.0)
    };
    song.notes
        .iter()
        .filter(|n| enabled.get(n.track).copied().unwrap_or(true))
        .map(|n| [n.start as f32, sounding_end(n.end) as f32, n.pitch as f32, n.velocity.clamp(1, 127) as f32])
        .collect()
}

#[cfg(test)]
mod preview_tests {
    use super::*;
    use crate::song::Note;

    #[test]
    fn pedal_extends_and_drums_drop() {
        let mut song = Song::default();
        song.notes = vec![
            Note { start: 0.0, end: 0.5, pitch: 60, velocity: 90, track: 0 },
            Note { start: 2.0, end: 2.5, pitch: 62, velocity: 70, track: 0 },
            Note { start: 2.6, end: 3.5, pitch: 64, velocity: 200, track: 0 },
            Note { start: 0.0, end: 0.1, pitch: 36, velocity: 100, track: 1 },
        ];
        let notes = preview_notes(&song, &[true, false], vec![(0.0, 127), (1.2, 0), (3.0, 127)]);
        assert_eq!(notes.len(), 3); // the drum track is left out
        assert!((notes[0][1] - 1.2).abs() < 1e-6); // held by the pedal until it comes up
        assert!((notes[1][1] - 2.5).abs() < 1e-6); // pedal is up: ends on release
        assert!((notes[2][1] - 9.5).abs() < 1e-6); // pedal never lifts: capped at +6 s
        assert_eq!(notes[2][3], 127.0); // velocity clamped
    }
}

#[tauri::command]
fn transport(state: State<AppState>, action: String, value: Option<f64>) -> player::Stats {
    let p = &state.player;
    match action.as_str() {
        "play" => p.play(),
        "pause" => p.pause(),
        "toggle" => p.toggle(),
        "stop" => p.stop(),
        "seek" => p.seek(value.unwrap_or(0.0)),
        "nudge" => p.nudge(value.unwrap_or(0.0)),
        _ => {}
    }
    p.stats()
}

#[tauri::command]
fn set_tracks(state: State<AppState>, enabled: Vec<bool>) {
    *state.enabled.lock().unwrap() = enabled.clone();
    state.player.set_tracks(enabled);
}

#[tauri::command]
fn toggle_fav(state: State<AppState>, path: String) -> bool {
    let mut added = false;
    state.update(|s| {
        if let Some(i) = s.favorites.iter().position(|p| *p == path) {
            s.favorites.remove(i);
        } else {
            s.favorites.push(path.clone());
            added = true;
        }
    });
    added
}

#[tauri::command]
fn trash(state: State<AppState>, path: String) -> bool {
    let ok = win::send_to_trash(&path);
    if ok {
        state.update(|s| s.favorites.retain(|p| *p != path));
    }
    ok
}

/// Rename a library file in place (keeps its extension); favorites follow the new path.
#[tauri::command]
fn rename_file(state: State<AppState>, path: String, name: String) -> Result<String, String> {
    let new_path = rename_path(&PathBuf::from(&path), &name)?.to_string_lossy().to_string();
    if new_path == path {
        return Ok(path);
    }
    state.update(|s| {
        for f in s.favorites.iter_mut() {
            if *f == path {
                *f = new_path.clone();
            }
        }
    });
    Ok(new_path)
}

/// Rename a song file, keeping its extension. Windows file names ignore case,
/// so "Madk1d" -> "madk1d" points at the very same file: that is allowed (only a
/// *different* file with the target name blocks the rename).
fn rename_path(src: &std::path::Path, name: &str) -> Result<PathBuf, String> {
    let clean: String = name.trim().chars().filter(|c| !"\\/:*?\"<>|\r\n".contains(*c)).collect();
    let clean = clean.trim().trim_end_matches('.').to_string();
    if clean.is_empty() {
        return Err("empty name".into());
    }
    let ext = src.extension().map(|e| format!(".{}", e.to_string_lossy())).unwrap_or_default();
    let dst = src.with_file_name(format!("{clean}{ext}"));
    if dst == src {
        return Ok(dst);
    }
    let same_file = matches!((std::fs::canonicalize(src), std::fs::canonicalize(&dst)), (Ok(a), Ok(b)) if a == b);
    if dst.exists() && !same_file {
        return Err("exists".into());
    }
    std::fs::rename(src, &dst).map_err(|e| e.to_string())?;
    Ok(dst)
}

#[cfg(test)]
mod rename_tests {
    use super::rename_path;

    #[test]
    fn case_only_rename_and_real_clash() {
        let dir = std::env::temp_dir().join(format!("nocturne-rename-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let src = dir.join("Madk1d - Martin rose.mid");
        std::fs::write(&src, b"x").unwrap();
        std::fs::write(dir.join("Other.mid"), b"y").unwrap();

        // only the letter case changes: same file, must work
        let dst = rename_path(&src, "madk1d - Martin rose").unwrap();
        let names: Vec<String> = std::fs::read_dir(&dir).unwrap().map(|e| e.unwrap().file_name().to_string_lossy().into_owned()).collect();
        assert!(names.contains(&"madk1d - Martin rose.mid".to_string()), "{names:?}");
        assert!(!names.contains(&"Madk1d - Martin rose.mid".to_string()), "{names:?}");

        // a different file with that name (any case) still blocks it
        assert_eq!(rename_path(&dst, "other").unwrap_err(), "exists");
        assert!(dst.exists());
        let _ = std::fs::remove_dir_all(&dir);
    }
}

#[tauri::command]
fn sheet_stats(text: String, bpm: f64) -> (usize, f64) {
    let s = txt::parse_sheet(&text, bpm, "x");
    (s.notes.len(), s.duration())
}

#[tauri::command]
fn save_sheet(state: State<AppState>, name: String, bpm: f64, text: String) -> Result<String, String> {
    let s = state.settings.get();
    s.ensure_dirs();
    let clean: String = name.trim().chars().filter(|c| !"\\/:*?\"<>|\r\n".contains(*c)).collect();
    let base = if clean.is_empty() { "Sheet".to_string() } else { clean };
    let mut path = s.txt_dir().join(format!("{base}.txt"));
    let mut n = 2;
    while path.exists() {
        path = s.txt_dir().join(format!("{base} ({n}).txt"));
        n += 1;
    }
    let body = if text.to_uppercase().contains("#META") { text } else { format!("#META {{\"bpm\": {bpm}}}\n{text}") };
    std::fs::write(&path, body).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
fn open_folder(state: State<AppState>, kind: String) {
    let s = state.settings.get();
    let dir = if kind == "txt" { s.txt_dir() } else { s.midi_dir() };
    let _ = std::fs::create_dir_all(&dir);
    let _ = std::process::Command::new("explorer").arg(dir).spawn();
}

/// Open a GitHub page (author profile, repository, releases) in the default browser.
/// Only github.com links are allowed, so the page can't be made to launch anything else.
#[tauri::command]
fn open_url(url: String) {
    let safe = url.starts_with("https://github.com/") && url.chars().all(|c| c.is_ascii_graphic() && c != '"');
    if safe {
        let _ = std::process::Command::new("explorer").arg(&url).spawn();
    }
}

#[tauri::command]
fn reveal(path: String) {
    let _ = std::process::Command::new("explorer").arg(format!("/select,{}", path)).spawn();
}

#[tauri::command]
fn import_files(state: State<AppState>, paths: Vec<String>) -> Option<String> {
    let s = state.settings.get();
    s.ensure_dirs();
    let mut first = None;
    for p in paths {
        let src = PathBuf::from(&p);
        let ext = src.extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default();
        let dir = if MIDI_EXT.contains(&ext.as_str()) {
            s.midi_dir()
        } else if ext == "txt" {
            s.txt_dir()
        } else {
            continue;
        };
        let dst = dir.join(src.file_name().unwrap_or_default());
        let target = if dst != src && std::fs::copy(&src, &dst).is_ok() { dst } else { src };
        first.get_or_insert(target.to_string_lossy().to_string());
    }
    first
}

#[tauri::command]
fn midi_devices() -> Vec<String> {
    Live::devices()
}

#[tauri::command]
fn live_set(state: State<AppState>, enabled: bool, device: String) -> bool {
    let mut live = state.live.lock().unwrap();
    let ok = if enabled { live.start(&device) } else {
        live.stop();
        true
    };
    state.update(|s| {
        s.live_enabled = enabled && ok;
        if enabled && ok {
            s.live_device = device.clone();
        }
    });
    ok
}

fn start_hotkeys(app: &AppHandle, state: &AppState, binds: &BTreeMap<String, String>) -> Vec<String> {
    let app2 = app.clone();
    let (player, song) = (state.player.clone(), state.song.clone());
    state.hotkeys.lock().unwrap().start(binds, move |action| {
        let has_song = song.lock().map(|s| s.is_some()).unwrap_or(false);
        match action.as_str() {
            // Handled natively so they work instantly even while the UI is in the background.
            "play" if has_song => player.toggle(),
            "stop" => player.stop(),
            "back" => player.nudge(-10.0),
            "forward" => player.nudge(10.0),
            _ => {}
        }
        let _ = app2.emit("hotkey", action);
    })
}

#[tauri::command]
fn hotkeys_set(state: State<AppState>, app: AppHandle, bindings: BTreeMap<String, String>) -> Vec<String> {
    state.update(|s| s.hotkeys = bindings.clone());
    start_hotkeys(&app, &state, &bindings)
}

#[tauri::command]
fn hotkeys_pause(state: State<AppState>, app: AppHandle, paused: bool) {
    if paused {
        state.hotkeys.lock().unwrap().stop();
    } else {
        let binds = state.settings.get().hotkeys.clone();
        start_hotkeys(&app, &state, &binds);
    }
}

#[tauri::command]
async fn pick_folder(app: AppHandle) -> Option<String> {
    use tauri_plugin_dialog::DialogExt;
    app.dialog().file().blocking_pick_folder().map(|p| p.to_string())
}

/// Hovering a text field: lift "don't take focus" in advance so the click itself
/// activates the window (Windows always honours a real click, while focus taken
/// by code can be refused). Leaving the field without clicking hands control back
/// to the status loop, which restores "don't take focus".
#[tauri::command]
fn typing_arm(state: State<AppState>, on: bool) {
    let hwnd = state.hwnd.load(Ordering::Relaxed);
    if on {
        state.typing.store(true, Ordering::Relaxed);
        state.no_activate.store(false, Ordering::Relaxed);
        win::set_no_activate(hwnd, false);
    } else if !win::is_foreground(hwnd) {
        state.typing.store(false, Ordering::Relaxed);
    }
}

/// Called when you click a text field (or one opens for you): make sure the
/// keyboard types into Nocturne instead of Roblox. Checks the real foreground
/// window (the page's own idea of focus can't be trusted in "don't take focus"
/// mode) and only then fights the foreground lock. It switches back by itself
/// when you click into the game. Sync command = runs on the window's thread.
#[tauri::command]
fn focus_for_typing(state: State<AppState>, app: AppHandle) -> bool {
    let hwnd = state.hwnd.load(Ordering::Relaxed);
    state.typing.store(true, Ordering::Relaxed);
    state.no_activate.store(false, Ordering::Relaxed);
    win::set_no_activate(hwnd, false);
    state.send_ok.store(false, Ordering::Relaxed); // notes must never type into our own fields
    if win::is_foreground(hwnd) {
        return true;
    }
    match win::bring_to_front(hwnd) {
        0 => {
            log_line("[focus] Windows refused to hand the keyboard to Nocturne");
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.set_focus();
            }
        }
        step => log_line(&format!("[focus] keyboard handed to Nocturne (step {step})")),
    }
    win::is_foreground(hwnd)
}

/// Keep Nocturne tied to the game window: minimize and restore together with it,
/// and stay "always on top" only while the game (or Nocturne) is in front, so it
/// doesn't hang over your browser when you switch away from Roblox.
fn follow_game(s: &Settings, own: win::HWND, fg: win::Fg, game: &mut win::HWND, game_min: &mut bool, auto_min: &mut bool) {
    if fg.roblox {
        *game = fg.hwnd;
    }
    if *game != 0 && !win::is_window(*game) {
        (*game, *game_min, *auto_min) = (0, false, false); // the game was closed
    }
    let follow = s.follow_roblox && *game != 0;
    if follow {
        let min = win::is_minimized(*game);
        if min != *game_min {
            *game_min = min;
            if min && !win::is_minimized(own) {
                win::minimize_quiet(own);
                *auto_min = true;
            } else if !min && *auto_min {
                if win::is_minimized(own) {
                    win::restore_quiet(own);
                }
                *auto_min = false;
            }
        }
    }
    if fg.hwnd == 0 {
        return; // Windows is mid-switch: decide on the next tick
    }
    let other = !fg.own && !fg.roblox;
    let top = s.always_on_top && !(follow && s.game_only && other);
    win::sync_topmost(own, top, if other { fg.hwnd } else { 0 });
}

#[tauri::command]
fn window_compact(app: AppHandle, compact: bool, height: f64) {
    if let Some(w) = app.get_webview_window("main") {
        let size = if compact { tauri::LogicalSize::new(820.0, height) } else { tauri::LogicalSize::new(1180.0, 780.0) };
        let _ = w.set_size(size);
    }
}

// --------------------------------------------------------------- runtime
fn status_loop(app: AppHandle) {
    let mut i: u64 = 0;
    let mut last_save = player::pc();
    // The Roblox window we follow, whether it was minimized, and whether we minimized ourselves with it.
    let (mut game, mut game_min, mut auto_min): (win::HWND, bool, bool) = (0, false, false);
    loop {
        std::thread::sleep(Duration::from_millis(33));
        i += 1;
        let state = app.state::<AppState>();
        let s = state.settings.get();
        if i % 2 == 0 {
            let own = state.hwnd.load(Ordering::Relaxed);
            let fg = win::foreground(own);
            state.roblox.store(fg.roblox, Ordering::Relaxed);
            // Notes may go out only to Roblox (or anywhere when game_only is off),
            // and never into Nocturne itself, where they would type into our fields.
            state.send_ok.store(!fg.own && (fg.roblox || !s.game_only), Ordering::Relaxed);
            follow_game(&s, own, fg, &mut game, &mut game_min, &mut auto_min);
        }
        let stats = state.player.stats();
        let (active, pedal, vel, vel_seq) = match state.router.lock() {
            Ok(r) => (r.active_pitches(), r.pedal_down, r.last_velocity, r.velocity_seq),
            Err(_) => (vec![], false, None, 0),
        };
        let (live_on, live_nps) = match state.live.try_lock() {
            Ok(l) => (l.is_running(), l.nps.load(Ordering::Relaxed)),
            Err(_) => (s.live_enabled, 0),
        };
        let roblox = state.roblox.load(Ordering::Relaxed);
        // Only refuse focus while Roblox is really in front, and never while you
        // are typing in Nocturne (clicking a text field hands us the focus).
        let want = s.keep_game_focus && roblox && (stats.playing || live_on) && !state.typing.load(Ordering::Relaxed);
        if want != state.no_activate.load(Ordering::Relaxed) {
            state.no_activate.store(want, Ordering::Relaxed);
            win::set_no_activate(state.hwnd.load(Ordering::Relaxed), want);
        }
        let _ = app.emit("tick", Tick { stats, roblox, active, pedal, live: live_on, live_nps, vel, vel_seq });
        if state.dirty.load(Ordering::Relaxed) && player::pc() - last_save > 0.6 {
            state.dirty.store(false, Ordering::Relaxed);
            s.save();
            last_save = player::pc();
        }
    }
}

pub fn run() {
    std::panic::set_hook(Box::new(|info| {
        log_line(&format!("[panic] {info}\n{}", std::backtrace::Backtrace::force_capture()));
    }));
    log_line(&format!("=== Nocturne {} start ===", env!("CARGO_PKG_VERSION")));
    win::high_res_timer(true);

    let settings = Arc::new(SettingsCell::new(Settings::load()));
    let router = Arc::new(Mutex::new(Router::new(Box::new(WinSink))));
    router.lock().unwrap().sync_mode(&settings.get());
    let roblox = Arc::new(AtomicBool::new(false));
    let send_ok = Arc::new(AtomicBool::new(false));
    let player = Player::new(router.clone(), settings.clone(), send_ok.clone());
    let live = Live::new(router.clone(), settings.clone(), send_ok.clone());

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState {
            settings,
            router,
            player,
            live: Mutex::new(live),
            hotkeys: Mutex::new(Hotkeys::new()),
            roblox,
            send_ok,
            typing: AtomicBool::new(false),
            no_activate: AtomicBool::new(false),
            song: Arc::new(Mutex::new(None)),
            enabled: Mutex::new(vec![]),
            dirty: AtomicBool::new(false),
            hwnd: AtomicIsize::new(0),
            watch: Mutex::new(None),
        })
        .setup(|app| {
            let handle = app.handle().clone();
            let state = app.state::<AppState>();
            let s = state.settings.get();
            if let Some(w) = app.get_webview_window("main") {
                if let Ok(h) = w.hwnd() {
                    state.hwnd.store(h.0 as isize, Ordering::Relaxed);
                }
                let _ = w.set_always_on_top(s.always_on_top);
                win::set_opacity(state.hwnd.load(Ordering::Relaxed), s.opacity);
            }
            let fin = handle.clone();
            state.player.set_on_finished(Box::new(move || {
                let _ = fin.emit("finished", ());
            }));
            if s.live_enabled && !s.live_device.is_empty() {
                state.live.lock().unwrap().start(&s.live_device);
            }
            watch_library(app.handle());
            std::thread::Builder::new().name("status".into()).spawn(move || status_loop(handle))?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Focused(focused) = event {
                let state = window.state::<AppState>();
                if *focused {
                    // Keys now land in Nocturne: stop notes at once, not on the next status tick.
                    state.send_ok.store(false, Ordering::Relaxed);
                } else {
                    // You went back to the game: "don't take focus" may apply again.
                    state.typing.store(false, Ordering::Relaxed);
                }
            }
            if let tauri::WindowEvent::Destroyed = event {
                let state = window.state::<AppState>();
                state.hotkeys.lock().unwrap().stop();
                state.live.lock().unwrap().stop();
                state.player.shutdown();
                let s = state.settings.get();
                if let Ok(mut r) = state.router.lock() {
                    r.shutdown(&s);
                }
                s.save();
                win::high_res_timer(false);
            }
        })
        .invoke_handler(tauri::generate_handler![
            init,
            set_setting,
            library,
            load,
            transport,
            set_tracks,
            toggle_fav,
            trash,
            rename_file,
            sheet_stats,
            save_sheet,
            open_folder,
            reveal,
            import_files,
            midi_devices,
            live_set,
            hotkeys_set,
            hotkeys_pause,
            pick_folder,
            window_compact,
            focus_for_typing,
            typing_arm,
            preview,
            open_url
        ])
        .run(tauri::generate_context!())
        .expect("error while running Nocturne");
}
