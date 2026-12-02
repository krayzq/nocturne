//! Roblox / Virtual Piano key layout.
//!
//! 61 keys cover MIDI 36 (C2) ..= 96 (C7); middle C (60) is `t`.
//! The 88-key extension plays the 15 lowest and 12 highest notes with Ctrl.

pub const VP61: &[u8] = b"1!2@34$5%6^78*9(0qQwWeErtTyYuiIoOpPasSdDfgGhHjJklLzZxcCvVbBnm";
pub const LOW61: i32 = 36;
pub const HIGH61: i32 = 96;
pub const LOW88: i32 = 21;
pub const HIGH88: i32 = 108;
const LOW88_KEYS: &[u8] = b"1234567890qwert";
const HIGH88_KEYS: &[u8] = b"yuiopasdfghj";

pub const SC_SPACE: u16 = 0x39;
pub const SC_SHIFT: u16 = 0x2A;
pub const SC_CTRL: u16 = 0x1D;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Stroke {
    /// Lowercase letter or digit (ASCII).
    pub key: u8,
    pub shift: bool,
    pub ctrl: bool,
}

fn shift_base(c: u8) -> Option<u8> {
    Some(match c {
        b'!' => b'1',
        b'@' => b'2',
        b'$' => b'4',
        b'%' => b'5',
        b'^' => b'6',
        b'*' => b'8',
        b'(' => b'9',
        _ => return None,
    })
}

pub fn char_to_stroke(c: u8) -> Stroke {
    if let Some(b) = shift_base(c) {
        return Stroke { key: b, shift: true, ctrl: false };
    }
    if c.is_ascii_uppercase() {
        return Stroke { key: c.to_ascii_lowercase(), shift: true, ctrl: false };
    }
    Stroke { key: c, shift: false, ctrl: false }
}

/// Virtual Piano character -> MIDI note.
pub fn char_to_note(c: char) -> Option<i32> {
    if !c.is_ascii() {
        return None;
    }
    VP61.iter().position(|&b| b == c as u8).map(|i| LOW61 + i as i32)
}

pub fn fold_into(mut n: i32, lo: i32, hi: i32) -> i32 {
    while n < lo {
        n += 12;
    }
    while n > hi {
        n -= 12;
    }
    n
}

pub fn range(use88: bool) -> (i32, i32) {
    if use88 { (LOW88, HIGH88) } else { (LOW61, HIGH61) }
}

pub fn effective_note(note: i32, use88: bool, fold: bool) -> Option<i32> {
    let (lo, hi) = range(use88);
    if (lo..=hi).contains(&note) {
        Some(note)
    } else if fold {
        Some(fold_into(note, lo, hi))
    } else {
        None
    }
}

pub fn note_to_stroke(note: i32, use88: bool, fold: bool) -> Option<Stroke> {
    let n = effective_note(note, use88, fold)?;
    if n < LOW61 {
        return Some(Stroke { key: LOW88_KEYS[(n - LOW88) as usize], shift: false, ctrl: true });
    }
    if n > HIGH61 {
        return Some(Stroke { key: HIGH88_KEYS[(n - HIGH61 - 1) as usize], shift: false, ctrl: true });
    }
    Some(char_to_stroke(VP61[(n - LOW61) as usize]))
}

/// Set-1 scan code of a letter/digit key.
pub fn scan(key: u8) -> u16 {
    const ROWS: [(&[u8], u16); 4] = [
        (b"1234567890", 0x02),
        (b"qwertyuiop", 0x10),
        (b"asdfghjkl", 0x1E),
        (b"zxcvbnm", 0x2C),
    ];
    for (row, base) in ROWS {
        if let Some(i) = row.iter().position(|&b| b == key) {
            return base + i as u16;
        }
    }
    0
}

pub fn pedal_scan(name: &str) -> u16 {
    if name == "shift" { SC_SHIFT } else { SC_SPACE }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn layout() {
        assert_eq!(char_to_note('t'), Some(60));
        assert_eq!(note_to_stroke(60, false, true), Some(Stroke { key: b't', shift: false, ctrl: false }));
        assert_eq!(note_to_stroke(61, false, true), Some(Stroke { key: b't', shift: true, ctrl: false }));
        assert_eq!(note_to_stroke(37, false, true), Some(Stroke { key: b'1', shift: true, ctrl: false }));
        assert_eq!(note_to_stroke(96, false, true).unwrap().key, b'm');
        assert_eq!(note_to_stroke(100, false, true), note_to_stroke(88, false, true));
        assert_eq!(note_to_stroke(100, false, false), None);
        assert_eq!(note_to_stroke(21, true, true), Some(Stroke { key: b'1', shift: false, ctrl: true }));
        assert_eq!(note_to_stroke(108, true, true), Some(Stroke { key: b'j', shift: false, ctrl: true }));
        assert_eq!(scan(b't'), 0x14);
        assert_eq!(scan(b'0'), 0x0B);
    }
}
