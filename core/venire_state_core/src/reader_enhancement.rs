//! Lightweight reader enhancement selection and presentation feedback.
//! Pixel buffers, worker queues and GPU objects never enter the view model.
use serde::{Deserialize, Serialize};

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

/// Rossi CoreMLModelConfig. Each family currently has one fixed variant.
/// Engine-qualified ids also identify cached pixels across engine switches.
#[derive(Debug, Clone, Copy)]
pub struct CoreMlVariant {
    pub id: &'static str,
    pub family: &'static str,
    pub file: &'static str,
    pub scale: u8,
    pub block: usize,
    pub shrink: usize,
    pub crop: usize,
}

pub const COREML_VARIANTS: [CoreMlVariant; 3] = [
    CoreMlVariant {
        id: "coreml_waifu2x",
        family: "waifu2x",
        file: "waifu2x_photo_noise0_scale2x.mlmodel",
        scale: 2,
        block: 156,
        shrink: 7,
        crop: 0,
    },
    CoreMlVariant {
        id: "coreml_realcugan",
        family: "realcugan",
        file: "RealCUGAN_2x_no-denoise_block156.mlpackage",
        scale: 2,
        block: 192,
        shrink: 18,
        crop: 0,
    },
    CoreMlVariant {
        id: "coreml_realesrgan",
        family: "realesrgan",
        file: "RealESRGAN-x4plus.mlpackage",
        scale: 4,
        block: 256,
        shrink: 16,
        crop: 64,
    },
];

pub fn coreml_variant(id: &str) -> Option<CoreMlVariant> {
    COREML_VARIANTS.into_iter().find(|v| v.id == id)
}

pub fn coreml_selection(family: &str, file: &str) -> CoreMlVariant {
    let mut variants = COREML_VARIANTS.into_iter().filter(|v| v.family == family);
    variants
        .clone()
        .find(|v| v.file == file)
        .or_else(|| variants.next())
        .unwrap_or(COREML_VARIANTS[0])
}

pub fn model_scale(model_id: &str) -> u8 {
    if let Some(model) = coreml_variant(model_id) {
        return model.scale;
    }
    match model_id {
        "mangajanai_2x" | "realesrgan_2x" => 2,
        _ => 4,
    }
}

pub fn is_supported_model(model_id: &str) -> bool {
    coreml_variant(model_id).is_some()
        || matches!(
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

/// Canonicalize a Rossi resolution threshold (`"p720"` / `"720P"` / `"p2160"` / `"不限"`).
pub fn normalize_resolution_threshold(raw: &str) -> Option<&'static str> {
    match raw.trim() {
        "720P" | "720p" | "p720" | "p540" => Some("720P"),
        "1080P" | "1080p" | "p1080" => Some("1080P"),
        "1440P" | "1440p" | "p1440" => Some("1440P"),
        "不限" | "unlimited" | "p2160" | "2160P" | "2160p" => Some("不限"),
        _ => None,
    }
}

/// Convert canonical UI threshold to Rossi `RealSrResolutionThreshold.name` for `prefs.json`.
pub fn threshold_to_rossi_pref(raw: &str) -> Option<&'static str> {
    match normalize_resolution_threshold(raw)? {
        "720P" => Some("p720"),
        "1080P" => Some("p1080"),
        "1440P" => Some("p1440"),
        "不限" => Some("p2160"),
        _ => None,
    }
}

/// Width threshold (in source pixels) for conditional super-resolution.
/// `"不限"` (mapped to `p2160` in Rossi `prefs.json`) disables the width cap.
pub fn resolution_threshold_max_width(raw: &str) -> Option<u32> {
    match normalize_resolution_threshold(raw)? {
        "720P" => Some(720),
        "1080P" => Some(1080),
        "1440P" => Some(1440),
        "不限" => None,
        _ => None,
    }
}

fn default_resolution_threshold() -> String {
    "720P".to_string()
}

/// Lightweight UI-facing super-resolution & denoise telemetry.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpscaleState {
    pub book_enabled: bool,
    pub force_upscale: bool,
    pub denoise_enabled: bool,
    pub original_preview: bool,
    #[serde(default)]
    pub auto_enabled: bool,
    #[serde(default = "default_resolution_threshold")]
    pub resolution_threshold: String,
    #[serde(default)]
    pub conditional_enabled: bool,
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
            auto_enabled: false,
            resolution_threshold: default_resolution_threshold(),
            conditional_enabled: false,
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

    pub fn options(&self) -> Options {
        Options {
            model: (self.book_enabled || self.force_upscale).then(|| self.model_id.clone()),
            force: self.force_upscale,
            denoise: self.denoise_enabled,
            threshold_max_width: self
                .conditional_enabled
                .then(|| resolution_threshold_max_width(&self.resolution_threshold))
                .flatten(),
            conditional_enabled: self.conditional_enabled,
        }
    }

    pub fn reset_page(&mut self, size: (u32, u32)) {
        let phase = if self.effective_enabled() {
            UpscalePhase::Queued
        } else {
            UpscalePhase::Disabled
        };
        self.present(size, phase, None, None);
    }

    pub fn present(
        &mut self,
        source: (u32, u32),
        phase: UpscalePhase,
        size: Option<(u32, u32)>,
        reason: Option<&str>,
    ) {
        (self.source_width, self.source_height) = source;
        self.phase = if self.original_preview {
            UpscalePhase::OriginalPreview
        } else {
            phase
        };
        (self.enhanced_width, self.enhanced_height) = if self.phase == UpscalePhase::Applied {
            size.unwrap_or_default()
        } else {
            (0, 0)
        };
        self.skip_reason = reason
            .filter(|_| self.phase == UpscalePhase::Skipped)
            .map(str::to_owned);
        self.error = reason
            .filter(|_| self.phase == UpscalePhase::Failed)
            .map(str::to_owned);
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Default)]
pub struct Options {
    pub model: Option<String>,
    pub force: bool,
    pub denoise: bool,
    pub threshold_max_width: Option<u32>,
    pub conditional_enabled: bool,
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn coreml_selection_obeys_family_and_actual_output_scale() {
        for model in COREML_VARIANTS {
            assert!(is_supported_model(model.id));
            assert_eq!(model_scale(model.id), model.scale);
            assert_eq!(coreml_selection(model.family, "stale").id, model.id);
        }
        assert_eq!(coreml_selection("", "").id, "coreml_waifu2x");
        assert_eq!(
            coreml_selection("realcugan", COREML_VARIANTS[0].file).scale,
            2
        );
        assert_eq!(model_scale("coreml_realesrgan"), 4);
        assert!(!is_supported_model("coreml_unknown"));
    }

    #[test]
    fn comparison_is_a_bypass_and_cannot_report_stale_dimensions() {
        let mut s = UpscaleState {
            book_enabled: true,
            ..Default::default()
        };
        s.reset_page((80, 90));
        assert_eq!(s.phase, UpscalePhase::Queued);
        let recipe = s.options();
        s.present((80, 90), UpscalePhase::Applied, Some((320, 360)), None);
        assert_eq!(s.enhanced_width, 320);
        s.original_preview = true;
        s.present((80, 90), UpscalePhase::Applied, Some((320, 360)), None);
        assert_eq!(s.options(), recipe);
        assert_eq!(s.phase, UpscalePhase::OriginalPreview);
        assert_eq!(s.enhanced_width, 0);
        s.original_preview = false;
        s.reset_page((0, 0));
        assert_eq!(s.enhanced_height, 0);
    }
}
