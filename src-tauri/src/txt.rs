//! Virtual Piano letter sheets (.txt).
//!
//! `t y u` one step apart, `tyu` fast (half step), `[tuo]` chord,
//! `[t u o]` fast arpeggio, `|` or `-` rest, extra spaces / empty lines rest.
//! Optional first line: `#META {"bpm": 100, "subdiv": 2}`; other `#` lines are comments.

use crate::keymap::char_to_note;
use crate::song::{title_from_path, Note, Song, Track};

const FAST_RATIO: f64 = 0.5;
const ARP_GAP: f64 = 0.18;

enum Elem {
    Chord(Vec<i32>),
    Arp(Vec<i32>),
    Rest,
}

fn read_meta(text: &str) -> (Option<f64>, Option<i64>) {
    for line in text.lines() {
        let s = line.trim();
        // .get() instead of slicing: a line can start with multi-byte text (e.g. Cyrillic).
        if s.get(..5).map_or(false, |p| p.eq_ignore_ascii_case("#META")) {
            if let Ok(v) = serde_json::from_str::<serde_json::Value>(s[5..].trim()) {
                return (v.get("bpm").and_then(|b| b.as_f64()), v.get("subdiv").and_then(|d| d.as_i64()));
            }
            return (None, None);
        }
    }
    (None, None)
}

/// Words and whitespace runs; `[...]` groups stay whole.
fn tokenize(line: &str) -> Vec<String> {
    let chars: Vec<char> = line.chars().collect();
    let (mut out, mut word, mut space) = (vec![], String::new(), String::new());
    let mut i = 0;
    while i < chars.len() {
        let c = chars[i];
        if c == '[' {
            if !space.is_empty() {
                out.push(std::mem::take(&mut space));
            }
            let j = chars[i..].iter().position(|&x| x == ']').map(|p| i + p).unwrap_or(chars.len() - 1);
            word.extend(&chars[i..=j]);
            i = j + 1;
            continue;
        }
        if c.is_whitespace() {
            if !word.is_empty() {
                out.push(std::mem::take(&mut word));
            }
            space.push(c);
        } else {
            if !space.is_empty() {
                out.push(std::mem::take(&mut space));
            }
            word.push(c);
        }
        i += 1;
    }
    if !word.is_empty() {
        out.push(word);
    }
    out
}

fn parse_word(word: &str) -> Vec<Elem> {
    let chars: Vec<char> = word.chars().collect();
    let mut out = vec![];
    let mut i = 0;
    while i < chars.len() {
        let c = chars[i];
        if c == '[' {
            let j = chars[i..].iter().position(|&x| x == ']').map(|p| i + p).unwrap_or(chars.len());
            let inner: String = chars[i + 1..j.min(chars.len())].iter().collect();
            let pitches: Vec<i32> = inner.chars().filter_map(char_to_note).collect();
            if !pitches.is_empty() {
                out.push(if inner.trim().contains(' ') { Elem::Arp(pitches) } else { Elem::Chord(pitches) });
            }
            i = j + 1;
            continue;
        }
        if c == '|' || c == '-' {
            out.push(Elem::Rest);
        } else if let Some(p) = char_to_note(c) {
            out.push(Elem::Chord(vec![p]));
        }
        i += 1;
    }
    out
}

pub fn parse_sheet(text: &str, bpm: f64, title: &str) -> Song {
    let (mbpm, msub) = read_meta(text);
    let bpm = mbpm.unwrap_or(bpm).max(1.0);
    let subdiv = msub.unwrap_or(2).max(1) as f64;
    let step = 60.0 / bpm / subdiv;
    let mut t = 0.0;
    let mut onsets: Vec<(f64, i32)> = vec![];

    for raw in text.lines() {
        let line = raw.trim();
        if line.starts_with('#') {
            continue;
        }
        if line.is_empty() {
            t += step;
            continue;
        }
        for tok in tokenize(line) {
            if tok.chars().all(char::is_whitespace) {
                t += (tok.chars().count() as f64 - 1.0) * step;
                continue;
            }
            let elems = parse_word(&tok);
            let n = elems.len();
            for (k, e) in elems.into_iter().enumerate() {
                let adv = if k == n - 1 { step } else { step * FAST_RATIO };
                match e {
                    Elem::Chord(ps) => onsets.extend(ps.into_iter().map(|p| (t, p))),
                    Elem::Arp(ps) => onsets.extend(ps.into_iter().enumerate().map(|(j, p)| (t + j as f64 * ARP_GAP * step, p))),
                    Elem::Rest => {}
                }
                t += adv;
            }
        }
        t += step;
    }

    let mut song = Song { title: title.into(), kind: "txt".into(), bpm, ..Default::default() };
    song.tracks.push(Track {
        name: "Sheet".into(),
        instrument: "Piano".into(),
        channel: 0,
        is_drum: false,
        is_piano: true,
        note_count: 0,
        enabled: true,
    });
    let mut times: Vec<f64> = onsets.iter().map(|o| o.0).collect();
    times.sort_by(f64::total_cmp);
    times.dedup_by(|a, b| (*a - *b).abs() < 1e-9);
    for (start, pitch) in onsets {
        let i = times.partition_point(|&x| x <= start + 1e-6);
        let next = times.get(i).copied().unwrap_or(start + 2.0 * step);
        let dur = (next - start).max(0.06).min(4.0 * step);
        song.notes.push(Note { start, end: start + dur, pitch, velocity: 80, track: 0 });
    }
    song.finalize()
}

pub fn load_txt(path: &str, bpm: f64) -> Result<Song, String> {
    let bytes = std::fs::read(path).map_err(|e| e.to_string())?;
    let text = String::from_utf8_lossy(&bytes);
    let mut song = parse_sheet(&text, bpm, &title_from_path(path));
    song.path = path.into();
    if song.notes.is_empty() {
        return Err("no notes found".into());
    }
    Ok(song)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn timing_and_groups() {
        let s = parse_sheet("t y u", 120.0, "x");
        let st: Vec<f64> = s.notes.iter().map(|n| (n.start * 1000.0).round() / 1000.0).collect();
        assert_eq!(st, vec![0.0, 0.25, 0.5]);
        let s = parse_sheet("[tu] | ty [t u]", 120.0, "x");
        let v: Vec<(f64, i32)> = s.notes.iter().map(|n| ((n.start * 10000.0).round() / 10000.0, n.pitch)).collect();
        assert!(v.contains(&(0.0, 60)) && v.contains(&(0.0, 64)));
        assert!(v.contains(&(0.5, 60)));
        assert!(v.contains(&(0.625, 62)));
        assert!(tokenize("t [u o] y") == vec!["t", " ", "[u o]", " ", "y"]);
    }

    #[test]
    fn meta_and_garbage() {
        let s = parse_sheet("#META {\"bpm\": 60, \"subdiv\": 1}\nt y", 120.0, "x");
        assert!((s.notes[1].start - 1.0).abs() < 1e-9);
        for g in ["", "[", "]]]", "[abc", "|||", "#META {bad", "ёжик 🎹 [тест]"] {
            parse_sheet(g, 120.0, "x");
        }
    }

    #[test]
    fn real_sheet() {
        let s = parse_sheet("[oh] d a h d a h d\n[yroh]|h|h|h f\n[yqE]||i|i|s||P p\n", 116.0, "x");
        assert!(s.notes.len() > 20);
        assert!(s.notes.iter().all(|n| n.end > n.start && (36..=96).contains(&n.pitch)));
    }
}
