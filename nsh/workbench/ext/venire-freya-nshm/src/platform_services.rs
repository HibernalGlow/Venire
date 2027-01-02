//! Thin `nshm` adapter for `NSH-75` non-UI platform services.
//!
//! All domain state machines, validation rules, credential redaction, and throttling policies
//! live in `core/venire_state_core::domain::platform_services` (single source of truth).
//! This module performs only JSON envelope adaptation, `freya_core` MediaStore path reuse,
//! and atomic desktop file export (`tmp -> rename`).

use std::fs;
use std::path::PathBuf;

use freya_core::resolve_android_mediastore_relative_path;
use nsh_core::prelude::*;
use serde::Serialize;
use serde_json::json;
use venire_state_core::domain::platform_services::{
    BackgroundSessionEvent, BackgroundSessionSnapshot, DeviceRuntimeSnapshot, PlatformKind,
    ProxyConfigInput, ProxyValidationError, evaluate_download_policy, evaluate_proxy_config,
    reduce_background_session, validate_proxy_url,
};

use crate::{err_envelope, ok_envelope};

fn parse_platform_kind(raw: &str) -> PlatformKind {
    match raw.trim().to_ascii_lowercase().as_str() {
        "android" => PlatformKind::Android,
        "macos" | "darwin" => PlatformKind::Macos,
        "ios" => PlatformKind::Ios,
        "windows" => PlatformKind::Windows,
        "linux" => PlatformKind::Linux,
        _ => PlatformKind::Unknown,
    }
}

fn proxy_error_code(err: ProxyValidationError) -> &'static str {
    match err {
        ProxyValidationError::Empty => "EMPTY",
        ProxyValidationError::ContainsWhitespace => "CONTAINS_WHITESPACE",
        ProxyValidationError::InvalidUrl => "INVALID_URL",
        ProxyValidationError::UnsupportedScheme => "UNSUPPORTED_SCHEME",
        ProxyValidationError::MissingHost => "MISSING_HOST",
        ProxyValidationError::InvalidPort => "INVALID_PORT",
        ProxyValidationError::UnexpectedQueryOrFragment => "UNEXPECTED_QUERY_OR_FRAGMENT",
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
struct ProxyValidationPayload {
    valid: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    scheme: Option<&'static str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    host: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    port: Option<u16>,
    has_credentials: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    redacted_endpoint: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error_code: Option<&'static str>,
}

/// Thin `nshm` Facade for `NSH-75` non-UI platform native services.
#[module]
pub struct FreyaPlatformFacade;

#[module]
impl FreyaPlatformFacade {
    /// Plans a gallery save target using `freya_core::resolve_android_mediastore_relative_path`.
    pub fn gallery_plan_save(
        local_path: String,
        media_kind: String,
        app_name: String,
        unified_downloads: bool,
        platform: String,
    ) -> String {
        let local = local_path.trim();
        if local.is_empty() || local.contains('\0') {
            return err_envelope("INVALID_PATH: local_path must be non-empty");
        }
        let target =
            resolve_android_mediastore_relative_path(&media_kind, &app_name, unified_downloads);
        let plat = parse_platform_kind(&platform);
        let (uses_mediastore, relative_path) = match plat {
            PlatformKind::Android => (true, target.relative_path),
            PlatformKind::Macos => {
                let app = app_name.trim();
                let rel = if app.is_empty() {
                    "Downloads/Freya".to_owned()
                } else {
                    format!("Downloads/Freya/{app}")
                };
                (false, rel)
            }
            _ => (false, target.relative_path),
        };
        ok_envelope(json!({
            "platform": plat,
            "collection": target.collection.root_folder(),
            "relativePath": relative_path,
            "usesMediaStore": uses_mediastore,
        }))
    }

    /// Atomically exports a local media file to a desktop directory (e.g. `~/Downloads/Freya`).
    pub fn gallery_export_desktop(
        local_path: String,
        export_dir: String,
        file_name: String,
    ) -> String {
        let src = PathBuf::from(local_path.trim());
        let dir = PathBuf::from(export_dir.trim());
        let name = file_name.trim();
        if local_path.trim().is_empty() || export_dir.trim().is_empty() || name.is_empty() {
            return err_envelope("INVALID_PATH: local_path, export_dir, and file_name are required");
        }
        if name.contains('/') || name.contains('\\') || name == "." || name == ".." {
            return err_envelope("INVALID_PATH: file_name must be a single path segment");
        }
        if !src.exists() {
            return err_envelope("FILE_NOT_FOUND: source file does not exist");
        }
        if let Err(err) = fs::create_dir_all(&dir) {
            return err_envelope(&format!("IO_ERROR: failed to create export_dir: {err}"));
        }
        let dest = dir.join(name);
        let tmp = dir.join(format!(".{name}.tmp"));
        if let Err(err) = fs::copy(&src, &tmp) {
            return err_envelope(&format!("IO_ERROR: failed to stage copy: {err}"));
        }
        if let Err(err) = fs::rename(&tmp, &dest) {
            let _ = fs::remove_file(&tmp);
            return err_envelope(&format!("IO_ERROR: failed to finalize export: {err}"));
        }
        ok_envelope(json!({
            "ok": true,
            "uriOrPath": dest.to_string_lossy().into_owned(),
            "fileName": name,
        }))
    }

    /// Advances the Crux-compatible background download session snapshot in `venire_state_core`.
    pub fn background_session_transition(state_json: String, event_json: String) -> String {
        let current: BackgroundSessionSnapshot = match serde_json::from_str(&state_json) {
            Ok(s) => s,
            Err(err) => return err_envelope(&format!("invalid state_json: {err}")),
        };
        let event: BackgroundSessionEvent = match serde_json::from_str(&event_json) {
            Ok(e) => e,
            Err(err) => return err_envelope(&format!("invalid event_json: {err}")),
        };
        let next = reduce_background_session(&current, event);
        ok_envelope(json!({
            "snapshot": next,
            "requiresForegroundService": next.requires_foreground_service(),
        }))
    }

    /// Validates a proxy URL (`http`, `https`, `socks5`, `socks5h`) via `venire_state_core`.
    pub fn proxy_validate(raw_url: String) -> String {
        let payload = match validate_proxy_url(&raw_url) {
            Ok(valid) => ProxyValidationPayload {
                valid: true,
                scheme: Some(valid.scheme.as_str()),
                host: Some(valid.host),
                port: Some(valid.port),
                has_credentials: valid.has_credentials,
                redacted_endpoint: Some(valid.redacted_endpoint),
                error_code: None,
            },
            Err(err) => ProxyValidationPayload {
                valid: false,
                scheme: None,
                host: None,
                port: None,
                has_credentials: false,
                redacted_endpoint: None,
                error_code: Some(proxy_error_code(err)),
            },
        };
        ok_envelope(payload)
    }

    /// Evaluates effective proxy routing (`forceDirect` bypasses explicit proxy; never leaks secrets).
    pub fn proxy_evaluate_config(config_json: String) -> String {
        let cfg: ProxyConfigInput = match serde_json::from_str(&config_json) {
            Ok(c) => c,
            Err(err) => return err_envelope(&format!("invalid config_json: {err}")),
        };
        let summary = evaluate_proxy_config(&cfg);
        ok_envelope(summary)
    }

    /// Evaluates download throttling policy from a read-only device/battery/network snapshot.
    pub fn device_evaluate_download_policy(
        snapshot_json: String,
        allow_metered: bool,
        low_battery_threshold: u32,
    ) -> String {
        let snap: DeviceRuntimeSnapshot = match serde_json::from_str(&snapshot_json) {
            Ok(s) => s,
            Err(err) => return err_envelope(&format!("invalid snapshot_json: {err}")),
        };
        let threshold = low_battery_threshold.min(100) as u8;
        let decision = evaluate_download_policy(&snap, allow_metered, threshold);
        ok_envelope(json!({
            "platform": snap.platform,
            "osVersion": snap.os_version,
            "batteryLevel": snap.battery_level,
            "isCharging": snap.is_charging,
            "throttle": decision,
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    fn parse(raw: String) -> serde_json::Value {
        serde_json::from_str(&raw).expect("valid json")
    }

    fn mk_proxy(scheme: &str, authority: &str) -> String {
        format!("{scheme}://{authority}")
    }

    #[test]
    fn gallery_plan_and_desktop_export_work() {
        let plan = parse(FreyaPlatformFacade::gallery_plan_save(
            "/tmp/sample.png".to_owned(),
            "image".to_owned(),
            "ptilo".to_owned(),
            false,
            "android".to_owned(),
        ));
        assert_eq!(plan["ok"], true);
        assert_eq!(plan["data"]["usesMediaStore"], true);
        assert_eq!(plan["data"]["relativePath"], "Pictures/Freya/ptilo");

        let mac_plan = parse(FreyaPlatformFacade::gallery_plan_save(
            "/tmp/sample.png".to_owned(),
            "image".to_owned(),
            "ptilo".to_owned(),
            false,
            "macos".to_owned(),
        ));
        assert_eq!(mac_plan["ok"], true);
        assert_eq!(mac_plan["data"]["usesMediaStore"], false);
        assert_eq!(mac_plan["data"]["relativePath"], "Downloads/Freya/ptilo");

        let tmp = tempdir().expect("tempdir");
        let src = tmp.path().join("src.png");
        let export_dir = tmp.path().join("Downloads/Freya");
        fs::write(&src, b"png-data").expect("write src");

        let ok = parse(FreyaPlatformFacade::gallery_export_desktop(
            src.to_string_lossy().into_owned(),
            export_dir.to_string_lossy().into_owned(),
            "exported.png".to_owned(),
        ));
        assert_eq!(ok["ok"], true);
        assert_eq!(
            fs::read(export_dir.join("exported.png")).unwrap(),
            b"png-data"
        );

        let bad_name = parse(FreyaPlatformFacade::gallery_export_desktop(
            src.to_string_lossy().into_owned(),
            export_dir.to_string_lossy().into_owned(),
            "../escape.png".to_owned(),
        ));
        assert_eq!(bad_name["ok"], false);
        assert!(
            bad_name["error"]["message"]
                .as_str()
                .unwrap()
                .contains("INVALID_PATH")
        );

        let missing = parse(FreyaPlatformFacade::gallery_export_desktop(
            tmp.path().join("nope.png").to_string_lossy().into_owned(),
            export_dir.to_string_lossy().into_owned(),
            "x.png".to_owned(),
        ));
        assert_eq!(missing["ok"], false);
        assert!(
            missing["error"]["message"]
                .as_str()
                .unwrap()
                .contains("FILE_NOT_FOUND")
        );
    }

    #[test]
    fn background_session_facade_delegates_to_state_core() {
        let idle = json!({
            "revision": 0,
            "phase": "idle",
            "activeCount": 0,
            "completedCount": 0,
            "downloadedBytes": 0,
            "totalBytes": 0
        })
        .to_string();
        let start = json!({
            "type": "start",
            "session_id": "dl-42",
            "active_count": 2,
            "total_bytes": 4096
        })
        .to_string();
        let r1 = parse(FreyaPlatformFacade::background_session_transition(
            idle, start,
        ));
        assert_eq!(r1["ok"], true);
        assert_eq!(r1["data"]["requiresForegroundService"], true);
        assert_eq!(r1["data"]["snapshot"]["revision"], 1);

        let r2 = parse(FreyaPlatformFacade::background_session_transition(
            r1["data"]["snapshot"].to_string(),
            json!({ "type": "cancel" }).to_string(),
        ));
        assert_eq!(r2["ok"], true);
        assert_eq!(r2["data"]["requiresForegroundService"], false);
        assert_eq!(r2["data"]["snapshot"]["phase"], "cancelled");
        assert_eq!(r2["data"]["snapshot"]["revision"], 2);
    }

    #[test]
    fn proxy_facade_delegates_validation_redaction_and_force_direct() {
        let valid = parse(FreyaPlatformFacade::proxy_validate(mk_proxy(
            "socks5h",
            "u:p@127.0.0.1:7890",
        )));
        assert_eq!(valid["ok"], true);
        assert_eq!(valid["data"]["valid"], true);
        assert_eq!(
            valid["data"]["redactedEndpoint"],
            mk_proxy("socks5h", "***@127.0.0.1:7890")
        );
        assert!(!valid["data"].to_string().contains(":p@"));

        let bad = parse(FreyaPlatformFacade::proxy_validate(mk_proxy(
            "socks5",
            "127.0.0.1:0",
        )));
        assert_eq!(bad["data"]["valid"], false);
        assert_eq!(bad["data"]["errorCode"], "INVALID_PORT");

        let forced = parse(FreyaPlatformFacade::proxy_evaluate_config(
            json!({
                "forceDirect": true,
                "bypassSystemProxy": false,
                "explicitProxyUrl": mk_proxy("socks5h", "127.0.0.1:7890")
            })
            .to_string(),
        ));
        assert_eq!(forced["data"]["effectiveMode"], "direct_forced");
        assert!(forced["data"]["redactedEndpoint"].is_null());
    }

    #[test]
    fn device_policy_facade_preserves_null_battery_on_desktop() {
        let mac = parse(FreyaPlatformFacade::device_evaluate_download_policy(
            json!({
                "platform": "macos",
                "osVersion": "15.2",
                "networkType": "ethernet",
                "isMetered": false,
                "batteryLevel": null,
                "isCharging": null,
                "isPowerSaveMode": false
            })
            .to_string(),
            false,
            15,
        ));
        assert_eq!(mac["ok"], true);
        assert!(mac["data"]["batteryLevel"].is_null());
        assert_eq!(mac["data"]["throttle"]["decision"], "allow");

        let metered = parse(FreyaPlatformFacade::device_evaluate_download_policy(
            json!({
                "platform": "android",
                "networkType": "cellular",
                "batteryLevel": 80,
                "isCharging": false
            })
            .to_string(),
            false,
            15,
        ));
        assert_eq!(metered["data"]["throttle"]["decision"], "pause_metered");
    }
}
