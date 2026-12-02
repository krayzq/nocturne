//! Network safe mode: keep the note stream inside a budget, keeping melody
//! (top) and bass (bottom) first and thinning inner voices.

use std::collections::VecDeque;

pub fn thin_chord(pitches: &[i32], max_notes: usize) -> Vec<i32> {
    let mut uniq: Vec<i32> = pitches.to_vec();
    uniq.sort_unstable();
    uniq.dedup();
    if max_notes == 0 || uniq.len() <= max_notes {
        return uniq;
    }
    if max_notes == 1 {
        return vec![*uniq.last().unwrap()];
    }
    let mut keep = vec![uniq[0], *uniq.last().unwrap()];
    for &p in uniq[1..uniq.len() - 1].iter().rev() {
        if keep.len() >= max_notes {
            break;
        }
        keep.push(p);
    }
    keep.sort_unstable();
    keep
}

#[derive(Default)]
pub struct RateLimiter {
    times: VecDeque<f64>,
}

impl RateLimiter {
    pub fn reset(&mut self) {
        self.times.clear();
    }

    pub fn budget(&mut self, now: f64, max_nps: usize) -> usize {
        while matches!(self.times.front(), Some(&t) if now - t > 1.0) {
            self.times.pop_front();
        }
        max_nps.saturating_sub(self.times.len())
    }

    pub fn take(&mut self, now: f64, n: usize) {
        self.times.extend(std::iter::repeat(now).take(n));
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn keeps_melody_and_bass() {
        assert_eq!(super::thin_chord(&[48, 52, 55, 60, 64, 67, 72], 3), vec![48, 67, 72]);
        assert_eq!(super::thin_chord(&[60, 64], 5), vec![60, 64]);
    }
}
