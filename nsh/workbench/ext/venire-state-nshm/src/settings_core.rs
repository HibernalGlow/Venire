//! Thin NSH facade over `venire_state_core`'s NSH-51 modules:
//! `settings_schema`, `settings_search`, `settings_activity`, and `undo_history`.
//!
//! Zero parallel business state lives here or in TSX; this module only parses
//! JSON envelopes, invokes pure-Rust domain APIs, and returns JSON projections.

use std::sync::{Mutex, OnceLock};

use serde_json::{Value, json};
use venire_state_core::domain::settings_activity::{
    ActivityEntrySpec, ActivityQueryMode, SettingsActivityState,
};
use venire_state_core::domain::settings_schema::{SettingCatalog, is_sensitive_key};
use venire_state_core::domain::settings_search::SettingSearchIndex;
use venire_state_core::domain::undo_history::{UndoActionKind, UndoCommand, UndoHistoryState};

struct SettingsCoreState {
    catalog: SettingCatalog,
    search: SettingSearchIndex,
    activity: SettingsActivityState,
    undo: UndoHistoryState,
}

impl SettingsCoreState {
    fn new() -> Self {
        let catalog = SettingCatalog::from_widget_defaults();
        let search = SettingSearchIndex::from_catalog(&catalog);
        Self {
            catalog,
            search,
            activity: SettingsActivityState::new(),
            undo: UndoHistoryState::default(),
        }
    }
}

static SETTINGS_CORE: OnceLock<Mutex<SettingsCoreState>> = OnceLock::new();

fn state_lock() -> &'static Mutex<SettingsCoreState> {
    SETTINGS_CORE.get_or_init(|| Mutex::new(SettingsCoreState::new()))
}

pub(super) fn request(raw: &str) -> Result<Value, String> {
    let mut state = state_lock().lock().unwrap_or_else(|e| e.into_inner());
    handle_with_state(&mut state, raw)
}

fn handle_with_state(state: &mut SettingsCoreState, raw: &str) -> Result<Value, String> {
    let msg: Value = serde_json::from_str(raw).map_err(|e| e.to_string())?;
    let op = msg["op"].as_str().ok_or("missing op")?;
    match op {
        "catalog" => {
            let defs: Vec<&venire_state_core::domain::settings_schema::SettingDefinition> =
                state.catalog.all().collect();
            Ok(json!({ "ok": true, "count": defs.len(), "definitions": defs }))
        }
        "resolve" => {
            let id_or_key = msg["id"].as_str().ok_or("missing id")?;
            let def = state
                .catalog
                .resolve(id_or_key)
                .ok_or_else(|| format!("unknown setting: {id_or_key}"))?;
            Ok(json!({
                "ok": true,
                "definition": def,
                "sensitive": is_sensitive_key(id_or_key),
                "allowsActivity": def.allows_activity_tracking(),
            }))
        }
        "validate" => {
            let id_or_key = msg["id"].as_str().ok_or("missing id")?;
            let value = msg.get("value").ok_or("missing value")?;
            let def = state
                .catalog
                .resolve(id_or_key)
                .ok_or_else(|| format!("unknown setting: {id_or_key}"))?;
            let normalized = def.validate_and_clamp(value).map_err(|e| e.to_string())?;
            Ok(json!({ "ok": true, "id": def.id, "value": normalized }))
        }
        "is_sensitive" => {
            let key = msg["key"].as_str().ok_or("missing key")?;
            Ok(json!({ "ok": true, "key": key, "sensitive": is_sensitive_key(key) }))
        }
        "search" => {
            let query = msg["query"].as_str().unwrap_or("");
            let hits = state.search.search(query);
            Ok(json!({ "ok": true, "count": hits.len(), "hits": hits }))
        }
        "record_activity" => {
            let key_opt = msg["key"].as_str();
            let resolved_id = msg["entryId"]
                .as_str()
                .map(str::to_owned)
                .or_else(|| {
                    key_opt
                        .and_then(|k| state.catalog.resolve(k).map(|def| def.id.clone()))
                        .or_else(|| key_opt.map(str::to_owned))
                })
                .ok_or("missing entryId or key")?;
            let key = key_opt.unwrap_or(&resolved_id);
            let kind: UndoActionKind = msg
                .get("kind")
                .map(|v| serde_json::from_value(v.clone()).map_err(|e| e.to_string()))
                .transpose()?
                .unwrap_or(UndoActionKind::UserEdit);
            let timestamp_ms = msg["timestampMs"].as_u64().unwrap_or(0);
            let recorded = state
                .activity
                .record_edit(&resolved_id, key, kind, timestamp_ms);
            Ok(json!({
                "ok": true,
                "entryId": resolved_id,
                "recorded": recorded,
                "len": state.activity.len(),
            }))
        }
        "activity_recent" => {
            let limit = msg["limit"].as_u64().unwrap_or(10) as usize;
            Ok(json!({ "ok": true, "items": state.activity.recent(limit) }))
        }
        "activity_frequent" => {
            let limit = msg["limit"].as_u64().unwrap_or(10) as usize;
            Ok(json!({ "ok": true, "items": state.activity.frequent(limit) }))
        }
        "activity_top" => {
            let mode: ActivityQueryMode = msg
                .get("mode")
                .map(|v| serde_json::from_value(v.clone()).map_err(|e| e.to_string()))
                .transpose()?
                .unwrap_or(ActivityQueryMode::Recent);
            let limit = msg["limit"].as_u64().unwrap_or(10) as usize;
            let now_ms = msg["nowMs"].as_u64().unwrap_or(0);
            let entries: Vec<ActivityEntrySpec> = match msg.get("entries") {
                Some(raw_entries) => {
                    serde_json::from_value(raw_entries.clone()).map_err(|e| e.to_string())?
                }
                None => state
                    .catalog
                    .all()
                    .map(|def| ActivityEntrySpec {
                        id: def.id.clone(),
                        keys: def.keys.clone(),
                    })
                    .collect(),
            };
            let items = state.activity.top_entries(&entries, mode, limit, now_ms);
            Ok(json!({ "ok": true, "mode": mode, "items": items }))
        }
        "undo_push" => {
            let workspace_id = msg["workspaceId"].as_str().unwrap_or("default");
            let cmd: UndoCommand =
                serde_json::from_value(msg["command"].clone()).map_err(|e| e.to_string())?;
            let pushed = state.undo.push(workspace_id, cmd);
            Ok(json!({
                "ok": true,
                "pushed": pushed,
                "undoLen": state.undo.undo_len(workspace_id),
                "redoLen": state.undo.redo_len(workspace_id),
            }))
        }
        "undo" => {
            let workspace_id = msg["workspaceId"].as_str().unwrap_or("default");
            let command = state.undo.undo(workspace_id);
            Ok(json!({
                "ok": true,
                "command": command,
                "undoLen": state.undo.undo_len(workspace_id),
                "redoLen": state.undo.redo_len(workspace_id),
            }))
        }
        "redo" => {
            let workspace_id = msg["workspaceId"].as_str().unwrap_or("default");
            let command = state.undo.redo(workspace_id);
            Ok(json!({
                "ok": true,
                "command": command,
                "undoLen": state.undo.undo_len(workspace_id),
                "redoLen": state.undo.redo_len(workspace_id),
            }))
        }
        "undo_state" => {
            let workspace_id = msg["workspaceId"].as_str().unwrap_or("default");
            Ok(json!({
                "ok": true,
                "capacity": state.undo.capacity(),
                "undoLen": state.undo.undo_len(workspace_id),
                "redoLen": state.undo.redo_len(workspace_id),
            }))
        }
        "undo_clear" => {
            let workspace_id = msg["workspaceId"].as_str().unwrap_or("default");
            state.undo.clear_workspace(workspace_id);
            Ok(json!({ "ok": true, "undoLen": 0, "redoLen": 0 }))
        }
        other => Err(format!("unknown settings_core op: {other}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn catalog_validate_search_and_sensitive_filter_round_trip() {
        let mut state = SettingsCoreState::new();

        let catalog = handle_with_state(&mut state, r#"{"op":"catalog"}"#).unwrap();
        let count = catalog["count"].as_u64().unwrap();
        assert!(count >= 15, "expected seeded catalog >= 15, got {count}");

        let first_id = catalog["definitions"][0]["id"].as_str().unwrap().to_owned();
        let resolved = handle_with_state(
            &mut state,
            &json!({"op": "resolve", "id": first_id}).to_string(),
        )
        .unwrap();
        assert_eq!(resolved["ok"], true);
        assert_eq!(resolved["sensitive"], false);

        let hits = handle_with_state(
            &mut state,
            &json!({"op": "search", "query": first_id}).to_string(),
        )
        .unwrap();
        assert!(hits["count"].as_u64().unwrap() >= 1);

        let sens = handle_with_state(
            &mut state,
            r#"{"op":"is_sensitive","key":"sync.githubToken"}"#,
        )
        .unwrap();
        assert_eq!(sens["sensitive"], true);
    }

    #[test]
    fn activity_and_undo_facade_enforce_anti_pollution_and_workspace_isolation() {
        let mut state = SettingsCoreState::new();

        // Reject sensitive key and non-user action
        let r1 = handle_with_state(
            &mut state,
            r#"{"op":"record_activity","entryId":"sync.token","kind":"user_edit","timestampMs":10}"#,
        )
        .unwrap();
        assert_eq!(r1["recorded"], false);

        let r2 = handle_with_state(
            &mut state,
            r#"{"op":"record_activity","entryId":"cards.title","kind":"undo","timestampMs":20}"#,
        )
        .unwrap();
        assert_eq!(r2["recorded"], false);

        let r3 = handle_with_state(
            &mut state,
            r#"{"op":"record_activity","entryId":"cards.title","key":"cards.cardShowTitle","kind":"user_edit","timestampMs":100}"#,
        )
        .unwrap();
        assert_eq!(r3["recorded"], true);

        let r4 = handle_with_state(
            &mut state,
            r#"{"op":"record_activity","key":"cards.cardInfoStyle","kind":"user_edit","timestampMs":200}"#,
        )
        .unwrap();
        assert_eq!(r4["recorded"], true);
        assert_eq!(r4["entryId"], "cards.surface");

        let recent = handle_with_state(&mut state, r#"{"op":"activity_recent","limit":5}"#).unwrap();
        assert_eq!(recent["items"][0]["entry_id"], "cards.surface");

        let top_recent = handle_with_state(
            &mut state,
            r#"{"op":"activity_top","mode":"recent","limit":2,"nowMs":200}"#,
        )
        .unwrap();
        assert_eq!(top_recent["items"][0]["id"], "cards.surface");
        assert_eq!(top_recent["items"][1]["id"], "cards.title");

        let top_freq = handle_with_state(
            &mut state,
            r#"{"op":"activity_top","entries":[{"id":"cards.title","keys":["cards.cardShowTitle"]},{"id":"cards.surface","keys":["cards.cardInfoStyle"]}],"mode":"frequent","limit":5,"nowMs":200}"#,
        )
        .unwrap();
        assert_eq!(top_freq["items"].as_array().unwrap().len(), 2);
        assert!(top_freq["items"][0]["decayedScore"].as_f64().unwrap() > 0.0);

        // Undo/redo isolated per workspace
        let pushed = handle_with_state(
            &mut state,
            &json!({
                "op": "undo_push",
                "workspaceId": "ws_a",
                "command": {
                    "id": "cmd_1",
                    "domain": "cards",
                    "key": "cards.cardShowTitle",
                    "label": "Show Title",
                    "kind": "user_edit",
                    "before": true,
                    "after": false,
                    "timestampMs": 100
                }
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(pushed["pushed"], true);
        assert_eq!(pushed["undoLen"], 1);

        let other_ws =
            handle_with_state(&mut state, r#"{"op":"undo_state","workspaceId":"ws_b"}"#).unwrap();
        assert_eq!(other_ws["undoLen"], 0);

        let undone = handle_with_state(&mut state, r#"{"op":"undo","workspaceId":"ws_a"}"#).unwrap();
        assert_eq!(undone["command"]["kind"], "undo");
        assert_eq!(undone["command"]["after"], true);
        assert_eq!(undone["redoLen"], 1);

        let redone = handle_with_state(&mut state, r#"{"op":"redo","workspaceId":"ws_a"}"#).unwrap();
        assert_eq!(redone["command"]["kind"], "redo");
        assert_eq!(redone["command"]["after"], false);
        assert_eq!(redone["undoLen"], 1);
    }
}
