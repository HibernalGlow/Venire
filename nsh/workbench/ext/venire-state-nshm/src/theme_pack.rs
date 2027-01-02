use serde::Deserialize;
use serde_json::{Value, json};
use venire_state_core::domain::theme_pack::{ThemePackId, ThemePackSnapshot, resolve_seed};

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ThemePackRequest {
    #[serde(alias = "pack")]
    pack_id: Option<String>,
    preset: Option<String>,
    #[serde(alias = "customSeed")]
    custom_seed_color: Option<String>,
    system_accent: Option<String>,
    #[serde(alias = "dynamicColor")]
    use_dynamic: Option<bool>,
}

/// Resolves a canonical `ThemePackSnapshot` and effective `SeedResolution` from
/// `core/venire_state_core/src/domain/theme_pack.rs` (`NSH-37`).
pub(super) fn request(raw: &str) -> Result<Value, String> {
    let trimmed = raw.trim();
    let req: ThemePackRequest = if trimmed.is_empty() {
        ThemePackRequest::default()
    } else {
        serde_json::from_str(trimmed).map_err(|e| format!("invalid_theme_pack_request: {e}"))?
    };

    let pack = ThemePackId::parse(req.pack_id.as_deref());
    let snapshot = ThemePackSnapshot::for_pack(pack);
    let seed = resolve_seed(
        pack,
        req.preset.as_deref(),
        req.custom_seed_color.as_deref(),
        req.system_accent.as_deref(),
        req.use_dynamic.unwrap_or(false),
    );

    Ok(json!({
        "snapshot": snapshot,
        "seed": seed,
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn theme_pack_bridge_resolves_energy_override_and_capabilities() {
        let res = request(
            &json!({
                "packId": "venire_energy",
                "preset": "rossiCrimson",
                "customSeedColor": "#abcdef",
                "systemAccent": "#123456",
                "useDynamic": true
            })
            .to_string(),
        )
        .unwrap();

        assert_eq!(res["snapshot"]["schemaVersion"], 1);
        assert_eq!(res["snapshot"]["pack"], "venire_energy");
        assert_eq!(res["snapshot"]["uiMode"], "energy");
        assert_eq!(res["snapshot"]["capabilities"]["supportsAmoledBlack"], true);
        assert_eq!(res["snapshot"]["capabilities"]["acceptsDynamicColor"], false);
        assert_eq!(res["seed"]["preset"], "energy");
        assert_eq!(res["seed"]["seed"], "#3186FF");
        assert_eq!(res["seed"]["source"], "preset");
    }

    #[test]
    fn theme_pack_bridge_honors_dynamic_color_and_custom_seed_priority() {
        let custom = request(
            &json!({
                "packId": "material_3_expressive",
                "preset": "system",
                "customSeedColor": " #7b5ea7 ",
                "systemAccent": "#1188ff",
                "useDynamic": true
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(custom["seed"]["seed"], "#7B5EA7");
        assert_eq!(custom["seed"]["source"], "customSeedColor");

        let sys = request(
            &json!({
                "packId": "material_3_expressive",
                "preset": "system",
                "systemAccent": "#2288ff",
                "useDynamic": true
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(sys["seed"]["seed"], "#2288FF");
        assert_eq!(sys["seed"]["source"], "systemAccent");
    }

    #[test]
    fn theme_pack_bridge_empty_and_invalid_hex_fall_back_safely() {
        let empty = request("").unwrap();
        assert_eq!(empty["snapshot"]["pack"], "material_3_expressive");
        assert_eq!(empty["seed"]["seed"], "#5D7A44");

        let bad_yoin = request(
            &json!({
                "packId": "yoin",
                "preset": "system",
                "systemAccent": "#ZZZZZZ",
                "useDynamic": true
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(bad_yoin["snapshot"]["pack"], "yoin_expressive");
        assert_eq!(bad_yoin["seed"]["seed"], "#6750A4");
        assert_eq!(bad_yoin["seed"]["source"], "packDefault");
    }
}
