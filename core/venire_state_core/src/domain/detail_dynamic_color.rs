//! Independent framework-agnostic Rust core slice for Detail Page dynamic color
//! (`comic` / `illust` / `video`).
//!
//! Zero UI / NSH / FRB / GUI dependencies. Pure synchronous deterministic state
//! machine with monotonic `revision: u64` and atomic no-op/error preservation.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Default Venire Ptilo sage seed fallback when cover extraction fails or yields neutral gray.
pub const DEFAULT_FALLBACK_SEED_HEX: &str = "#5D7A44";

/// Minimum HSL saturation threshold for a sampled pixel to count as chromatic seed material.
const MIN_CHROMATIC_CHROMA: f32 = 0.14;

/// Maximum palette swatches retained in the lightweight `ViewModel`.
const MAX_SWATCHES: usize = 6;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DetailMediaKind {
    Comic,
    #[default]
    Illust,
    Video,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DetailSeedSource {
    Cover,
    #[default]
    Fallback,
    Disabled,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct RgbColor {
    pub r: u8,
    pub g: u8,
    pub b: u8,
}

impl RgbColor {
    pub fn from_hex(raw: &str) -> Option<Self> {
        let s = raw.trim().strip_prefix('#').unwrap_or(raw.trim());
        if s.len() != 6 || !s.bytes().all(|b| b.is_ascii_hexdigit()) {
            return None;
        }
        let r = u8::from_str_radix(&s[0..2], 16).ok()?;
        let g = u8::from_str_radix(&s[2..4], 16).ok()?;
        let b = u8::from_str_radix(&s[4..6], 16).ok()?;
        Some(Self { r, g, b })
    }

    pub fn to_hex(self) -> String {
        format!("#{:02X}{:02X}{:02X}", self.r, self.g, self.b)
    }

    /// Returns `(hue_deg [0..360), saturation [0..1], luminance [0..1])`.
    pub fn to_hsl(self) -> (f32, f32, f32) {
        let r = self.r as f32 / 255.0;
        let g = self.g as f32 / 255.0;
        let b = self.b as f32 / 255.0;
        let max = r.max(g).max(b);
        let min = r.min(g).min(b);
        let l = (max + min) * 0.5;
        let d = max - min;
        if d <= 1e-5 {
            return (0.0, 0.0, l);
        }
        let s = if l > 0.5 {
            d / (2.0 - max - min)
        } else {
            d / (max + min)
        };
        let mut h = if (max - r).abs() <= 1e-5 {
            ((g - b) / d) + if g < b { 6.0 } else { 0.0 }
        } else if (max - g).abs() <= 1e-5 {
            ((b - r) / d) + 2.0
        } else {
            ((r - g) / d) + 4.0
        };
        h *= 60.0;
        (h.rem_euclid(360.0), s.clamp(0.0, 1.0), l.clamp(0.0, 1.0))
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ExtractedCoverPalette {
    pub seed_hex: String,
    pub swatches: Vec<String>,
    pub accent_chroma: f32,
    pub accent_luminance: f32,
}

/// Deterministic Material-style scoring for a candidate RGB bucket.
/// Rewards chromatic vividness, comfortable mid-tone luminance, and population frequency.
fn score_bucket(hue_bucket_weight: f32, saturation: f32, luminance: f32) -> f32 {
    if saturation < MIN_CHROMATIC_CHROMA {
        return 0.0;
    }
    let lum_distance = (luminance - 0.48).abs();
    let lum_score = (1.0 - lum_distance * 1.65).clamp(0.05, 1.0);
    let chroma_score = (saturation - 0.08).clamp(0.0, 1.0) * 1.35;
    hue_bucket_weight * (0.45 + chroma_score) * lum_score
}

/// Extracts the highest-scoring cover seed and compact swatch list from pre-sampled hex colors.
/// Returns `None` if all samples are invalid or neutral grayscale below `MIN_CHROMATIC_CHROMA`.
pub fn extract_seed_from_hex_samples(samples_hex: &[String]) -> Option<ExtractedCoverPalette> {
    let pixels: Vec<RgbColor> = samples_hex
        .iter()
        .filter_map(|s| RgbColor::from_hex(s))
        .collect();
    extract_seed_from_rgb_list(&pixels)
}

/// Extracts cover seed directly from raw RGBA8 pixel buffers using deterministic stride sampling.
pub fn extract_seed_from_rgba_pixels(
    width: usize,
    height: usize,
    rgba: &[u8],
) -> Option<ExtractedCoverPalette> {
    if width == 0 || height == 0 || rgba.len() < width.saturating_mul(height).saturating_mul(4) {
        return None;
    }
    let total_pixels = width * height;
    let target_samples = 256usize;
    let stride = (total_pixels / target_samples).max(1);
    let mut pixels = Vec::with_capacity(target_samples.min(total_pixels));
    let mut idx = 0usize;
    while idx < total_pixels {
        let base = idx * 4;
        let a = rgba[base + 3];
        if a >= 128 {
            pixels.push(RgbColor {
                r: rgba[base],
                g: rgba[base + 1],
                b: rgba[base + 2],
            });
        }
        idx += stride;
    }
    extract_seed_from_rgb_list(&pixels)
}

fn extract_seed_from_rgb_list(pixels: &[RgbColor]) -> Option<ExtractedCoverPalette> {
    if pixels.is_empty() {
        return None;
    }
    // Quantize into 15-degree hue buckets (24 buckets) for stable dominant hue scoring.
    let mut bucket_counts: BTreeMap<u16, usize> = BTreeMap::new();
    let mut bucket_rep: BTreeMap<u16, (u32, u32, u32, usize)> = BTreeMap::new();

    for &px in pixels {
        let (h, s, l) = px.to_hsl();
        if s < MIN_CHROMATIC_CHROMA || l < 0.06 || l > 0.94 {
            continue;
        }
        let bucket = ((h / 15.0).floor() as u16) % 24;
        *bucket_counts.entry(bucket).or_insert(0) += 1;
        let acc = bucket_rep.entry(bucket).or_insert((0, 0, 0, 0));
        acc.0 += px.r as u32;
        acc.1 += px.g as u32;
        acc.2 += px.b as u32;
        acc.3 += 1;
    }

    if bucket_counts.is_empty() {
        return None;
    }

    let total_chromatic: usize = bucket_counts.values().sum();
    let mut scored: Vec<(f32, RgbColor, f32, f32)> = bucket_counts
        .into_iter()
        .filter_map(|(bucket, count)| {
            let (sr, sg, sb, n) = *bucket_rep.get(&bucket)?;
            if n == 0 {
                return None;
            }
            let avg = RgbColor {
                r: (sr / n as u32) as u8,
                g: (sg / n as u32) as u8,
                b: (sb / n as u32) as u8,
            };
            let (_, s, l) = avg.to_hsl();
            let weight = count as f32 / total_chromatic as f32;
            let score = score_bucket(weight, s, l);
            (score > 0.0).then_some((score, avg, s, l))
        })
        .collect();

    if scored.is_empty() {
        return None;
    }

    scored.sort_by(|a, b| b.0.total_cmp(&a.0));
    let (_, best, accent_chroma, accent_luminance) = scored[0];
    let swatches = scored
        .iter()
        .take(MAX_SWATCHES)
        .map(|(_, c, _, _)| c.to_hex())
        .collect();

    Some(ExtractedCoverPalette {
        seed_hex: best.to_hex(),
        swatches,
        accent_chroma,
        accent_luminance,
    })
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum DetailDynamicColorEvent {
    Open {
        item_id: String,
        #[serde(default)]
        media_kind: DetailMediaKind,
        #[serde(default = "default_true")]
        enabled: bool,
        #[serde(default)]
        fallback_seed_hex: Option<String>,
        #[serde(default)]
        is_dark: Option<bool>,
        #[serde(default)]
        amoled_black: Option<bool>,
    },
    ApplyCoverSamples {
        item_id: String,
        samples_hex: Vec<String>,
    },
    ApplyCoverPixels {
        item_id: String,
        width: usize,
        height: usize,
        rgba: Vec<u8>,
    },
    SetEnabled {
        enabled: bool,
    },
    SetFallbackSeed {
        seed_hex: String,
    },
    SetAppearance {
        is_dark: bool,
    },
    SetAmoled {
        amoled_black: bool,
    },
    ClearCover,
    Close,
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DetailDynamicColorView {
    pub active: bool,
    pub item_id: String,
    pub media_kind: DetailMediaKind,
    pub enabled: bool,
    pub is_dark: bool,
    pub amoled_black: bool,
    pub source: DetailSeedSource,
    pub seed_hex: String,
    pub fallback_seed_hex: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cover_seed_hex: Option<String>,
    pub accent_chroma: f32,
    pub accent_luminance: f32,
    pub swatches: Vec<String>,
    pub revision: u64,
}

impl Default for DetailDynamicColorView {
    fn default() -> Self {
        Self {
            active: false,
            item_id: String::new(),
            media_kind: DetailMediaKind::Illust,
            enabled: true,
            is_dark: true,
            amoled_black: false,
            source: DetailSeedSource::Fallback,
            seed_hex: DEFAULT_FALLBACK_SEED_HEX.to_string(),
            fallback_seed_hex: DEFAULT_FALLBACK_SEED_HEX.to_string(),
            cover_seed_hex: None,
            accent_chroma: 0.0,
            accent_luminance: 0.0,
            swatches: Vec::new(),
            revision: 0,
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct DetailDynamicColorState {
    view: DetailDynamicColorView,
}

impl DetailDynamicColorState {
    pub fn view(&self) -> &DetailDynamicColorView {
        &self.view
    }

    fn recompute_effective_seed(&mut self) {
        if !self.view.enabled {
            self.view.source = DetailSeedSource::Disabled;
            self.view.seed_hex = self.view.fallback_seed_hex.clone();
            return;
        }
        if let Some(cover) = &self.view.cover_seed_hex {
            self.view.source = DetailSeedSource::Cover;
            self.view.seed_hex = cover.clone();
        } else {
            self.view.source = DetailSeedSource::Fallback;
            self.view.seed_hex = self.view.fallback_seed_hex.clone();
        }
    }

    fn apply_palette(&mut self, palette: Option<ExtractedCoverPalette>) {
        match palette {
            Some(p) => {
                self.view.cover_seed_hex = Some(p.seed_hex);
                self.view.swatches = p.swatches;
                self.view.accent_chroma = p.accent_chroma;
                self.view.accent_luminance = p.accent_luminance;
            }
            None => {
                self.view.cover_seed_hex = None;
                self.view.swatches.clear();
                self.view.accent_chroma = 0.0;
                self.view.accent_luminance = 0.0;
            }
        }
        self.recompute_effective_seed();
    }

    /// Processes an event atomically. Returns `true` and increments `revision` only on state change.
    pub fn apply(&mut self, event: DetailDynamicColorEvent) -> bool {
        let old = self.view.clone();
        match event {
            DetailDynamicColorEvent::Open {
                item_id,
                media_kind,
                enabled,
                fallback_seed_hex,
                is_dark,
                amoled_black,
            } => {
                if item_id.trim().is_empty() {
                    return false;
                }
                let fallback = fallback_seed_hex
                    .as_deref()
                    .and_then(RgbColor::from_hex)
                    .map(RgbColor::to_hex)
                    .unwrap_or_else(|| DEFAULT_FALLBACK_SEED_HEX.to_string());
                self.view.active = true;
                self.view.item_id = item_id;
                self.view.media_kind = media_kind;
                self.view.enabled = enabled;
                self.view.fallback_seed_hex = fallback;
                if let Some(d) = is_dark {
                    self.view.is_dark = d;
                }
                if let Some(a) = amoled_black {
                    self.view.amoled_black = a;
                }
                self.apply_palette(None);
            }
            DetailDynamicColorEvent::Close => {
                if !self.view.active {
                    return false;
                }
                let rev = self.view.revision;
                self.view = DetailDynamicColorView {
                    revision: rev,
                    ..Default::default()
                };
            }
            _ if !self.view.active => return false,
            DetailDynamicColorEvent::ApplyCoverSamples {
                item_id,
                samples_hex,
            } => {
                if item_id != self.view.item_id {
                    return false;
                }
                let palette = extract_seed_from_hex_samples(&samples_hex);
                self.apply_palette(palette);
            }
            DetailDynamicColorEvent::ApplyCoverPixels {
                item_id,
                width,
                height,
                rgba,
            } => {
                if item_id != self.view.item_id {
                    return false;
                }
                let palette = extract_seed_from_rgba_pixels(width, height, &rgba);
                self.apply_palette(palette);
            }
            DetailDynamicColorEvent::SetEnabled { enabled } => {
                self.view.enabled = enabled;
                self.recompute_effective_seed();
            }
            DetailDynamicColorEvent::SetFallbackSeed { seed_hex } => {
                let Some(norm) = RgbColor::from_hex(&seed_hex).map(RgbColor::to_hex) else {
                    return false;
                };
                self.view.fallback_seed_hex = norm;
                self.recompute_effective_seed();
            }
            DetailDynamicColorEvent::SetAppearance { is_dark } => {
                self.view.is_dark = is_dark;
            }
            DetailDynamicColorEvent::SetAmoled { amoled_black } => {
                self.view.amoled_black = amoled_black;
            }
            DetailDynamicColorEvent::ClearCover => {
                self.apply_palette(None);
            }
        }

        let changed = self.view != old;
        if changed {
            self.view.revision = old.revision.saturating_add(1);
        }
        changed
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extracts_dominant_chromatic_seed_and_falls_back_on_grayscale() {
        let samples = vec![
            "#2B6CB0".to_string(),
            "#2C6EB3".to_string(),
            "#3182CE".to_string(),
            "#808080".to_string(),
            "#E53E3E".to_string(),
        ];
        let p = extract_seed_from_hex_samples(&samples).expect("expected chromatic seed");
        let rgb = RgbColor::from_hex(&p.seed_hex).unwrap();
        let (h, s, _) = rgb.to_hsl();
        assert!(h > 190.0 && h < 230.0, "expected blue hue, got {h}");
        assert!(s >= MIN_CHROMATIC_CHROMA);
        assert!(!p.swatches.is_empty());

        let gray = vec!["#111111".to_string(), "#777777".to_string(), "#EAEAEA".to_string()];
        assert!(extract_seed_from_hex_samples(&gray).is_none());
    }

    #[test]
    fn extracts_seed_from_rgba_pixels_ignoring_transparent() {
        let mut rgba = Vec::new();
        // 8x2 pixels: half transparent bright red, half opaque warm teal
        for _ in 0..8 {
            rgba.extend_from_slice(&[255, 0, 0, 0]);
        }
        for _ in 0..8 {
            rgba.extend_from_slice(&[34, 150, 140, 255]);
        }
        let p = extract_seed_from_rgba_pixels(8, 2, &rgba).expect("expected opaque teal seed");
        let rgb = RgbColor::from_hex(&p.seed_hex).unwrap();
        let (h, _, _) = rgb.to_hsl();
        assert!(h > 155.0 && h < 195.0, "expected teal hue, got {h}");
    }

    #[test]
    fn state_machine_covers_comic_illust_video_and_preserves_revision_on_noop() {
        let mut st = DetailDynamicColorState::default();
        assert!(!st.apply(DetailDynamicColorEvent::SetEnabled { enabled: false }));
        assert_eq!(st.view().revision, 0);

        assert!(st.apply(DetailDynamicColorEvent::Open {
            item_id: "comic:42".into(),
            media_kind: DetailMediaKind::Comic,
            enabled: true,
            fallback_seed_hex: Some("#B3261E".into()),
            is_dark: Some(true),
            amoled_black: Some(false),
        }));
        let r1 = st.view().revision;
        assert_eq!(r1, 1);
        assert_eq!(st.view().source, DetailSeedSource::Fallback);
        assert_eq!(st.view().seed_hex, "#B3261E");
        assert_eq!(st.view().media_kind, DetailMediaKind::Comic);

        // Stale item_id rejected atomically without bumping revision
        assert!(!st.apply(DetailDynamicColorEvent::ApplyCoverSamples {
            item_id: "comic:99".into(),
            samples_hex: vec!["#3E5BA9".into()],
        }));
        assert_eq!(st.view().revision, r1);

        // Matching cover samples promote source to Cover
        assert!(st.apply(DetailDynamicColorEvent::ApplyCoverSamples {
            item_id: "comic:42".into(),
            samples_hex: vec!["#3E5BA9".into(), "#4160B5".into()],
        }));
        assert_eq!(st.view().source, DetailSeedSource::Cover);
        assert!(st.view().revision > r1);

        // Disabling falls back to fallback_seed_hex
        assert!(st.apply(DetailDynamicColorEvent::SetEnabled { enabled: false }));
        assert_eq!(st.view().source, DetailSeedSource::Disabled);
        assert_eq!(st.view().seed_hex, "#B3261E");

        // Invalid fallback rejected without changing revision
        let r_dis = st.view().revision;
        assert!(!st.apply(DetailDynamicColorEvent::SetFallbackSeed {
            seed_hex: "not-a-color".into(),
        }));
        assert_eq!(st.view().revision, r_dis);

        // AMOLED & light toggle
        assert!(st.apply(DetailDynamicColorEvent::SetAmoled { amoled_black: true }));
        assert!(st.view().amoled_black);
        assert!(st.apply(DetailDynamicColorEvent::SetAppearance { is_dark: false }));
        assert!(!st.view().is_dark);

        // Switch to Video item resets cover cleanly
        assert!(st.apply(DetailDynamicColorEvent::Open {
            item_id: "video:7".into(),
            media_kind: DetailMediaKind::Video,
            enabled: true,
            fallback_seed_hex: None,
            is_dark: None,
            amoled_black: None,
        }));
        assert_eq!(st.view().media_kind, DetailMediaKind::Video);
        assert_eq!(st.view().source, DetailSeedSource::Fallback);
        assert_eq!(st.view().seed_hex, DEFAULT_FALLBACK_SEED_HEX);
        assert!(st.view().cover_seed_hex.is_none());

        assert!(st.apply(DetailDynamicColorEvent::Close));
        assert!(!st.view().active);
    }
}
