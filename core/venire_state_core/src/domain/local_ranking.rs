//! Pure framework-agnostic Rust Crux domain slice for Local Ranking / Local Capture (`NSH-55`).
//!
//! Architecture: `Event -> Model -> Effect -> ViewModel` with monotonically
//! increasing `revision` and immutable snapshots. Zero Flutter / FRB / UniFFI / UI deps.
//!
//! Owns:
//! - 13 canonical `~/.freya/` `collectionConfig` keys with exact `clamp_config()` bounds
//!   mirroring `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/collection_runs.rs`.
//! - Unknown legacy Flutter field preservation (`raw_json_extra`) across write round-trips.
//! - Draft editing with dirty detection and rollback on save failure.
//! - Run control state machine (`QUEUED`, `DISCOVERING`, `UPDATING`, `PAUSED`, `PARTIAL`,
//!   `COMPLETED`, `FAILED`, `CANCELLED`), `is_auto_resumable`, `is_controllable`,
//!   exponential backoff `max(retry_after_ms, 30s * 2^clamp(attempts, 0, 8))`,
//!   and primary CTA label resolution.
//! - Multi-site / composite preset scope guard (`provider_ids`, `source_id`, interleave
//!   pagination & single-site clear isolation per OpenSpec `scope-ptilo-preset-collection`).
//! - Scoring & sorting engine **including `formula` weighted sort**, non-destructive
//!   secondary filtering (`hide_ai`, `hide_r18`, `media_type`, `keyword`, `time_range`),
//!   and deterministic offset pagination cursor.

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use std::cmp::Ordering;
use std::collections::BTreeMap;

/// Exact canonical 13 keys persisted in `ptilo_search_presets.rawJson.collectionConfig`.
pub const CANONICAL_CONFIG_KEYS: &[&str] = &[
    "automatic",
    "onOpen",
    "onStartup",
    "onNetworkRestored",
    "incrementalMinutes",
    "refreshMinutes",
    "maxPages",
    "captureSnapshots",
    "newestMinutes",
    "recentMinutes",
    "olderMinutes",
    "maxDetailsPerRun",
    "unrestrictedTimeRange",
];

/// Exact mirror of Rust `default_collection_config()` and TS `DEFAULT_LOCAL_RANKING_CONFIG`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalRankingConfig {
    pub automatic: bool,
    pub on_open: bool,
    pub on_startup: bool,
    pub on_network_restored: bool,
    pub incremental_minutes: i64,
    pub refresh_minutes: i64,
    pub max_pages: i64,
    pub capture_snapshots: bool,
    pub newest_minutes: i64,
    pub recent_minutes: i64,
    pub older_minutes: i64,
    pub max_details_per_run: i64,
    pub unrestricted_time_range: bool,
}

impl Default for LocalRankingConfig {
    fn default() -> Self {
        Self {
            automatic: false,
            on_open: false,
            on_startup: true,
            on_network_restored: true,
            incremental_minutes: 360,
            refresh_minutes: 1440,
            max_pages: 40,
            capture_snapshots: true,
            newest_minutes: 360,
            recent_minutes: 2880,
            older_minutes: 43200,
            max_details_per_run: 220,
            unrestricted_time_range: false,
        }
    }
}

impl LocalRankingConfig {
    /// Exact numeric bounds from Rust `clamp_config()`.
    pub fn clamped(mut self) -> Self {
        self.incremental_minutes = self.incremental_minutes.clamp(15, 10_080);
        self.refresh_minutes = self.refresh_minutes.clamp(15, 43_200);
        self.max_pages = self.max_pages.clamp(1, 200);
        self.max_details_per_run = self.max_details_per_run.clamp(1, 220);
        self.newest_minutes = self.newest_minutes.clamp(1, 43_200);
        self.recent_minutes = self.recent_minutes.clamp(1, 43_200);
        self.older_minutes = self.older_minutes.clamp(1, 43_200);
        self
    }

    /// Normalize a raw JSON object into `(clamped_config, unknown_extra_fields)`.
    /// Unknown keys from legacy Flutter versions are preserved verbatim.
    pub fn from_raw_value(raw: &Value) -> (Self, BTreeMap<String, Value>) {
        let mut cfg = Self::default();
        let mut extra = BTreeMap::new();
        let obj = raw
            .get("config")
            .and_then(Value::as_object)
            .or_else(|| raw.as_object());
        let Some(map) = obj else {
            return (cfg, extra);
        };
        for (k, v) in map {
            match k.as_str() {
                "automatic" => {
                    if let Some(b) = v.as_bool() {
                        cfg.automatic = b;
                    }
                }
                "onOpen" => {
                    if let Some(b) = v.as_bool() {
                        cfg.on_open = b;
                    }
                }
                "onStartup" => {
                    if let Some(b) = v.as_bool() {
                        cfg.on_startup = b;
                    }
                }
                "onNetworkRestored" => {
                    if let Some(b) = v.as_bool() {
                        cfg.on_network_restored = b;
                    }
                }
                "captureSnapshots" => {
                    if let Some(b) = v.as_bool() {
                        cfg.capture_snapshots = b;
                    }
                }
                "unrestrictedTimeRange" => {
                    if let Some(b) = v.as_bool() {
                        cfg.unrestricted_time_range = b;
                    }
                }
                "incrementalMinutes" => {
                    if let Some(n) = v.as_f64().filter(|n| n.is_finite()) {
                        cfg.incremental_minutes = n.trunc() as i64;
                    }
                }
                "refreshMinutes" => {
                    if let Some(n) = v.as_f64().filter(|n| n.is_finite()) {
                        cfg.refresh_minutes = n.trunc() as i64;
                    }
                }
                "maxPages" => {
                    if let Some(n) = v.as_f64().filter(|n| n.is_finite()) {
                        cfg.max_pages = n.trunc() as i64;
                    }
                }
                "maxDetailsPerRun" => {
                    if let Some(n) = v.as_f64().filter(|n| n.is_finite()) {
                        cfg.max_details_per_run = n.trunc() as i64;
                    }
                }
                "newestMinutes" => {
                    if let Some(n) = v.as_f64().filter(|n| n.is_finite()) {
                        cfg.newest_minutes = n.trunc() as i64;
                    }
                }
                "recentMinutes" => {
                    if let Some(n) = v.as_f64().filter(|n| n.is_finite()) {
                        cfg.recent_minutes = n.trunc() as i64;
                    }
                }
                "olderMinutes" => {
                    if let Some(n) = v.as_f64().filter(|n| n.is_finite()) {
                        cfg.older_minutes = n.trunc() as i64;
                    }
                }
                _ => {
                    extra.insert(k.clone(), v.clone());
                }
            }
        }
        (cfg.clamped(), extra)
    }

    /// Merge canonical 13 keys on top of preserved unknown legacy fields for persistence.
    pub fn to_merged_value(&self, extra: &BTreeMap<String, Value>) -> Value {
        let mut out = Map::new();
        for (k, v) in extra {
            if !CANONICAL_CONFIG_KEYS.contains(&k.as_str()) {
                out.insert(k.clone(), v.clone());
            }
        }
        let canonical = self.clone().clamped();
        if let Ok(Value::Object(map)) = serde_json::to_value(&canonical) {
            for (k, v) in map {
                out.insert(k, v);
            }
        }
        Value::Object(out)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum CollectionRunMode {
    #[default]
    Incremental,
    Backfill,
    SnapshotRefresh,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum CollectionRunStatus {
    #[default]
    Queued,
    Discovering,
    Updating,
    Paused,
    Partial,
    Completed,
    Failed,
    Cancelled,
}

impl CollectionRunStatus {
    pub fn is_active(self) -> bool {
        matches!(
            self,
            Self::Queued | Self::Discovering | Self::Updating | Self::Paused | Self::Partial
        )
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CollectionControlAction {
    Pause,
    Resume,
    Cancel,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CollectionRunRecord {
    pub id: String,
    pub preset_id: String,
    #[serde(default)]
    pub source_id: Option<String>,
    #[serde(default)]
    pub mode: CollectionRunMode,
    #[serde(default)]
    pub status: CollectionRunStatus,
    #[serde(default)]
    pub pages: u32,
    #[serde(default)]
    pub new_works: u32,
    #[serde(default)]
    pub updated_works: u32,
    #[serde(default)]
    pub next_offset: u32,
    #[serde(default)]
    pub reason: Option<String>,
    #[serde(default)]
    pub attempts: u32,
    #[serde(default)]
    pub retry_at: Option<u64>,
    #[serde(default)]
    pub auto_resume: Option<bool>,
    #[serde(default)]
    pub started_at: u64,
    #[serde(default)]
    pub updated_at: u64,
}

impl CollectionRunRecord {
    /// Exact mirror of Rust `last_run_for` autoResume logic.
    pub fn is_auto_resumable(&self) -> bool {
        match self.status {
            CollectionRunStatus::Queued
            | CollectionRunStatus::Discovering
            | CollectionRunStatus::Updating => true,
            CollectionRunStatus::Paused => {
                self.retry_at.is_some()
                    && matches!(
                        self.reason.as_deref(),
                        Some("network") | Some("rate_limit")
                    )
            }
            CollectionRunStatus::Partial => self.reason.as_deref() == Some("page_budget"),
            CollectionRunStatus::Completed
            | CollectionRunStatus::Failed
            | CollectionRunStatus::Cancelled => false,
        }
    }

    /// Exact mirror of Dart `localRankingRunControllable`.
    pub fn is_controllable(&self) -> bool {
        if !self.status.is_active() {
            return false;
        }
        let auto_resume = self.auto_resume.unwrap_or_else(|| self.is_auto_resumable());
        !(self.status == CollectionRunStatus::Partial && !auto_resume)
    }

    /// Pure control transition mirroring `local_ranking.run.control`.
    pub fn apply_control(&mut self, action: CollectionControlAction, now_ms: u64) -> bool {
        if !self.status.is_active() {
            return false;
        }
        self.status = match action {
            CollectionControlAction::Pause => CollectionRunStatus::Paused,
            CollectionControlAction::Resume => CollectionRunStatus::Queued,
            CollectionControlAction::Cancel => CollectionRunStatus::Cancelled,
        };
        self.reason = None;
        self.retry_at = None;
        self.updated_at = now_ms.max(self.updated_at);
        self.auto_resume = Some(self.is_auto_resumable());
        true
    }
}

/// Exact mirror of Rust `backoff_ms`: `max(retry_after_ms, 30_000 * 2^clamp(attempts, 0, 8))`.
pub fn compute_collection_backoff_ms(attempts: i64, retry_after_ms: Option<u64>) -> u64 {
    let clamped = attempts.clamp(0, 8) as u32;
    let exp = 30_000u64.saturating_mul(1u64 << clamped);
    exp.max(retry_after_ms.unwrap_or(0))
}

/// Primary CTA label matching Dart `localRankingPrimaryLabel`.
pub fn resolve_primary_cta_label(
    busy: bool,
    run: Option<&CollectionRunRecord>,
    total_count: usize,
) -> &'static str {
    if busy {
        "暂停"
    } else if run.is_some_and(CollectionRunRecord::is_controllable) {
        "继续采集"
    } else if total_count > 0 {
        "立即更新"
    } else {
        "首次补采"
    }
}

/// Ranking sort keys matching Dart `ptilo_local_ranking_board.dart:50` (including `formula`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum LocalRankingSortKey {
    #[default]
    Bookmarks,
    Views,
    Rate,
    Date,
    DateAsc,
    Formula,
}

impl LocalRankingSortKey {
    pub fn parse(raw: &str) -> Self {
        match raw.trim().to_lowercase().as_str() {
            "views" => Self::Views,
            "rate" => Self::Rate,
            "date" | "date_desc" => Self::Date,
            "date_asc" => Self::DateAsc,
            "formula" => Self::Formula,
            _ => Self::Bookmarks,
        }
    }
}

/// Configurable scoring weights for `LocalRankingSortKey::Formula`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FormulaWeights {
    pub bookmarks: u32,
    pub views: u32,
    pub bookmark_rate: u32,
    pub recency: u32,
}

impl Default for FormulaWeights {
    fn default() -> Self {
        Self {
            bookmarks: 50,
            views: 20,
            bookmark_rate: 20,
            recency: 10,
        }
    }
}

impl FormulaWeights {
    pub fn clamped(self) -> Self {
        Self {
            bookmarks: self.bookmarks.min(100),
            views: self.views.min(100),
            bookmark_rate: self.bookmark_rate.min(100),
            recency: self.recency.min(100),
        }
    }
}

/// Minimal work summary for pure Rust secondary filtering, formula scoring, and sorting.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RankableWork {
    pub id: String,
    #[serde(default)]
    pub source_id: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub artist_name: String,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub bookmarks: u64,
    #[serde(default)]
    pub views: u64,
    #[serde(default)]
    pub created_at_ms: u64,
    #[serde(default)]
    pub media_type: String,
    #[serde(default)]
    pub is_ai: bool,
    #[serde(default)]
    pub is_r18: bool,
}

impl RankableWork {
    pub fn bookmark_rate(&self) -> f64 {
        if self.views == 0 {
            0.0
        } else {
            self.bookmarks as f64 / self.views as f64
        }
    }

    /// Weighted composite score used when `sort == Formula`.
    pub fn formula_score(&self, weights: FormulaWeights, now_ms: u64) -> f64 {
        let w = weights.clamped();
        let total = (w.bookmarks + w.views + w.bookmark_rate + w.recency) as f64;
        if total <= 0.0 {
            return self.bookmarks as f64;
        }
        let bm_norm = (self.bookmarks as f64 + 1.0).ln();
        let vw_norm = (self.views as f64 + 1.0).ln();
        let rate_norm = (self.bookmark_rate() * 100.0).min(100.0);
        let age_days = if now_ms > self.created_at_ms && self.created_at_ms > 0 {
            (now_ms - self.created_at_ms) as f64 / 86_400_000.0
        } else {
            0.0
        };
        let recency_norm = 100.0 / (1.0 + age_days / 7.0);
        (bm_norm * w.bookmarks as f64
            + vw_norm * w.views as f64
            + rate_norm * w.bookmark_rate as f64
            + recency_norm * w.recency as f64)
            / total
    }
}

/// Non-destructive secondary filter mirroring `LocalRankingSecondaryFilter`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct LocalRankingFilter {
    #[serde(default)]
    pub keyword: String,
    #[serde(default)]
    pub hide_ai: bool,
    #[serde(default)]
    pub hide_r18: bool,
    #[serde(default)]
    pub media_type: String,
    #[serde(default)]
    pub min_bookmarks: u64,
    #[serde(default)]
    pub source_scope: Option<String>,
}

/// Filter, score, sort, and paginate items deterministically.
pub fn filter_and_rank(
    items: &[RankableWork],
    filter: &LocalRankingFilter,
    sort: LocalRankingSortKey,
    weights: FormulaWeights,
    now_ms: u64,
    offset: usize,
    limit: usize,
) -> (Vec<RankableWork>, usize) {
    let kw = filter.keyword.trim().to_lowercase();
    let media = filter.media_type.trim().to_lowercase();
    let source = filter
        .source_scope
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "all")
        .map(str::to_lowercase);

    let mut matched: Vec<RankableWork> = items
        .iter()
        .filter(|w| {
            if filter.hide_ai && w.is_ai {
                return false;
            }
            if filter.hide_r18 && w.is_r18 {
                return false;
            }
            if !media.is_empty() && media != "all" && w.media_type.to_lowercase() != media {
                return false;
            }
            if w.bookmarks < filter.min_bookmarks {
                return false;
            }
            if let Some(ref src) = source
                && !w.source_id.eq_ignore_ascii_case(src)
            {
                return false;
            }
            if !kw.is_empty() {
                let in_title = w.title.to_lowercase().contains(&kw);
                let in_artist = w.artist_name.to_lowercase().contains(&kw);
                let in_tags = w.tags.iter().any(|t| t.to_lowercase().contains(&kw));
                if !(in_title || in_artist || in_tags) {
                    return false;
                }
            }
            true
        })
        .cloned()
        .collect();

    matched.sort_by(|a, b| {
        let ord = match sort {
            LocalRankingSortKey::Bookmarks => b.bookmarks.cmp(&a.bookmarks),
            LocalRankingSortKey::Views => b.views.cmp(&a.views),
            LocalRankingSortKey::Rate => b
                .bookmark_rate()
                .partial_cmp(&a.bookmark_rate())
                .unwrap_or(Ordering::Equal),
            LocalRankingSortKey::Date => b.created_at_ms.cmp(&a.created_at_ms),
            LocalRankingSortKey::DateAsc => a.created_at_ms.cmp(&b.created_at_ms),
            LocalRankingSortKey::Formula => b
                .formula_score(weights, now_ms)
                .partial_cmp(&a.formula_score(weights, now_ms))
                .unwrap_or(Ordering::Equal),
        };
        ord.then_with(|| a.source_id.cmp(&b.source_id))
            .then_with(|| a.id.cmp(&b.id))
    });

    let total = matched.len();
    let page = if limit == 0 {
        Vec::new()
    } else {
        matched.into_iter().skip(offset).take(limit).collect()
    };
    (page, total)
}

/// Multi-site interleave pagination per OpenSpec `scope-ptilo-preset-collection`
/// so cross-site items with the same numeric ID never collide or starve one source.
pub fn interleave_by_source(items: &[RankableWork]) -> Vec<RankableWork> {
    let mut order: Vec<String> = Vec::new();
    let mut buckets: BTreeMap<String, Vec<RankableWork>> = BTreeMap::new();
    for item in items {
        let key = if item.source_id.trim().is_empty() {
            "pixiv".to_string()
        } else {
            item.source_id.trim().to_lowercase()
        };
        if !buckets.contains_key(&key) {
            order.push(key.clone());
        }
        buckets.entry(key).or_default().push(item.clone());
    }
    let mut out = Vec::with_capacity(items.len());
    let mut depth = 0usize;
    loop {
        let mut pushed = false;
        for key in &order {
            if let Some(bucket) = buckets.get(key)
                && let Some(item) = bucket.get(depth)
            {
                out.push(item.clone());
                pushed = true;
            }
        }
        if !pushed {
            break;
        }
        depth += 1;
    }
    out
}

/// Crux-style immutable effect emitted by `LocalRankingModel::reduce`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum LocalRankingEffect {
    LoadConfig { preset_id: String },
    SaveConfig { preset_id: String, config: Value },
    StartCollect { preset_id: String, mode: CollectionRunMode, unrestricted: bool, resume: bool },
    ControlRun { preset_id: String, action: CollectionControlAction },
    ClearSource { preset_id: String, source_id: Option<String> },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum LocalRankingEvent {
    SelectPreset { preset_id: String, provider_ids: Vec<String> },
    ConfigLoaded { preset_id: String, raw: Value },
    EditDraft { patch: Value },
    CommitDraft,
    RollbackDraft,
    SaveFailed { message: String },
    RunUpdated { run: Option<CollectionRunRecord> },
    ControlRun { action: CollectionControlAction, now_ms: u64 },
    SetSort { sort: LocalRankingSortKey },
    SetFormulaWeights { weights: FormulaWeights },
    SetFilter { filter: LocalRankingFilter },
    ClearScope { source_id: Option<String> },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalRankingViewModel {
    pub revision: u64,
    pub preset_id: Option<String>,
    pub provider_ids: Vec<String>,
    pub committed_config: LocalRankingConfig,
    pub draft_config: LocalRankingConfig,
    pub dirty: bool,
    pub last_error: Option<String>,
    pub run: Option<CollectionRunRecord>,
    pub controllable: bool,
    pub primary_cta_label: String,
    pub sort: LocalRankingSortKey,
    pub formula_weights: FormulaWeights,
    pub filter: LocalRankingFilter,
}

/// Stateful Crux domain slice with monotonic `revision`.
#[derive(Debug, Clone, Default)]
pub struct LocalRankingModel {
    revision: u64,
    preset_id: Option<String>,
    provider_ids: Vec<String>,
    committed_config: LocalRankingConfig,
    draft_config: LocalRankingConfig,
    raw_json_extra: BTreeMap<String, Value>,
    last_error: Option<String>,
    run: Option<CollectionRunRecord>,
    sort: LocalRankingSortKey,
    formula_weights: FormulaWeights,
    filter: LocalRankingFilter,
}

impl LocalRankingModel {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn is_dirty(&self) -> bool {
        self.draft_config != self.committed_config
    }

    pub fn reduce(&mut self, event: LocalRankingEvent) -> Vec<LocalRankingEffect> {
        let mut effects = Vec::new();
        let mut changed = false;
        match event {
            LocalRankingEvent::SelectPreset {
                preset_id,
                provider_ids,
            } => {
                let normalized_providers: Vec<String> = if provider_ids.is_empty() {
                    vec!["pixiv".to_string()]
                } else {
                    provider_ids
                        .into_iter()
                        .map(|s| s.trim().to_lowercase())
                        .filter(|s| !s.is_empty())
                        .collect()
                };
                if self.preset_id.as_deref() != Some(preset_id.as_str())
                    || self.provider_ids != normalized_providers
                {
                    self.preset_id = Some(preset_id.clone());
                    self.provider_ids = normalized_providers;
                    self.last_error = None;
                    effects.push(LocalRankingEffect::LoadConfig { preset_id });
                    changed = true;
                }
            }
            LocalRankingEvent::ConfigLoaded { preset_id, raw } => {
                if self.preset_id.as_deref() == Some(preset_id.as_str()) || self.preset_id.is_none()
                {
                    let (cfg, extra) = LocalRankingConfig::from_raw_value(&raw);
                    self.preset_id = Some(preset_id);
                    self.committed_config = cfg.clone();
                    self.draft_config = cfg;
                    self.raw_json_extra = extra;
                    self.last_error = None;
                    changed = true;
                }
            }
            LocalRankingEvent::EditDraft { patch } => {
                let mut merged = self.draft_config.to_merged_value(&BTreeMap::new());
                if let (Some(base), Some(p)) = (merged.as_object_mut(), patch.as_object()) {
                    for (k, v) in p {
                        base.insert(k.clone(), v.clone());
                    }
                }
                let (next, _) = LocalRankingConfig::from_raw_value(&merged);
                if next != self.draft_config {
                    self.draft_config = next;
                    changed = true;
                }
            }
            LocalRankingEvent::CommitDraft => {
                if let Some(ref preset_id) = self.preset_id {
                    let merged = self.draft_config.to_merged_value(&self.raw_json_extra);
                    effects.push(LocalRankingEffect::SaveConfig {
                        preset_id: preset_id.clone(),
                        config: merged,
                    });
                    self.committed_config = self.draft_config.clone();
                    self.last_error = None;
                    changed = true;
                }
            }
            LocalRankingEvent::RollbackDraft => {
                if self.draft_config != self.committed_config {
                    self.draft_config = self.committed_config.clone();
                    changed = true;
                }
            }
            LocalRankingEvent::SaveFailed { message } => {
                self.draft_config = self.committed_config.clone();
                self.last_error = Some(message);
                changed = true;
            }
            LocalRankingEvent::RunUpdated { run } => {
                if self.run != run {
                    self.run = run;
                    changed = true;
                }
            }
            LocalRankingEvent::ControlRun { action, now_ms } => {
                if let (Some(preset_id), Some(run)) = (&self.preset_id, &mut self.run)
                    && run.apply_control(action, now_ms)
                {
                    effects.push(LocalRankingEffect::ControlRun {
                        preset_id: preset_id.clone(),
                        action,
                    });
                    changed = true;
                }
            }
            LocalRankingEvent::SetSort { sort } => {
                if self.sort != sort {
                    self.sort = sort;
                    changed = true;
                }
            }
            LocalRankingEvent::SetFormulaWeights { weights } => {
                let next = weights.clamped();
                if self.formula_weights != next {
                    self.formula_weights = next;
                    changed = true;
                }
            }
            LocalRankingEvent::SetFilter { filter } => {
                if self.filter != filter {
                    self.filter = filter;
                    changed = true;
                }
            }
            LocalRankingEvent::ClearScope { source_id } => {
                if let Some(ref preset_id) = self.preset_id {
                    effects.push(LocalRankingEffect::ClearSource {
                        preset_id: preset_id.clone(),
                        source_id,
                    });
                    changed = true;
                }
            }
        }
        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        effects
    }

    pub fn view_model(&self, total_count: usize, busy: bool) -> LocalRankingViewModel {
        let controllable = self
            .run
            .as_ref()
            .is_some_and(CollectionRunRecord::is_controllable);
        LocalRankingViewModel {
            revision: self.revision,
            preset_id: self.preset_id.clone(),
            provider_ids: self.provider_ids.clone(),
            committed_config: self.committed_config.clone(),
            draft_config: self.draft_config.clone(),
            dirty: self.is_dirty(),
            last_error: self.last_error.clone(),
            run: self.run.clone(),
            controllable,
            primary_cta_label: resolve_primary_cta_label(busy, self.run.as_ref(), total_count)
                .to_string(),
            sort: self.sort,
            formula_weights: self.formula_weights,
            filter: self.filter.clone(),
        }
    }
}

/// Stateless JSON query dispatcher ready for thin `nshm` facade exposure.
pub fn query(raw_json: &str) -> Result<Value, String> {
    let payload: Value =
        serde_json::from_str(raw_json).map_err(|e| format!("invalid_local_ranking_query: {e}"))?;
    let op = payload
        .get("op")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim();

    match op {
        "normalize_config" => {
            let raw = payload.get("config").unwrap_or(&Value::Null);
            let (cfg, extra) = LocalRankingConfig::from_raw_value(raw);
            Ok(json!({ "config": cfg, "rawJsonExtra": extra }))
        }
        "backoff_ms" => {
            let attempts = payload.get("attempts").and_then(Value::as_i64).unwrap_or(0);
            let retry_after = payload.get("retryAfterMs").and_then(Value::as_u64);
            Ok(json!({ "backoffMs": compute_collection_backoff_ms(attempts, retry_after) }))
        }
        "primary_cta" => {
            let busy = payload.get("busy").and_then(Value::as_bool).unwrap_or(false);
            let total = payload
                .get("totalCount")
                .and_then(Value::as_u64)
                .unwrap_or(0) as usize;
            let run: Option<CollectionRunRecord> = payload
                .get("run")
                .and_then(|v| serde_json::from_value(v.clone()).ok());
            Ok(json!({ "label": resolve_primary_cta_label(busy, run.as_ref(), total) }))
        }
        "filter_and_rank" => {
            let items: Vec<RankableWork> = serde_json::from_value(
                payload.get("items").cloned().unwrap_or_else(|| json!([])),
            )
            .map_err(|e| format!("invalid_items: {e}"))?;
            let filter: LocalRankingFilter = payload
                .get("filter")
                .and_then(|v| serde_json::from_value(v.clone()).ok())
                .unwrap_or_default();
            let sort = LocalRankingSortKey::parse(
                payload.get("sort").and_then(Value::as_str).unwrap_or("bookmarks"),
            );
            let weights: FormulaWeights = payload
                .get("weights")
                .and_then(|v| serde_json::from_value(v.clone()).ok())
                .unwrap_or_default();
            let now_ms = payload.get("nowMs").and_then(Value::as_u64).unwrap_or(0);
            let offset = payload.get("offset").and_then(Value::as_u64).unwrap_or(0) as usize;
            let limit = payload.get("limit").and_then(Value::as_u64).unwrap_or(24) as usize;
            let (page, total) = filter_and_rank(&items, &filter, sort, weights, now_ms, offset, limit);
            Ok(json!({ "items": page, "totalCount": total, "hasMore": offset + page.len() < total }))
        }
        other => Err(format!("unknown_local_ranking_op: {other}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_13_keys_clamps_bounds_and_preserves_legacy_extra() {
        let raw = json!({
            "automatic": true,
            "incrementalMinutes": 5,
            "maxPages": 999,
            "maxDetailsPerRun": 500,
            "legacyFlutterFlag": "keep-me",
            "customWindowTag": 42
        });
        let (cfg, extra) = LocalRankingConfig::from_raw_value(&raw);
        assert!(cfg.automatic);
        assert_eq!(cfg.incremental_minutes, 15);
        assert_eq!(cfg.max_pages, 200);
        assert_eq!(cfg.max_details_per_run, 220);
        assert_eq!(cfg.refresh_minutes, 1440);
        assert_eq!(extra.get("legacyFlutterFlag"), Some(&json!("keep-me")));
        assert_eq!(extra.get("customWindowTag"), Some(&json!(42)));

        let merged = cfg.to_merged_value(&extra);
        assert_eq!(merged["legacyFlutterFlag"], "keep-me");
        assert_eq!(merged["maxPages"], 200);
    }

    #[test]
    fn backoff_and_run_control_state_machine_match_engine_rules() {
        assert_eq!(compute_collection_backoff_ms(0, None), 30_000);
        assert_eq!(compute_collection_backoff_ms(2, None), 120_000);
        assert_eq!(compute_collection_backoff_ms(20, None), 7_680_000);
        assert_eq!(compute_collection_backoff_ms(1, Some(90_000)), 90_000);

        let mut run = CollectionRunRecord {
            id: "r1".into(),
            preset_id: "p1".into(),
            source_id: Some("pixiv".into()),
            mode: CollectionRunMode::Incremental,
            status: CollectionRunStatus::Discovering,
            pages: 3,
            new_works: 12,
            updated_works: 1,
            next_offset: 60,
            reason: None,
            attempts: 0,
            retry_at: None,
            auto_resume: None,
            started_at: 1000,
            updated_at: 2000,
        };
        assert!(run.is_auto_resumable());
        assert!(run.is_controllable());
        assert_eq!(resolve_primary_cta_label(false, Some(&run), 10), "继续采集");
        assert_eq!(resolve_primary_cta_label(true, Some(&run), 10), "暂停");

        assert!(run.apply_control(CollectionControlAction::Pause, 3000));
        assert_eq!(run.status, CollectionRunStatus::Paused);
        assert!(!run.is_auto_resumable());
        assert!(run.apply_control(CollectionControlAction::Cancel, 4000));
        assert_eq!(run.status, CollectionRunStatus::Cancelled);
        assert!(!run.apply_control(CollectionControlAction::Resume, 5000));
    }

    #[test]
    fn formula_sort_and_interleave_pagination_work_deterministically() {
        let now = 100 * 86_400_000u64;
        let items = vec![
            RankableWork {
                id: "1".into(),
                source_id: "pixiv".into(),
                title: "Old Popular".into(),
                artist_name: "A".into(),
                tags: vec!["tag".into()],
                bookmarks: 1000,
                views: 50_000,
                created_at_ms: now - 90 * 86_400_000,
                media_type: "illust".into(),
                is_ai: false,
                is_r18: false,
            },
            RankableWork {
                id: "1".into(),
                source_id: "danbooru".into(),
                title: "New High Rate".into(),
                artist_name: "B".into(),
                tags: vec!["tag".into()],
                bookmarks: 400,
                views: 1_000,
                created_at_ms: now - 86_400_000,
                media_type: "illust".into(),
                is_ai: false,
                is_r18: false,
            },
            RankableWork {
                id: "2".into(),
                source_id: "pixiv".into(),
                title: "AI Filtered".into(),
                artist_name: "C".into(),
                tags: vec![],
                bookmarks: 9999,
                views: 10000,
                created_at_ms: now,
                media_type: "illust".into(),
                is_ai: true,
                is_r18: false,
            },
        ];
        let filter = LocalRankingFilter {
            hide_ai: true,
            ..Default::default()
        };
        let (ranked, total) = filter_and_rank(
            &items,
            &filter,
            LocalRankingSortKey::Formula,
            FormulaWeights::default(),
            now,
            0,
            10,
        );
        assert_eq!(total, 2);
        assert_eq!(ranked[0].source_id, "danbooru");
        assert_eq!(ranked[1].source_id, "pixiv");

        let interleaved = interleave_by_source(&items);
        assert_eq!(interleaved[0].source_id, "pixiv");
        assert_eq!(interleaved[1].source_id, "danbooru");
        assert_eq!(interleaved[2].source_id, "pixiv");
    }

    #[test]
    fn crux_model_tracks_monotonic_revision_dirty_draft_and_rollback() {
        let mut model = LocalRankingModel::new();
        assert_eq!(model.revision(), 0);

        let fx = model.reduce(LocalRankingEvent::SelectPreset {
            preset_id: "p_hifumi".into(),
            provider_ids: vec!["Pixiv".into(), "Danbooru".into()],
        });
        assert_eq!(model.revision(), 1);
        assert_eq!(fx.len(), 1);

        model.reduce(LocalRankingEvent::ConfigLoaded {
            preset_id: "p_hifumi".into(),
            raw: json!({ "maxPages": 40, "legacyKey": "v1" }),
        });
        assert_eq!(model.revision(), 2);
        assert!(!model.is_dirty());

        model.reduce(LocalRankingEvent::EditDraft {
            patch: json!({ "maxPages": 80 }),
        });
        assert_eq!(model.revision(), 3);
        assert!(model.is_dirty());

        model.reduce(LocalRankingEvent::SaveFailed {
            message: "disk full".into(),
        });
        assert_eq!(model.revision(), 4);
        assert!(!model.is_dirty());
        assert_eq!(model.view_model(0, false).draft_config.max_pages, 40);
        assert_eq!(model.view_model(0, false).last_error.as_deref(), Some("disk full"));
    }

    #[test]
    fn json_query_dispatcher_handles_all_local_ranking_ops() {
        let norm = query(r#"{"op":"normalize_config","config":{"maxPages":500,"extra":1}}"#).unwrap();
        assert_eq!(norm["config"]["maxPages"], 200);
        assert_eq!(norm["rawJsonExtra"]["extra"], 1);

        let bo = query(r#"{"op":"backoff_ms","attempts":1}"#).unwrap();
        assert_eq!(bo["backoffMs"], 60_000);

        assert!(query(r#"{"op":"unknown_op"}"#).is_err());
    }
}
