//! Framework-agnostic settings activity tracker for `ptilo_settings_activity`.
//!
//! Tracks `recent` (most recently edited), `frequent` (edit count), and
//! time-decayed `decayed_score` (ADR-0029 section 5) without storing values or
//! sensitive keys. Non-user actions (undo/redo/import/sync replay) are rejected
//! via `UndoActionKind::should_track_activity()`.

use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use super::settings_schema::is_sensitive_key;
use super::undo_history::UndoActionKind;

/// Default half-life for exponential activity score decay (14 days in ms).
pub const DEFAULT_HALF_LIFE_MS: u64 = 14 * 24 * 60 * 60 * 1000;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ActivityQueryMode {
    #[default]
    Recent,
    Frequent,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivityEntrySpec {
    pub id: String,
    pub keys: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivityEntryScore {
    pub id: String,
    pub edit_count: u64,
    pub last_updated_ms: u64,
    pub decayed_score: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SettingActivityRecord {
    pub entry_id: String,
    pub edit_count: u64,
    pub last_updated_ms: u64,
    #[serde(default)]
    pub decayed_score: f64,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct SettingsActivityState {
    #[serde(default)]
    records: BTreeMap<String, SettingActivityRecord>,
}

fn decay_factor(elapsed_ms: u64, half_life_ms: u64) -> f64 {
    if elapsed_ms == 0 || half_life_ms == 0 {
        return 1.0;
    }
    0.5_f64.powf(elapsed_ms as f64 / half_life_ms as f64)
}

impl SettingsActivityState {
    pub fn new() -> Self {
        Self::default()
    }

    /// Records a setting edit if eligible, updating `decayed_score` with a
    /// 14-day half-life. Returns `true` when state changed.
    pub fn record_edit(
        &mut self,
        entry_id: &str,
        key: &str,
        kind: UndoActionKind,
        timestamp_ms: u64,
    ) -> bool {
        self.record_edit_with_half_life(entry_id, key, kind, timestamp_ms, DEFAULT_HALF_LIFE_MS)
    }

    /// Records a setting edit with a caller-specified exponential decay half-life.
    pub fn record_edit_with_half_life(
        &mut self,
        entry_id: &str,
        key: &str,
        kind: UndoActionKind,
        timestamp_ms: u64,
        half_life_ms: u64,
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
                decayed_score: 0.0,
            });
        let base_score = if rec.decayed_score > 0.0 {
            rec.decayed_score
        } else {
            rec.edit_count as f64
        };
        let elapsed = timestamp_ms.saturating_sub(rec.last_updated_ms);
        rec.decayed_score = base_score * decay_factor(elapsed, half_life_ms) + 1.0;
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

    /// Aggregates activity across each entry's `{ id, keys }` set (ADR-0029
    /// `settings.activity.top`), decaying scores relative to `now_ms`.
    pub fn top_entries(
        &self,
        entries: &[ActivityEntrySpec],
        mode: ActivityQueryMode,
        limit: usize,
        now_ms: u64,
    ) -> Vec<ActivityEntryScore> {
        self.top_entries_with_half_life(entries, mode, limit, now_ms, DEFAULT_HALF_LIFE_MS)
    }

    /// Aggregates activity with a caller-specified half-life in milliseconds.
    pub fn top_entries_with_half_life(
        &self,
        entries: &[ActivityEntrySpec],
        mode: ActivityQueryMode,
        limit: usize,
        now_ms: u64,
        half_life_ms: u64,
    ) -> Vec<ActivityEntryScore> {
        let mut scores = Vec::new();
        for entry in entries {
            let mut edit_count = 0u64;
            let mut last_updated_ms = 0u64;
            let mut decayed_score = 0.0f64;
            let mut seen = BTreeSet::new();
            for candidate in std::iter::once(entry.id.as_str())
                .chain(entry.keys.iter().map(String::as_str))
            {
                if !seen.insert(candidate) {
                    continue;
                }
                if let Some(rec) = self.records.get(candidate) {
                    edit_count = edit_count.saturating_add(rec.edit_count);
                    if rec.last_updated_ms > last_updated_ms {
                        last_updated_ms = rec.last_updated_ms;
                    }
                    let base = if rec.decayed_score > 0.0 {
                        rec.decayed_score
                    } else {
                        rec.edit_count as f64
                    };
                    let elapsed = now_ms.saturating_sub(rec.last_updated_ms);
                    decayed_score += base * decay_factor(elapsed, half_life_ms);
                }
            }
            if edit_count > 0 {
                scores.push(ActivityEntryScore {
                    id: entry.id.clone(),
                    edit_count,
                    last_updated_ms,
                    decayed_score,
                });
            }
        }
        scores.sort_by(|a, b| match mode {
            ActivityQueryMode::Recent => b
                .last_updated_ms
                .cmp(&a.last_updated_ms)
                .then_with(|| b.decayed_score.total_cmp(&a.decayed_score))
                .then_with(|| a.id.cmp(&b.id)),
            ActivityQueryMode::Frequent => b
                .decayed_score
                .total_cmp(&a.decayed_score)
                .then_with(|| b.edit_count.cmp(&a.edit_count))
                .then_with(|| b.last_updated_ms.cmp(&a.last_updated_ms))
                .then_with(|| a.id.cmp(&b.id)),
        });
        scores.truncate(limit);
        scores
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
    fn top_entries_aggregates_keys_and_applies_time_decay() {
        let mut state = SettingsActivityState::new();
        let half_life = 1_000u64;
        // 3 old edits on cards.surface keys at t = 0
        assert!(state.record_edit_with_half_life(
            "cards.cardInfoStyle",
            "cards.cardInfoStyle",
            UndoActionKind::UserEdit,
            0,
            half_life
        ));
        assert!(state.record_edit_with_half_life(
            "cards.cardCornerRadiusDp",
            "cards.cardCornerRadiusDp",
            UndoActionKind::UserEdit,
            0,
            half_life
        ));
        assert!(state.record_edit_with_half_life(
            "cards.cardBorderWidthDp",
            "cards.cardBorderWidthDp",
            UndoActionKind::UserEdit,
            0,
            half_life
        ));
        // 1 recent edit on cards.title at t = 3000 (3 half-lives later -> old scores *= 0.125)
        assert!(state.record_edit_with_half_life(
            "cards.cardShowTitle",
            "cards.cardShowTitle",
            UndoActionKind::UserEdit,
            3_000,
            half_life
        ));

        let specs = vec![
            ActivityEntrySpec {
                id: "cards.surface".into(),
                keys: vec![
                    "cards.cardInfoStyle".into(),
                    "cards.cardCornerRadiusDp".into(),
                    "cards.cardBorderWidthDp".into(),
                ],
            },
            ActivityEntrySpec {
                id: "cards.title".into(),
                keys: vec!["cards.cardShowTitle".into()],
            },
            ActivityEntrySpec {
                id: "cards.unused".into(),
                keys: vec!["cards.unusedKey".into()],
            },
        ];

        let top_freq = state.top_entries_with_half_life(
            &specs,
            ActivityQueryMode::Frequent,
            5,
            3_000,
            half_life,
        );
        assert_eq!(top_freq.len(), 2);
        // Recent single edit (score 1.0) outranks 3 decayed old edits (score 3 * 0.125 = 0.375)
        assert_eq!(top_freq[0].id, "cards.title");
        assert!((top_freq[0].decayed_score - 1.0).abs() < 1e-6);
        assert_eq!(top_freq[1].id, "cards.surface");
        assert_eq!(top_freq[1].edit_count, 3);
        assert!((top_freq[1].decayed_score - 0.375).abs() < 1e-6);

        let top_recent = state.top_entries_with_half_life(
            &specs,
            ActivityQueryMode::Recent,
            1,
            3_000,
            half_life,
        );
        assert_eq!(top_recent.len(), 1);
        assert_eq!(top_recent[0].id, "cards.title");
    }

    #[test]
    fn serde_round_trip_and_legacy_records_without_decayed_score() {
        let mut state = SettingsActivityState::new();
        assert!(state.record_edit(
            "cards.tags",
            "cards.cardShowTags",
            UndoActionKind::UserEdit,
            999
        ));
        let json = serde_json::to_string(&state).unwrap();
        let decoded: SettingsActivityState = serde_json::from_str(&json).unwrap();
        assert_eq!(decoded, state);

        // Legacy snapshot missing `decayed_score` must still deserialize cleanly.
        let legacy = r#"{"records":{"cards.title":{"entry_id":"cards.title","edit_count":4,"last_updated_ms":500}}}"#;
        let legacy_decoded: SettingsActivityState = serde_json::from_str(legacy).unwrap();
        assert_eq!(legacy_decoded.get("cards.title").unwrap().edit_count, 4);
        assert_eq!(legacy_decoded.get("cards.title").unwrap().decayed_score, 0.0);
    }
}
