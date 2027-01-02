//! Serializable theme-pack registry, capabilities, layout tokens, and seed resolution
//! for Venire (`material_3_expressive`, `venire_energy`, `yoin_expressive`).
//!
//! Framework-agnostic Rust source of truth (ADR-0028):
//! - Zero dependencies on Flutter, NSH, FRB, UniFFI, or any GUI runtime.
//! - Mirrors `nsh/packages/venire-ui/src/tokens/theme_packs.ts`.

use serde::{Deserialize, Serialize};

/// Schema version for cross-engine serialization compatibility.
pub const THEME_PACK_SCHEMA_VERSION: u32 = 1;

/// Canonical theme pack identifiers.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum ThemePackId {
    #[serde(rename = "material_3_expressive")]
    Expressive,
    #[serde(rename = "venire_energy")]
    Energy,
    #[serde(rename = "yoin_expressive")]
    Yoin,
}

impl ThemePackId {
    pub const ALL: [Self; 3] = [Self::Expressive, Self::Energy, Self::Yoin];

    pub const fn as_token(self) -> &'static str {
        match self {
            Self::Expressive => "material_3_expressive",
            Self::Energy => "venire_energy",
            Self::Yoin => "yoin_expressive",
        }
    }

    pub const fn ui_mode(self) -> &'static str {
        match self {
            Self::Expressive => "calm_m3e",
            Self::Energy => "energy",
            Self::Yoin => "yoin",
        }
    }

    /// Parses canonical IDs and legacy aliases; unknown/empty values fall back to `Expressive`.
    pub fn parse(raw: Option<&str>) -> Self {
        let normalized = raw.unwrap_or("").trim().to_ascii_lowercase();
        match normalized.as_str() {
            "yoin" | "yoin_expressive" | "tinted_rooms" => Self::Yoin,
            "energy" | "venire_energy" => Self::Energy,
            "material_3_expressive" | "calm_m3e" | "expressive" | "m3e" => Self::Expressive,
            _ => Self::Expressive,
        }
    }
}

/// Declarative capability flags advertised by each theme pack.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ThemePackCapabilities {
    pub scheme_variant: String,
    pub default_seed: String,
    pub accepts_dynamic_color: bool,
    pub accepts_custom_seed: bool,
    pub neutral_resting_chrome: bool,
    pub uses_optical_shaders: bool,
    pub supports_multi_hue_nav: bool,
    pub uses_tinted_rooms: bool,
    pub supports_entity_backdrops: bool,
    pub supports_ambient_aurora: bool,
    pub supports_action_glow: bool,
    pub supports_amoled_black: bool,
}

impl ThemePackCapabilities {
    pub fn for_pack(pack: ThemePackId) -> Self {
        match pack {
            ThemePackId::Expressive => Self {
                scheme_variant: "tonalSpot".to_string(),
                default_seed: "#5D7A44".to_string(),
                accepts_dynamic_color: true,
                accepts_custom_seed: true,
                neutral_resting_chrome: false,
                uses_optical_shaders: false,
                supports_multi_hue_nav: false,
                uses_tinted_rooms: false,
                supports_entity_backdrops: true,
                supports_ambient_aurora: false,
                supports_action_glow: true,
                supports_amoled_black: true,
            },
            ThemePackId::Energy => Self {
                scheme_variant: "tonalSpot".to_string(),
                default_seed: "#3186FF".to_string(),
                accepts_dynamic_color: false,
                accepts_custom_seed: false,
                neutral_resting_chrome: true,
                uses_optical_shaders: true,
                supports_multi_hue_nav: true,
                uses_tinted_rooms: false,
                supports_entity_backdrops: false,
                supports_ambient_aurora: false,
                supports_action_glow: false,
                supports_amoled_black: true,
            },
            ThemePackId::Yoin => Self {
                scheme_variant: "expressive".to_string(),
                default_seed: "#6750A4".to_string(),
                accepts_dynamic_color: true,
                accepts_custom_seed: true,
                neutral_resting_chrome: false,
                uses_optical_shaders: true,
                supports_multi_hue_nav: false,
                uses_tinted_rooms: true,
                supports_entity_backdrops: true,
                supports_ambient_aurora: true,
                supports_action_glow: true,
                supports_amoled_black: true,
            },
        }
    }
}

/// Shared layout & interaction tokens per theme pack.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ThemePackTokens {
    pub room_gap: u32,
    pub room_radius: u32,
    pub room_top_tint_alpha: f32,
    pub list_group_outer: u32,
    pub list_group_inner: u32,
    pub list_group_gap: u32,
    pub nav_item_radius: u32,
    pub chip_radius: u32,
    pub hover_alpha: f32,
    pub press_alpha: f32,
}

impl ThemePackTokens {
    pub const fn for_pack(pack: ThemePackId) -> Self {
        match pack {
            ThemePackId::Expressive => Self {
                room_gap: 0,
                room_radius: 0,
                room_top_tint_alpha: 0.0,
                list_group_outer: 16,
                list_group_inner: 4,
                list_group_gap: 2,
                nav_item_radius: 10,
                chip_radius: 999,
                hover_alpha: 0.08,
                press_alpha: 0.12,
            },
            ThemePackId::Energy => Self {
                room_gap: 0,
                room_radius: 0,
                room_top_tint_alpha: 0.0,
                list_group_outer: 16,
                list_group_inner: 4,
                list_group_gap: 2,
                nav_item_radius: 14,
                chip_radius: 999,
                hover_alpha: 0.08,
                press_alpha: 0.12,
            },
            ThemePackId::Yoin => Self {
                room_gap: 8,
                room_radius: 28,
                room_top_tint_alpha: 0.42,
                list_group_outer: 20,
                list_group_inner: 4,
                list_group_gap: 2,
                nav_item_radius: 999,
                chip_radius: 999,
                hover_alpha: 0.08,
                press_alpha: 0.12,
            },
        }
    }
}

/// Source attribution for a resolved theme seed color.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SeedSource {
    CustomSeedColor,
    Preset,
    SystemAccent,
    PtiloSage,
    PackDefault,
}

/// Output of deterministic theme seed resolution.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SeedResolution {
    pub seed: String,
    pub source: SeedSource,
    pub preset: String,
}

fn normalize_hex(raw: Option<&str>) -> Option<String> {
    let trimmed = raw?.trim();
    if trimmed.len() == 7
        && trimmed.starts_with('#')
        && trimmed.bytes().skip(1).all(|b| b.is_ascii_hexdigit())
    {
        Some(trimmed.to_ascii_uppercase())
    } else {
        None
    }
}

fn preset_seed(preset: &str) -> Option<&'static str> {
    match preset {
        "ptiloSage" => Some("#5D7A44"),
        "fuyunjian" => Some("#4F6D7A"),
        "rossiCrimson" => Some("#B3261E"),
        "emeraldMist" => Some("#2E6F5E"),
        "sakuraClay" => Some("#9C4146"),
        "indigoNight" => Some("#3E5BA9"),
        "energy" => Some("#3186FF"),
        _ => None,
    }
}

/// Resolves the effective seed color honoring pack capability boundaries:
/// - `Energy`: always forces preset `"energy"` and `#3186FF`.
/// - `Expressive` / `Yoin`: `custom_seed` > non-system preset > `system_accent` > pack default.
///   (`Expressive` falls back to `#5D7A44` / `PtiloSage`; `Yoin` falls back to `#6750A4` / `PackDefault`.)
pub fn resolve_seed(
    pack: ThemePackId,
    preset: Option<&str>,
    custom_seed: Option<&str>,
    system_accent: Option<&str>,
    use_dynamic: bool,
) -> SeedResolution {
    if pack == ThemePackId::Energy {
        return SeedResolution {
            seed: "#3186FF".to_string(),
            source: SeedSource::Preset,
            preset: "energy".to_string(),
        };
    }

    let raw_preset = preset.unwrap_or("").trim();
    let effective_preset = if use_dynamic || raw_preset == "system" {
        "system"
    } else if preset_seed(raw_preset).is_some() {
        raw_preset
    } else if pack == ThemePackId::Yoin {
        "system"
    } else {
        "ptiloSage"
    };

    if let Some(custom) = normalize_hex(custom_seed) {
        return SeedResolution {
            seed: custom,
            source: SeedSource::CustomSeedColor,
            preset: effective_preset.to_string(),
        };
    }

    if effective_preset != "system" {
        if let Some(hex) = preset_seed(effective_preset) {
            return SeedResolution {
                seed: hex.to_string(),
                source: SeedSource::Preset,
                preset: effective_preset.to_string(),
            };
        }
    }

    if let Some(sys) = normalize_hex(system_accent) {
        return SeedResolution {
            seed: sys,
            source: SeedSource::SystemAccent,
            preset: effective_preset.to_string(),
        };
    }

    match pack {
        ThemePackId::Yoin => SeedResolution {
            seed: "#6750A4".to_string(),
            source: SeedSource::PackDefault,
            preset: effective_preset.to_string(),
        },
        _ => SeedResolution {
            seed: "#5D7A44".to_string(),
            source: SeedSource::PtiloSage,
            preset: effective_preset.to_string(),
        },
    }
}

/// Complete serializable theme-pack snapshot exported across engines.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ThemePackSnapshot {
    pub schema_version: u32,
    pub pack: ThemePackId,
    pub ui_mode: String,
    pub capabilities: ThemePackCapabilities,
    pub tokens: ThemePackTokens,
}

impl ThemePackSnapshot {
    pub fn for_pack(pack: ThemePackId) -> Self {
        Self {
            schema_version: THEME_PACK_SCHEMA_VERSION,
            pack,
            ui_mode: pack.ui_mode().to_string(),
            capabilities: ThemePackCapabilities::for_pack(pack),
            tokens: ThemePackTokens::for_pack(pack),
        }
    }

    pub fn to_json(&self) -> Result<String, serde_json::Error> {
        serde_json::to_string(self)
    }

    pub fn from_json(raw: &str) -> Result<Self, serde_json::Error> {
        serde_json::from_str(raw)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_aliases_and_unknown_fallback() {
        assert_eq!(ThemePackId::parse(Some("yoin")), ThemePackId::Yoin);
        assert_eq!(
            ThemePackId::parse(Some("YOIN_EXPRESSIVE")),
            ThemePackId::Yoin
        );
        assert_eq!(ThemePackId::parse(Some("tinted_rooms")), ThemePackId::Yoin);
        assert_eq!(ThemePackId::parse(Some("energy")), ThemePackId::Energy);
        assert_eq!(
            ThemePackId::parse(Some("venire_energy")),
            ThemePackId::Energy
        );
        assert_eq!(
            ThemePackId::parse(Some("material_3_expressive")),
            ThemePackId::Expressive
        );
        assert_eq!(
            ThemePackId::parse(Some("calm_m3e")),
            ThemePackId::Expressive
        );
        assert_eq!(
            ThemePackId::parse(Some("expressive")),
            ThemePackId::Expressive
        );
        assert_eq!(ThemePackId::parse(Some("m3e")), ThemePackId::Expressive);
        assert_eq!(ThemePackId::parse(Some("unknown")), ThemePackId::Expressive);
        assert_eq!(ThemePackId::parse(None), ThemePackId::Expressive);
    }

    #[test]
    fn token_table_matches_contract() {
        let m3e = ThemePackTokens::for_pack(ThemePackId::Expressive);
        assert_eq!(m3e.room_gap, 0);
        assert_eq!(m3e.room_radius, 0);
        assert_eq!(m3e.list_group_outer, 16);
        assert_eq!(m3e.nav_item_radius, 10);

        let energy = ThemePackTokens::for_pack(ThemePackId::Energy);
        assert_eq!(energy.room_gap, 0);
        assert_eq!(energy.nav_item_radius, 14);

        let yoin = ThemePackTokens::for_pack(ThemePackId::Yoin);
        assert_eq!(yoin.room_gap, 8);
        assert_eq!(yoin.room_radius, 28);
        assert!((yoin.room_top_tint_alpha - 0.42).abs() < f32::EPSILON);
        assert_eq!(yoin.list_group_outer, 20);
        assert_eq!(yoin.list_group_inner, 4);
        assert_eq!(yoin.list_group_gap, 2);
        assert_eq!(yoin.nav_item_radius, 999);
        assert_eq!(yoin.chip_radius, 999);
        assert!((yoin.hover_alpha - 0.08).abs() < f32::EPSILON);
        assert!((yoin.press_alpha - 0.12).abs() < f32::EPSILON);

        let yoin_caps = ThemePackCapabilities::for_pack(ThemePackId::Yoin);
        assert!(yoin_caps.uses_optical_shaders);
        assert!(yoin_caps.supports_ambient_aurora);
        assert!(yoin_caps.supports_action_glow);
    }

    #[test]
    fn seed_resolution_honors_pack_priorities_and_hex_validation() {
        // Energy forces energy preset & blue seed even with custom/system inputs.
        let energy = resolve_seed(
            ThemePackId::Energy,
            Some("rossiCrimson"),
            Some("#ABCDEF"),
            Some("#123456"),
            true,
        );
        assert_eq!(energy.preset, "energy");
        assert_eq!(energy.seed, "#3186FF");
        assert_eq!(energy.source, SeedSource::Preset);

        // Yoin custom seed wins and normalizes to uppercase.
        let yoin_custom = resolve_seed(
            ThemePackId::Yoin,
            Some("fuyunjian"),
            Some(" #ab12cd "),
            Some("#112233"),
            false,
        );
        assert_eq!(yoin_custom.seed, "#AB12CD");
        assert_eq!(yoin_custom.source, SeedSource::CustomSeedColor);

        // Yoin explicit preset beats system accent.
        let yoin_preset = resolve_seed(
            ThemePackId::Yoin,
            Some("sakuraClay"),
            None,
            Some("#112233"),
            false,
        );
        assert_eq!(yoin_preset.seed, "#9C4146");
        assert_eq!(yoin_preset.source, SeedSource::Preset);

        // Yoin system accent used when dynamic or system preset.
        let yoin_sys = resolve_seed(
            ThemePackId::Yoin,
            Some("fuyunjian"),
            None,
            Some("#2288ff"),
            true,
        );
        assert_eq!(yoin_sys.seed, "#2288FF");
        assert_eq!(yoin_sys.source, SeedSource::SystemAccent);

        // Yoin falls back to #6750A4 packDefault on missing/invalid inputs.
        for bad in [Some("#123"), Some("#12345678"), Some("#GGGGGG"), None] {
            let res = resolve_seed(ThemePackId::Yoin, Some("system"), bad, bad, true);
            assert_eq!(res.seed, "#6750A4");
            assert_eq!(res.source, SeedSource::PackDefault);
        }

        // Expressive falls back to ptiloSage (#5D7A44) on invalid preset/hex.
        let exp = resolve_seed(
            ThemePackId::Expressive,
            Some("nonexistent"),
            Some("#123"),
            None,
            false,
        );
        assert_eq!(exp.preset, "ptiloSage");
        assert_eq!(exp.seed, "#5D7A44");
        assert_eq!(exp.source, SeedSource::Preset);

        let exp_sys_fb = resolve_seed(
            ThemePackId::Expressive,
            Some("system"),
            None,
            Some("#ZZZZZZ"),
            true,
        );
        assert_eq!(exp_sys_fb.seed, "#5D7A44");
        assert_eq!(exp_sys_fb.source, SeedSource::PtiloSage);
    }

    #[test]
    fn snapshot_serializes_roundtrip() {
        for pack in ThemePackId::ALL {
            let snap = ThemePackSnapshot::for_pack(pack);
            assert_eq!(snap.schema_version, THEME_PACK_SCHEMA_VERSION);
            assert_eq!(snap.ui_mode, pack.ui_mode());
            let json = snap.to_json().expect("serialize ThemePackSnapshot");
            let decoded = ThemePackSnapshot::from_json(&json).expect("deserialize");
            assert_eq!(decoded, snap);
        }
    }
}
