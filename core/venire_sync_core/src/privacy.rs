//! Pure zero-IO credential stripping matching `vendor/ptilo/.../cloud_and_oauth/privacy.rs` (NSH-58).
//!
//! Single source of truth for canonical sync payload sanitization:
//! - Case-insensitive, separator-insensitive (`-` / `_` stripped) segment check on `.`-split keys.
//! - Intercepts `ptiloaccount`, `authorization`, `sessionid`, `syncsecrets`, `syncconfig`,
//!   `cookie`, `cookies`, plus suffixes `password`, `apikey`, `secret`, and `token` (exempting `shapetoken`).
//! - Preserves boolean presence flags `hasWebDavPassword` and `hasGithubToken`.
//! - Recursively sanitizes embedded JSON strings starting with `{` or `[` up to depth 128,
//!   re-encoding only when modified so equality and content fingerprints are preserved.

use serde_json::Value;

const MAX_SANITIZE_DEPTH: usize = 128;

/// Returns `true` when `key` identifies a credential or account-secret field that must
/// be stripped before cloud sync serialization or content fingerprinting.
pub fn is_private_sync_key(key: &str) -> bool {
    let normalized = key.to_ascii_lowercase().replace(['-', '_'], "");
    if matches!(
        normalized.as_str(),
        "haswebdavpassword" | "hasgithubtoken"
    ) {
        return false;
    }
    normalized.split('.').any(|k| {
        matches!(
            k,
            "ptiloaccount"
                | "authorization"
                | "sessionid"
                | "syncsecrets"
                | "syncconfig"
                | "cookie"
                | "cookies"
        ) || k.ends_with("password")
            || k.ends_with("apikey")
            || k.ends_with("secret")
            || k.ends_with("secretvalue")
            || k.ends_with("cookie")
            || k.ends_with("cookies")
            || (k.ends_with("token") && k != "shapetoken")
    })
}

/// Recursively strips sensitive credentials from a JSON value in place.
/// Returns `true` if any key or embedded JSON string was modified.
pub fn strip_cloud_credentials(value: &mut Value) -> bool {
    fn visit(value: &mut Value, depth: usize) -> bool {
        if depth > MAX_SANITIZE_DEPTH {
            *value = Value::Null;
            return true;
        }
        match value {
            Value::Object(map) => {
                let size = map.len();
                map.retain(|k, _| !is_private_sync_key(k));
                let mut changed = size != map.len();
                for child in map.values_mut() {
                    changed |= visit(child, depth + 1);
                }
                changed
            }
            Value::Array(items) => {
                let mut changed = false;
                for item in items {
                    changed |= visit(item, depth + 1);
                }
                changed
            }
            Value::String(text) if text.trim_start().starts_with(['{', '[']) => {
                if let Ok(mut inner) = serde_json::from_str::<Value>(text)
                    && visit(&mut inner, depth + 1)
                {
                    *text = inner.to_string();
                    return true;
                }
                false
            }
            _ => false,
        }
    }
    visit(value, 0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn matches_ptilo_privacy_key_rules_and_exemptions() {
        for blocked in [
            "ptiloAccount",
            "ptilo_account",
            "sessionId",
            "session-id",
            "syncConfig",
            "syncSecrets",
            "authorization",
            "cookie",
            "cookies",
            "sessionCookie",
            "webDavPassword",
            "api_key",
            "clientSecret",
            "accessToken",
            "githubToken",
            "nested.apiKey",
        ] {
            assert!(is_private_sync_key(blocked), "expected blocked: {blocked}");
        }

        for allowed in [
            "shapeToken",
            "shapetoken",
            "hasWebDavPassword",
            "hasGithubToken",
            "appearance.themeMode",
            "futurePluginExt",
        ] {
            assert!(!is_private_sync_key(allowed), "expected allowed: {allowed}");
        }
    }

    #[test]
    fn strips_nested_and_embedded_json_secrets_without_mutating_clean_strings() {
        let clean_json = r#"{"theme":"dark","shapeToken":"round"}"#;
        let mut payload = json!({
            "ptiloAccount": { "user": "alice" },
            "sessionId": "sess-1",
            "syncConfig": { "provider": "WEBDAV" },
            "hasWebDavPassword": true,
            "hasGithubToken": false,
            "shapeToken": "round",
            "settingsJson": r#"{"apiKey":"k123","theme":"dark","shapeToken":"round"}"#,
            "cleanJson": clean_json,
            "futureExt": { "keep": 1 }
        });

        assert!(strip_cloud_credentials(&mut payload));
        let obj = payload.as_object().unwrap();
        assert!(!obj.contains_key("ptiloAccount"));
        assert!(!obj.contains_key("sessionId"));
        assert!(!obj.contains_key("syncConfig"));
        assert_eq!(obj["hasWebDavPassword"], json!(true));
        assert_eq!(obj["hasGithubToken"], json!(false));
        assert_eq!(obj["shapeToken"], json!("round"));
        assert_eq!(obj["futureExt"], json!({ "keep": 1 }));
        // Embedded JSON string stripped secret while preserving safe keys
        let inner: Value = serde_json::from_str(obj["settingsJson"].as_str().unwrap()).unwrap();
        assert!(inner.get("apiKey").is_none());
        assert_eq!(inner["theme"], json!("dark"));
        assert_eq!(inner["shapeToken"], json!("round"));
        // Clean JSON string stays byte-for-byte untouched
        assert_eq!(obj["cleanJson"].as_str().unwrap(), clean_json);
    }

    #[test]
    fn truncates_values_beyond_max_depth() {
        let mut v = json!("leaf");
        for _ in 0..=MAX_SANITIZE_DEPTH {
            v = json!({ "n": v });
        }
        assert!(strip_cloud_credentials(&mut v));
        assert!(v.to_string().contains("null"));
    }
}
