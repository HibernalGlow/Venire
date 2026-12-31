//! Super-resolution & denoise state and gate evaluation ported from
//! `vendor/rossi/rust/gpu_present/src/enhance.rs` for NSH `venire-reader`.

use serde::{Deserialize, Serialize};

/// Minimum display-to-source gain required before automatic upscaling triggers.
pub const MIN_UPSCALE_GAIN: f32 = 1.1;
/// Hard pixel-count ceiling (48 MP) to protect VRAM and tile memory.
pub const MAX_UPSCALE_OUTPUT_PIXELS: u64 = 48_000_000;
/// Default Swin-UNet / ONNX tile edge length matching Rossi `enhance.rs`.
pub const UPSCALE_TILE_SIZE: u32 = 384;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum UpscalePhase {
    #[default]
    Disabled,
    Idle,
    Queued,
    Processing,
    Applied,
    Skipped,
    OriginalPreview,
    Failed,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum UpscaleGateDecision {
    Run { scale: u8, out_w: u32, out_h: u32 },
    Skip(&'static str),
}

/// Evaluates whether a page of `(src_w, src_h)` should be upscaled for a
/// presentation target `(dst_w, dst_h)` under the configured `scale` factor.
pub fn evaluate_upscale_gate(
    src_w: u32,
    src_h: u32,
    dst_w: u32,
    dst_h: u32,
    scale: u8,
    force: bool,
) -> UpscaleGateDecision {
    if src_w == 0 || src_h == 0 {
        return UpscaleGateDecision::Skip("empty_source");
    }
    let s = u32::from(scale.clamp(2, 4));
    let out_w = src_w.saturating_mul(s);
    let out_h = src_h.saturating_mul(s);
    if u64::from(out_w).saturating_mul(u64::from(out_h)) > MAX_UPSCALE_OUTPUT_PIXELS {
        return UpscaleGateDecision::Skip("exceeds_48mp_cap");
    }
    if !force && dst_w > 0 && dst_h > 0 {
        let gain_w = dst_w as f32 / src_w as f32;
        let gain_h = dst_h as f32 / src_h as f32;
        if gain_w.max(gain_h) < MIN_UPSCALE_GAIN {
            return UpscaleGateDecision::Skip("already_high_res");
        }
    }
    UpscaleGateDecision::Run {
        scale: s as u8,
        out_w,
        out_h,
    }
}

pub fn model_scale(model_id: &str) -> u8 {
    match model_id {
        "mangajanai_2x" | "realesrgan_2x" => 2,
        _ => 4,
    }
}

pub fn is_supported_model(model_id: &str) -> bool {
    matches!(
        model_id,
        "realcugan_4x"
            | "realesrgan_anime6b"
            | "realesrgan_x4plus"
            | "realesr_general_v3"
            | "nmkd_siax_4x"
            | "mangajanai_2x"
            | "mangajanai_4x"
    )
}

/// Lightweight UI-facing super-resolution & denoise telemetry.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpscaleState {
    pub book_enabled: bool,
    pub force_upscale: bool,
    pub denoise_enabled: bool,
    pub original_preview: bool,
    pub phase: UpscalePhase,
    pub model_id: String,
    pub scale: u8,
    pub source_width: u32,
    pub source_height: u32,
    pub enhanced_width: u32,
    pub enhanced_height: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub skip_reason: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

impl Default for UpscaleState {
    fn default() -> Self {
        Self {
            book_enabled: false,
            force_upscale: false,
            denoise_enabled: false,
            original_preview: false,
            phase: UpscalePhase::Disabled,
            model_id: "realcugan_4x".to_string(),
            scale: 4,
            source_width: 0,
            source_height: 0,
            enhanced_width: 0,
            enhanced_height: 0,
            skip_reason: None,
            error: None,
        }
    }
}

impl UpscaleState {
    pub fn effective_enabled(&self) -> bool {
        self.book_enabled || self.force_upscale || self.denoise_enabled
    }

    pub fn recompute_for_page(&mut self, src_w: u32, src_h: u32, dst_w: u32, dst_h: u32) {
        self.source_width = src_w;
        self.source_height = src_h;
        self.skip_reason = None;
        self.error = None;
        if !self.effective_enabled() {
            self.phase = UpscalePhase::Disabled;
            self.enhanced_width = 0;
            self.enhanced_height = 0;
            return;
        }
        if self.original_preview {
            self.phase = UpscalePhase::OriginalPreview;
            return;
        }
        if !self.book_enabled && !self.force_upscale && self.denoise_enabled {
            self.phase = if src_w > 0 && src_h > 0 {
                self.enhanced_width = src_w;
                self.enhanced_height = src_h;
                UpscalePhase::Applied
            } else {
                UpscalePhase::Idle
            };
            return;
        }
        match evaluate_upscale_gate(src_w, src_h, dst_w, dst_h, self.scale, self.force_upscale) {
            UpscaleGateDecision::Run { out_w, out_h, .. } => {
                self.enhanced_width = out_w;
                self.enhanced_height = out_h;
                self.phase = UpscalePhase::Applied;
            }
            UpscaleGateDecision::Skip(reason) => {
                self.enhanced_width = 0;
                self.enhanced_height = 0;
                self.skip_reason = Some(reason.to_string());
                self.phase = if reason == "empty_source" {
                    UpscalePhase::Idle
                } else {
                    UpscalePhase::Skipped
                };
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gate_skips_high_res_unless_forced_and_enforces_48mp_cap() {
        assert_eq!(
            evaluate_upscale_gate(2000, 3000, 1280, 800, 4, false),
            UpscaleGateDecision::Skip("already_high_res")
        );
        assert_eq!(
            evaluate_upscale_gate(1000, 1000, 1280, 800, 4, true),
            UpscaleGateDecision::Run {
                scale: 4,
                out_w: 4000,
                out_h: 4000
            }
        );
        assert_eq!(
            evaluate_upscale_gate(3000, 3000, 4000, 4000, 4, true),
            UpscaleGateDecision::Skip("exceeds_48mp_cap")
        );
    }
}
