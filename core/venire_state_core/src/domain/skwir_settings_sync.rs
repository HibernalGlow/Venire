//! Crux independent slice for Rossi Settings Snapshot preserving Skwir desktop data
//! (`OpenSpec: vendor/rossi/openspec/changes/sync-skwir-via-rossi/specs/settings-sync/spec.md`).
//!
//! Faithfully replicates `vendor/rossi/rust/skwir_sync/src/{schema.rs,lib.rs,files.rs}`
//! as 100% framework-agnostic pure Rust with zero new external crate dependencies and
//! zero filesystem I/O inside the core reducer.
//!
//! Boundary: Independent slice — does NOT modify NSH-114's claimed shared files
//! (`rossi_sync_config.rs`, `app.rs`, `effect.rs`, `venire-state-nshm`, `rossiSyncState.ts`).

use serde::{Deserialize, Serialize};
use serde_json::{json, Map, Value};
use std::collections::{BTreeMap, BTreeSet};
use thiserror::Error;

/// Schema version matching `vendor/rossi/rust/skwir_sync/src/lib.rs` (`"version": 1`).
pub const SKWIR_SYNC_VERSION: u32 = 1;

/// Maximum supported Skwir TOML/settings document size (16 MiB).
pub const SKWIR_FILE_LIMIT: usize = 16 << 20;

/// Suffix preserved on the machine before the first sync-driven replacement.
pub const SKWIR_BACKUP_SUFFIX: &str = ".before-rossi-sync";

/// Shared list keys merged per item identity with explicit order records.
pub const SKWIR_LISTS: [&str; 6] = [
    "tags.pinned",
    "tags.exclusive",
    "query.saved",
    "favorites.items",
    "core.orders",
    "core.chooser_orders",
];

/// Shared per-tag color map key.
pub const SKWIR_COLORS: &str = "tags.colors";

/// Shared scalar/structured preferences carried under `Scope::Shared`.
pub const SKWIR_SHARED_PREFS: [&str; 2] = ["ui.view_buttons", "reading.grammar_for"];

/// Host scope separating standalone Skwir, embedded Skwir, and shared manual data.
#[derive(Clone, Copy, Debug, Eq, PartialEq, Ord, PartialOrd, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SkwirScope {
    Embedded,
    Standalone,
    Shared,
}

/// Logical key `(scope, key, id)` for LWW row reconciliation.
pub type SkwirRowKey = (SkwirScope, String, String);

/// Ordered map of Skwir sync records keyed by `(scope, key, id)`.
pub type SkwirRows = BTreeMap<SkwirRowKey, SkwirSyncRecord>;

/// Client host profile controlling whether desktop settings participate in merge.
#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum SkwirHostProfile {
    Desktop { sync_enabled: bool },
    Mobile,
    NoDesktopHost,
}

impl Default for SkwirHostProfile {
    fn default() -> Self {
        Self::Desktop { sync_enabled: true }
    }
}

impl SkwirHostProfile {
    /// Returns `true` only on desktop hosts with settings sync enabled.
    /// Mobile, headless/no-desktop-host, and disabled clients MUST passthrough remote blocks.
    pub fn is_desktop_sync_active(self) -> bool {
        matches!(self, Self::Desktop { sync_enabled: true })
    }
}

/// Domain errors raised during Skwir snapshot validation, merge, or write guarding.
#[derive(Debug, Error, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum SkwirSyncError {
    #[error("unsupported Skwir sync version: {0}")]
    UnsupportedVersion(u32),
    #[error("invalid Skwir JSON payload: {0}")]
    InvalidJson(String),
    #[error("invalid Skwir block structure: {0}")]
    InvalidBlock(String),
    #[error("duplicate Skwir record: {key} ({id})")]
    DuplicateRecord { key: String, id: String },
    #[error("invalid Skwir timestamp: {0}")]
    InvalidTimestamp(i64),
    #[error("timestamp overflow for key: {0}")]
    TimestampOverflow(String),
    #[error("invalid Skwir preference key or id: {0}")]
    InvalidPreference(String),
    #[error("invalid Skwir list key: {0}")]
    UnknownList(String),
    #[error("invalid Skwir list item for {key}: {reason}")]
    InvalidListItem { key: String, reason: String },
    #[error("invalid Skwir order record for {0}")]
    InvalidOrder(String),
    #[error("invalid Skwir color record for {0}")]
    InvalidColor(String),
    #[error("invalid shared preference key: {0}")]
    InvalidSharedPreference(String),
    #[error("missing Skwir order record for list: {0}")]
    MissingOrder(String),
    #[error("Skwir file too large ({size_bytes} bytes > {SKWIR_FILE_LIMIT}): {path}")]
    FileTooLarge { path: String, size_bytes: usize },
    #[error("invalid Skwir TOML/document, original left intact: {path}")]
    ParseFailed { path: String },
    #[error("Skwir file changed during sync, aborting overwrite: {path}")]
    ConcurrentModification { path: String },
    #[error("conflicting Skwir nested setting path: {0}")]
    ConflictingPath(String),
}

/// Exact allowlist matching `vendor/rossi/rust/skwir_sync/src/schema.rs::preference`.
/// Window geometry, credentials, local caches, arbitrary plugin tables, commands, and
/// sessions are deliberately excluded.
pub fn is_migratable_preference(key: &str) -> bool {
    let parts: Vec<&str> = key.split('.').collect();
    match parts.as_slice() {
        ["plugins" | "plugin_groups", id, "enabled"] => !id.is_empty(),
        ["notes", backend, "read" | "write"] => !backend.is_empty(),
        [
            "ui",
            "session",
            "sidebar_sections",
            "folded" | "hidden" | "order",
        ] => true,
        ["ui", "session", field] => matches!(
            *field,
            "view"
                | "zoom"
                | "row_zoom"
                | "sidebar_hidden"
                | "sidebar_width"
                | "quick_filters"
                | "properties_on"
                | "preview"
                | "preview_at"
                | "levels"
                | "column_widths"
                | "properties_folds"
                | "columns_width"
                | "preview_width"
                | "preview_height"
                | "split_share"
                | "properties_width_share"
                | "properties_height_share"
                | "members_width_share"
                | "members_height_share"
        ),
        ["ui", field] => {
            field.starts_with("grid_caption_")
                || matches!(
                    *field,
                    "theme"
                        | "colors_from"
                        | "desktop_colors"
                        | "font"
                        | "code_font"
                        | "fonts_from"
                        | "text_size"
                        | "files_text_size"
                        | "code_text_size"
                        | "background_opacity"
                        | "files_background_opacity"
                        | "preview_background_opacity"
                        | "cards"
                        | "title_bar"
                        | "icon_theme"
                        | "date_format"
                        | "grid_pack_folders"
                        | "grid_fill"
                        | "grid_hide_empty_captions"
                        | "swimlanes_show_paths"
                        | "swimlanes_scroll_names"
                        | "swimlanes_search_expand"
                        | "swimlanes_group_by_folder"
                        | "swimlanes_folder_merge_level"
                        | "swimlanes_card_style"
                        | "hidden_look"
                        | "drag_image"
                        | "view_buttons_shown"
                        | "up_button"
                        | "quick_filters"
                        | "narrow_folders"
                        | "single_tab"
                        | "single_click"
                        | "dialog_follows"
                        | "launch_opens"
                        | "tabs_at"
                        | "folders_reopen_everywhere"
                        | "folders"
                        | "folders_follow"
                        | "full_path"
                        | "activity_opens"
                        | "activity_unfold_ms"
                        | "notify_desktop"
                        | "keep_awake"
                        | "preview_header"
                        | "peek_header"
                        | "folder_preview_file"
                        | "folder_preview_names"
                )
        }
        ["reading", field] => matches!(
            *field,
            "continuous"
                | "drag_moves"
                | "text_continuous"
                | "width"
                | "printed_pages"
                | "contents_pinned"
                | "wrap_lines"
                | "diagram_colors"
                | "model_perspective"
                | "model_smooth"
                | "slideshow"
                | "read_ahead"
                | "languages"
                | "font"
                | "text_size"
        ),
        _ => matches!(
            key,
            "favorites.mirror_tag"
                | "favorites.mirror_tag_enabled"
                | "tags.shown"
                | "tags.sidebar"
                | "keyboard.bindings"
                | "query.remember_searches"
                | "core.preserve_attributes_on_copy"
                | "core.new_windows_keep_order"
                | "core.drop_asks"
                | "core.delete_asks"
                | "core.close_split"
                | "core.startup"
                | "core.folder_names"
                | "core.later_plugins"
                | "media.keep_playing"
                | "media.autoplay"
                | "media.continue"
                | "updates.tell"
        ),
    }
}

/// Computes the canonical item identity matching Skwir's `same_tag`, `SavedQuery::key`,
/// and `PathArg` without splitting tag names at dots or inspecting local targets.
pub fn skwir_item_identity(key: &str, value: &Value) -> Result<String, SkwirSyncError> {
    let id = match key {
        "tags.pinned" | "tags.exclusive" => value
            .as_str()
            .unwrap_or_default()
            .split('/')
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>()
            .join("/")
            .chars()
            .flat_map(char::to_lowercase)
            .collect::<String>(),
        "core.orders" | "core.chooser_orders" => {
            if value["at"].is_null() || !value["ascending"].is_boolean() || value["key"].is_null() {
                return Err(SkwirSyncError::InvalidListItem {
                    key: key.to_string(),
                    reason: "invalid remembered order".to_string(),
                });
            }
            value["at"].to_string()
        }
        "query.saved" => {
            if !value["name"].is_string() || !value["expr"].is_string() {
                return Err(SkwirSyncError::InvalidListItem {
                    key: key.to_string(),
                    reason: "invalid saved query".to_string(),
                });
            }
            let preset = value["preset"].as_bool().unwrap_or(false);
            json!([
                value["expr"],
                preset,
                if preset { &Value::Null } else { &value["at"] }
            ])
            .to_string()
        }
        "favorites.items" => {
            let path = &value["path"];
            if value.get("added_at").is_some_and(|v| !v.is_i64()) {
                return Err(SkwirSyncError::InvalidListItem {
                    key: key.to_string(),
                    reason: "invalid favorite date".to_string(),
                });
            }
            let valid_str = path.as_str().is_some_and(|s| !s.is_empty());
            let valid_bytes = path.as_object().is_some_and(|m| m.len() == 1)
                && path["bytes"].as_array().is_some_and(|b| {
                    !b.is_empty() && b.iter().all(|v| v.as_u64().is_some_and(|n| n <= 255))
                });
            if !valid_str && !valid_bytes {
                return Err(SkwirSyncError::InvalidListItem {
                    key: key.to_string(),
                    reason: "invalid favorite path".to_string(),
                });
            }
            path.to_string()
        }
        _ => return Err(SkwirSyncError::UnknownList(key.to_string())),
    };
    if id.is_empty() {
        return Err(SkwirSyncError::InvalidListItem {
            key: key.to_string(),
            reason: "empty identity".to_string(),
        });
    }
    Ok(id)
}

/// Strips non-portable local inode/device metadata from favorite entries before export.
pub fn portable_skwir_item(key: &str, mut value: Value) -> Value {
    if key == "favorites.items"
        && let Some(map) = value.as_object_mut()
    {
        map.retain(|name, _| matches!(name.as_str(), "path" | "added_at"));
    }
    value
}

/// Single LWW record inside `blocks.skwir` (`version: 1`).
/// An explicit `Value::Null` represents a deletion tombstone; a missing key never deletes.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkwirSyncRecord {
    pub scope: SkwirScope,
    pub key: String,
    pub id: String,
    pub updated_at: i64,
    pub value: Value,
}

impl SkwirSyncRecord {
    pub fn validate(&self) -> Result<(), SkwirSyncError> {
        let key = self.key.as_str();
        if self.updated_at <= 0 {
            return Err(SkwirSyncError::InvalidTimestamp(self.updated_at));
        }
        let value = &self.value;
        if self.scope != SkwirScope::Shared {
            if !is_migratable_preference(key) || !self.id.is_empty() {
                return Err(SkwirSyncError::InvalidPreference(key.to_string()));
            }
        } else if SKWIR_LISTS.contains(&key) {
            if self.id.is_empty() {
                if !value
                    .as_array()
                    .is_some_and(|a| a.iter().all(Value::is_string))
                {
                    return Err(SkwirSyncError::InvalidOrder(key.to_string()));
                }
            } else if !value.is_null() {
                let id = skwir_item_identity(key, value)?;
                if id != self.id || portable_skwir_item(key, value.clone()) != *value {
                    return Err(SkwirSyncError::InvalidListItem {
                        key: key.to_string(),
                        reason: "id or non-portable field mismatch".to_string(),
                    });
                }
            }
        } else if key == SKWIR_COLORS {
            if self.id.is_empty() || !(value.is_string() || value.is_null()) {
                return Err(SkwirSyncError::InvalidColor(key.to_string()));
            }
        } else if !SKWIR_SHARED_PREFS.contains(&key) || !self.id.is_empty() {
            return Err(SkwirSyncError::InvalidSharedPreference(key.to_string()));
        }
        Ok(())
    }
}

/// Wire payload stored in Rossi v3 `blocks.skwir`.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkwirSyncSnapshot {
    pub version: u32,
    pub updated_at: i64,
    pub records: Vec<SkwirSyncRecord>,
}

/// Decodes and strictly validates a `blocks.skwir` JSON payload.
pub fn decode_snapshot_json(raw: &str) -> Result<SkwirRows, SkwirSyncError> {
    let data: Value =
        serde_json::from_str(raw).map_err(|e| SkwirSyncError::InvalidJson(e.to_string()))?;
    let version = data
        .get("version")
        .and_then(Value::as_u64)
        .ok_or_else(|| SkwirSyncError::InvalidBlock("missing version".to_string()))? as u32;
    if version != SKWIR_SYNC_VERSION {
        return Err(SkwirSyncError::UnsupportedVersion(version));
    }
    let array = data
        .get("records")
        .and_then(Value::as_array)
        .ok_or_else(|| SkwirSyncError::InvalidBlock("missing records array".to_string()))?;
    let mut rows = SkwirRows::new();
    for item in array {
        let record: SkwirSyncRecord = serde_json::from_value(item.clone())
            .map_err(|e| SkwirSyncError::InvalidBlock(e.to_string()))?;
        record.validate()?;
        let row_key = (record.scope, record.key.clone(), record.id.clone());
        if rows.insert(row_key, record).is_some() {
            return Err(SkwirSyncError::DuplicateRecord {
                key: item["key"].as_str().unwrap_or_default().to_string(),
                id: item["id"].as_str().unwrap_or_default().to_string(),
            });
        }
    }
    Ok(rows)
}

/// Deterministically encodes a non-empty row map to `blocks.skwir` JSON.
pub fn encode_snapshot_json(rows: &SkwirRows) -> Result<Option<String>, SkwirSyncError> {
    if rows.is_empty() {
        return Ok(None);
    }
    let updated_at = rows.values().map(|r| r.updated_at).max().unwrap_or(1);
    let snapshot = SkwirSyncSnapshot {
        version: SKWIR_SYNC_VERSION,
        updated_at,
        records: rows.values().cloned().collect(),
    };
    serde_json::to_string(&snapshot)
        .map(Some)
        .map_err(|e| SkwirSyncError::InvalidJson(e.to_string()))
}

/// Pure representation of a local Skwir TOML/settings file passed into the Crux core.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct SkwirDocumentInput {
    pub path: String,
    pub present: bool,
    pub size_bytes: usize,
    pub parse_ok: bool,
    pub modified_ms: i64,
    pub raw_fingerprint: Option<String>,
    pub expected_fingerprint: Option<String>,
    pub backup_exists: bool,
    pub tree: Map<String, Value>,
}

impl SkwirDocumentInput {
    pub fn empty(path: impl Into<String>) -> Self {
        Self {
            path: path.into(),
            present: false,
            size_bytes: 0,
            parse_ok: true,
            modified_ms: 1,
            raw_fingerprint: None,
            expected_fingerprint: None,
            backup_exists: false,
            tree: Map::new(),
        }
    }

    fn validate(&self) -> Result<(), SkwirSyncError> {
        if self.size_bytes > SKWIR_FILE_LIMIT {
            return Err(SkwirSyncError::FileTooLarge {
                path: self.path.clone(),
                size_bytes: self.size_bytes,
            });
        }
        if !self.parse_ok {
            return Err(SkwirSyncError::ParseFailed {
                path: self.path.clone(),
            });
        }
        if let Some(expected) = &self.expected_fingerprint
            && self.raw_fingerprint.as_ref() != Some(expected)
        {
            return Err(SkwirSyncError::ConcurrentModification {
                path: self.path.clone(),
            });
        }
        Ok(())
    }
}

/// Planned atomic file write emitted for the shell/native host to execute.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct SkwirFileWritePlan {
    pub target_path: String,
    /// When replacing an existing file for the first time, the host MUST copy the
    /// original raw bytes (including comments) here before replacing `target_path`.
    pub backup_path: Option<String>,
    pub expected_fingerprint: Option<String>,
    pub contents: Map<String, Value>,
}

/// Full output produced by pure `reconcile_skwir_settings`.
#[derive(Clone, Debug, PartialEq)]
pub struct SkwirReconcileOutput {
    pub passthrough_active: bool,
    pub snapshot_json: Option<String>,
    pub rows: SkwirRows,
    pub embedded_tree: Map<String, Value>,
    pub standalone_tree: Map<String, Value>,
    pub shared_tree: Map<String, Value>,
    pub write_plans: Vec<SkwirFileWritePlan>,
}

fn get_path<'a>(tree: &'a Map<String, Value>, key: &str) -> Option<&'a Value> {
    let mut parts = key.split('.');
    let first = tree.get(parts.next()?)?;
    parts.try_fold(first, |value, part| value.get(part))
}

fn put_path(
    tree: &mut Map<String, Value>,
    key: &str,
    value: Option<Value>,
) -> Result<(), SkwirSyncError> {
    if value.as_ref() == get_path(tree, key) {
        return Ok(());
    }
    let parts: Vec<&str> = key.split('.').collect();
    let mut current = tree;
    for (idx, part) in parts.iter().enumerate() {
        if idx + 1 == parts.len() {
            if let Some(v) = value {
                current.insert((*part).to_string(), v);
            } else {
                current.remove(*part);
            }
            return Ok(());
        }
        let entry = current
            .entry((*part).to_string())
            .or_insert_with(|| Value::Object(Map::new()));
        current = entry
            .as_object_mut()
            .ok_or_else(|| SkwirSyncError::ConflictingPath(key.to_string()))?;
    }
    Ok(())
}

fn upsert_record(
    rows: &mut SkwirRows,
    scope: SkwirScope,
    key: &str,
    id: &str,
    value: Value,
    time: i64,
) -> Result<(), SkwirSyncError> {
    let index = (scope, key.to_owned(), id.to_owned());
    let mut updated_at = time.max(1);
    if let Some(previous) = rows.get(&index) {
        if value == previous.value {
            return Ok(());
        }
        let bumped = previous
            .updated_at
            .checked_add(1)
            .ok_or_else(|| SkwirSyncError::TimestampOverflow(key.to_string()))?;
        updated_at = updated_at.max(bumped);
    }
    let row = SkwirSyncRecord {
        scope,
        key: key.to_string(),
        id: id.to_string(),
        value,
        updated_at,
    };
    row.validate()?;
    rows.insert(index, row);
    Ok(())
}

fn collect_settings(
    rows: &mut SkwirRows,
    doc: &SkwirDocumentInput,
    scope: SkwirScope,
) -> Result<(), SkwirSyncError> {
    fn walk(
        table: &Map<String, Value>,
        prefix: &str,
        out: &mut BTreeMap<String, Value>,
    ) {
        for (name, value) in table {
            if name.contains('.') {
                continue;
            }
            let key = format!("{prefix}{name}");
            if is_migratable_preference(&key) {
                out.insert(key, value.clone());
            } else if let Some(sub) = value.as_object() {
                walk(sub, &format!("{key}."), out);
            }
        }
    }

    let mut settings = BTreeMap::new();
    walk(&doc.tree, "", &mut settings);
    if !doc.tree.is_empty() {
        for row in rows.values().filter(|r| r.scope == scope) {
            settings.entry(row.key.clone()).or_insert(Value::Null);
        }
    }
    for (key, value) in settings {
        upsert_record(rows, scope, &key, "", value, doc.modified_ms)?;
    }
    Ok(())
}

/// Absence of a file/key is never evidence that a user cleared their pins.
/// Only an explicitly saved collection can emit tombstones for previously observed items.
fn collect_data(
    rows: &mut SkwirRows,
    doc: &SkwirDocumentInput,
    legacy: bool,
) -> Result<(), SkwirSyncError> {
    let timestamp = if legacy { 1 } else { doc.modified_ms.max(1) };
    for key in SKWIR_LISTS.into_iter().chain([SKWIR_COLORS]) {
        let Some(field) = get_path(&doc.tree, key) else {
            continue;
        };
        let mut items = BTreeMap::new();
        let mut order = Vec::new();
        if key == SKWIR_COLORS {
            let map = field
                .as_object()
                .ok_or_else(|| SkwirSyncError::InvalidColor(key.to_string()))?;
            for (name, color) in map {
                items.insert(name.clone(), color.clone());
            }
        } else {
            let array = field
                .as_array()
                .ok_or_else(|| SkwirSyncError::InvalidListItem {
                    key: key.to_string(),
                    reason: "expected array".to_string(),
                })?;
            for item in array {
                let value = portable_skwir_item(key, item.clone());
                let id = skwir_item_identity(key, &value)?;
                items.entry(id).or_insert_with_key(|id| {
                    order.push(id.clone());
                    value
                });
            }
        }
        if !legacy {
            for row in rows
                .values()
                .filter(|r| r.scope == SkwirScope::Shared && r.key == key && !r.id.is_empty())
            {
                items.entry(row.id.clone()).or_insert(Value::Null);
            }
        }
        // Newly created empty collection carries no ordering preference.
        // After a real removal, `items` still holds observed tombstones.
        if key != SKWIR_COLORS && !items.is_empty() {
            items.insert(String::new(), json!(order));
        }
        for (id, value) in items {
            if legacy && rows.contains_key(&(SkwirScope::Shared, key.to_string(), id.clone())) {
                continue;
            }
            upsert_record(rows, SkwirScope::Shared, key, &id, value, timestamp)?;
        }
    }
    for key in SKWIR_SHARED_PREFS {
        if let Some(value) = get_path(&doc.tree, key)
            && (!legacy || !rows.contains_key(&(SkwirScope::Shared, key.to_string(), String::new())))
        {
            upsert_record(rows, SkwirScope::Shared, key, "", value.clone(), timestamp)?;
        }
    }
    Ok(())
}

/// Deterministic LWW merge with tombstone-aware tie breaking matching `skwir_sync::merge`.
pub fn merge_skwir_rows(rows: &mut SkwirRows, remote: SkwirRows) {
    for (key, candidate) in remote {
        let wins = rows.get(&key).is_none_or(|old| {
            candidate.updated_at > old.updated_at
                || (candidate.updated_at == old.updated_at
                    && (!candidate.value.is_null(), candidate.value.to_string())
                        > (!old.value.is_null(), old.value.to_string()))
        });
        if wins {
            rows.insert(key, candidate);
        }
    }
}

fn apply_list(
    rows: &mut SkwirRows,
    key: &str,
    shared_tree: &mut Map<String, Value>,
) -> Result<(), SkwirSyncError> {
    let mut values = BTreeMap::new();
    for row in rows.values().filter(|r| {
        r.scope == SkwirScope::Shared && r.key == key && !r.id.is_empty() && !r.value.is_null()
    }) {
        values.insert(row.id.clone(), row.value.clone());
    }
    let Some(order) = rows.get_mut(&(SkwirScope::Shared, key.to_string(), String::new())) else {
        if !values.is_empty() {
            return Err(SkwirSyncError::MissingOrder(key.to_string()));
        }
        return Ok(());
    };
    // Preserve local inode hints on `favorites.items` (meaningless on other devices).
    if key == "favorites.items"
        && let Some(items) = get_path(shared_tree, key).and_then(Value::as_array)
    {
        for item in items {
            let id = skwir_item_identity(key, item)?;
            if let Some(target) = values.get_mut(&id).and_then(Value::as_object_mut)
                && let Some(local) = item.as_object()
            {
                for (name, value) in local {
                    if name != "path" && name != "added_at" {
                        target.insert(name.clone(), value.clone());
                    }
                }
            }
        }
    }
    let mut seen = BTreeSet::new();
    let order_array = order
        .value
        .as_array()
        .ok_or_else(|| SkwirSyncError::MissingOrder(key.to_string()))?;
    let ids: Vec<String> = order_array
        .iter()
        .filter_map(Value::as_str)
        .filter(|id| values.contains_key(*id))
        .chain(values.keys().map(String::as_str))
        .filter(|id| seen.insert(*id))
        .map(str::to_owned)
        .collect();
    order.value = json!(ids);
    let array: Vec<Value> = ids
        .iter()
        .filter_map(|id| values.remove(id))
        .collect();
    put_path(shared_tree, key, Some(Value::Array(array)))
}

fn build_write_plan(
    original: &SkwirDocumentInput,
    next_tree: &Map<String, Value>,
) -> Option<SkwirFileWritePlan> {
    if &original.tree == next_tree {
        return None;
    }
    let backup_path = if original.present && !original.backup_exists {
        Some(format!("{}{SKWIR_BACKUP_SUFFIX}", original.path))
    } else {
        None
    };
    Some(SkwirFileWritePlan {
        target_path: original.path.clone(),
        backup_path,
        expected_fingerprint: original.raw_fingerprint.clone(),
        contents: next_tree.clone(),
    })
}

/// Pure reconciliation matching `vendor/rossi/rust/skwir_sync/src/lib.rs::reconcile`.
pub fn reconcile_skwir_settings(
    host: SkwirHostProfile,
    previous_rows: &SkwirRows,
    embedded: &SkwirDocumentInput,
    standalone: &SkwirDocumentInput,
    shared: &SkwirDocumentInput,
    legacy_overlays: &[SkwirDocumentInput],
    remote_json: Option<&str>,
) -> Result<SkwirReconcileOutput, SkwirSyncError> {
    if !host.is_desktop_sync_active() {
        return Ok(SkwirReconcileOutput {
            passthrough_active: true,
            snapshot_json: remote_json.map(str::to_owned),
            rows: previous_rows.clone(),
            embedded_tree: embedded.tree.clone(),
            standalone_tree: standalone.tree.clone(),
            shared_tree: shared.tree.clone(),
            write_plans: Vec::new(),
        });
    }

    embedded.validate()?;
    standalone.validate()?;
    shared.validate()?;
    for overlay in legacy_overlays {
        overlay.validate()?;
    }

    let mut rows = previous_rows.clone();
    collect_settings(&mut rows, embedded, SkwirScope::Embedded)?;
    collect_settings(&mut rows, standalone, SkwirScope::Standalone)?;
    collect_data(&mut rows, shared, false)?;
    for overlay in legacy_overlays {
        if overlay.path != shared.path {
            collect_data(&mut rows, overlay, true)?;
        }
    }
    collect_data(&mut rows, embedded, true)?;
    collect_data(&mut rows, standalone, true)?;

    if let Some(raw) = remote_json {
        merge_skwir_rows(&mut rows, decode_snapshot_json(raw)?);
    }
    if rows.is_empty() {
        return Ok(SkwirReconcileOutput {
            passthrough_active: false,
            snapshot_json: None,
            rows,
            embedded_tree: embedded.tree.clone(),
            standalone_tree: standalone.tree.clone(),
            shared_tree: shared.tree.clone(),
            write_plans: Vec::new(),
        });
    }

    let mut embedded_tree = embedded.tree.clone();
    let mut standalone_tree = standalone.tree.clone();
    let mut shared_tree = shared.tree.clone();
    let mut colors = Map::new();
    let mut has_colors = false;

    for row in rows.values() {
        let target = match row.scope {
            SkwirScope::Embedded => &mut embedded_tree,
            SkwirScope::Standalone => &mut standalone_tree,
            SkwirScope::Shared if SKWIR_LISTS.contains(&row.key.as_str()) => continue,
            SkwirScope::Shared if row.key == SKWIR_COLORS => {
                has_colors = true;
                if !row.value.is_null() {
                    colors.insert(row.id.clone(), row.value.clone());
                }
                continue;
            }
            SkwirScope::Shared => &mut shared_tree,
        };
        let value = if row.value.is_null() {
            None
        } else {
            Some(row.value.clone())
        };
        put_path(target, &row.key, value)?;
    }

    if has_colors {
        put_path(&mut shared_tree, SKWIR_COLORS, Some(Value::Object(colors)))?;
    }
    for key in SKWIR_LISTS {
        apply_list(&mut rows, key, &mut shared_tree)?;
    }

    let mut write_plans = Vec::new();
    if let Some(plan) = build_write_plan(shared, &shared_tree) {
        write_plans.push(plan);
    }
    if let Some(plan) = build_write_plan(embedded, &embedded_tree) {
        write_plans.push(plan);
    }
    if let Some(plan) = build_write_plan(standalone, &standalone_tree) {
        write_plans.push(plan);
    }

    let snapshot_json = encode_snapshot_json(&rows)?;
    Ok(SkwirReconcileOutput {
        passthrough_active: false,
        snapshot_json,
        rows,
        embedded_tree,
        standalone_tree,
        shared_tree,
        write_plans,
    })
}

// ── Crux Event -> Model -> Effect -> ViewModel slice ────────────────────────

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "camelCase")]
pub enum SkwirSettingsSyncEvent {
    ConfigureHost {
        host: SkwirHostProfile,
    },
    Reconcile {
        embedded: SkwirDocumentInput,
        standalone: SkwirDocumentInput,
        shared: SkwirDocumentInput,
        legacy_overlays: Vec<SkwirDocumentInput>,
        remote_json: Option<String>,
    },
    AcknowledgeWriteCompleted {
        target_path: String,
    },
    ReportWriteConflict {
        target_path: String,
        reason: String,
    },
    ClearError,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum SkwirSettingsSyncEffect {
    ExecuteAtomicWrites { plans: Vec<SkwirFileWritePlan> },
    PersistStateSnapshot { snapshot_json: String },
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct SkwirSettingsSyncState {
    pub revision: u64,
    pub host: SkwirHostProfile,
    pub rows: SkwirRows,
    pub pending_writes: Vec<SkwirFileWritePlan>,
    pub last_snapshot_json: Option<String>,
    pub last_error: Option<SkwirSyncError>,
    pub passthrough_active: bool,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkwirSettingsSyncView {
    pub revision: u64,
    pub host: SkwirHostProfile,
    pub passthrough_active: bool,
    pub record_count: usize,
    pub embedded_pref_count: usize,
    pub standalone_pref_count: usize,
    pub shared_item_count: usize,
    pub tombstone_count: usize,
    pub last_updated_at: Option<i64>,
    pub pending_write_count: usize,
    pub last_error: Option<SkwirSyncError>,
    pub has_snapshot: bool,
}

impl SkwirSettingsSyncState {
    pub fn view(&self) -> SkwirSettingsSyncView {
        let mut embedded_pref_count = 0usize;
        let mut standalone_pref_count = 0usize;
        let mut shared_item_count = 0usize;
        let mut tombstone_count = 0usize;
        let mut last_updated_at: Option<i64> = None;

        for row in self.rows.values() {
            last_updated_at = Some(last_updated_at.map_or(row.updated_at, |t| t.max(row.updated_at)));
            if row.value.is_null() {
                tombstone_count += 1;
            }
            match row.scope {
                SkwirScope::Embedded => embedded_pref_count += 1,
                SkwirScope::Standalone => standalone_pref_count += 1,
                SkwirScope::Shared => shared_item_count += 1,
            }
        }

        SkwirSettingsSyncView {
            revision: self.revision,
            host: self.host,
            passthrough_active: self.passthrough_active,
            record_count: self.rows.len(),
            embedded_pref_count,
            standalone_pref_count,
            shared_item_count,
            tombstone_count,
            last_updated_at,
            pending_write_count: self.pending_writes.len(),
            last_error: self.last_error.clone(),
            has_snapshot: self.last_snapshot_json.is_some(),
        }
    }
}

/// Pure Crux reducer producing next immutable revision and explicit host effects.
pub fn update_skwir_settings_sync(
    state: &mut SkwirSettingsSyncState,
    event: SkwirSettingsSyncEvent,
) -> Vec<SkwirSettingsSyncEffect> {
    let mut effects = Vec::new();
    match event {
        SkwirSettingsSyncEvent::ConfigureHost { host } => {
            if state.host != host {
                state.host = host;
                state.passthrough_active = !host.is_desktop_sync_active();
                state.revision = state.revision.saturating_add(1);
            }
        }
        SkwirSettingsSyncEvent::Reconcile {
            embedded,
            standalone,
            shared,
            legacy_overlays,
            remote_json,
        } => {
            match reconcile_skwir_settings(
                state.host,
                &state.rows,
                &embedded,
                &standalone,
                &shared,
                &legacy_overlays,
                remote_json.as_deref(),
            ) {
                Ok(out) => {
                    state.passthrough_active = out.passthrough_active;
                    state.last_error = None;
                    if !out.passthrough_active {
                        state.rows = out.rows;
                        if let Some(ref json) = out.snapshot_json {
                            effects.push(SkwirSettingsSyncEffect::PersistStateSnapshot {
                                snapshot_json: json.clone(),
                            });
                        }
                        if !out.write_plans.is_empty() {
                            effects.push(SkwirSettingsSyncEffect::ExecuteAtomicWrites {
                                plans: out.write_plans.clone(),
                            });
                        }
                        state.pending_writes = out.write_plans;
                    } else {
                        state.pending_writes.clear();
                    }
                    state.last_snapshot_json = out.snapshot_json;
                    state.revision = state.revision.saturating_add(1);
                }
                Err(err) => {
                    state.pending_writes.clear();
                    state.last_error = Some(err);
                    state.revision = state.revision.saturating_add(1);
                }
            }
        }
        SkwirSettingsSyncEvent::AcknowledgeWriteCompleted { target_path } => {
            let before = state.pending_writes.len();
            state.pending_writes.retain(|p| p.target_path != target_path);
            if state.pending_writes.len() != before {
                state.revision = state.revision.saturating_add(1);
            }
        }
        SkwirSettingsSyncEvent::ReportWriteConflict {
            target_path,
            reason: _,
        } => {
            state.pending_writes.clear();
            state.last_error = Some(SkwirSyncError::ConcurrentModification { path: target_path });
            state.revision = state.revision.saturating_add(1);
        }
        SkwirSettingsSyncEvent::ClearError => {
            if state.last_error.is_some() {
                state.last_error = None;
                state.revision = state.revision.saturating_add(1);
            }
        }
    }
    effects
}

#[cfg(test)]
mod tests {
    use super::*;

    fn doc(path: &str, tree: Value, modified_ms: i64) -> SkwirDocumentInput {
        let map = tree.as_object().cloned().unwrap_or_default();
        SkwirDocumentInput {
            path: path.to_string(),
            present: !map.is_empty(),
            size_bytes: tree.to_string().len(),
            parse_ok: true,
            modified_ms,
            raw_fingerprint: Some(format!("fp:{path}:{modified_ms}")),
            expected_fingerprint: None,
            backup_exists: false,
            tree: map,
        }
    }

    #[test]
    fn preserves_host_boundaries_and_strips_local_secrets() {
        let mut state_a = SkwirSettingsSyncState::default();
        let embedded = doc(
            "embedded/settings.toml",
            json!({
                "ui": {
                    "single_click": false,
                    "grid_pack_folders": true,
                    "session": { "window": { "width": 829 } }
                }
            }),
            100,
        );
        let standalone = doc(
            "native/settings.toml",
            json!({
                "ui": {
                    "single_click": true,
                    "session": { "view": "grid", "folders_last": "local-only" },
                    "folder_preview_names": [{ "name": "cover.*" }]
                },
                "plugins": { "tag-zh": { "enabled": true } },
                "favorites": { "mirror_tag": "star" },
                "tags": { "labels": [{ "path": "local-only" }] },
                "remote": { "password": "local-only" }
            }),
            100,
        );
        let shared = doc(
            "native/data.toml",
            json!({
                "tags": {
                    "pinned": ["Zulu", "作者/甲", "A"],
                    "exclusive": ["Progress"],
                    "colors": { "a.b": "orange" }
                },
                "query": {
                    "saved": [
                        { "name": "Keep", "expr": "tag:keep" },
                        { "name": "Preset", "expr": "tag:keep", "preset": true }
                    ]
                },
                "favorites": {
                    "items": [
                        { "path": "/media/book", "added_at": 12, "dev": "local-only", "ino": "42", "unknown": "local-only" },
                        { "path": { "bytes": [47, 255] }, "added_at": 14 }
                    ]
                },
                "remote": { "remembered": ["local-only"] }
            }),
            100,
        );

        let effects = update_skwir_settings_sync(
            &mut state_a,
            SkwirSettingsSyncEvent::Reconcile {
                embedded: embedded.clone(),
                standalone: standalone.clone(),
                shared: shared.clone(),
                legacy_overlays: vec![],
                remote_json: None,
            },
        );
        assert_eq!(state_a.revision, 1);
        assert!(effects
            .iter()
            .any(|e| matches!(e, SkwirSettingsSyncEffect::PersistStateSnapshot { .. })));
        let first = state_a.last_snapshot_json.clone().unwrap();
        assert!(!first.contains("local-only"));
        assert!(!first.contains("window"));

        let b_standalone = doc(
            "native/settings.toml",
            json!({
                "ui": { "session": { "window": { "width": 400 } } },
                "remote": { "password": "untouched" }
            }),
            100,
        );
        let out_b = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &SkwirRows::new(),
            &SkwirDocumentInput::empty("embedded/settings.toml"),
            &b_standalone,
            &SkwirDocumentInput::empty("native/data.toml"),
            &[],
            Some(&first),
        )
        .unwrap();

        assert_eq!(out_b.snapshot_json.as_deref(), Some(first.as_str()));
        assert_eq!(out_b.standalone_tree["ui"]["single_click"], json!(true));
        assert_eq!(out_b.embedded_tree["ui"]["single_click"], json!(false));
        assert_eq!(
            out_b.standalone_tree["ui"]["session"]["window"]["width"],
            json!(400)
        );
        assert_eq!(
            out_b.standalone_tree["remote"]["password"],
            json!("untouched")
        );
        assert!(out_b.shared_tree["favorites"]["items"][0].get("ino").is_none());
        let standalone_plan = out_b
            .write_plans
            .iter()
            .find(|p| p.target_path == "native/settings.toml")
            .unwrap();
        assert_eq!(
            standalone_plan.backup_path.as_deref(),
            Some("native/settings.toml.before-rossi-sync")
        );
    }

    #[test]
    fn two_devices_union_then_delete_without_resurrection() {
        let a_data = doc(
            "native/data.toml",
            json!({
                "tags": { "pinned": ["A", "B"] },
                "favorites": { "items": [{ "path": "/a", "added_at": 1 }] }
            }),
            10,
        );
        let b_data = doc(
            "native/data.toml",
            json!({
                "tags": { "pinned": ["b", "C"] },
                "favorites": { "items": [{ "path": "/b", "added_at": 2 }] }
            }),
            20,
        );
        let empty_emb = SkwirDocumentInput::empty("embedded/settings.toml");
        let empty_std = SkwirDocumentInput::empty("native/settings.toml");

        let left = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &SkwirRows::new(),
            &empty_emb,
            &empty_std,
            &a_data,
            &[],
            None,
        )
        .unwrap();
        let right = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &SkwirRows::new(),
            &empty_emb,
            &empty_std,
            &b_data,
            &[],
            None,
        )
        .unwrap();

        let merged = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &left.rows,
            &empty_emb,
            &empty_std,
            &a_data,
            &[],
            right.snapshot_json.as_deref(),
        )
        .unwrap();
        assert_eq!(
            merged.shared_tree["tags"]["pinned"].as_array().unwrap().len(),
            3
        );
        assert_eq!(
            merged.shared_tree["favorites"]["items"].as_array().unwrap().len(),
            2
        );

        let a_removed_doc = doc(
            "native/data.toml",
            json!({
                "tags": { "pinned": ["C", "B"] },
                "favorites": { "items": [{ "path": "/b", "added_at": 2 }] }
            }),
            30,
        );
        let removed = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &merged.rows,
            &empty_emb,
            &empty_std,
            &a_removed_doc,
            &[],
            merged.snapshot_json.as_deref(),
        )
        .unwrap();
        assert_eq!(removed.shared_tree["tags"]["pinned"], json!(["C", "B"]));
        assert_eq!(
            removed.shared_tree["favorites"]["items"],
            json!([{ "path": "/b", "added_at": 2 }])
        );

        // Missing file on device B must NOT clear synced items.
        let b_missing = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &removed.rows,
            &empty_emb,
            &empty_std,
            &SkwirDocumentInput::empty("native/data.toml"),
            &[],
            left.snapshot_json.as_deref(),
        )
        .unwrap();
        assert_eq!(b_missing.shared_tree["tags"]["pinned"], json!(["C", "B"]));
        assert_eq!(b_missing.snapshot_json, removed.snapshot_json);
    }

    #[test]
    fn mobile_no_desktop_and_disabled_clients_passthrough_remote_untouched() {
        let remote = r#"{"version":1,"updatedAt":50,"records":[{"scope":"embedded","key":"ui.single_click","id":"","updatedAt":50,"value":true}]}"#;
        for host in [
            SkwirHostProfile::Mobile,
            SkwirHostProfile::NoDesktopHost,
            SkwirHostProfile::Desktop { sync_enabled: false },
        ] {
            let mut state = SkwirSettingsSyncState::default();
            update_skwir_settings_sync(&mut state, SkwirSettingsSyncEvent::ConfigureHost { host });
            let effects = update_skwir_settings_sync(
                &mut state,
                SkwirSettingsSyncEvent::Reconcile {
                    embedded: SkwirDocumentInput::empty("embedded/settings.toml"),
                    standalone: SkwirDocumentInput::empty("native/settings.toml"),
                    shared: SkwirDocumentInput::empty("native/data.toml"),
                    legacy_overlays: vec![],
                    remote_json: Some(remote.to_string()),
                },
            );
            assert!(effects.is_empty());
            assert!(state.pending_writes.is_empty());
            assert!(state.passthrough_active);
            assert_eq!(state.last_snapshot_json.as_deref(), Some(remote));
        }
    }

    #[test]
    fn stale_overlay_cannot_revive_removed_pins() {
        let empty_emb = SkwirDocumentInput::empty("embedded/settings.toml");
        let empty_std = SkwirDocumentInput::empty("native/settings.toml");
        let initial = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &SkwirRows::new(),
            &empty_emb,
            &empty_std,
            &doc("native/data.toml", json!({ "tags": { "pinned": ["old"] } }), 10),
            &[],
            None,
        )
        .unwrap();
        let removed = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &initial.rows,
            &empty_emb,
            &empty_std,
            &doc("native/data.toml", json!({ "tags": { "pinned": [] } }), 20),
            &[],
            None,
        )
        .unwrap();
        let b_legacy = doc(
            "embedded/settings.toml",
            json!({ "tags": { "pinned": ["old", "extra"] } }),
            999,
        );
        let b_first = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &SkwirRows::new(),
            &b_legacy,
            &empty_std,
            &SkwirDocumentInput::empty("native/data.toml"),
            &[],
            None,
        )
        .unwrap();
        let merged = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &b_first.rows,
            &b_legacy,
            &empty_std,
            &SkwirDocumentInput::empty("native/data.toml"),
            &[],
            removed.snapshot_json.as_deref(),
        )
        .unwrap();
        assert_eq!(merged.shared_tree["tags"]["pinned"], json!(["extra"]));
    }

    #[test]
    fn stops_overwrite_on_parse_failure_and_concurrent_modification() {
        let empty_emb = SkwirDocumentInput::empty("embedded/settings.toml");
        let empty_std = SkwirDocumentInput::empty("native/settings.toml");
        let mut bad_parse = doc("native/data.toml", json!({}), 10);
        bad_parse.parse_ok = false;
        assert!(matches!(
            reconcile_skwir_settings(
                SkwirHostProfile::Desktop { sync_enabled: true },
                &SkwirRows::new(),
                &empty_emb,
                &empty_std,
                &bad_parse,
                &[],
                None,
            ),
            Err(SkwirSyncError::ParseFailed { .. })
        ));

        let mut concurrent = doc("native/data.toml", json!({ "tags": { "pinned": ["A"] } }), 10);
        concurrent.expected_fingerprint = Some("stale-fp".to_string());
        assert!(matches!(
            reconcile_skwir_settings(
                SkwirHostProfile::Desktop { sync_enabled: true },
                &SkwirRows::new(),
                &empty_emb,
                &empty_std,
                &concurrent,
                &[],
                None,
            ),
            Err(SkwirSyncError::ConcurrentModification { .. })
        ));
    }

    #[test]
    fn fresh_empty_lists_do_not_override_existing_manual_order() {
        let empty_emb = SkwirDocumentInput::empty("embedded/settings.toml");
        let empty_std = SkwirDocumentInput::empty("native/settings.toml");
        let a = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &SkwirRows::new(),
            &empty_emb,
            &empty_std,
            &doc(
                "native/data.toml",
                json!({ "tags": { "pinned": ["Z", "M", "A"] } }),
                10,
            ),
            &[],
            None,
        )
        .unwrap();
        let b_empty = doc(
            "native/data.toml",
            json!({ "tags": { "pinned": [] } }),
            50,
        );
        let b_local = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &SkwirRows::new(),
            &empty_emb,
            &empty_std,
            &b_empty,
            &[],
            None,
        )
        .unwrap();
        assert!(b_local.snapshot_json.is_none());
        let b_merged = reconcile_skwir_settings(
            SkwirHostProfile::Desktop { sync_enabled: true },
            &SkwirRows::new(),
            &empty_emb,
            &empty_std,
            &b_empty,
            &[],
            a.snapshot_json.as_deref(),
        )
        .unwrap();
        assert_eq!(
            b_merged.shared_tree["tags"]["pinned"],
            json!(["Z", "M", "A"])
        );
    }

    #[test]
    fn rejects_disallowed_remote_keys_and_unsupported_versions() {
        let bad_key = r#"{"version":1,"updatedAt":1,"records":[{"scope":"standalone","key":"remote.password","id":"","updatedAt":1,"value":"x"}]}"#;
        assert!(matches!(
            decode_snapshot_json(bad_key),
            Err(SkwirSyncError::InvalidPreference(_))
        ));
        let bad_ver = r#"{"version":2,"records":[]}"#;
        assert!(matches!(
            decode_snapshot_json(bad_ver),
            Err(SkwirSyncError::UnsupportedVersion(2))
        ));
    }
}
