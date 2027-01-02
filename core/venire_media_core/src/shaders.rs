//! MIT/LGPL-only GLSL shader presets & path validation for `libmpv` (`glsl-shaders`).
//!
//! Strictly excludes GPLv3 shaders (e.g. `FSRCNNX`). Presets match the
//! Anime4K v4.0.1 (MIT), ArtCNN (MIT), AMD FidelityFX CAS (MIT),
//! RAVU (LGPL-3.0), KrigBilateral (LGPL-3.0), and SSimSuperRes (LGPL-3.0) bundle.

use std::path::{Component, Path};

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ShaderPreset {
    #[default]
    Off,
    LightSharpenCas,
    Anime4kModeAFast,
    Anime4kModeAHq,
    Anime4kModeBFast,
    Anime4kModeBHq,
    Anime4kModeCFast,
    Anime4kModeCHq,
    ArtCnn2x,
    GeneralHq,
}

impl ShaderPreset {
    pub const ALL: &'static [ShaderPreset] = &[
        Self::Off,
        Self::LightSharpenCas,
        Self::Anime4kModeAFast,
        Self::Anime4kModeAHq,
        Self::Anime4kModeBFast,
        Self::Anime4kModeBHq,
        Self::Anime4kModeCFast,
        Self::Anime4kModeCHq,
        Self::ArtCnn2x,
        Self::GeneralHq,
    ];

    /// Ordered GLSL/hook filenames for this preset (relative to the app's shader directory).
    /// Zero GPLv3 shaders are included.
    pub const fn files(self) -> &'static [&'static str] {
        match self {
            Self::Off => &[],
            Self::LightSharpenCas => &["CAS-scaled.glsl"],
            Self::Anime4kModeAFast => &[
                "Anime4K_Clamp_Highlights.glsl",
                "Anime4K_Restore_CNN_M.glsl",
                "Anime4K_Upscale_CNN_x2_M.glsl",
                "Anime4K_AutoDownscalePre_x2.glsl",
                "Anime4K_AutoDownscalePre_x4.glsl",
                "Anime4K_Upscale_CNN_x2_S.glsl",
            ],
            Self::Anime4kModeAHq => &[
                "Anime4K_Clamp_Highlights.glsl",
                "Anime4K_Restore_CNN_VL.glsl",
                "Anime4K_Upscale_CNN_x2_VL.glsl",
                "Anime4K_AutoDownscalePre_x2.glsl",
                "Anime4K_AutoDownscalePre_x4.glsl",
                "Anime4K_Upscale_CNN_x2_M.glsl",
            ],
            Self::Anime4kModeBFast => &[
                "Anime4K_Clamp_Highlights.glsl",
                "Anime4K_Restore_CNN_Soft_M.glsl",
                "Anime4K_Upscale_CNN_x2_M.glsl",
                "Anime4K_AutoDownscalePre_x2.glsl",
                "Anime4K_AutoDownscalePre_x4.glsl",
                "Anime4K_Upscale_CNN_x2_S.glsl",
            ],
            Self::Anime4kModeBHq => &[
                "Anime4K_Clamp_Highlights.glsl",
                "Anime4K_Restore_CNN_Soft_VL.glsl",
                "Anime4K_Upscale_CNN_x2_VL.glsl",
                "Anime4K_AutoDownscalePre_x2.glsl",
                "Anime4K_AutoDownscalePre_x4.glsl",
                "Anime4K_Upscale_CNN_x2_M.glsl",
            ],
            Self::Anime4kModeCFast => &[
                "Anime4K_Clamp_Highlights.glsl",
                "Anime4K_Upscale_Denoise_CNN_x2_M.glsl",
                "Anime4K_AutoDownscalePre_x2.glsl",
                "Anime4K_AutoDownscalePre_x4.glsl",
                "Anime4K_Upscale_CNN_x2_S.glsl",
            ],
            Self::Anime4kModeCHq => &[
                "Anime4K_Clamp_Highlights.glsl",
                "Anime4K_Upscale_Denoise_CNN_x2_VL.glsl",
                "Anime4K_AutoDownscalePre_x2.glsl",
                "Anime4K_AutoDownscalePre_x4.glsl",
                "Anime4K_Upscale_CNN_x2_M.glsl",
            ],
            Self::ArtCnn2x => &["ArtCNN_C4F16.glsl"],
            Self::GeneralHq => &[
                "ravu-zoom-ar-r3.hook",
                "KrigBilateral.glsl",
                "SSimSuperRes.glsl",
            ],
        }
    }

    /// Auto-downgrades HQ presets to battery-friendly tiers for mobile or Low Power Mode.
    pub const fn for_battery_or_mobile(self) -> Self {
        match self {
            Self::Anime4kModeAHq => Self::Anime4kModeAFast,
            Self::Anime4kModeBHq => Self::Anime4kModeBFast,
            Self::Anime4kModeCHq => Self::Anime4kModeCFast,
            Self::GeneralHq => Self::LightSharpenCas,
            other => other,
        }
    }

    /// Resolves preset shader filenames against `shader_dir` and validates every path.
    pub fn resolve_paths(self, shader_dir: &Path) -> Result<Vec<String>, String> {
        let raw: Vec<String> = self
            .files()
            .iter()
            .map(|name| shader_dir.join(name).to_string_lossy().into_owned())
            .collect();
        validate_shader_paths(&raw)
    }
}

/// Validates shader file paths before passing them to `libmpv` `glsl-shaders` via
/// `MPV_FORMAT_NODE_ARRAY` (prevents empty items, control chars, NUL, and `..` traversal).
pub fn validate_shader_paths(paths: &[String]) -> Result<Vec<String>, String> {
    let mut validated = Vec::with_capacity(paths.len());
    for raw in paths {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return Err("shader path must not be empty".to_string());
        }
        if trimmed.chars().any(|c| c.is_control()) {
            return Err(format!("shader path contains control character: {trimmed:?}"));
        }
        let path = Path::new(trimmed);
        if path
            .components()
            .any(|c| matches!(c, Component::ParentDir))
        {
            return Err(format!(
                "shader path must not contain parent traversal (`..`): {trimmed}"
            ));
        }
        let ext = path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        if !matches!(ext.as_str(), "glsl" | "hook") {
            return Err(format!(
                "shader path must end with .glsl or .hook: {trimmed}"
            ));
        }
        validated.push(trimmed.to_string());
    }
    Ok(validated)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shader_presets_exclude_gpl_fsrcnnx_and_resolve_cleanly() {
        let dir = Path::new("/opt/venire/shaders");
        for preset in ShaderPreset::ALL {
            for file in preset.files() {
                assert!(
                    !file.to_ascii_lowercase().contains("fsrcnn"),
                    "GPLv3 FSRCNNX must never be bundled: {file}"
                );
            }
            let resolved = preset.resolve_paths(dir).expect("preset resolves");
            assert_eq!(resolved.len(), preset.files().len());
        }
        assert_eq!(ShaderPreset::Off.files().len(), 0);
        assert_eq!(
            ShaderPreset::Anime4kModeAHq.for_battery_or_mobile(),
            ShaderPreset::Anime4kModeAFast
        );
        assert_eq!(
            ShaderPreset::GeneralHq.for_battery_or_mobile(),
            ShaderPreset::LightSharpenCas
        );
    }

    #[test]
    fn validate_shader_paths_rejects_unsafe_inputs() {
        assert!(validate_shader_paths(&["".to_string()]).is_err());
        assert!(validate_shader_paths(&["/tmp/../evil.glsl".to_string()]).is_err());
        assert!(validate_shader_paths(&["/tmp/bad\0.glsl".to_string()]).is_err());
        assert!(validate_shader_paths(&["/tmp/bad\n.glsl".to_string()]).is_err());
        assert!(validate_shader_paths(&["/tmp/script.lua".to_string()]).is_err());
        assert_eq!(
            validate_shader_paths(&["/tmp/a:b.glsl".to_string(), "/tmp/c.hook".to_string()])
                .expect("colon path allowed with MPV_FORMAT_NODE_ARRAY"),
            vec!["/tmp/a:b.glsl", "/tmp/c.hook"]
        );
    }
}
