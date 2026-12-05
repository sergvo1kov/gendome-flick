//! Tray icon: the battery percentage drawn as a coloured badge, plus a short tooltip.

use serde_json::Value;
use tauri::image::Image;
use tauri::AppHandle;

use crate::i18n::{tr, trf};

const SIZE: usize = 32;

// 5×7 bitmap digits, one byte per row, low 5 bits used (MSB = left).
const DIGITS: [[u8; 7]; 10] = [
    [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
    [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
    [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0b01000, 0b11111],
    [0b11111, 0b00010, 0b00100, 0b00010, 0b00001, 0b10001, 0b01110],
    [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
    [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
    [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
    [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
    [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
    [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
];
const DASH: [u8; 7] = [0, 0, 0, 0b11111, 0, 0, 0];

fn glyph(c: char) -> Option<&'static [u8; 7]> {
    match c {
        '0'..='9' => Some(&DIGITS[c as usize - '0' as usize]),
        '-' => Some(&DASH),
        _ => None,
    }
}

/// Rounded square in `bg` with white text (up to 3 characters).
pub fn render(text: &str, bg: [u8; 3]) -> Image<'static> {
    let mut px = vec![0u8; SIZE * SIZE * 4];
    let r = 7.0f32;
    let n = SIZE as f32;
    for y in 0..SIZE {
        for x in 0..SIZE {
            let (fx, fy) = (x as f32 + 0.5, y as f32 + 0.5);
            let cx = fx.clamp(r, n - r);
            let cy = fy.clamp(r, n - r);
            let d = ((fx - cx).powi(2) + (fy - cy).powi(2)).sqrt();
            let a = (r - d + 0.5).clamp(0.0, 1.0);
            let i = (y * SIZE + x) * 4;
            px[i] = bg[0];
            px[i + 1] = bg[1];
            px[i + 2] = bg[2];
            px[i + 3] = (a * 255.0) as u8;
        }
    }
    let glyphs: Vec<&[u8; 7]> = text.chars().filter_map(glyph).take(3).collect();
    let count = glyphs.len();
    if count > 0 {
        let scale = if count >= 3 { 2 } else { 3 };
        let gap = if count >= 3 { 1 } else { 2 };
        let gw = 5 * scale;
        let gh = 7 * scale;
        let total = count * gw + (count - 1) * gap;
        let x0 = (SIZE.saturating_sub(total)) / 2;
        let y0 = (SIZE - gh) / 2;
        for (gi, g) in glyphs.iter().enumerate() {
            let gx = x0 + gi * (gw + gap);
            for (row, bits) in g.iter().enumerate() {
                for col in 0..5 {
                    if bits & (1 << (4 - col)) == 0 {
                        continue;
                    }
                    for dy in 0..scale {
                        for dx in 0..scale {
                            let x = gx + col * scale + dx;
                            let y = y0 + row * scale + dy;
                            if x < SIZE && y < SIZE {
                                let i = (y * SIZE + x) * 4;
                                px[i] = 255;
                                px[i + 1] = 255;
                                px[i + 2] = 255;
                                px[i + 3] = 255;
                            }
                        }
                    }
                }
            }
        }
    }
    Image::new_owned(px, SIZE as u32, SIZE as u32)
}

pub fn fmt_minutes(m: i64) -> String {
    if m <= 0 {
        return String::new();
    }
    let (h, mm) = (m / 60, m % 60);
    if h > 0 {
        trf("{0} ч {1} мин", &[&h, &format!("{mm:02}")])
    } else {
        trf("{0} мин", &[&mm])
    }
}

fn watts(v: Option<&Value>) -> String {
    match v.and_then(Value::as_f64) {
        Some(w) => trf("{0} Вт", &[&(w.round() as i64)]),
        None => "—".into(),
    }
}

pub fn update(app: &AppHandle, summary: &Value, error: Option<&str>) {
    let Some(tray) = app.tray_by_id("main") else { return };
    let soc = summary.get("soc").and_then(Value::as_i64);
    let online = summary.get("online").and_then(Value::as_bool).unwrap_or(false);
    let mode = summary.get("mode").and_then(Value::as_str).unwrap_or("idle");

    let (text, bg) = match soc {
        Some(s) if online => {
            let bg = if mode == "charging" {
                [99, 102, 241]
            } else if s <= 20 {
                [220, 38, 38]
            } else if s <= 50 {
                [217, 119, 6]
            } else {
                [22, 163, 74]
            };
            (s.clamp(0, 100).to_string(), bg)
        }
        Some(s) => (s.clamp(0, 100).to_string(), [82, 82, 91]),
        None => ("--".to_string(), [82, 82, 91]),
    };
    let _ = tray.set_icon(Some(render(&text, bg)));

    let tip = if summary.is_null() {
        match error {
            Some(e) => format!("Gendome Flick\n{e}"),
            None => tr("Gendome Flick — войдите в аккаунт Gendome"),
        }
    } else {
        let name = summary.get("name").and_then(Value::as_str).unwrap_or("Gendome");
        let state = if !online {
            tr("не на связи")
        } else {
            let rem = fmt_minutes(summary.get("remainingMin").and_then(Value::as_i64).unwrap_or(0));
            match mode {
                "charging" if !rem.is_empty() => trf("заряжается, ещё {0}", &[&rem]),
                "charging" => tr("заряжается"),
                "discharging" if !rem.is_empty() => trf("разряжается, хватит на {0}", &[&rem]),
                "discharging" => tr("разряжается"),
                _ => tr("ожидание"),
            }
        };
        let pct = soc.map(|s| format!("{s}%")).unwrap_or_else(|| "—".into());
        trf(
            "{0}: {1}, {2}\nВход {3} · Выход {4}",
            &[&name, &pct, &state, &watts(summary.get("inputW")), &watts(summary.get("outputW"))],
        )
    };
    let _ = tray.set_tooltip(Some(tip));
}
