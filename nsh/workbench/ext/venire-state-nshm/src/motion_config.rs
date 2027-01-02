use serde::Deserialize;
use serde_json::Value;
use venire_state_core::domain::motion_config::{MotionConfigSnapshot, MotionTier};

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MotionConfigRequest {
    #[serde(alias = "tier")]
    requested_tier: Option<String>,
    legacy_reduced_motion: Option<bool>,
    #[serde(alias = "reducedMotion")]
    system_disable_animations: Option<bool>,
    fallback_tier: Option<String>,
}

/// Resolves a canonical M3E `MotionConfigSnapshot` JSON payload from Rust Core (`NSH-68`).
pub(super) fn request(raw: &str) -> Result<Value, String> {
    let trimmed = raw.trim();
    let req: MotionConfigRequest = if trimmed.is_empty() {
        MotionConfigRequest::default()
    } else {
        serde_json::from_str(trimmed).map_err(|e| format!("invalid_motion_config_request: {e}"))?
    };

    let fallback = MotionTier::try_parse(req.fallback_tier.as_deref()).unwrap_or(MotionTier::Rich);
    let tier = MotionTier::resolve_from_settings(
        req.requested_tier.as_deref(),
        req.legacy_reduced_motion,
        fallback,
    );
    let system_disable = req.system_disable_animations.unwrap_or(false);
    let snapshot = MotionConfigSnapshot::build(tier, system_disable);

    serde_json::to_value(snapshot).map_err(|e| format!("serialize_motion_config_failed: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn motion_config_bridge_returns_canonical_rich_snapshot() {
        let res = request(&json!({ "requestedTier": "rich" }).to_string()).unwrap();
        assert_eq!(res["schemaVersion"], 1);
        assert_eq!(res["effectiveTier"], "rich");
        assert_eq!(res["gpuBudget"]["allowBackdropBlur"], false);
        assert_eq!(res["gpuBudget"]["allowOffscreenPass"], false);
        assert_eq!(res["gpuBudget"]["pauseWhenInvisible"], true);
        assert_eq!(res["gpuBudget"]["preferCompositorOnly"], true);
        assert_eq!(res["gpuBudget"]["maxConcurrentSprings"], 16);
        assert_eq!(res["roles"].as_array().unwrap().len(), 12);
    }

    #[test]
    fn motion_config_bridge_handles_legacy_reduced_motion_and_system_clamp() {
        let reduced = request(&json!({ "legacyReducedMotion": true }).to_string()).unwrap();
        assert_eq!(reduced["effectiveTier"], "reduced");
        assert_eq!(reduced["gpuBudget"]["maxConcurrentSprings"], 0);
        for role in reduced["roles"].as_array().unwrap() {
            assert_eq!(role["enableSpatialTransform"], false);
            assert!(role["durationMs"].as_u64().unwrap() <= 150);
        }

        let clamped = request(
            &json!({
                "requestedTier": "rich",
                "systemDisableAnimations": true
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(clamped["effectiveTier"], "off");
        assert_eq!(clamped["capabilities"]["isOff"], true);
        assert_eq!(clamped["gpuBudget"]["maxConcurrentSprings"], 0);
        for role in clamped["roles"].as_array().unwrap() {
            assert_eq!(role["isInstant"], true);
            assert_eq!(role["durationMs"], 0);
        }
    }

    #[test]
    fn motion_config_bridge_empty_request_defaults_to_rich() {
        let res = request("").unwrap();
        assert_eq!(res["effectiveTier"], "rich");
    }
}
