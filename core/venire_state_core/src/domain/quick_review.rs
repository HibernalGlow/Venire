//! Framework-agnostic Quick Review state machine & domain slice for `NSH-71`.
//!
//! Mirrors `QuickReviewController` (`models_and_geometry.ts`) and
//! `ptilo-engine::quick_review_store` semantics with zero frontend/FRB/UniFFI dependencies.
//!
//! Interaction boundary (zero per-frame RPC):
//! - Continuous drag offsets, dial rotation, spring settle, hover, and popover state
//!   stay strictly on the UI thread.
//! - Only discrete, committed actions (`start_batch`, `mark_seen`, `mark_status`,
//!   `complete_batch`, `undo`, `save_preferences`, `reset_read`, `save_viewport`)
//!   enter this slice and bump monotonic `revision`.

use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

pub const MAX_BATCH_HISTORY: usize = 20;
pub const MAX_UNDO_STACK: usize = 200;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum QuickReviewReadState {
    #[default]
    Unread,
    Viewed,
    Read,
    Skipped,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum QuickReviewLayout {
    #[default]
    Grid,
    Focused,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum QuickReviewSource {
    #[default]
    Following,
    Bookmarks,
    History,
    Both,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum QuickReviewMedia {
    #[default]
    Illustrations,
    Novels,
    Both,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum QuickReviewResetScope {
    CurrentBatch,
    Account,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QuickReviewPreferences {
    #[serde(default)]
    pub layout: QuickReviewLayout,
    #[serde(default)]
    pub source: QuickReviewSource,
    #[serde(default = "default_batch_size")]
    pub batch_size: i64,
    #[serde(default = "default_true")]
    pub filter_read: bool,
    #[serde(default = "default_true")]
    pub include_partial_images: bool,
    #[serde(default)]
    pub media: QuickReviewMedia,
    #[serde(default = "default_true")]
    pub open_detail_on_image_tap: bool,
}

fn default_batch_size() -> i64 {
    100
}

fn default_true() -> bool {
    true
}

impl Default for QuickReviewPreferences {
    fn default() -> Self {
        Self {
            layout: QuickReviewLayout::Grid,
            source: QuickReviewSource::Following,
            batch_size: 100,
            filter_read: true,
            include_partial_images: true,
            media: QuickReviewMedia::Illustrations,
            open_detail_on_image_tap: true,
        }
    }
}

impl QuickReviewPreferences {
    pub fn normalized(&self) -> Self {
        let mut next = self.clone();
        if next.batch_size < 0 {
            next.batch_size = 0;
        }
        next
    }

    pub fn limit(&self) -> usize {
        if self.batch_size == 0 {
            usize::MAX
        } else if self.batch_size < 1 {
            1
        } else {
            self.batch_size as usize
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QuickReviewBatchSnapshot {
    pub id: String,
    #[serde(default)]
    pub work_ids: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source: Option<QuickReviewSource>,
    #[serde(default)]
    pub media: QuickReviewMedia,
    #[serde(default)]
    pub current_index: i64,
    #[serde(default)]
    pub scroll_index: i64,
    #[serde(default)]
    pub scroll_offset: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReviewUndoEntry {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub batch_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub work_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub prev: Option<QuickReviewReadState>,
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub previous_statuses: BTreeMap<String, QuickReviewReadState>,
}

impl ReviewUndoEntry {
    pub fn single(work_id: String, prev: QuickReviewReadState) -> Self {
        Self {
            batch_id: None,
            work_id: Some(work_id),
            prev: Some(prev),
            previous_statuses: BTreeMap::new(),
        }
    }

    pub fn batch(batch_id: String, previous_statuses: BTreeMap<String, QuickReviewReadState>) -> Self {
        Self {
            batch_id: Some(batch_id),
            work_id: None,
            prev: None,
            previous_statuses,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QuickReviewState {
    pub account_id: i64,
    pub revision: u64,
    pub batch_seq: u64,
    pub batch_history_index: i64,
    pub use_stack_mode: bool,
    pub auto_advance: bool,
    pub preferences: QuickReviewPreferences,
    pub batch_history: Vec<QuickReviewBatchSnapshot>,
    pub statuses: BTreeMap<String, QuickReviewReadState>,
    pub seen_pages: BTreeMap<String, BTreeSet<i64>>,
    pub ignore_bookmark_read: BTreeSet<String>,
    pub undo_stack: Vec<ReviewUndoEntry>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reset_watermark_ms: Option<i64>,
    pub reset_tombstones: BTreeMap<String, i64>,
}

impl Default for QuickReviewState {
    fn default() -> Self {
        Self::new(0)
    }
}

impl QuickReviewState {
    pub fn new(account_id: i64) -> Self {
        Self {
            account_id,
            revision: 0,
            batch_seq: 0,
            batch_history_index: -1,
            use_stack_mode: false,
            auto_advance: false,
            preferences: QuickReviewPreferences::default(),
            batch_history: Vec::new(),
            statuses: BTreeMap::new(),
            seen_pages: BTreeMap::new(),
            ignore_bookmark_read: BTreeSet::new(),
            undo_stack: Vec::new(),
            reset_watermark_ms: None,
            reset_tombstones: BTreeMap::new(),
        }
    }

    pub fn current_batch(&self) -> Option<&QuickReviewBatchSnapshot> {
        if self.batch_history_index < 0 {
            return None;
        }
        self.batch_history.get(self.batch_history_index as usize)
    }

    pub fn can_go_previous_batch(&self) -> bool {
        self.batch_history_index > 0
    }

    pub fn can_go_next_saved_batch(&self) -> bool {
        self.batch_history_index >= 0
            && (self.batch_history_index as usize) + 1 < self.batch_history.len()
    }

    pub fn can_undo(&self) -> bool {
        !self.undo_stack.is_empty()
    }

    pub fn batch_index(&self) -> usize {
        if self.batch_history_index >= 0 {
            (self.batch_history_index as usize) + 1
        } else {
            0
        }
    }

    pub fn reviewed_count(&self) -> usize {
        let Some(batch) = self.current_batch() else {
            return 0;
        };
        batch
            .work_ids
            .iter()
            .filter(|id| {
                let st = self
                    .statuses
                    .get(*id)
                    .copied()
                    .unwrap_or(QuickReviewReadState::Unread);
                let has_seen = self.seen_pages.get(*id).is_some_and(|s| !s.is_empty());
                matches!(
                    st,
                    QuickReviewReadState::Read
                        | QuickReviewReadState::Viewed
                        | QuickReviewReadState::Skipped
                ) || has_seen
            })
            .count()
    }

    pub fn composite_work_key(work_id: &str, source_id: &str, work_type: &str) -> String {
        if work_id.contains(':') {
            return work_id.to_string();
        }
        let src = if source_id.trim().is_empty() {
            "pixiv"
        } else {
            source_id.trim()
        };
        let kind = if work_type.trim().is_empty() {
            "illust"
        } else {
            work_type.trim()
        };
        format!("{src}:{kind}:{work_id}")
    }

    fn push_undo(&mut self, entry: ReviewUndoEntry) {
        self.undo_stack.push(entry);
        if self.undo_stack.len() > MAX_UNDO_STACK {
            let overflow = self.undo_stack.len() - MAX_UNDO_STACK;
            self.undo_stack.drain(0..overflow);
        }
    }

    fn bump_revision(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }

    pub fn start_batch(&mut self, candidates: &[String]) {
        let filtered: Vec<String> = if self.preferences.filter_read {
            candidates
                .iter()
                .filter(|id| {
                    let st = self
                        .statuses
                        .get(*id)
                        .copied()
                        .unwrap_or(QuickReviewReadState::Unread);
                    if matches!(
                        st,
                        QuickReviewReadState::Read | QuickReviewReadState::Skipped
                    ) {
                        return false;
                    }
                    !(st == QuickReviewReadState::Viewed && !self.preferences.include_partial_images)
                })
                .cloned()
                .collect()
        } else {
            candidates.to_vec()
        };

        let limit = self.preferences.limit();
        let work_ids: Vec<String> = filtered.into_iter().take(limit).collect();

        self.batch_seq = self.batch_seq.saturating_add(1);
        let batch = QuickReviewBatchSnapshot {
            id: format!("qr-batch-{}", self.batch_seq),
            work_ids,
            source: Some(self.preferences.source),
            media: self.preferences.media,
            current_index: 0,
            scroll_index: 0,
            scroll_offset: 0,
        };

        if self.batch_history_index >= 0 {
            let keep_len = (self.batch_history_index as usize) + 1;
            if keep_len < self.batch_history.len() {
                self.batch_history.truncate(keep_len);
            }
        } else {
            self.batch_history.clear();
        }

        self.batch_history.push(batch);
        if self.batch_history.len() > MAX_BATCH_HISTORY {
            let overflow = self.batch_history.len() - MAX_BATCH_HISTORY;
            self.batch_history.drain(0..overflow);
        }

        let retained: BTreeSet<String> = self.batch_history.iter().map(|b| b.id.clone()).collect();
        self.undo_stack.retain(|u| match &u.batch_id {
            None => true,
            Some(id) => retained.contains(id),
        });
        self.batch_history_index = (self.batch_history.len() as i64) - 1;
        self.bump_revision();
    }

    pub fn previous_batch(&mut self) -> bool {
        if !self.can_go_previous_batch() {
            return false;
        }
        self.batch_history_index -= 1;
        self.bump_revision();
        true
    }

    pub fn next_batch(&mut self, candidates: &[String]) {
        if self.can_go_next_saved_batch() {
            self.batch_history_index += 1;
            self.bump_revision();
            return;
        }
        self.start_batch(candidates);
    }

    pub fn complete_batch(
        &mut self,
        next_candidates: &[String],
        auto_advance_override: Option<bool>,
    ) -> bool {
        let Some(batch) = self.current_batch().cloned() else {
            return false;
        };
        let advance = auto_advance_override.unwrap_or(self.auto_advance);
        let mut before = BTreeMap::new();
        for id in &batch.work_ids {
            let prev = self
                .statuses
                .get(id)
                .copied()
                .unwrap_or(QuickReviewReadState::Unread);
            if matches!(prev, QuickReviewReadState::Unread | QuickReviewReadState::Viewed) {
                before.insert(id.clone(), prev);
                self.statuses.insert(id.clone(), QuickReviewReadState::Read);
            }
        }
        if before.is_empty() && !advance {
            return false;
        }
        self.push_undo(ReviewUndoEntry::batch(batch.id, before));
        if advance {
            self.next_batch(next_candidates);
        } else {
            self.bump_revision();
        }
        true
    }

    pub fn end_batch(&mut self) -> bool {
        if self.batch_history_index == -1 {
            return false;
        }
        self.batch_history_index = -1;
        self.bump_revision();
        true
    }

    pub fn save_viewport(
        &mut self,
        target_batch_id: &str,
        scroll_index: i64,
        scroll_offset: i64,
        current_index: Option<i64>,
    ) -> bool {
        if self.batch_history_index < 0 {
            return false;
        }
        let Some(current) = self.batch_history.get_mut(self.batch_history_index as usize) else {
            return false;
        };
        if current.id != target_batch_id {
            return false;
        }
        let next_current = current_index.unwrap_or(current.current_index);
        if current.current_index == next_current
            && current.scroll_index == scroll_index
            && current.scroll_offset == scroll_offset
        {
            return false;
        }
        current.current_index = next_current;
        current.scroll_index = scroll_index;
        current.scroll_offset = scroll_offset;
        self.bump_revision();
        true
    }

    pub fn mark_status(&mut self, work_id: &str, status: QuickReviewReadState) -> bool {
        let id = work_id.trim();
        if id.is_empty() {
            return false;
        }
        let prev = self
            .statuses
            .get(id)
            .copied()
            .unwrap_or(QuickReviewReadState::Unread);
        if prev == status {
            return false;
        }
        self.push_undo(ReviewUndoEntry::single(id.to_string(), prev));
        self.statuses.insert(id.to_string(), status);
        self.bump_revision();
        true
    }

    pub fn record_seen_page(&mut self, work_id: &str, page_index: i64, page_count: i64) -> bool {
        let id = work_id.trim();
        if id.is_empty() || page_index < 0 {
            return false;
        }
        let total = page_count.max(1);
        let added = self
            .seen_pages
            .entry(id.to_string())
            .or_default()
            .insert(page_index);
        let cleared_tombstone = self.reset_tombstones.remove(id).is_some();
        let prev = self
            .statuses
            .get(id)
            .copied()
            .unwrap_or(QuickReviewReadState::Unread);
        let mut next = prev;
        if prev != QuickReviewReadState::Skipped {
            let pages = &self.seen_pages[id];
            let all_seen = (0..total).all(|i| pages.contains(&i));
            if all_seen {
                next = QuickReviewReadState::Read;
            } else if prev == QuickReviewReadState::Unread {
                next = QuickReviewReadState::Viewed;
            }
        }
        if !added && next == prev && !cleared_tombstone {
            return false;
        }
        if next != prev {
            self.statuses.insert(id.to_string(), next);
        }
        self.bump_revision();
        true
    }

    pub fn mark_page_seen(
        &mut self,
        work_id: &str,
        page_index: i64,
        page_count: i64,
        source_id: &str,
        work_type: &str,
    ) -> QuickReviewReadState {
        let key = if source_id == "pixiv" && work_type == "illust" {
            work_id.to_string()
        } else {
            Self::composite_work_key(work_id, source_id, work_type)
        };
        self.record_seen_page(&key, page_index, page_count);
        self.statuses
            .get(&key)
            .copied()
            .unwrap_or(QuickReviewReadState::Unread)
    }

    pub fn record_bookmarked(&mut self, work_id: &str, page_count: i64) -> bool {
        let id = work_id.trim();
        if id.is_empty() {
            return false;
        }
        let cleared_ignore = self.ignore_bookmark_read.remove(id);
        let recorded = self.record_seen_page(id, 0, page_count);
        if !recorded && cleared_ignore {
            self.bump_revision();
            return true;
        }
        recorded
    }

    pub fn undo(&mut self) -> bool {
        let Some(last) = self.undo_stack.pop() else {
            return false;
        };
        if let Some(batch_id) = last.batch_id {
            let Some(idx) = self.batch_history.iter().position(|b| b.id == batch_id) else {
                return false;
            };
            self.batch_history_index = idx as i64;
            for (k, v) in last.previous_statuses {
                if self.statuses.get(&k).copied() == Some(QuickReviewReadState::Read) {
                    self.statuses.insert(k, v);
                }
            }
        } else if let (Some(work_id), Some(prev)) = (last.work_id, last.prev) {
            self.statuses.insert(work_id, prev);
        } else {
            return false;
        }
        self.bump_revision();
        true
    }

    pub fn save_preferences(&mut self, next: QuickReviewPreferences) -> bool {
        let normalized = next.normalized();
        if self.preferences == normalized {
            return false;
        }
        self.preferences = normalized;
        self.undo_stack.clear();
        self.batch_history.clear();
        self.batch_history_index = -1;
        self.bump_revision();
        true
    }

    pub fn reset_read(&mut self, scope: QuickReviewResetScope, now_ms: i64) {
        let targets: Vec<String> = match scope {
            QuickReviewResetScope::CurrentBatch => self
                .current_batch()
                .map(|b| b.work_ids.clone())
                .unwrap_or_default(),
            QuickReviewResetScope::Account => self
                .statuses
                .keys()
                .chain(self.seen_pages.keys())
                .cloned()
                .collect::<BTreeSet<_>>()
                .into_iter()
                .collect(),
        };

        for id in targets {
            if self.statuses.get(&id).copied() != Some(QuickReviewReadState::Skipped) {
                self.statuses.insert(id.clone(), QuickReviewReadState::Unread);
                self.seen_pages.remove(&id);
                self.ignore_bookmark_read.insert(id.clone());
                self.reset_tombstones.insert(id, now_ms);
            }
        }

        self.undo_stack.clear();
        self.reset_watermark_ms = Some(now_ms);
        match scope {
            QuickReviewResetScope::Account => {
                self.batch_history.clear();
                self.batch_history_index = -1;
            }
            QuickReviewResetScope::CurrentBatch => {
                if self.batch_history_index >= 0 {
                    let idx = self.batch_history_index as usize;
                    if idx < self.batch_history.len() {
                        self.batch_history.remove(idx);
                        if self.batch_history.is_empty() {
                            self.batch_history_index = -1;
                        } else {
                            let max_idx = (self.batch_history.len() - 1) as i64;
                            self.batch_history_index = (self.batch_history_index - 1).clamp(0, max_idx);
                        }
                    }
                }
            }
        }
        self.bump_revision();
    }

    pub fn effective_seen_pages(&self, work_id: &str, is_bookmarked: bool) -> BTreeSet<i64> {
        let st = self
            .statuses
            .get(work_id)
            .copied()
            .unwrap_or(QuickReviewReadState::Unread);
        if st == QuickReviewReadState::Unread && self.reset_tombstones.contains_key(work_id) {
            return BTreeSet::new();
        }
        let mut pages = self.seen_pages.get(work_id).cloned().unwrap_or_default();
        if st == QuickReviewReadState::Viewed && pages.is_empty() {
            pages.insert(0);
        }
        if is_bookmarked && !self.ignore_bookmark_read.contains(work_id) {
            pages.insert(0);
        }
        pages
    }

    pub fn read_badge_label(
        &self,
        work_id: &str,
        page_count: i64,
        is_bookmarked: bool,
    ) -> Option<String> {
        let st = self
            .statuses
            .get(work_id)
            .copied()
            .unwrap_or(QuickReviewReadState::Unread);
        if st == QuickReviewReadState::Skipped {
            return Some("已跳过".to_string());
        }
        let total = page_count.max(1);
        if st == QuickReviewReadState::Read {
            return Some("已读".to_string());
        }
        let seen = self.effective_seen_pages(work_id, is_bookmarked);
        if seen.is_empty() {
            return None;
        }
        let all_seen = (0..total).all(|i| seen.contains(&i));
        if all_seen {
            return Some("已读".to_string());
        }
        if total > 1 {
            Some(format!("已看 {}/{}P", seen.len(), total))
        } else {
            Some("已读".to_string())
        }
    }

    pub fn to_state_json(&self) -> Value {
        let mut seen_map = serde_json::Map::new();
        for (k, set) in &self.seen_pages {
            if !set.is_empty() {
                let mut sorted: Vec<i64> = set.iter().copied().collect();
                sorted.sort_unstable();
                seen_map.insert(k.clone(), json!(sorted));
            }
        }
        let mut ignore_map = serde_json::Map::new();
        for k in &self.ignore_bookmark_read {
            ignore_map.insert(k.clone(), Value::Bool(true));
        }
        let mut obj = json!({
            "accountId": self.account_id,
            "batchSeq": self.batch_seq,
            "batchHistoryIndex": self.batch_history_index,
            "useStackMode": self.use_stack_mode,
            "autoAdvance": self.auto_advance,
            "preferences": self.preferences,
            "batchHistory": self.batch_history,
            "statuses": self.statuses,
            "seenPages": Value::Object(seen_map),
            "ignoreBookmarkRead": Value::Object(ignore_map),
            "undoStack": self.undo_stack,
            "resetTombstones": self.reset_tombstones,
        });
        if let Some(wm) = self.reset_watermark_ms {
            obj["resetWatermarkMs"] = json!(wm);
        }
        obj
    }

    pub fn restore_from_json(
        &mut self,
        raw: Option<&Value>,
        target_account: i64,
    ) -> Result<(), String> {
        if let Some(obj) = raw.and_then(Value::as_object) {
            if let Some(embedded) = obj.get("accountId").and_then(Value::as_i64)
                && embedded != target_account
            {
                return Err("Quick Review snapshot account mismatch".to_string());
            }
        }
        let mut next = Self::new(target_account);
        next.revision = self.revision.saturating_add(1);
        if let Some(obj) = raw.and_then(Value::as_object) {
            if let Some(seq) = obj.get("batchSeq").and_then(Value::as_u64) {
                next.batch_seq = seq;
            }
            if let Some(v) = obj.get("useStackMode").and_then(Value::as_bool) {
                next.use_stack_mode = v;
            }
            if let Some(v) = obj.get("autoAdvance").and_then(Value::as_bool) {
                next.auto_advance = v;
            }
            if let Some(wm) = obj.get("resetWatermarkMs").and_then(Value::as_i64) {
                next.reset_watermark_ms = Some(wm);
            }
            if let Some(pref_v) = obj.get("preferences")
                && let Ok(prefs) = serde_json::from_value::<QuickReviewPreferences>(pref_v.clone())
            {
                next.preferences = prefs.normalized();
            }
            if let Some(history_v) = obj.get("batchHistory").and_then(Value::as_array) {
                for entry in history_v {
                    if let Ok(snap) =
                        serde_json::from_value::<QuickReviewBatchSnapshot>(entry.clone())
                        && !snap.id.trim().is_empty()
                    {
                        next.batch_history.push(snap);
                    }
                }
            }
            let raw_idx = obj
                .get("batchHistoryIndex")
                .and_then(Value::as_i64)
                .unwrap_or(-1);
            next.batch_history_index =
                if raw_idx >= 0 && (raw_idx as usize) < next.batch_history.len() {
                    raw_idx
                } else {
                    -1
                };
            if let Some(statuses_v) = obj.get("statuses").and_then(Value::as_object) {
                for (k, v) in statuses_v {
                    if let Ok(st) = serde_json::from_value::<QuickReviewReadState>(v.clone()) {
                        next.statuses.insert(k.clone(), st);
                    }
                }
            }
            if let Some(seen_v) = obj.get("seenPages").and_then(Value::as_object) {
                for (k, v) in seen_v {
                    if let Some(arr) = v.as_array() {
                        let set: BTreeSet<i64> = arr
                            .iter()
                            .filter_map(Value::as_i64)
                            .filter(|p| *p >= 0)
                            .collect();
                        if !set.is_empty() {
                            next.seen_pages.insert(k.clone(), set);
                        }
                    }
                }
            }
            if let Some(ignore_v) = obj.get("ignoreBookmarkRead").and_then(Value::as_object) {
                for (k, v) in ignore_v {
                    if v.as_bool() == Some(true) {
                        next.ignore_bookmark_read.insert(k.clone());
                    }
                }
            }
            if let Some(undo_v) = obj.get("undoStack").and_then(Value::as_array) {
                let start = undo_v.len().saturating_sub(MAX_UNDO_STACK);
                for item in &undo_v[start..] {
                    if let Ok(entry) = serde_json::from_value::<ReviewUndoEntry>(item.clone()) {
                        next.undo_stack.push(entry);
                    }
                }
            }
            if let Some(tomb_v) = obj.get("resetTombstones").and_then(Value::as_object) {
                for (k, v) in tomb_v {
                    if let Some(ts) = v.as_i64() {
                        next.reset_tombstones.insert(k.clone(), ts);
                    }
                }
            }
        }
        *self = next;
        Ok(())
    }

    pub fn view_summary(&self) -> Value {
        let current = self.current_batch();
        json!({
            "accountId": self.account_id,
            "revision": self.revision,
            "hasActiveBatch": current.is_some(),
            "currentBatch": current,
            "reviewedCount": self.reviewed_count(),
            "totalCount": current.map(|b| b.work_ids.len()).unwrap_or(0),
            "batchIndex": self.batch_index(),
            "batchHistoryCount": self.batch_history.len(),
            "canGoPreviousBatch": self.can_go_previous_batch(),
            "canGoNextSavedBatch": self.can_go_next_saved_batch(),
            "canUndo": self.can_undo(),
            "useStackMode": self.use_stack_mode,
            "autoAdvance": self.auto_advance,
            "preferences": self.preferences,
            "state": self.to_state_json(),
        })
    }
}

fn str_array(v: Option<&Value>) -> Vec<String> {
    v.and_then(Value::as_array)
        .map(|arr| {
            arr.iter()
                .filter_map(|item| {
                    item.as_str()
                        .map(str::to_string)
                        .or_else(|| item.as_i64().map(|n| n.to_string()))
                })
                .collect()
        })
        .unwrap_or_default()
}

/// Dispatch a typed JSON command into a `QuickReviewState` and return the lightweight
/// revisioned snapshot view.
pub fn dispatch(state: &mut QuickReviewState, req: &Value) -> Result<Value, String> {
    let op = req
        .get("op")
        .and_then(Value::as_str)
        .ok_or_else(|| "missing op".to_string())?;
    let mut changed = true;

    match op {
        "snapshot" => changed = false,
        "hydrate" => {
            let target = req
                .get("accountId")
                .and_then(Value::as_i64)
                .unwrap_or(state.account_id);
            state.restore_from_json(req.get("state"), target)?;
        }
        "start_batch" => {
            let candidates = str_array(req.get("candidates"));
            state.start_batch(&candidates);
        }
        "previous_batch" => {
            changed = state.previous_batch();
        }
        "next_batch" => {
            let candidates = str_array(req.get("candidates"));
            state.next_batch(&candidates);
        }
        "complete_batch" => {
            let candidates = str_array(req.get("candidates"));
            let auto_adv = req.get("autoAdvance").and_then(Value::as_bool);
            changed = state.complete_batch(&candidates, auto_adv);
        }
        "end_batch" => {
            changed = state.end_batch();
        }
        "save_viewport" => {
            let batch_id = req
                .get("targetBatchId")
                .or_else(|| req.get("batchId"))
                .and_then(Value::as_str)
                .unwrap_or("");
            let scroll_index = req.get("scrollIndex").and_then(Value::as_i64).unwrap_or(0);
            let scroll_offset = req.get("scrollOffset").and_then(Value::as_i64).unwrap_or(0);
            let current_index = req.get("currentIndex").and_then(Value::as_i64);
            changed = state.save_viewport(batch_id, scroll_index, scroll_offset, current_index);
        }
        "mark_status" => {
            let work_id = req
                .get("workId")
                .and_then(Value::as_str)
                .ok_or_else(|| "missing workId".to_string())?;
            let status: QuickReviewReadState = serde_json::from_value(
                req.get("status")
                    .cloned()
                    .ok_or_else(|| "missing status".to_string())?,
            )
            .map_err(|e| format!("invalid status: {e}"))?;
            changed = state.mark_status(work_id, status);
        }
        "mark_seen" => {
            let work_id = req
                .get("workId")
                .and_then(Value::as_str)
                .ok_or_else(|| "missing workId".to_string())?;
            let page_index = req.get("pageIndex").and_then(Value::as_i64).unwrap_or(0);
            let page_count = req.get("pageCount").and_then(Value::as_i64).unwrap_or(1);
            let source_id = req
                .get("sourceId")
                .and_then(Value::as_str)
                .unwrap_or("pixiv");
            let work_type = req
                .get("workType")
                .and_then(Value::as_str)
                .unwrap_or("illust");
            let before = state.revision;
            let _ = state.mark_page_seen(work_id, page_index, page_count, source_id, work_type);
            changed = state.revision != before;
        }
        "record_bookmarked" => {
            let work_id = req
                .get("workId")
                .and_then(Value::as_str)
                .ok_or_else(|| "missing workId".to_string())?;
            let page_count = req.get("pageCount").and_then(Value::as_i64).unwrap_or(1);
            changed = state.record_bookmarked(work_id, page_count);
        }
        "undo" => {
            changed = state.undo();
        }
        "save_preferences" => {
            let prefs_v = req
                .get("preferences")
                .cloned()
                .ok_or_else(|| "missing preferences".to_string())?;
            let prefs: QuickReviewPreferences =
                serde_json::from_value(prefs_v).map_err(|e| format!("invalid preferences: {e}"))?;
            changed = state.save_preferences(prefs);
        }
        "set_use_stack_mode" => {
            let enabled = req
                .get("enabled")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            if state.use_stack_mode != enabled {
                state.use_stack_mode = enabled;
                state.bump_revision();
            } else {
                changed = false;
            }
        }
        "set_auto_advance" => {
            let enabled = req
                .get("enabled")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            if state.auto_advance != enabled {
                state.auto_advance = enabled;
                state.bump_revision();
            } else {
                changed = false;
            }
        }
        "reset_read" => {
            let scope: QuickReviewResetScope = serde_json::from_value(
                req.get("scope")
                    .cloned()
                    .unwrap_or_else(|| json!("currentBatch")),
            )
            .map_err(|e| format!("invalid scope: {e}"))?;
            let now_ms = req.get("nowMs").and_then(Value::as_i64).unwrap_or(0);
            state.reset_read(scope, now_ms);
        }
        "read_badge" => {
            let work_id = req.get("workId").and_then(Value::as_str).unwrap_or("");
            let page_count = req.get("pageCount").and_then(Value::as_i64).unwrap_or(1);
            let is_bookmarked = req
                .get("isBookmarked")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            return Ok(json!({
                "ok": true,
                "changed": false,
                "revision": state.revision,
                "label": state.read_badge_label(work_id, page_count, is_bookmarked),
            }));
        }
        other => return Err(format!("unknown quick_review op: {other}")),
    }

    let mut out = state.view_summary();
    out["ok"] = Value::Bool(true);
    out["changed"] = Value::Bool(changed);
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quick_review_batch_filter_complete_and_undo_round_trip() {
        let mut s = QuickReviewState::new(42);
        let cands = vec!["101".into(), "102".into(), "103".into()];

        s.start_batch(&cands);
        assert_eq!(s.revision, 1);
        assert_eq!(s.batch_index(), 1);
        assert_eq!(s.current_batch().unwrap().work_ids, cands);

        // Partial read promotion for 2-page work.
        assert_eq!(
            s.mark_page_seen("101", 0, 2, "pixiv", "illust"),
            QuickReviewReadState::Viewed
        );
        assert_eq!(s.read_badge_label("101", 2, false).as_deref(), Some("已看 1/2P"));
        assert_eq!(
            s.mark_page_seen("101", 1, 2, "pixiv", "illust"),
            QuickReviewReadState::Read
        );
        assert_eq!(s.read_badge_label("101", 2, false).as_deref(), Some("已读"));

        // Skip is idempotent and bumps revision only once.
        let rev_before = s.revision;
        assert!(s.mark_status("102", QuickReviewReadState::Skipped));
        assert!(!s.mark_status("102", QuickReviewReadState::Skipped));
        assert_eq!(s.revision, rev_before + 1);
        assert_eq!(s.read_badge_label("102", 1, false).as_deref(), Some("已跳过"));

        // Complete batch marks remaining unread (103) as read and supports undo.
        assert!(s.complete_batch(&["104".into()], Some(false)));
        assert_eq!(s.statuses.get("103"), Some(&QuickReviewReadState::Read));
        assert!(s.undo());
        assert_eq!(s.statuses.get("103"), Some(&QuickReviewReadState::Unread));
    }

    #[test]
    fn quick_review_reset_tombstones_and_account_mismatch_guard() {
        let mut s = QuickReviewState::new(7);
        s.start_batch(&["1".into(), "2".into()]);
        s.mark_status("1", QuickReviewReadState::Skipped);
        s.record_seen_page("2", 0, 2);

        s.reset_read(QuickReviewResetScope::CurrentBatch, 123_456);
        assert_eq!(s.statuses.get("1"), Some(&QuickReviewReadState::Skipped));
        assert_eq!(s.statuses.get("2"), Some(&QuickReviewReadState::Unread));
        assert!(s.ignore_bookmark_read.contains("2"));
        assert_eq!(s.read_badge_label("2", 2, true), None);

        // Snapshot mismatch guard.
        let err = s
            .restore_from_json(Some(&json!({ "accountId": 999 })), 7)
            .unwrap_err();
        assert!(err.contains("mismatch"));
    }

    #[test]
    fn quick_review_dispatch_protocol_lifecycle() {
        let mut s = QuickReviewState::new(1);
        let r1 = dispatch(&mut s, &json!({ "op": "start_batch", "candidates": ["a", "b"] })).unwrap();
        assert_eq!(r1["ok"], true);
        assert_eq!(r1["changed"], true);
        assert_eq!(r1["totalCount"], 2);

        let r2 = dispatch(
            &mut s,
            &json!({ "op": "mark_seen", "workId": "a", "pageIndex": 0, "pageCount": 1 }),
        )
        .unwrap();
        assert_eq!(r2["reviewedCount"], 1);

        let badge = dispatch(
            &mut s,
            &json!({ "op": "read_badge", "workId": "a", "pageCount": 1 }),
        )
        .unwrap();
        assert_eq!(badge["label"], "已读");
    }
}
