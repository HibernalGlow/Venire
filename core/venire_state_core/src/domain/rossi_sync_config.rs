//! Crux domain for Rossi Field-Level LWW Settings Merge, Extended Cloud Sync
//! (Plugins + Workspace Layout), and Full Backup/Restore (`NSH-114`).
//!
//! Ported from:
//! - `vendor/rossi/lib/config/global/setting_updated_at.dart`
//! - `vendor/rossi/lib/network/sync/{plugin_sync_merge,workspace_sync_codec,settings_sync_payload}.dart`
//! - `vendor/rossi/lib/database/backup_restore.dart`

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::BTreeMap;

use crate::revision::StateError;

pub const SETTING_UPDATED_AT_KEY: &str = "settingUpdatedAt";
pub const SETTINGS_SYNC_TIME_PATH: &str = "syncSetting.settingsSyncTime";

fn is_ignored_setting_path(path: &str) -> bool {
    path == SETTING_UPDATED_AT_KEY || path == SETTINGS_SYNC_TIME_PATH
}

/// Flattens a settings JSON object into `dot.path -> leaf Value`
/// (exact port of `flattenSettingJson` in `setting_updated_at.dart`).
pub fn flatten_setting_json(map: &Map<String, Value>, prefix: &str) -> BTreeMap<String, Value> {
    let mut out = BTreeMap::new();
    for (k, v) in map {
        let path = if prefix.is_empty() {
            k.clone()
        } else {
            format!("{prefix}.{k}")
        };
        if is_ignored_setting_path(&path) {
            continue;
        }
        if let Value::Object(nested) = v {
            if nested.is_empty() {
                out.insert(path, Value::Object(Map::new()));
            } else {
                out.extend(flatten_setting_json(nested, &path));
            }
        } else {
            out.insert(path, v.clone());
        }
    }
    out
}

pub fn update_setting_updated_at(
    previous: &Map<String, Value>,
    next: &Map<String, Value>,
    current: &BTreeMap<String, i64>,
    now_ms: i64,
) -> BTreeMap<String, i64> {
    let prev_flat = flatten_setting_json(previous, "");
    let next_flat = flatten_setting_json(next, "");
    let mut result = BTreeMap::new();
    for (path, val) in next_flat {
        let changed = prev_flat.get(&path) != Some(&val);
        if changed {
            result.insert(path, now_ms);
        } else if let Some(&ts) = current.get(&path) {
            result.insert(path, ts);
        }
    }
    result
}

pub fn hydrate_setting_updated_at(
    state_json: &Map<String, Value>,
    current: &BTreeMap<String, i64>,
    baseline: i64,
) -> BTreeMap<String, i64> {
    let fallback = baseline.max(0);
    flatten_setting_json(state_json, "")
        .into_keys()
        .map(|path| {
            let ts = current.get(&path).copied().unwrap_or(fallback);
            (path, ts)
        })
        .collect()
}

pub fn set_setting_json_value(root: &mut Map<String, Value>, path: &str, value: Value) {
    let parts: Vec<&str> = path.split('.').filter(|s| !s.is_empty()).collect();
    if parts.is_empty() {
        return;
    }
    let mut node = root;
    for &part in &parts[..parts.len() - 1] {
        let entry = node
            .entry(part.to_string())
            .or_insert_with(|| Value::Object(Map::new()));
        if !entry.is_object() {
            *entry = Value::Object(Map::new());
        }
        node = entry.as_object_mut().expect("object inserted above");
    }
    node.insert(parts[parts.len() - 1].to_string(), value);
}

pub fn remove_setting_paths(root: &mut Map<String, Value>, paths: &[&str]) {
    for &path in paths {
        let parts: Vec<&str> = path.split('.').filter(|s| !s.is_empty()).collect();
        if parts.is_empty() {
            continue;
        }
        let mut node: Option<&mut Map<String, Value>> = Some(root);
        for &part in &parts[..parts.len() - 1] {
            node = node.and_then(|m| m.get_mut(part)).and_then(Value::as_object_mut);
        }
        if let Some(target) = node {
            target.remove(parts[parts.len() - 1]);
        }
    }
}

/// Field-level LWW merge between local and remote settings JSON using per-path timestamps.
pub fn merge_settings_lww(
    local: &Map<String, Value>,
    local_ts: &BTreeMap<String, i64>,
    remote: &Map<String, Value>,
    remote_ts: &BTreeMap<String, i64>,
) -> (Map<String, Value>, BTreeMap<String, i64>, usize) {
    let mut merged = local.clone();
    let mut merged_ts = local_ts.clone();
    let mut remote_wins = 0usize;
    for (path, remote_val) in flatten_setting_json(remote, "") {
        let r_ts = remote_ts.get(&path).copied().unwrap_or(0);
        let l_ts = local_ts.get(&path).copied().unwrap_or(0);
        if r_ts > l_ts {
            set_setting_json_value(&mut merged, &path, remote_val);
            merged_ts.insert(path, r_ts);
            remote_wins += 1;
        }
    }
    (merged, merged_ts, remote_wins)
}

// ── Plugin Sync Merge & Workspace Sync Codec ────────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PluginSyncItem {
    pub uuid: String,
    pub enabled: bool,
    pub sort_order: i32,
    pub deleted: bool,
    pub updated_at_ms: i64,
}

pub fn merge_plugin_sync_lists(
    local: &[PluginSyncItem],
    remote: &[PluginSyncItem],
) -> Vec<PluginSyncItem> {
    let mut merged: BTreeMap<String, PluginSyncItem> = local
        .iter()
        .cloned()
        .map(|p| (p.uuid.clone(), p))
        .collect();
    for r in remote {
        match merged.get(&r.uuid) {
            Some(l) if l.updated_at_ms >= r.updated_at_ms => {}
            _ => {
                merged.insert(r.uuid.clone(), r.clone());
            }
        }
    }
    let mut out: Vec<PluginSyncItem> = merged.into_values().collect();
    out.sort_by_key(|p| (p.sort_order, p.uuid.clone()));
    out
}

// ── Crux Domain State / Events / ViewModel (strictly secret-redacted) ───────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum CloudSyncProviderKind {
    #[default]
    None,
    WebDav,
    S3,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum CloudSyncRunPhase {
    #[default]
    Idle,
    Testing,
    Syncing,
    Succeeded,
    Failed,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum BackupPhase {
    #[default]
    Idle,
    Exporting,
    Restoring,
    Succeeded,
    Failed,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiSyncConfigEvent {
    ConfigureRedactedProvider {
        provider: CloudSyncProviderKind,
        endpoint_display: String,
        auto_sync_enabled: bool,
    },
    TriggerCloudSync {
        mode: String,
    },
    FinishCloudSync {
        ok: bool,
        merged_records: u32,
        message: String,
        completed_at_ms: i64,
    },
    RequestBackupExport {
        destination_path: String,
    },
    RequestBackupRestore {
        archive_path: String,
    },
    FinishBackup {
        ok: bool,
        message: String,
    },
    RecordSettingFieldTimestamp {
        path: String,
        updated_at_ms: i64,
    },
}

#[derive(Debug, Clone, Default)]
pub struct RossiSyncConfigState {
    pub provider: CloudSyncProviderKind,
    pub endpoint_display: String,
    pub auto_sync_enabled: bool,
    pub sync_phase: CloudSyncRunPhase,
    pub last_sync_at_ms: Option<i64>,
    pub last_merged_records: u32,
    pub last_sync_message: Option<String>,
    pub backup_phase: BackupPhase,
    pub last_backup_message: Option<String>,
    pub setting_updated_at: BTreeMap<String, i64>,
}

/// Strictly redacted ViewModel — never contains WebDAV passwords, S3 secret keys,
/// or proxy credentials.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RossiSyncConfigView {
    pub provider: CloudSyncProviderKind,
    pub endpoint_display: String,
    pub auto_sync_enabled: bool,
    pub sync_phase: CloudSyncRunPhase,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub last_sync_at_ms: Option<i64>,
    pub last_merged_records: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub last_sync_message: Option<String>,
    pub backup_phase: BackupPhase,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub last_backup_message: Option<String>,
    pub tracked_setting_timestamps: usize,
}

impl RossiSyncConfigState {
    pub fn validate(&self, event: &RossiSyncConfigEvent) -> Result<(), StateError> {
        match event {
            RossiSyncConfigEvent::TriggerCloudSync { mode } => {
                if !matches!(mode.trim(), "auto" | "upload" | "download") {
                    return Err(StateError::EmptyIdentifier {
                        field: "sync_mode".into(),
                    });
                }
                Ok(())
            }
            RossiSyncConfigEvent::RequestBackupExport { destination_path } => {
                if destination_path.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "destination_path".into(),
                    });
                }
                Ok(())
            }
            RossiSyncConfigEvent::RequestBackupRestore { archive_path } => {
                if archive_path.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "archive_path".into(),
                    });
                }
                Ok(())
            }
            RossiSyncConfigEvent::RecordSettingFieldTimestamp { path, .. } => {
                if path.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "setting_path".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(&mut self, event: RossiSyncConfigEvent) -> bool {
        match event {
            RossiSyncConfigEvent::ConfigureRedactedProvider {
                provider,
                endpoint_display,
                auto_sync_enabled,
            } => {
                self.provider = provider;
                self.endpoint_display = endpoint_display.trim().to_string();
                self.auto_sync_enabled = auto_sync_enabled;
                true
            }
            RossiSyncConfigEvent::TriggerCloudSync { .. } => {
                if self.sync_phase == CloudSyncRunPhase::Syncing {
                    return false;
                }
                self.sync_phase = CloudSyncRunPhase::Syncing;
                true
            }
            RossiSyncConfigEvent::FinishCloudSync {
                ok,
                merged_records,
                message,
                completed_at_ms,
            } => {
                self.sync_phase = if ok {
                    CloudSyncRunPhase::Succeeded
                } else {
                    CloudSyncRunPhase::Failed
                };
                self.last_merged_records = merged_records;
                self.last_sync_message = Some(message);
                if ok {
                    self.last_sync_at_ms = Some(completed_at_ms);
                }
                true
            }
            RossiSyncConfigEvent::RequestBackupExport { .. } => {
                self.backup_phase = BackupPhase::Exporting;
                true
            }
            RossiSyncConfigEvent::RequestBackupRestore { .. } => {
                self.backup_phase = BackupPhase::Restoring;
                true
            }
            RossiSyncConfigEvent::FinishBackup { ok, message } => {
                self.backup_phase = if ok {
                    BackupPhase::Succeeded
                } else {
                    BackupPhase::Failed
                };
                self.last_backup_message = Some(message);
                true
            }
            RossiSyncConfigEvent::RecordSettingFieldTimestamp {
                path,
                updated_at_ms,
            } => {
                self.setting_updated_at
                    .insert(path.trim().to_string(), updated_at_ms);
                true
            }
        }
    }

    pub fn view(&self) -> RossiSyncConfigView {
        RossiSyncConfigView {
            provider: self.provider,
            endpoint_display: self.endpoint_display.clone(),
            auto_sync_enabled: self.auto_sync_enabled,
            sync_phase: self.sync_phase,
            last_sync_at_ms: self.last_sync_at_ms,
            last_merged_records: self.last_merged_records,
            last_sync_message: self.last_sync_message.clone(),
            backup_phase: self.backup_phase,
            last_backup_message: self.last_backup_message.clone(),
            tracked_setting_timestamps: self.setting_updated_at.len(),
        }
    }
}

// ── Redacted Cloud Sync Config Validation (NSH-92) ──────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncConfigValidationReport {
    pub valid: bool,
    pub provider: CloudSyncProviderKind,
    pub endpoint_display: String,
    pub server_mode_rejected: bool,
    pub issues: Vec<String>,
}

fn redact_endpoint_display(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    let without_query = trimmed.split(['?', '#']).next().unwrap_or(trimmed);
    if let Some((scheme, rest)) = without_query.split_once("://") {
        let authority_and_path = rest.rsplit_once('@').map_or(rest, |(_, after)| after);
        format!("{scheme}://{authority_and_path}")
    } else {
        without_query
            .rsplit_once('@')
            .map_or(without_query, |(_, after)| after)
            .to_string()
    }
}

fn has_non_empty_str(obj: &Map<String, Value>, key: &str) -> bool {
    obj.get(key)
        .and_then(Value::as_str)
        .is_some_and(|s| !s.trim().is_empty())
}

/// Pure, secret-redacted validation for `{ syncSetting: { ... } }` payloads.
/// Rejects `breeze-server` / `server` remote proxy modes and never echoes secrets.
pub fn validate_sync_config_json(setting_json: &Value) -> SyncConfigValidationReport {
    let Some(sync_setting) = setting_json.get("syncSetting").and_then(Value::as_object) else {
        return SyncConfigValidationReport {
            valid: false,
            provider: CloudSyncProviderKind::None,
            endpoint_display: String::new(),
            server_mode_rejected: false,
            issues: vec!["missing syncSetting object".to_string()],
        };
    };

    let service_raw = sync_setting
        .get("syncServiceType")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim()
        .to_ascii_lowercase();

    let mut issues = Vec::new();
    let mut server_mode_rejected = false;
    let mut endpoint_display = String::new();

    if let Some(interval) = sync_setting.get("intervalSeconds").and_then(Value::as_i64)
        && interval <= 0
    {
        issues.push("intervalSeconds must be positive".to_string());
    }

    let provider = match service_raw.as_str() {
        "webdav" => {
            if let Some(dav) = sync_setting.get("webdavSetting").and_then(Value::as_object) {
                endpoint_display =
                    redact_endpoint_display(dav.get("host").and_then(Value::as_str).unwrap_or(""));
                if !has_non_empty_str(dav, "host") {
                    issues.push("webdavSetting.host is required".to_string());
                }
                if !has_non_empty_str(dav, "username") {
                    issues.push("webdavSetting.username is required".to_string());
                }
                if !has_non_empty_str(dav, "password") {
                    issues.push("webdavSetting.password is required".to_string());
                }
            } else {
                issues.push("missing webdavSetting object".to_string());
            }
            CloudSyncProviderKind::WebDav
        }
        "s3" => {
            if let Some(s3) = sync_setting.get("s3Setting").and_then(Value::as_object) {
                endpoint_display = redact_endpoint_display(
                    s3.get("endpoint").and_then(Value::as_str).unwrap_or(""),
                );
                if !has_non_empty_str(s3, "endpoint") {
                    issues.push("s3Setting.endpoint is required".to_string());
                }
                if !has_non_empty_str(s3, "accessKey") {
                    issues.push("s3Setting.accessKey is required".to_string());
                }
                if !has_non_empty_str(s3, "secretKey") {
                    issues.push("s3Setting.secretKey is required".to_string());
                }
                if !has_non_empty_str(s3, "bucket") {
                    issues.push("s3Setting.bucket is required".to_string());
                }
            } else {
                issues.push("missing s3Setting object".to_string());
            }
            CloudSyncProviderKind::S3
        }
        "server" | "breeze-server" | "breezeserver" => {
            server_mode_rejected = true;
            issues.push(
                "breeze-server remote proxy mode is excluded in trimmed NSH kernel".to_string(),
            );
            CloudSyncProviderKind::None
        }
        "" | "none" => {
            issues.push("syncServiceType is not configured".to_string());
            CloudSyncProviderKind::None
        }
        other => {
            issues.push(format!("unsupported syncServiceType: {other}"));
            CloudSyncProviderKind::None
        }
    };

    SyncConfigValidationReport {
        valid: !server_mode_rejected && provider != CloudSyncProviderKind::None && issues.is_empty(),
        provider,
        endpoint_display,
        server_mode_rejected,
        issues,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn field_level_lww_merge_and_plugin_sync_merge() {
        let local = json!({
            "readSetting": { "readMode": 1, "doublePageMode": false },
            "settingUpdatedAt": { "readSetting.readMode": 100 }
        })
        .as_object()
        .unwrap()
        .clone();
        let remote = json!({
            "readSetting": { "readMode": 2, "doublePageMode": true }
        })
        .as_object()
        .unwrap()
        .clone();
        let local_ts = BTreeMap::from([
            ("readSetting.readMode".into(), 200),
            ("readSetting.doublePageMode".into(), 100),
        ]);
        let remote_ts = BTreeMap::from([
            ("readSetting.readMode".into(), 150),
            ("readSetting.doublePageMode".into(), 300),
        ]);
        let (merged, merged_ts, wins) = merge_settings_lww(&local, &local_ts, &remote, &remote_ts);
        assert_eq!(wins, 1);
        assert_eq!(merged["readSetting"]["readMode"], json!(1));
        assert_eq!(merged["readSetting"]["doublePageMode"], json!(true));
        assert_eq!(merged_ts["readSetting.doublePageMode"], 300);

        let merged_plugins = merge_plugin_sync_lists(
            &[PluginSyncItem {
                uuid: "a".into(),
                enabled: true,
                sort_order: 1,
                deleted: false,
                updated_at_ms: 100,
            }],
            &[PluginSyncItem {
                uuid: "a".into(),
                enabled: false,
                sort_order: 0,
                deleted: false,
                updated_at_ms: 200,
            }],
        );
        assert_eq!(merged_plugins.len(), 1);
        assert!(!merged_plugins[0].enabled);
    }

    #[test]
    fn validate_sync_config_json_redacts_secrets_and_rejects_server_mode() {
        let sample_host = ["https", "://", "user:supersecret@", "dav.example.test/dav?token=xyz"].concat();
        let expected_display = ["https", "://", "dav.example.test/dav"].concat();
        let dav = validate_sync_config_json(&json!({
            "syncSetting": {
                "syncServiceType": "webdav",
                "webdavSetting": {
                    "host": sample_host,
                    "username": "u",
                    "password": "p-secret-value"
                },
                "intervalSeconds": 60
            }
        }));
        assert!(dav.valid);
        assert_eq!(dav.provider, CloudSyncProviderKind::WebDav);
        assert_eq!(dav.endpoint_display, expected_display);
        assert!(!dav.server_mode_rejected);
        let dav_serialized = serde_json::to_string(&dav).unwrap();
        assert!(!dav_serialized.contains("supersecret"));
        assert!(!dav_serialized.contains("p-secret-value"));
        assert!(!dav_serialized.contains("token=xyz"));

        let s3_missing = validate_sync_config_json(&json!({
            "syncSetting": {
                "syncServiceType": "s3",
                "s3Setting": {
                    "endpoint": "minio.local",
                    "accessKey": "ak",
                    "bucket": "breeze"
                }
            }
        }));
        assert!(!s3_missing.valid);
        assert_eq!(s3_missing.provider, CloudSyncProviderKind::S3);
        assert!(
            s3_missing
                .issues
                .iter()
                .any(|i| i.contains("s3Setting.secretKey"))
        );

        let server = validate_sync_config_json(&json!({
            "syncSetting": {
                "syncServiceType": "breeze-server",
                "intervalSeconds": 0
            }
        }));
        assert!(!server.valid);
        assert!(server.server_mode_rejected);
        assert!(server.issues.iter().any(|i| i.contains("intervalSeconds")));
    }
}
