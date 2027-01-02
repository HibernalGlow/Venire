//! `nshm` Facade for `NSH-75` non-UI platform services:
//! - Gallery save planning (reusing `freya_core::resolve_android_mediastore_relative_path`)
//!   and atomic desktop export
//! - Background download session state machine (`Idle | Running | Paused | Cancelled | Completed`)
//! - SOCKS5 / direct proxy URL validation, credential redaction, and `force_direct` evaluation
//! - Device / battery / network download-throttling policy (battery-less desktop returns `null` safely)
//!
//! All methods return the canonical JSON envelope:
//! `{ "ok": true, "data": ... }` or `{ "ok": false, "error": { "message": "..." } }`.

use std::fs;
use std::path::PathBuf;

use freya_core::resolve_android_mediastore_relative_path;
use nsh_core::prelude::*;
use serde::{Deserialize, Serialize};
use serde_json::json;

use crate::{err_envelope, ok_envelope};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
enum PlatformKind {
    Android,
    Macos,
    Ios,
    Windows,
    Linux,
    Unknown,
}

impl PlatformKind {
    fn parse(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "android" => Self::Android,
            "macos" | "darwin" => Self::Macos,
            "ios" => Self::Ios,
            "windows" => Self::Windows,
            "linux" => Self::Linux,
            _ => Self::Unknown,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
enum BackgroundPhase {
    Idle,
    Running,
    Paused,
    Cancelled,
    Completed,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BackgroundSnapshot {
    #[serde(default)]
    revision: u64,
    phase: BackgroundPhase,
    #[serde(skip_serializing_if = "Option::is_none")]
    session_id: Option<String>,
    #[serde(default)]
    active_count: u32,
    #[serde(default)]
    completed_count: u32,
    #[serde(default)]
    downloaded_bytes: u64,
    #[serde(default)]
    total_bytes: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pause_reason: Option<String>,
}

impl BackgroundSnapshot {
    fn requires_foreground_service(&self) -> bool {
        self.phase == BackgroundPhase::Running && self.active_count > 0
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
enum BackgroundEvent {
    Start {
        session_id: String,
        active_count: u32,
        total_bytes: u64,
    },
    Progress {
        active_count: u32,
        completed_count: u32,
        downloaded_bytes: u64,
        total_bytes: u64,
    },
    Pause {
        reason: String,
    },
    Resume,
    Cancel,
    Complete,
}

fn reduce_session(current: &BackgroundSnapshot, event: BackgroundEvent) -> BackgroundSnapshot {
    let next_rev = current.revision.saturating_add(1);
    match event {
        BackgroundEvent::Start {
            session_id,
            active_count,
            total_bytes,
        } => {
            let trimmed = session_id.trim();
            let sid = (!trimmed.is_empty()).then(|| trimmed.to_owned());
            let phase = if active_count > 0 && sid.is_some() {
                BackgroundPhase::Running
            } else {
                BackgroundPhase::Idle
            };
            BackgroundSnapshot {
                revision: next_rev,
                phase,
                session_id: sid,
                active_count,
                completed_count: 0,
                downloaded_bytes: 0,
                total_bytes,
                pause_reason: None,
            }
        }
        BackgroundEvent::Progress {
            active_count,
            completed_count,
            downloaded_bytes,
            total_bytes,
        } => {
            if matches!(
                current.phase,
                BackgroundPhase::Idle | BackgroundPhase::Cancelled | BackgroundPhase::Completed
            ) {
                return current.clone();
            }
            let clamped = if total_bytes > 0 {
                downloaded_bytes.min(total_bytes)
            } else {
                downloaded_bytes
            };
            let phase = if active_count == 0 && current.phase == BackgroundPhase::Running {
                BackgroundPhase::Completed
            } else {
                current.phase
            };
            BackgroundSnapshot {
                revision: next_rev,
                phase,
                session_id: current.session_id.clone(),
                active_count,
                completed_count,
                downloaded_bytes: clamped,
                total_bytes,
                pause_reason: current.pause_reason.clone(),
            }
        }
        BackgroundEvent::Pause { reason } => {
            if current.phase != BackgroundPhase::Running {
                return current.clone();
            }
            let clean = reason.trim();
            BackgroundSnapshot {
                revision: next_rev,
                phase: BackgroundPhase::Paused,
                session_id: current.session_id.clone(),
                active_count: current.active_count,
                completed_count: current.completed_count,
                downloaded_bytes: current.downloaded_bytes,
                total_bytes: current.total_bytes,
                pause_reason: (!clean.is_empty()).then(|| clean.to_owned()),
            }
        }
        BackgroundEvent::Resume => {
            if current.phase != BackgroundPhase::Paused || current.active_count == 0 {
                return current.clone();
            }
            BackgroundSnapshot {
                revision: next_rev,
                phase: BackgroundPhase::Running,
                session_id: current.session_id.clone(),
                active_count: current.active_count,
                completed_count: current.completed_count,
                downloaded_bytes: current.downloaded_bytes,
                total_bytes: current.total_bytes,
                pause_reason: None,
            }
        }
        BackgroundEvent::Cancel => {
            if matches!(
                current.phase,
                BackgroundPhase::Idle | BackgroundPhase::Cancelled | BackgroundPhase::Completed
            ) {
                return current.clone();
            }
            BackgroundSnapshot {
                revision: next_rev,
                phase: BackgroundPhase::Cancelled,
                session_id: current.session_id.clone(),
                active_count: 0,
                completed_count: current.completed_count,
                downloaded_bytes: current.downloaded_bytes,
                total_bytes: current.total_bytes,
                pause_reason: None,
            }
        }
        BackgroundEvent::Complete => {
            if !matches!(
                current.phase,
                BackgroundPhase::Running | BackgroundPhase::Paused
            ) {
                return current.clone();
            }
            BackgroundSnapshot {
                revision: next_rev,
                phase: BackgroundPhase::Completed,
                session_id: current.session_id.clone(),
                active_count: 0,
                completed_count: current.completed_count,
                downloaded_bytes: current.total_bytes.max(current.downloaded_bytes),
                total_bytes: current.total_bytes,
                pause_reason: None,
            }
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
struct ProxyValidationPayload {
    valid: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    scheme: Option<String>,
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

fn validate_proxy(raw: &str) -> ProxyValidationPayload {
    if raw.is_empty() {
        return ProxyValidationPayload {
            valid: false,
            scheme: None,
            host: None,
            port: None,
            has_credentials: false,
            redacted_endpoint: None,
            error_code: Some("EMPTY"),
        };
    }
    if raw.chars().any(char::is_whitespace) {
        return ProxyValidationPayload {
            valid: false,
            scheme: None,
            host: None,
            port: None,
            has_credentials: false,
            redacted_endpoint: None,
            error_code: Some("CONTAINS_WHITESPACE"),
        };
    }
    if raw.contains('?') || raw.contains('#') {
        return ProxyValidationPayload {
            valid: false,
            scheme: None,
            host: None,
            port: None,
            has_credentials: false,
            redacted_endpoint: None,
            error_code: Some("UNEXPECTED_QUERY_OR_FRAGMENT"),
        };
    }
    let sep = "://";
    let Some((scheme_raw, rest)) = raw.split_once(sep) else {
        return ProxyValidationPayload {
            valid: false,
            scheme: None,
            host: None,
            port: None,
            has_credentials: false,
            redacted_endpoint: None,
            error_code: Some("INVALID_URL"),
        };
    };
    let scheme = scheme_raw.to_ascii_lowercase();
    if !matches!(scheme.as_str(), "http" | "https" | "socks5" | "socks5h") {
        return ProxyValidationPayload {
            valid: false,
            scheme: None,
            host: None,
            port: None,
            has_credentials: false,
            redacted_endpoint: None,
            error_code: Some("UNSUPPORTED_SCHEME"),
        };
    }

    let authority = rest.split('/').next().unwrap_or("");
    let (has_credentials, host_port) = match authority.rsplit_once('@') {
        Some((creds, hp)) => (!creds.is_empty(), hp),
        None => (false, authority),
    };
    if host_port.is_empty() {
        return ProxyValidationPayload {
            valid: false,
            scheme: Some(scheme),
            host: None,
            port: None,
            has_credentials,
            redacted_endpoint: None,
            error_code: Some("MISSING_HOST"),
        };
    }

    let (host, port_str) = if let Some(after_bracket) = host_port.strip_prefix('[') {
        let Some((ipv6, after_end)) = after_bracket.split_once(']') else {
            return ProxyValidationPayload {
                valid: false,
                scheme: Some(scheme),
                host: None,
                port: None,
                has_credentials,
                redacted_endpoint: None,
                error_code: Some("INVALID_URL"),
            };
        };
        let Some(port_part) = after_end.strip_prefix(':') else {
            return ProxyValidationPayload {
                valid: false,
                scheme: Some(scheme),
                host: Some(format!("[{ipv6}]")),
                port: None,
                has_credentials,
                redacted_endpoint: None,
                error_code: Some("INVALID_PORT"),
            };
        };
        (format!("[{ipv6}]"), port_part)
    } else {
        let Some((h, p)) = host_port.rsplit_once(':') else {
            return ProxyValidationPayload {
                valid: false,
                scheme: Some(scheme),
                host: Some(host_port.to_owned()),
                port: None,
                has_credentials,
                redacted_endpoint: None,
                error_code: Some("INVALID_PORT"),
            };
        };
        (h.to_owned(), p)
    };

    if host.is_empty() || host == "[]" {
        return ProxyValidationPayload {
            valid: false,
            scheme: Some(scheme),
            host: None,
            port: None,
            has_credentials,
            redacted_endpoint: None,
            error_code: Some("MISSING_HOST"),
        };
    }

    let Ok(port) = port_str.parse::<u16>() else {
        return ProxyValidationPayload {
            valid: false,
            scheme: Some(scheme),
            host: Some(host),
            port: None,
            has_credentials,
            redacted_endpoint: None,
            error_code: Some("INVALID_PORT"),
        };
    };
    if port == 0 {
        return ProxyValidationPayload {
            valid: false,
            scheme: Some(scheme),
            host: Some(host),
            port: None,
            has_credentials,
            redacted_endpoint: None,
            error_code: Some("INVALID_PORT"),
        };
    }

    let redacted_endpoint = if has_credentials {
        format!("{scheme}{sep}***@{host}:{port}")
    } else {
        format!("{scheme}{sep}{host}:{port}")
    };

    ProxyValidationPayload {
        valid: true,
        scheme: Some(scheme),
        host: Some(host),
        port: Some(port),
        has_credentials,
        redacted_endpoint: Some(redacted_endpoint),
        error_code: None,
    }
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct ProxyConfigInput {
    #[serde(default)]
    force_direct: bool,
    #[serde(default)]
    bypass_system_proxy: bool,
    #[serde(default)]
    explicit_proxy_url: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
enum NetworkType {
    Wifi,
    Cellular,
    Ethernet,
    None,
    Unknown,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct DeviceSnapshotInput {
    platform: String,
    #[serde(default)]
    os_version: Option<String>,
    network_type: NetworkType,
    #[serde(default)]
    is_metered: Option<bool>,
    #[serde(default)]
    battery_level: Option<u8>,
    #[serde(default)]
    is_charging: Option<bool>,
    #[serde(default)]
    is_power_save_mode: Option<bool>,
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
        let plat = PlatformKind::parse(&platform);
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

    /// Advances the background download session state machine and reports foreground-service demand.
    pub fn background_session_transition(state_json: String, event_json: String) -> String {
        let current: BackgroundSnapshot = match serde_json::from_str(&state_json) {
            Ok(s) => s,
            Err(err) => return err_envelope(&format!("invalid state_json: {err}")),
        };
        let event: BackgroundEvent = match serde_json::from_str(&event_json) {
            Ok(e) => e,
            Err(err) => return err_envelope(&format!("invalid event_json: {err}")),
        };
        let next = reduce_session(&current, event);
        ok_envelope(json!({
            "snapshot": next,
            "requiresForegroundService": next.requires_foreground_service(),
        }))
    }

    /// Validates a proxy URL (`http`, `https`, `socks5`, `socks5h`) and redacts credentials.
    pub fn proxy_validate(raw_url: String) -> String {
        ok_envelope(validate_proxy(&raw_url))
    }

    /// Evaluates effective proxy routing (`forceDirect` bypasses explicit proxy; never leaks secrets).
    pub fn proxy_evaluate_config(config_json: String) -> String {
        let cfg: ProxyConfigInput = match serde_json::from_str(&config_json) {
            Ok(c) => c,
            Err(err) => return err_envelope(&format!("invalid config_json: {err}")),
        };
        let raw_explicit = cfg
            .explicit_proxy_url
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty());

        if cfg.force_direct {
            return ok_envelope(json!({
                "effectiveMode": "direct_forced",
                "proxyType": "none",
                "hasExplicitProxy": raw_explicit.is_some(),
                "forceDirect": true,
                "bypassSystemProxy": cfg.bypass_system_proxy,
                "redactedEndpoint": serde_json::Value::Null,
                "validationError": serde_json::Value::Null,
            }));
        }

        if let Some(raw) = raw_explicit {
            let check = validate_proxy(raw);
            if check.valid {
                return ok_envelope(json!({
                    "effectiveMode": "explicit_proxy",
                    "proxyType": check.scheme,
                    "hasExplicitProxy": true,
                    "forceDirect": false,
                    "bypassSystemProxy": cfg.bypass_system_proxy,
                    "redactedEndpoint": check.redacted_endpoint,
                    "validationError": serde_json::Value::Null,
                }));
            }
            return ok_envelope(json!({
                "effectiveMode": if cfg.bypass_system_proxy { "direct_no_system" } else { "system_default" },
                "proxyType": "invalid",
                "hasExplicitProxy": true,
                "forceDirect": false,
                "bypassSystemProxy": cfg.bypass_system_proxy,
                "redactedEndpoint": serde_json::Value::Null,
                "validationError": check.error_code,
            }));
        }

        ok_envelope(json!({
            "effectiveMode": if cfg.bypass_system_proxy { "direct_no_system" } else { "system_default" },
            "proxyType": if cfg.bypass_system_proxy { "none" } else { "system" },
            "hasExplicitProxy": false,
            "forceDirect": false,
            "bypassSystemProxy": cfg.bypass_system_proxy,
            "redactedEndpoint": serde_json::Value::Null,
            "validationError": serde_json::Value::Null,
        }))
    }

    /// Evaluates download throttling policy from a read-only device/battery/network snapshot.
    pub fn device_evaluate_download_policy(
        snapshot_json: String,
        allow_metered: bool,
        low_battery_threshold: u8,
    ) -> String {
        let snap: DeviceSnapshotInput = match serde_json::from_str(&snapshot_json) {
            Ok(s) => s,
            Err(err) => return err_envelope(&format!("invalid snapshot_json: {err}")),
        };
        let decision = if snap.network_type == NetworkType::None {
            json!({ "decision": "pause_offline" })
        } else {
            let metered = snap
                .is_metered
                .unwrap_or(snap.network_type == NetworkType::Cellular);
            if metered && !allow_metered {
                json!({ "decision": "pause_metered" })
            } else if snap.is_power_save_mode == Some(true) && snap.is_charging != Some(true) {
                json!({ "decision": "pause_power_save" })
            } else if let Some(level) = snap.battery_level {
                let clamped = level.min(100);
                if clamped <= low_battery_threshold && snap.is_charging != Some(true) {
                    json!({
                        "decision": "pause_low_battery",
                        "batteryLevel": clamped,
                        "threshold": low_battery_threshold,
                    })
                } else {
                    json!({ "decision": "allow" })
                }
            } else {
                json!({ "decision": "allow" })
            }
        };
        ok_envelope(json!({
            "platform": PlatformKind::parse(&snap.platform),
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
    fn background_session_facade_toggles_foreground_service() {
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
    }

    #[test]
    fn proxy_facade_validates_redacts_and_honors_force_direct() {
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
