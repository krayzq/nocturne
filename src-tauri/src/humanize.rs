//! Human feel: one 0..100 knob plus fine multipliers (0..2) for timing, chord
//! roll, tempo breathing and dynamics. Notes are never skipped.

use rand::rngs::StdRng;
use rand::{Rng, SeedableRng};

pub const MAX_EARLY: f64 = 0.03;

#[derive(Clone, Copy)]
pub struct Params {
    pub amount: f64,
    pub timing: f64,
    pub roll: f64,
    pub drift: f64,
    pub velocity: f64,
}

pub struct Humanizer {
    rng: StdRng,
    drift: f64,
}

impl Humanizer {
    pub fn new() -> Self {
        Self { rng: StdRng::from_entropy(), drift: 0.0 }
    }

    pub fn reset(&mut self) {
        self.drift = 0.0;
    }

    fn gauss(&mut self, sigma: f64) -> f64 {
        if sigma <= 0.0 {
            return 0.0;
        }
        // Box-Muller
        let u1: f64 = self.rng.gen_range(f64::EPSILON..1.0);
        let u2: f64 = self.rng.gen();
        sigma * (-2.0 * u1.ln()).sqrt() * (2.0 * std::f64::consts::PI * u2).cos()
    }

    /// Offsets (seconds, may be slightly negative) for the notes of one chord, low -> high.
    pub fn chord_offsets(&mut self, n: usize, p: Params) -> Vec<f64> {
        let a = p.amount.clamp(0.0, 100.0) / 100.0;
        if a <= 0.0 || n == 0 {
            return vec![0.0; n];
        }
        let sigma = 0.012 * a * p.timing;
        let base = self.gauss(sigma).clamp(-2.5 * sigma, 2.5 * sigma);
        self.drift = (self.drift * 0.92 + self.gauss(0.004 * a * p.drift)).clamp(-0.035, 0.035);
        let roll = 0.009 * a * p.roll * self.rng.gen_range(0.4..1.0);
        (0..n)
            .map(|i| {
                let jitter = self.gauss(0.002 * a * p.timing);
                (base + self.drift + i as f64 * roll + jitter).max(-MAX_EARLY)
            })
            .collect()
    }

    pub fn velocity(&mut self, vel: i32, p: Params) -> i32 {
        let a = p.amount.clamp(0.0, 100.0) / 100.0;
        if a <= 0.0 {
            return vel;
        }
        let v = vel as f64 * (1.0 + self.gauss(0.09 * a * p.velocity));
        (v.round() as i32).clamp(1, 127)
    }
}
