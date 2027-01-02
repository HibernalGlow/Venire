//! Strongly-typed NSH Native Module (`nshm`) facade for `ptilo-gesture` (`NSH-50`).
//!
//! Forwards gesture template queries, config persistence, throttled live preview,
//! and final stroke recognition directly to `ptilo-engine` / `ptilo-core` without
//! duplicating any direction-chain or Protractor matching logic in NSH TSX.

use nsh_core::prelude::*;
use serde::Deserialize;

use crate::facades::{dispatch_facade_async, normalize_json_object_params};
use crate::json_escape;

fn invalid_argument_json(message: &str) -> String {
    format!(
        "{{\"ok\":false,\"error\":{{\"code\":\"INVALID_ARGUMENT\",\"message\":{}}}}}",
        json_escape(message)
    )
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct GestureSamplePoint {
    x: f64,
    y: f64,
    #[serde(default)]
    timestamp_ms: f64,
}

fn validate_points_json(points_json: &str) -> Result<String, String> {
    let trimmed = points_json.trim();
    if trimmed.is_empty() {
        return Err("points_json must not be empty".to_owned());
    }
    let points: Vec<GestureSamplePoint> = serde_json::from_str(trimmed)
        .map_err(|err| format!("points_json must be a JSON array of {{x,y,timestampMs}}: {err}"))?;
    if points.is_empty() {
        return Err("points_json must contain at least one sample point".to_owned());
    }
    for (idx, pt) in points.iter().enumerate() {
        if !pt.x.is_finite() || !pt.y.is_finite() || !pt.timestamp_ms.is_finite() {
            return Err(format!("point[{idx}] coordinates and timestampMs must be finite"));
        }
    }
    Ok(trimmed.to_owned())
}

fn validate_scopes_json(active_scopes_json: &str) -> Result<String, String> {
    let trimmed = active_scopes_json.trim();
    if trimmed.is_empty() {
        return Ok("[\"global\"]".to_owned());
    }
    let scopes: Vec<String> = serde_json::from_str(trimmed)
        .map_err(|err| format!("active_scopes_json must be a JSON string array: {err}"))?;
    let cleaned: Vec<String> = scopes
        .into_iter()
        .map(|s| s.trim().to_owned())
        .filter(|s| !s.is_empty())
        .collect();
    if cleaned.is_empty() {
        return Ok("[\"global\"]".to_owned());
    }
    serde_json::to_string(&cleaned).map_err(|err| err.to_string())
}

pub(crate) fn encode_stroke_params(
    points_json: &str,
    active_scopes_json: &str,
) -> Result<String, String> {
    let points = validate_points_json(points_json)?;
    let scopes = validate_scopes_json(active_scopes_json)?;
    Ok(format!(
        "{{\"points\":{points},\"activeScopes\":{scopes}}}"
    ))
}

pub(crate) fn encode_config_set_params(config_json: &str) -> Result<String, String> {
    let normalized = normalize_json_object_params(config_json)?;
    let parsed: serde_json::Value = serde_json::from_str(&normalized)
        .map_err(|err| format!("config_json must be valid JSON object: {err}"))?;
    if !parsed.is_object() {
        return Err("config_json must be a JSON object".to_owned());
    }
    if parsed.get("config").is_some() {
        Ok(normalized)
    } else {
        Ok(format!("{{\"config\":{normalized}}}"))
    }
}

/// Typed `nshm` facade for `ptilo-gesture` RPCs (`gesture.*`).
#[module]
pub struct PtiloGestureFacade;

#[module]
impl PtiloGestureFacade {
    /// Lists all built-in and custom gesture templates via `gesture.templates`.
    pub async fn gesture_templates() -> String {
        dispatch_facade_async("gesture.templates", "{}".to_owned()).await
    }

    /// Reads the persisted gesture engine config via `gesture.config.get`.
    pub async fn gesture_config_get() -> String {
        dispatch_facade_async("gesture.config.get", "{}".to_owned()).await
    }

    /// Persists the gesture engine config (bindings, thresholds, custom templates) via `gesture.config.set`.
    pub async fn gesture_config_set(config_json: String) -> String {
        match encode_config_set_params(&config_json) {
            Ok(params) => dispatch_facade_async("gesture.config.set", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Submits an in-progress sampled trajectory for throttled live preview via `gesture.preview`.
    pub async fn gesture_preview(points_json: String, active_scopes_json: String) -> String {
        match encode_stroke_params(&points_json, &active_scopes_json) {
            Ok(params) => dispatch_facade_async("gesture.preview", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Submits a completed sampled trajectory for final recognition & binding dispatch via `gesture.recognize`.
    pub async fn gesture_recognize(points_json: String, active_scopes_json: String) -> String {
        match encode_stroke_params(&points_json, &active_scopes_json) {
            Ok(params) => dispatch_facade_async("gesture.recognize", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::dispatch_blocking;
    use crate::facades::normalize_rpc_envelope;

    #[test]
    fn encodes_and_validates_gesture_stroke_and_config_params() {
        let params = encode_stroke_params(
            r#"[{"x":0,"y":0,"timestampMs":0},{"x":120,"y":0,"timestampMs":80}]"#,
            r#"["detail","global"]"#,
        )
        .expect("valid stroke params");
        assert!(params.contains("\"points\":["));
        assert!(params.contains("\"activeScopes\":[\"detail\",\"global\"]"));

        // Blank scopes default to ["global"].
        let default_scope = encode_stroke_params(
            r#"[{"x":1,"y":2,"timestampMs":10}]"#,
            "   ",
        )
        .expect("default global scope");
        assert!(default_scope.contains("\"activeScopes\":[\"global\"]"));

        assert!(encode_stroke_params("[]", "[]").is_err());
        assert!(encode_stroke_params("   ", "[]").is_err());
        assert!(encode_stroke_params("not-json", "[]").is_err());
        assert!(encode_stroke_params(r#"[{"x":1,"y":2}]"#, "bad-scopes").is_err());

        // Config wrapping preserves caller envelope or wraps bare config object.
        let wrapped = encode_config_set_params(r#"{"minScoreThreshold":0.8}"#).unwrap();
        assert_eq!(wrapped, r#"{"config":{"minScoreThreshold":0.8}}"#);
        let already = encode_config_set_params(r#"{"config":{"minScoreThreshold":0.8}}"#).unwrap();
        assert_eq!(already, r#"{"config":{"minScoreThreshold":0.8}}"#);
        assert!(encode_config_set_params("[]").is_err());
        assert!(encode_config_set_params("{broken").is_err());
    }

    #[test]
    fn dispatches_live_gesture_templates_and_config_get() {
        let templates_raw = normalize_rpc_envelope(dispatch_blocking("gesture.templates", "{}"));
        assert!(
            templates_raw.starts_with("{\"ok\":true,\"data\":["),
            "unexpected gesture.templates reply: {templates_raw}"
        );
        assert!(
            templates_raw.contains("gesture.circle_cw"),
            "expected canonical gesture.circle_cw in templates: {templates_raw}"
        );

        let cfg_raw = normalize_rpc_envelope(dispatch_blocking("gesture.config.get", "{}"));
        assert!(
            cfg_raw.contains("\"ok\":true"),
            "unexpected gesture.config.get reply: {cfg_raw}"
        );

        let preview_params = encode_stroke_params(
            r#"[{"x":0,"y":0,"timestampMs":0},{"x":40,"y":0,"timestampMs":20},{"x":80,"y":0,"timestampMs":40},{"x":120,"y":0,"timestampMs":60},{"x":160,"y":0,"timestampMs":80}]"#,
            r#"["global"]"#,
        )
        .unwrap();
        let preview_raw = normalize_rpc_envelope(dispatch_blocking("gesture.preview", &preview_params));
        assert!(
            preview_raw.contains("\"ok\":true"),
            "unexpected gesture.preview reply: {preview_raw}"
        );
    }
}
