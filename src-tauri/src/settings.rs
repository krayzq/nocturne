//! Settings in %APPDATA%\Nocturne\settings.json (same file as the Python build,
//! so colors, hotkeys and curves carry over).

use std::collections::BTreeMap;
use std::path::PathBuf;

use serde::{Deserialize, Serialize};

pub fn app_dir() -> PathBuf {
    let base = std::env::var_os("APPDATA").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("."));
    let p = base.join("Nocturne");
    let _ = std::fs::create_dir_all(&p);
    p
}

fn default_library() -> String {
    let home = std::env::var_os("USERPROFILE").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("."));
    let docs = home.join("Documents");
    (if docs.is_dir() { docs } else { home }).join("Nocturne").to_string_lossy().to_string()
}

fn default_hotkeys() -> BTreeMap<String, String> {
    [("play", "F1"), ("back", "F2"), ("forward", "F3"), ("stop", "F4"), ("next", "F5")]
        .iter()
        .map(|(a, b)| (a.to_string(), b.to_string()))
        .collect()
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub settings_version: i32,
    pub language: String,
    // output
    pub output_mode: String,
    pub keys88: bool,
    pub fold_out_of_range: bool,
    pub transpose: i32,
    pub tempo: f64,
    pub batch_ms: f64,
    pub retrigger_ms: f64,
    pub min_hold_ms: f64,
    pub game_only: bool,
    pub velocity_curve: String,
    pub fixed_velocity: i32,
    pub custom_curve: Vec<(f64, f64)>,
    // pedal
    pub pedal_mode: String,
    pub pedal_sensitivity: f64,
    pub pedal_key: String,
    pub pedal_style: String,
    // humanize
    pub humanize: f64,
    pub hum_timing: f64,
    pub hum_roll: f64,
    pub hum_drift: f64,
    pub hum_velocity: f64,
    // network
    pub net_safe: bool,
    pub net_max_chord: usize,
    pub net_max_nps: usize,
    // tracks
    pub auto_mute_drums: bool,
    // library / queue
    pub library_dir: String,
    pub autoplay_next: bool,
    pub loop_mode: String,
    pub shuffle: bool,
    pub favorites: Vec<String>,
    pub txt_bpm: f64,
    /// Loudness of the in-app song preview, 0..100.
    pub preview_volume: f64,
    /// Preview voice: "grand" (modelled grand piano) or "epiano".
    pub preview_sound: String,
    // window & design
    pub always_on_top: bool,
    pub keep_game_focus: bool,
    /// Minimize and restore together with Roblox; stay on top only over the game.
    pub follow_roblox: bool,
    pub opacity: f64,
    pub compact: bool,
    pub show_key_labels: bool,
    pub accent: String,
    pub theme_name: String,
    pub radius: f64,
    pub font_scale: f64,
    pub animations: bool,
    pub view_mode: String,
    pub vis_style: String,
    pub vis_window: f64,
    pub vis_glow: bool,
    pub vis_colors: String,
    // live
    pub live_device: String,
    pub live_enabled: bool,
    pub live_channel: i32,
    pub live_pedal: bool,
    pub live_transpose: i32,
    pub hotkeys: BTreeMap<String, String>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            settings_version: 3,
            language: "ru".into(),
            output_mode: "keys".into(),
            keys88: false,
            fold_out_of_range: true,
            transpose: 0,
            tempo: 1.0,
            batch_ms: 2.0,
            retrigger_ms: 25.0,
            min_hold_ms: 30.0,
            game_only: true,
            velocity_curve: "linear".into(),
            fixed_velocity: 90,
            custom_curve: vec![(0.0, 0.0), (40.0, 48.0), (80.0, 92.0), (127.0, 127.0)],
            pedal_mode: "adaptive".into(),
            pedal_sensitivity: 0.5,
            pedal_key: "space".into(),
            pedal_style: "hold".into(),
            humanize: 25.0,
            hum_timing: 1.0,
            hum_roll: 1.0,
            hum_drift: 1.0,
            hum_velocity: 1.0,
            net_safe: false,
            net_max_chord: 5,
            net_max_nps: 24,
            auto_mute_drums: true,
            library_dir: default_library(),
            autoplay_next: true,
            loop_mode: "off".into(),
            shuffle: false,
            favorites: vec![],
            txt_bpm: 120.0,
            preview_volume: 70.0,
            preview_sound: "grand".into(),
            always_on_top: true,
            keep_game_focus: true,
            follow_roblox: true,
            opacity: 1.0,
            compact: false,
            show_key_labels: true,
            accent: "#8B7CF6".into(),
            theme_name: "midnight".into(),
            radius: 12.0,
            font_scale: 100.0,
            animations: true,
            view_mode: "settings".into(),
            vis_style: "fall".into(),
            vis_window: 3.0,
            vis_glow: true,
            vis_colors: "tracks".into(),
            live_device: String::new(),
            live_enabled: false,
            live_channel: -1,
            live_pedal: true,
            live_transpose: 0,
            hotkeys: default_hotkeys(),
        }
    }
}

impl Settings {
    pub fn path() -> PathBuf {
        app_dir().join("settings.json")
    }

    pub fn load() -> Self {
        let mut s: Settings = std::fs::read_to_string(Self::path())
            .ok()
            .and_then(|t| serde_json::from_str(&t).ok())
            .unwrap_or_default();
        if s.settings_version < 2 && (s.retrigger_ms - 14.0).abs() < 0.5 {
            s.retrigger_ms = 25.0;
        }
        s.settings_version = 3;
        for (k, v) in default_hotkeys() {
            s.hotkeys.entry(k).or_insert(v);
        }
        s
    }

    pub fn save(&self) {
        let path = Self::path();
        let tmp = path.with_extension("json.tmp");
        if let Ok(text) = serde_json::to_string_pretty(self) {
            if std::fs::write(&tmp, text).is_ok() {
                let _ = std::fs::rename(&tmp, &path);
            }
        }
    }

    pub fn midi_dir(&self) -> PathBuf {
        PathBuf::from(&self.library_dir).join("midi")
    }

    pub fn txt_dir(&self) -> PathBuf {
        PathBuf::from(&self.library_dir).join("sheets")
    }

    pub fn ensure_dirs(&self) {
        let _ = std::fs::create_dir_all(self.midi_dir());
        let _ = std::fs::create_dir_all(self.txt_dir());
    }
}
