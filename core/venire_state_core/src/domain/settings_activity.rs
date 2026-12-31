//! Framework-agnostic settings activity tracker for `ptilo_settings_activity`.
//!
//! Tracks `recent` (most recently edited) and `frequent` (edit count) entries
//! without storing values or sensitive keys. Non-user actions (undo/redo/import/
//! sync replay) are rejected via `UndoActionKind::should_track_activity()`.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use super::settings_schema::is_sensitive_key;
use super::undo_history::UndoActionKind;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SettingActivityRecord {
    pub entry_id: String,
    pub edit_count: u64,
    pub last_updated_ms: u64,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct SettingsActivityState {
    #[serde(default)]
    records: BTreeMap<String, SettingActivityRecord>,
}

impl SettingsActivityState {
    pub fn new() -> Self {
        Self::default()
    }

    /// Records a setting edit if eligible. Returns `true` when state changed.
    pub fn record_edit(
        &mut self,
        entry_id: &str,
        key: &str,
        kind: UndoActionKind,
        timestamp_ms: u64,
    ) -> bool {
        if entry_id.trim().is_empty()
            || !kind.should_track_activity()
            || is_sensitive_key(entry_id)
            || is_sensitive_key(key)
        {
            return false;
        }
        let rec = self
            .records
            .entry(entry_id.to_string())
            .or_insert_with(|| SettingActivityRecord {
                entry_id: entry_id.to_string(),
                edit_count: 0,
                last_updated_ms: 0,
            });
        rec.edit_count = rec.edit_count.saturating_add(1);
        if timestamp_ms >= rec.last_updated_ms {
            rec.last_updated_ms = timestamp_ms;
        }
        true
    }

    /// Returns up to `limit` most recently updated entries (newest first).
    pub fn recent(&self, limit: usize) -> Vec<SettingActivityRecord> {
        let mut items: Vec<_> = self.records.values().cloned().collect();
        items.sort_by(|a, b| {
            b.last_updated_ms
                .cmp(&a.last_updated_ms)
                .then_with(|| a.entry_id.cmp(&b.entry_id))
        });
        items.truncate(limit);
        items
    }

    /// Returns up to `limit` most frequently edited entries (highest count first).
    pub fn frequent(&self, limit: usize) -> Vec<SettingActivityRecord> {
        let mut items: Vec<_> = self.records.values().cloned().collect();
        items.sort_by(|a, b| {
            b.edit_count
                .cmp(&a.edit_count)
                .then_with(|| b.last_updated_ms.cmp(&a.last_updated_ms))
                .then_with(|| a.entry_id.cmp(&b.entry_id))
        });
        items.truncate(limit);
        items
    }

    pub fn get(&self, entry_id: &str) -> Option<&SettingActivityRecord> {
        self.records.get(entry_id)
    }

    pub fn len(&self) -> usize {
        self.records.len()
    }

    pub fn is_empty(&self) -> bool {
        self.records.is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn records_only_non_sensitive_user_edits_and_ranks_recent_frequent() {
        let mut state = SettingsActivityState::new();

        // Reject sensitive keys and non-user actions
        assert!(!state.record_edit("sync.githubToken", "sync.githubToken", UndoActionKind::UserEdit, 10));
        assert!(!state.record_edit("cards.surface", "cards.cardInfoStyle", UndoActionKind::Undo, 20));
        assert!(!state.record_edit("cards.surface", "cards.cardInfoStyle", UndoActionKind::Redo, 30));
        assert!(!state.record_edit("cards.surface", "cards.cardInfoStyle", UndoActionKind::Import, 40));
        assert!(!state.record_edit("cards.surface", "cards.cardInfoStyle", UndoActionKind::SyncReplay, 50));
        assert!(state.is_empty());

        // Valid user edits
        assert!(state.record_edit("cards.surface", "cards.cardInfoStyle", UndoActionKind::UserEdit, 100));
        assert!(state.record_edit("cards.title", "cards.cardShowTitle", UndoActionKind::UserEdit, 200));
        assert!(state.record_edit("cards.surface", "cards.cardCornerRadiusDp", UndoActionKind::UserEdit, 150));

        assert_eq!(state.len(), 2);
        assert_eq!(state.get("cards.surface").unwrap().edit_count, 2);
        assert_eq!(state.get("cards.surface").unwrap().last_updated_ms, 150);

        let recent = state.recent(5);
        assert_eq!(recent[0].entry_id, "cards.title");
        assert_eq!(recent[1].entry_id, "cards.surface");

        let frequent = state.frequent(5);
        assert_eq!(frequent[0].entry_id, "cards.surface");
        assert_eq!(frequent[1].entry_id, "cards.title");
    }

    #[test]
    fn serde_round_trip_preserves_records() {
        let mut state = SettingsActivityState::new();
        assert!(state.record_edit("cards.tags", "cards.cardShowTags", UndoActionKind::UserEdit, 999));
        let json = serde_json::to_string(&state).unwrap();
        let decoded: SettingsActivityState = serde_json::from_str(&json).unwrap();
        assert_eq!(decoded, state);
    }
}
