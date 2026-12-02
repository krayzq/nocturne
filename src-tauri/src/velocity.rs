//! Velocity curves: presets plus a monotone cubic (Fritsch-Carlson) user curve.

fn gamma(g: f64) -> Vec<(f64, f64)> {
    let xs: [f64; 9] = [0.0, 16.0, 32.0, 48.0, 64.0, 80.0, 96.0, 112.0, 127.0];
    xs.iter().map(|&x| (x, 127.0 * (x / 127.0).powf(g))).collect()
}

pub fn preset(name: &str) -> Vec<(f64, f64)> {
    match name {
        "soft" => gamma(0.7),
        "hard" => gamma(1.4),
        _ => vec![(0.0, 0.0), (127.0, 127.0)],
    }
}

pub fn clean(points: &[(f64, f64)]) -> Vec<(f64, f64)> {
    let mut pts: Vec<(f64, f64)> = points.iter().map(|&(x, y)| (x.clamp(0.0, 127.0), y.clamp(0.0, 127.0))).collect();
    pts.sort_by(|a, b| a.0.total_cmp(&b.0));
    let mut out: Vec<(f64, f64)> = vec![];
    for p in pts {
        match out.last_mut() {
            Some(l) if (p.0 - l.0).abs() < 1e-6 => *l = p,
            _ => out.push(p),
        }
    }
    if out.is_empty() {
        out.push((0.0, 0.0));
    }
    if out[0].0 > 0.0 {
        let y = out[0].1;
        out.insert(0, (0.0, y));
    }
    if out.last().unwrap().0 < 127.0 {
        let y = out.last().unwrap().1;
        out.push((127.0, y));
    }
    out
}

pub fn evaluate(points: &[(f64, f64)], x: f64) -> f64 {
    let pts = clean(points);
    let n = pts.len();
    if n == 1 {
        return pts[0].1;
    }
    let xs: Vec<f64> = pts.iter().map(|p| p.0).collect();
    let ys: Vec<f64> = pts.iter().map(|p| p.1).collect();
    let x = x.clamp(xs[0], xs[n - 1]);
    let d: Vec<f64> = (0..n - 1).map(|i| (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]).max(1e-9)).collect();
    let mut m = vec![0.0; n];
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for i in 1..n - 1 {
        m[i] = if d[i - 1] * d[i] > 0.0 { (d[i - 1] + d[i]) / 2.0 } else { 0.0 };
    }
    for i in 0..n - 1 {
        if d[i] == 0.0 {
            m[i] = 0.0;
            m[i + 1] = 0.0;
        } else {
            let (a, b) = (m[i] / d[i], m[i + 1] / d[i]);
            let s = a * a + b * b;
            if s > 9.0 {
                let t = 3.0 / s.sqrt();
                m[i] = t * a * d[i];
                m[i + 1] = t * b * d[i];
            }
        }
    }
    let mut k = 0;
    while k < n - 2 && x > xs[k + 1] {
        k += 1;
    }
    let h = (xs[k + 1] - xs[k]).max(1e-9);
    let t = (x - xs[k]) / h;
    let (t2, t3) = (t * t, t * t * t);
    (2.0 * t3 - 3.0 * t2 + 1.0) * ys[k] + (t3 - 2.0 * t2 + t) * h * m[k] + (-2.0 * t3 + 3.0 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1]
}

pub fn apply(vel: i32, curve: &str, fixed: i32, custom: &[(f64, f64)]) -> i32 {
    let v = vel.clamp(1, 127) as f64;
    let out = match curve {
        "custom" if !custom.is_empty() => evaluate(custom, v),
        "fixed" => fixed as f64,
        "soft" | "hard" => evaluate(&preset(curve), v),
        _ => v,
    };
    (out.round() as i32).clamp(1, 127)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn curves() {
        assert_eq!(apply(64, "linear", 90, &[]), 64);
        assert!(apply(64, "soft", 90, &[]) > 64 && apply(64, "hard", 90, &[]) < 64);
        assert_eq!(apply(10, "fixed", 90, &[]), 90);
        let pts = [(0.0, 0.0), (40.0, 80.0), (127.0, 127.0)];
        assert_eq!(apply(40, "custom", 90, &pts), 80);
        let ys: Vec<f64> = (0..128).map(|x| evaluate(&pts, x as f64)).collect();
        assert!(ys.windows(2).all(|w| w[1] >= w[0] - 1e-6));
    }
}
