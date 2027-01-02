use serde::Deserialize;
use serde_json::Value;
use venire_state_core::domain::shape_config::{
    ShapeConfig, ShapeConfigSnapshot, ShapePresetId, ShapeRandomTrigger,
};

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ShapeConfigRequest {
    morph_enabled: Option<bool>,
    random_trigger: Option<String>,
    random_interval_seconds: Option<u32>,
    fixed_hero_preset: Option<String>,
    apply_avatars: Option<bool>,
    apply_hero: Option<bool>,
    apply_empty_states: Option<bool>,
    apply_badges: Option<bool>,
    apply_media_accents: Option<bool>,
    launch_seed: Option<i32>,
    periodic_tick: Option<i32>,
}

/// Resolves a canonical M3E `ShapeConfigSnapshot` JSON payload from Rust Core (`NSH-36`).
pub(super) fn request(raw: &str) -> Result<Value, String> {
    let trimmed = raw.trim();
    let req: ShapeConfigRequest = if trimmed.is_empty() {
        ShapeConfigRequest::default()
    } else {
        serde_json::from_str(trimmed).map_err(|e| format!("invalid_shape_config_request: {e}"))?
    };

    let defaults = ShapeConfig::default();
    let config = ShapeConfig {
        morph_enabled: req.morph_enabled.unwrap_or(defaults.morph_enabled),
        random_trigger: ShapeRandomTrigger::parse(req.random_trigger.as_deref()),
        random_interval_seconds: req
            .random_interval_seconds
            .unwrap_or(defaults.random_interval_seconds),
        fixed_hero_preset: ShapePresetId::parse(req.fixed_hero_preset.as_deref()),
        apply_avatars: req.apply_avatars.unwrap_or(defaults.apply_avatars),
        apply_hero: req.apply_hero.unwrap_or(defaults.apply_hero),
        apply_empty_states: req.apply_empty_states.unwrap_or(defaults.apply_empty_states),
        apply_badges: req.apply_badges.unwrap_or(defaults.apply_badges),
        apply_media_accents: req
            .apply_media_accents
            .unwrap_or(defaults.apply_media_accents),
        launch_seed: req.launch_seed.unwrap_or(defaults.launch_seed),
        periodic_tick: req.periodic_tick.unwrap_or(defaults.periodic_tick),
    };

    let snapshot = ShapeConfigSnapshot::build(config);
    serde_json::to_value(snapshot).map_err(|e| format!("serialize_shape_config_failed: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn shape_config_bridge_returns_canonical_default_snapshot() {
        let res = request("").unwrap();
        assert_eq!(res["schemaVersion"], 1);
        assert_eq!(res["totalShapes"], 35);
        assert_eq!(res["widgetPoolCount"], 31);
        assert_eq!(res["config"]["morphEnabled"], true);
        assert_eq!(res["config"]["randomTrigger"], "ON_LAUNCH");
        assert_eq!(res["config"]["randomIntervalSeconds"], 30);
        assert_eq!(res["config"]["fixedHeroPreset"], "COOKIE_12_SIDED");
        assert_eq!(res["entityShapes"]["album"], "bun");
        assert_eq!(res["entityShapes"]["itemOrCreator"], "circle");
        assert_eq!(res["entityShapes"]["activeOrPlaying"], "triangle");
        assert_eq!(res["entityShapes"]["collectionOrPool"], "ghostish");
        assert_eq!(res["entityShapes"]["honorScoreSelected"], "cookie12Sided");
        assert_eq!(res["entityShapes"]["destructiveClear"], "cookie9Sided");
    }

    #[test]
    fn shape_config_bridge_clamps_interval_and_gates_surfaces() {
        let res = request(
            &json!({
                "morphEnabled": true,
                "randomTrigger": "PERIODIC",
                "randomIntervalSeconds": 2,
                "fixedHeroPreset": "FLOWER",
                "applyBadges": false,
                "applyEmptyStates": false,
                "launchSeed": 1,
                "periodicTick": 3
            })
            .to_string(),
        )
        .unwrap();

        assert_eq!(res["config"]["randomIntervalSeconds"], 5);
        assert_eq!(res["config"]["randomTrigger"], "PERIODIC");
        assert_eq!(res["config"]["fixedHeroPreset"], "FLOWER");
        assert!(res["resolvedSurfaces"]["badge"].is_null());
        assert!(res["resolvedSurfaces"]["emptyState"].is_null());
        assert!(res["resolvedSurfaces"]["hero"].is_string());
        assert!(res["resolvedSurfaces"]["avatar"].is_string());
    }

    #[test]
    fn shape_config_bridge_disables_all_surfaces_when_morph_off() {
        let res = request(&json!({ "morphEnabled": false }).to_string()).unwrap();
        for (_surface, val) in res["resolvedSurfaces"].as_object().unwrap() {
            assert!(val.is_null());
        }
    }

    #[test]
    fn shape_config_bridge_rejects_malformed_json() {
        let err = request("{bad").unwrap_err();
        assert!(err.starts_with("invalid_shape_config_request:"));
    }
}
