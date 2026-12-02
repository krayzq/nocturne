//! Smart sustain pedal: change on harmony / bass changes, lift before rests,
//! legato re-press just after the new notes. `sensitivity` 0..1: higher = drier.

use crate::song::{Note, Song};

const GROUP_WINDOW: f64 = 0.035;
const REPRESS_DELAY: f64 = 0.06;

pub fn generate(notes: &[&Note], bpm: f64, sensitivity: f64) -> Vec<(f64, i32)> {
    if notes.is_empty() {
        return vec![];
    }
    let sens = sensitivity.clamp(0.0, 1.0);
    let beat = 60.0 / bpm.max(30.0);
    let max_seg = beat * (6.0 - 4.0 * sens);
    let rest_gap = (beat * (0.9 - 0.5 * sens)).max(0.25);
    let overlap_needed = 0.35 + 0.4 * sens;

    let mut sorted: Vec<&Note> = notes.to_vec();
    sorted.sort_by(|a, b| a.start.total_cmp(&b.start));
    let mut groups: Vec<Vec<&Note>> = vec![];
    for n in sorted {
        match groups.last_mut() {
            Some(g) if n.start - g[0].start <= GROUP_WINDOW => g.push(n),
            _ => groups.push(vec![n]),
        }
    }

    let mut ev = vec![];
    let (mut down, mut seg_start, mut last_end) = (false, 0.0, 0.0);
    let mut cur_pcs: u16 = 0;
    let mut cur_bass: Option<i32> = None;
    for gi in 0..groups.len() {
        let g = &groups[gi];
        let t = g[0].start;
        let low = g.iter().map(|n| n.pitch).min().unwrap();
        let pcs: u16 = g.iter().fold(0, |m, n| m | (1 << (n.pitch.rem_euclid(12))));
        let bass = if low < 60 { Some(low) } else { None };

        if down && t - last_end > rest_gap {
            ev.push((last_end + 0.02, 0));
            down = false;
        }
        let mut change = !down;
        if down {
            let n_pcs = pcs.count_ones() as f64;
            if let (Some(b), Some(cb)) = (bass, cur_bass) {
                if b.rem_euclid(12) != cb.rem_euclid(12) {
                    change = true;
                }
            }
            if !change && n_pcs >= 2.0 && (pcs & cur_pcs).count_ones() as f64 / n_pcs < overlap_needed {
                change = true;
            }
            if !change && t - seg_start > max_seg {
                change = true;
            }
        }
        if change {
            let next = groups.get(gi + 1).map(|g| g[0].start).unwrap_or(t + 1.0);
            if down {
                ev.push((t, 0));
            }
            ev.push(((t + REPRESS_DELAY).min((next - 0.01).max(t + 0.01)), 127));
            down = true;
            seg_start = t;
            cur_pcs = pcs;
            if bass.is_some() {
                cur_bass = bass;
            }
        } else {
            cur_pcs |= pcs;
            if bass.is_some() {
                cur_bass = bass;
            }
        }
        last_end = g.iter().map(|n| n.end).fold(last_end, f64::max);
    }
    if down {
        ev.push((last_end + 0.05, 0));
    }
    ev
}

pub fn resolve(song: &Song, mode: &str, sensitivity: f64, enabled: &[bool]) -> Vec<(f64, i32)> {
    if mode == "off" || song.notes.is_empty() {
        return vec![];
    }
    if mode == "always" {
        return vec![(0.0, 127), (song.duration() + 0.05, 0)];
    }
    if mode == "file" || (mode == "adaptive" && song.has_file_pedal()) {
        return song.pedal.clone();
    }
    let notes: Vec<&Note> = song.notes.iter().filter(|n| enabled.get(n.track).copied().unwrap_or(true)).collect();
    generate(&notes, song.bpm, sensitivity)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn chord(t: f64, ps: &[i32]) -> Vec<Note> {
        ps.iter().map(|&p| Note { start: t, end: t + 0.5, pitch: p, velocity: 80, track: 0 }).collect()
    }

    #[test]
    fn harmony_change_and_rest() {
        let mut v = chord(0.0, &[48, 60, 64, 67]);
        v.extend(chord(0.5, &[48, 64, 67]));
        v.extend(chord(1.0, &[43, 59, 62, 67]));
        let refs: Vec<&Note> = v.iter().collect();
        let ev = generate(&refs, 120.0, 0.5);
        let downs: Vec<f64> = ev.iter().filter(|e| e.1 >= 64).map(|e| e.0).collect();
        assert_eq!(downs.len(), 2);
        assert!(downs[1] > 1.0);
        assert_eq!(ev.last().unwrap().1, 0);

        let mut v = chord(0.0, &[48, 60]);
        v.extend(chord(3.0, &[48, 60]));
        let refs: Vec<&Note> = v.iter().collect();
        let ev = generate(&refs, 120.0, 0.5);
        assert!(ev.iter().any(|e| e.1 == 0 && e.0 > 0.4 && e.0 < 1.0));
    }
}
