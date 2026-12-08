//! 对应 CMP `ReaderPreferences`；JSON 字段为 camelCase，与 Kotlin 序列化互通。

use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Preferences {
    pub font_size: f32,
    pub line_height: f32,
    pub paragraph_spacing: f32,
    pub horizontal_margin: f32,
    pub vertical_margin: f32,
    pub max_width: f32,
    pub letter_spacing: f32,
    pub indent: i32,
    pub weight: i32,
    pub font: String,
    pub mode: String,
    pub right_to_left: bool,
    pub engine_layout: bool,
    pub theme: String,
    pub foreground: i64,
    pub background: i64,
    pub keep_screen_on: bool,
    pub brightness: f32,
    pub auto_scroll_speed: f32,
    pub eye_break_minutes: i32,
    pub speech_rate: f32,
    pub speech_pitch: f32,
    pub speech_locale: String,
    pub fullscreen: bool,
}

impl Default for Preferences {
    fn default() -> Self {
        Self {
            font_size: 20.0,
            line_height: 1.65,
            paragraph_spacing: 0.6,
            horizontal_margin: 24.0,
            vertical_margin: 20.0,
            max_width: 800.0,
            letter_spacing: 0.0,
            indent: 2,
            weight: 400,
            font: "serif".into(),
            mode: "scroll".into(),
            right_to_left: false,
            engine_layout: false,
            theme: "paper".into(),
            foreground: 0xFF302B25,
            background: 0xFFF5EFDF,
            keep_screen_on: true,
            brightness: -1.0,
            auto_scroll_speed: 24.0,
            eye_break_minutes: 20,
            speech_rate: 1.0,
            speech_pitch: 1.0,
            speech_locale: String::new(),
            fullscreen: true,
        }
    }
}

fn safe(v: f32, min: f32, max: f32, fallback: f32) -> f32 {
    if v.is_finite() {
        v.clamp(min, max)
    } else {
        fallback
    }
}

const FONTS: [&str; 4] = ["serif", "sans", "mono", "system"];
const THEMES: [&str; 8] = [
    "kraft", "light", "green", "paper", "butter", "night", "charcoal", "custom",
];

impl Preferences {
    pub fn normalized(&self) -> Self {
        let mut p = self.clone();
        p.font_size = safe(p.font_size, 12.0, 48.0, 20.0);
        p.line_height = safe(p.line_height, 1.0, 2.8, 1.65);
        p.paragraph_spacing = safe(p.paragraph_spacing, 0.0, 3.0, 0.6);
        p.horizontal_margin = safe(p.horizontal_margin, 0.0, 96.0, 24.0);
        p.vertical_margin = safe(p.vertical_margin, 0.0, 96.0, 20.0);
        p.max_width = safe(p.max_width, 280.0, 1600.0, 800.0);
        p.letter_spacing = safe(p.letter_spacing, -0.5, 4.0, 0.0);
        p.indent = p.indent.clamp(0, 4);
        p.weight = p.weight.clamp(100, 900);
        if p.mode != "paged" {
            p.mode = "scroll".into();
        }
        if !FONTS.contains(&p.font.as_str()) {
            p.font = "serif".into();
        }
        if !THEMES.contains(&p.theme.as_str()) {
            p.theme = "paper".into();
        }
        p.brightness = safe(p.brightness, -1.0, 1.0, -1.0);
        p.auto_scroll_speed = safe(p.auto_scroll_speed, 4.0, 150.0, 24.0);
        p.eye_break_minutes = p.eye_break_minutes.clamp(0, 120);
        p.speech_rate = safe(p.speech_rate, 0.5, 3.0, 1.0);
        p.speech_pitch = safe(p.speech_pitch, 0.5, 2.0, 1.0);
        p
    }

    pub fn from_json(json: &str) -> Self {
        serde_json::from_str::<Self>(json)
            .unwrap_or_default()
            .normalized()
    }

    pub fn to_json(&self) -> String {
        serde_json::to_string(self).unwrap_or_else(|_| "{}".into())
    }
}
