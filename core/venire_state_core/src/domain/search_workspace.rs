//! Pure framework-agnostic Rust domain slice for Search Workspace (`NSH-56`).
//!
//! Owns:
//! - Multi-site search dialects (`Pixiv`, `Danbooru`, `Gelbooru`, `Yande.re`, `Konachan`).
//! - Canonical Booru artwork IDs, R18 rating resolution, bookmark count normalization,
//!   Pixiv `users入り` tier application, and `booru.search` / `booru.popular` request building.
//! - Search history & preset grouping, site-scope filtering, and deterministic timeline bucketing.
//! - Search filter criteria & workspace state machine transitions (revision-ready).
//! - Zero Flutter / FRB / UniFFI / UI dependencies.

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::BTreeMap;

const DAY_MS: u64 = 86_400_000;

/// Supported search sources aligned with `searchBackend.ts` and Rust `ptilo-engine`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SearchSource {
    #[default]
    Pixiv,
    Danbooru,
    Gelbooru,
    Yandere,
    Konachan,
}

impl SearchSource {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_lowercase().as_str() {
            "pixiv" => Some(Self::Pixiv),
            "danbooru" => Some(Self::Danbooru),
            "gelbooru" => Some(Self::Gelbooru),
            "yandere" | "yande.re" => Some(Self::Yandere),
            "konachan" | "konachan.net" => Some(Self::Konachan),
            _ => None,
        }
    }

    pub fn provider_id(self) -> &'static str {
        match self {
            Self::Pixiv => "pixiv",
            Self::Danbooru => "danbooru",
            Self::Gelbooru => "gelbooru",
            Self::Yandere => "yandere",
            Self::Konachan => "konachan",
        }
    }

    pub fn engine(self) -> &'static str {
        match self {
            Self::Pixiv => "pixiv",
            Self::Danbooru => "danbooru",
            Self::Gelbooru => "gelbooru",
            Self::Yandere | Self::Konachan => "moebooru",
        }
    }

    pub fn preset_group_label(self) -> &'static str {
        match self {
            Self::Pixiv => "Pixiv 预设",
            Self::Danbooru => "Danbooru 预设",
            Self::Gelbooru => "Gelbooru 预设",
            Self::Yandere => "Yande.re 预设",
            Self::Konachan => "Konachan 预设",
        }
    }
}

/// Normalize external Booru source identifiers to canonical lowercase keys.
pub fn normalize_booru_source_key(raw: &str) -> String {
    let lowered = raw.trim().to_lowercase();
    match lowered.as_str() {
        "yande.re" => "yandere".to_string(),
        "konachan.net" => "konachan".to_string(),
        "konachan.com" => "konachan_com".to_string(),
        _ => lowered
            .strip_prefix("booru.")
            .unwrap_or(&lowered)
            .to_string(),
    }
}

/// Format canonical cross-source Booru artwork ID (`booru:<source>:<id>`).
pub fn canonical_booru_artwork_id(source: &str, native_id: &str) -> String {
    format!(
        "booru:{}:{}",
        normalize_booru_source_key(source),
        native_id.trim()
    )
}

/// Resolve whether an external post is R18/NSFW; explicit boolean flag takes precedence.
pub fn is_external_rating_r18(rating: Option<&str>, is_r18: Option<bool>) -> bool {
    if let Some(flag) = is_r18 {
        return flag;
    }
    matches!(
        rating.unwrap_or("").trim().to_lowercase().as_str(),
        "e" | "explicit" | "nsfw" | "r18"
    )
}

/// Single source of truth for Booru bookmark count (`totalBookmarks` -> `score` -> `0`).
pub fn resolve_booru_bookmark_count(total_bookmarks: Option<i64>, score: Option<i64>) -> i64 {
    total_bookmarks.or(score).unwrap_or(0)
}

/// Append Pixiv `users入り` tag when applicable without duplicating existing tier tags.
pub fn apply_users_tier(query: &str, users_tier: &str, source: SearchSource) -> String {
    let trimmed = query.trim();
    if source != SearchSource::Pixiv || users_tier.is_empty() || users_tier == "不限" {
        return trimmed.to_string();
    }
    if contains_users_iri_tag(trimmed) {
        return trimmed.to_string();
    }
    let tag = format!("{}users入り", users_tier.replace('+', ""));
    if trimmed.is_empty() {
        tag
    } else {
        format!("{trimmed} {tag}")
    }
}

fn contains_users_iri_tag(text: &str) -> bool {
    let marker = "users入り";
    let mut start = 0;
    while let Some(pos) = text[start..].find(marker) {
        let abs = start + pos;
        if let Some(prev) = text[..abs].chars().next_back()
            && prev.is_ascii_digit()
        {
            return true;
        }
        start = abs + marker.len();
    }
    false
}

/// Extract numeric minimum bookmark threshold from strings like `"1000+"` or `"500"`.
pub fn parse_min_bookmarks(raw: &str) -> i64 {
    let digits: String = raw.chars().filter(|c| c.is_ascii_digit()).collect();
    digits.parse::<i64>().ok().filter(|v| *v > 0).unwrap_or(0)
}

/// Structured Booru RPC request matching `ptilo-engine` `media_and_tools.rs`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BooruSearchRequest {
    pub method: String,
    pub params: Value,
}

pub fn build_booru_search_request(
    query: &str,
    source: SearchSource,
    sort_label: &str,
    hide_r18: bool,
    page: u32,
    limit: u32,
) -> BooruSearchRequest {
    let tags: Vec<String> = query
        .split_whitespace()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
        .collect();
    let ratings: Vec<&'static str> = if hide_r18 { vec!["safe"] } else { Vec::new() };
    let sort = match sort_label.trim() {
        "按热度" => "popular_desc",
        "最早" => "date_asc",
        _ => "date_desc",
    };

    if !tags.is_empty() {
        let mut params = json!({
            "sourceId": source.provider_id(),
            "engine": source.engine(),
            "tags": tags,
            "query": query.trim(),
            "sort": sort,
            "page": page.max(1),
            "limit": limit.max(1),
        });
        if !ratings.is_empty() {
            params["ratings"] = json!(ratings);
        }
        BooruSearchRequest {
            method: "booru.search".to_string(),
            params,
        }
    } else {
        let mut params = json!({
            "sourceId": source.provider_id(),
            "engine": source.engine(),
            "range": "day",
            "page": page.max(1),
            "limit": limit.max(1),
        });
        if !ratings.is_empty() {
            params["ratings"] = json!(ratings);
        }
        BooruSearchRequest {
            method: "booru.popular".to_string(),
            params,
        }
    }
}

/// Grouping display mode for history & presets widgets.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum GroupMode {
    #[default]
    Grouped,
    Timeline,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct HistoryEntry {
    pub label: String,
    #[serde(default)]
    pub pinned: bool,
    #[serde(default, rename = "updatedAt")]
    pub updated_at_ms: Option<u64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct HistoryGroup {
    pub category: String,
    pub icon: String,
    pub items: Vec<HistoryEntry>,
}

pub fn group_history_entries(entries: &[HistoryEntry]) -> Vec<HistoryGroup> {
    let mut pinned = Vec::new();
    let mut recent = Vec::new();
    for entry in entries {
        let clean = entry.label.trim();
        if clean.is_empty() {
            continue;
        }
        let item = HistoryEntry {
            label: clean.to_string(),
            pinned: entry.pinned,
            updated_at_ms: entry.updated_at_ms.filter(|v| *v > 0),
        };
        if item.pinned {
            pinned.push(item);
        } else {
            recent.push(item);
        }
    }
    let mut groups = Vec::new();
    if !pinned.is_empty() {
        groups.push(HistoryGroup {
            category: "置顶".to_string(),
            icon: "role".to_string(),
            items: pinned,
        });
    }
    if !recent.is_empty() {
        groups.push(HistoryGroup {
            category: "最近搜索".to_string(),
            icon: "tag".to_string(),
            items: recent,
        });
    }
    groups
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PresetEntry {
    pub id: String,
    pub label: String,
    pub query: String,
    #[serde(default)]
    pub count: Option<String>,
    #[serde(default, rename = "providerId")]
    pub provider_id: Option<String>,
    #[serde(default, rename = "updatedAt")]
    pub updated_at_ms: Option<u64>,
    #[serde(default, rename = "unreadCount")]
    pub unread_count: Option<u32>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PresetGroup {
    pub category: String,
    pub icon: String,
    pub items: Vec<PresetEntry>,
}

pub fn preset_category_label(provider_id: Option<&str>) -> &'static str {
    provider_id
        .and_then(SearchSource::parse)
        .map(SearchSource::preset_group_label)
        .unwrap_or("已保存预设")
}

pub fn group_preset_entries(entries: &[PresetEntry]) -> Vec<PresetGroup> {
    let mut buckets: BTreeMap<String, (usize, Vec<PresetEntry>)> = BTreeMap::new();
    let mut order = 0usize;
    for entry in entries {
        let label = if !entry.label.trim().is_empty() {
            entry.label.trim()
        } else {
            entry.query.trim()
        };
        if label.is_empty() {
            continue;
        }
        let category = preset_category_label(entry.provider_id.as_deref()).to_string();
        let entry_slot = buckets.entry(category).or_insert_with(|| {
            let idx = order;
            order += 1;
            (idx, Vec::new())
        });
        entry_slot.1.push(PresetEntry {
            id: entry.id.trim().to_string(),
            label: label.to_string(),
            query: if entry.query.trim().is_empty() {
                label.to_string()
            } else {
                entry.query.trim().to_string()
            },
            count: entry.count.clone(),
            provider_id: entry
                .provider_id
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(ToString::to_string),
            updated_at_ms: entry.updated_at_ms.filter(|v| *v > 0),
            unread_count: entry.unread_count.filter(|v| *v > 0),
        });
    }
    let mut sorted: Vec<(usize, String, Vec<PresetEntry>)> = buckets
        .into_iter()
        .map(|(cat, (idx, items))| (idx, cat, items))
        .collect();
    sorted.sort_by_key(|(idx, _, _)| *idx);
    sorted
        .into_iter()
        .map(|(_, category, items)| PresetGroup {
            category,
            icon: "hash".to_string(),
            items,
        })
        .collect()
}

pub fn filter_preset_groups_by_site_scope<'a>(
    groups: &'a [PresetGroup],
    scope: &str,
) -> Vec<&'a PresetGroup> {
    match scope.trim() {
        "Pixiv" => groups
            .iter()
            .filter(|g| g.category.to_lowercase().contains("pixiv"))
            .collect(),
        "Booru" => groups
            .iter()
            .filter(|g| !g.category.to_lowercase().contains("pixiv"))
            .collect(),
        _ => groups.iter().collect(),
    }
}

/// Deterministic timeline bucket label matching `PtiloSearchBoardWidgets.tsx`.
pub fn bucket_timeline_label(updated_at_ms: Option<u64>, now_ms: u64) -> &'static str {
    let Some(ts) = updated_at_ms.filter(|v| *v > 0) else {
        return "未记录时间";
    };
    let diff = now_ms.saturating_sub(ts);
    if diff < DAY_MS {
        "今天"
    } else if diff < DAY_MS * 2 {
        "昨天"
    } else if diff < DAY_MS * 7 {
        "近 7 天"
    } else if diff < DAY_MS * 30 {
        "本月"
    } else {
        "更早"
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TimelineBucket<T> {
    pub bucket: String,
    pub items: Vec<T>,
}

pub fn group_by_timeline<T: Clone>(
    items: &[T],
    now_ms: u64,
    timestamp_of: impl Fn(&T) -> Option<u64>,
) -> Vec<TimelineBucket<T>> {
    let mut sorted: Vec<(usize, &T)> = items.iter().enumerate().collect();
    sorted.sort_by(|(ia, a), (ib, b)| {
        let ta = timestamp_of(a).unwrap_or(0);
        let tb = timestamp_of(b).unwrap_or(0);
        tb.cmp(&ta).then_with(|| ia.cmp(ib))
    });

    let mut out: Vec<TimelineBucket<T>> = Vec::new();
    for (_, item) in sorted {
        let bucket = bucket_timeline_label(timestamp_of(item), now_ms);
        if let Some(existing) = out.iter_mut().find(|b| b.bucket == bucket) {
            existing.items.push(item.clone());
        } else {
            out.push(TimelineBucket {
                bucket: bucket.to_string(),
                items: vec![item.clone()],
            });
        }
    }
    out
}

/// Header display mode (`search` online board vs `local` collected ranking board).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SearchHeaderMode {
    #[default]
    Search,
    Local,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SearchCategoryTab {
    #[default]
    Works,
    Artist,
    Novel,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SearchMediaPill {
    #[default]
    All,
    Illust,
    Manga,
    Ugoira,
    Novel,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SearchInputMode {
    #[default]
    Smart,
    Exact,
    Artist,
    Id,
}

/// Canonical 8-source IDs shown in `search-visibility.png` (`图源搜索入口与历史可见性`).
pub const CANONICAL_SEARCH_SOURCE_IDS: [&str; 8] = [
    "pixiv",
    "all_prisma",
    "pawchive",
    "kemono",
    "coomer",
    "danbooru",
    "gelbooru",
    "e621",
];

/// Three-state visibility override per search source.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SourceVisibilityMode {
    #[default]
    Auto,
    ForceShow,
    ForceHide,
}

impl SourceVisibilityMode {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Auto => "auto",
            Self::ForceShow => "force_show",
            Self::ForceHide => "force_hide",
        }
    }
}

/// Resolve whether a source is visible given its override and workspace enable flag.
pub fn resolve_source_visibility(
    mode: SourceVisibilityMode,
    enabled_in_workspace: bool,
) -> bool {
    match mode {
        SourceVisibilityMode::Auto => enabled_in_workspace,
        SourceVisibilityMode::ForceShow => true,
        SourceVisibilityMode::ForceHide => false,
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SearchFilterState {
    #[serde(default = "default_sort_label")]
    pub sort_label: String,
    #[serde(default = "default_unlimited")]
    pub users_tier: String,
    #[serde(default = "default_unlimited")]
    pub min_bookmarks: String,
    #[serde(default = "default_all")]
    pub ai_mode: String,
    #[serde(default = "default_all")]
    pub r18_mode: String,
    #[serde(default = "default_all")]
    pub aspect_mode: String,
    #[serde(default = "default_all")]
    pub resolution_tier: String,
    #[serde(default = "default_work_type")]
    pub work_type: String,
    #[serde(default = "default_all")]
    pub date_range_preset: String,
    #[serde(default)]
    pub start_date: String,
    #[serde(default)]
    pub end_date: String,
    #[serde(default)]
    pub hide_bookmarked: bool,
    #[serde(default)]
    pub hide_violation: bool,
}

fn default_sort_label() -> String {
    "最新".to_string()
}

fn default_unlimited() -> String {
    "不限".to_string()
}

fn default_all() -> String {
    "all".to_string()
}

fn default_work_type() -> String {
    "illust_ugoira".to_string()
}

impl Default for SearchFilterState {
    fn default() -> Self {
        Self {
            sort_label: default_sort_label(),
            users_tier: default_unlimited(),
            min_bookmarks: default_unlimited(),
            ai_mode: default_all(),
            r18_mode: default_all(),
            aspect_mode: default_all(),
            resolution_tier: default_all(),
            work_type: default_work_type(),
            date_range_preset: default_all(),
            start_date: String::new(),
            end_date: String::new(),
            hide_bookmarked: false,
            hide_violation: false,
        }
    }
}

impl SearchFilterState {
    pub fn date_filter_disables_popular(&self) -> bool {
        let preset = self.date_range_preset.trim();
        (!preset.is_empty() && preset != "all")
            || !self.start_date.trim().is_empty()
            || !self.end_date.trim().is_empty()
    }

    pub fn active_count(&self) -> usize {
        let mut count = 0usize;
        if !self.sort_label.is_empty() && self.sort_label != "最新" {
            count += 1;
        }
        if !self.users_tier.is_empty() && self.users_tier != "不限" {
            count += 1;
        }
        if parse_min_bookmarks(&self.min_bookmarks) > 0 {
            count += 1;
        }
        if self.ai_mode != "all" {
            count += 1;
        }
        if self.r18_mode != "all" {
            count += 1;
        }
        if !self.aspect_mode.is_empty() && self.aspect_mode != "all" {
            count += 1;
        }
        if !self.resolution_tier.is_empty() && self.resolution_tier != "all" {
            count += 1;
        }
        if !self.work_type.is_empty() && self.work_type != "illust_ugoira" {
            count += 1;
        }
        if self.date_filter_disables_popular() {
            count += 1;
        }
        if self.hide_bookmarked {
            count += 1;
        }
        if self.hide_violation {
            count += 1;
        }
        count
    }

    pub fn effective_query_preview(&self, base_query: &str, source: SearchSource) -> String {
        let mut tokens: Vec<String> = Vec::new();
        let trimmed = apply_users_tier(base_query, &self.users_tier, source);
        if !trimmed.is_empty() {
            tokens.push(trimmed);
        }
        if parse_min_bookmarks(&self.min_bookmarks) > 0 {
            tokens.push(format!("收藏≥{}", parse_min_bookmarks(&self.min_bookmarks)));
        }
        match self.aspect_mode.as_str() {
            "landscape" => tokens.push("横图".to_string()),
            "portrait" => tokens.push("竖图".to_string()),
            "square" => tokens.push("方形".to_string()),
            _ => {}
        }
        match self.resolution_tier.as_str() {
            "hi3k" => tokens.push("≥3000px".to_string()),
            "mid1k3k" => tokens.push("1k~3k".to_string()),
            "low999" => tokens.push("≤999px".to_string()),
            _ => {}
        }
        match self.work_type.as_str() {
            "illust" => tokens.push("插画".to_string()),
            "ugoira" => tokens.push("动图".to_string()),
            "manga" => tokens.push("漫画".to_string()),
            _ => {}
        }
        match self.ai_mode.as_str() {
            "hide" => tokens.push("-AI".to_string()),
            "only" => tokens.push("仅AI".to_string()),
            _ => {}
        }
        match self.r18_mode.as_str() {
            "hide" => tokens.push("全年龄".to_string()),
            "only" => tokens.push("R-18".to_string()),
            _ => {}
        }
        if self.date_range_preset == "custom"
            && (!self.start_date.trim().is_empty() || !self.end_date.trim().is_empty())
        {
            tokens.push(format!(
                "{}~{}",
                self.start_date.trim(),
                self.end_date.trim()
            ));
        } else if !self.date_range_preset.is_empty() && self.date_range_preset != "all" {
            tokens.push(self.date_range_preset.clone());
        }
        if self.hide_bookmarked {
            tokens.push("过滤已收藏".to_string());
        }
        if self.hide_violation {
            tokens.push("屏蔽疑似违规".to_string());
        }
        tokens.join(" · ")
    }

    pub fn reset(&mut self) -> bool {
        let default = Self::default();
        if *self == default {
            return false;
        }
        *self = default;
        true
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct SearchWorkspaceState {
    pub header_mode: SearchHeaderMode,
    pub source: SearchSource,
    pub media_pill: SearchMediaPill,
    pub category_tab: SearchCategoryTab,
    pub input_mode: SearchInputMode,
    pub preset_group_mode: GroupMode,
    pub history_group_mode: GroupMode,
    pub history_hidden: bool,
    pub filters: SearchFilterState,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum SearchWorkspaceEvent {
    SetHeaderMode { mode: SearchHeaderMode },
    SetSource { source: SearchSource },
    SelectMediaPill { pill: SearchMediaPill },
    SelectCategoryTab { tab: SearchCategoryTab },
    SetInputMode { mode: SearchInputMode },
    TogglePresetGroupMode,
    ToggleHistoryGroupMode,
    ToggleHistoryHidden,
    SetFilters { filters: SearchFilterState },
    ResetFilters,
}

impl SearchWorkspaceState {
    pub fn apply(&mut self, event: SearchWorkspaceEvent) -> bool {
        match event {
            SearchWorkspaceEvent::SetHeaderMode { mode } => {
                if self.header_mode == mode {
                    return false;
                }
                self.header_mode = mode;
                true
            }
            SearchWorkspaceEvent::SetSource { source } => {
                if self.source == source {
                    return false;
                }
                self.source = source;
                true
            }
            SearchWorkspaceEvent::SelectMediaPill { pill } => {
                let mut changed = self.media_pill != pill;
                self.media_pill = pill;
                let next_tab = if pill == SearchMediaPill::Novel {
                    SearchCategoryTab::Novel
                } else if self.category_tab == SearchCategoryTab::Novel {
                    SearchCategoryTab::Works
                } else {
                    self.category_tab
                };
                if next_tab != self.category_tab {
                    self.category_tab = next_tab;
                    changed = true;
                }
                changed
            }
            SearchWorkspaceEvent::SelectCategoryTab { tab } => {
                let mut changed = self.category_tab != tab;
                self.category_tab = tab;
                let next_pill = if tab == SearchCategoryTab::Novel {
                    SearchMediaPill::Novel
                } else if self.media_pill == SearchMediaPill::Novel {
                    SearchMediaPill::All
                } else {
                    self.media_pill
                };
                if next_pill != self.media_pill {
                    self.media_pill = next_pill;
                    changed = true;
                }
                changed
            }
            SearchWorkspaceEvent::SetInputMode { mode } => {
                if self.input_mode == mode {
                    return false;
                }
                self.input_mode = mode;
                true
            }
            SearchWorkspaceEvent::TogglePresetGroupMode => {
                self.preset_group_mode = match self.preset_group_mode {
                    GroupMode::Grouped => GroupMode::Timeline,
                    GroupMode::Timeline => GroupMode::Grouped,
                };
                true
            }
            SearchWorkspaceEvent::ToggleHistoryGroupMode => {
                self.history_group_mode = match self.history_group_mode {
                    GroupMode::Grouped => GroupMode::Timeline,
                    GroupMode::Timeline => GroupMode::Grouped,
                };
                true
            }
            SearchWorkspaceEvent::ToggleHistoryHidden => {
                self.history_hidden = !self.history_hidden;
                true
            }
            SearchWorkspaceEvent::SetFilters { filters } => {
                if self.filters == filters {
                    return false;
                }
                self.filters = filters;
                true
            }
            SearchWorkspaceEvent::ResetFilters => self.filters.reset(),
        }
    }
}

/// Stateless JSON query dispatcher for thin NSH native module bridges.
pub fn query(raw_json: &str) -> Result<Value, String> {
    let payload: Value =
        serde_json::from_str(raw_json).map_err(|e| format!("invalid_search_query: {e}"))?;
    let op = payload
        .get("op")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim();

    match op {
        "normalize_source" => {
            let raw = payload.get("raw").and_then(Value::as_str).unwrap_or("");
            Ok(json!({ "key": normalize_booru_source_key(raw) }))
        }
        "canonical_id" => {
            let source = payload.get("source").and_then(Value::as_str).unwrap_or("");
            let native_id = payload
                .get("nativeId")
                .and_then(Value::as_str)
                .unwrap_or("");
            Ok(json!({ "id": canonical_booru_artwork_id(source, native_id) }))
        }
        "build_booru_request" => {
            let source_raw = payload
                .get("source")
                .and_then(Value::as_str)
                .unwrap_or("danbooru");
            let source = SearchSource::parse(source_raw).unwrap_or(SearchSource::Danbooru);
            let query_str = payload.get("query").and_then(Value::as_str).unwrap_or("");
            let sort_label = payload
                .get("sortLabel")
                .and_then(Value::as_str)
                .unwrap_or("最新");
            let hide_r18 = payload
                .get("hideR18")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            let page = payload.get("page").and_then(Value::as_u64).unwrap_or(1) as u32;
            let limit = payload.get("limit").and_then(Value::as_u64).unwrap_or(24) as u32;
            let req = build_booru_search_request(query_str, source, sort_label, hide_r18, page, limit);
            serde_json::to_value(req).map_err(|e| e.to_string())
        }
        "apply_users_tier" => {
            let query_str = payload.get("query").and_then(Value::as_str).unwrap_or("");
            let tier = payload
                .get("usersTier")
                .and_then(Value::as_str)
                .unwrap_or("不限");
            let source_raw = payload
                .get("source")
                .and_then(Value::as_str)
                .unwrap_or("pixiv");
            let source = SearchSource::parse(source_raw).unwrap_or(SearchSource::Pixiv);
            Ok(json!({ "query": apply_users_tier(query_str, tier, source) }))
        }
        "group_history" => {
            let entries: Vec<HistoryEntry> = serde_json::from_value(
                payload.get("entries").cloned().unwrap_or_else(|| json!([])),
            )
            .map_err(|e| format!("invalid_history_entries: {e}"))?;
            serde_json::to_value(json!({ "groups": group_history_entries(&entries) }))
                .map_err(|e| e.to_string())
        }
        "group_presets" => {
            let entries: Vec<PresetEntry> = serde_json::from_value(
                payload.get("entries").cloned().unwrap_or_else(|| json!([])),
            )
            .map_err(|e| format!("invalid_preset_entries: {e}"))?;
            serde_json::to_value(json!({ "groups": group_preset_entries(&entries) }))
                .map_err(|e| e.to_string())
        }
        "timeline_bucket" => {
            let ts = payload.get("updatedAt").and_then(Value::as_u64);
            let now = payload.get("nowMs").and_then(Value::as_u64).unwrap_or(0);
            Ok(json!({ "bucket": bucket_timeline_label(ts, now) }))
        }
        "filter_count" => {
            let filters: SearchFilterState = serde_json::from_value(
                payload.get("filters").cloned().unwrap_or_else(|| json!({})),
            )
            .unwrap_or_default();
            Ok(json!({ "count": filters.active_count() }))
        }
        "visibility_sources" => {
            Ok(json!({
                "sources": CANONICAL_SEARCH_SOURCE_IDS,
                "defaultMode": SourceVisibilityMode::Auto.as_str()
            }))
        }
        "effective_query_preview" => {
            let filters: SearchFilterState = serde_json::from_value(
                payload.get("filters").cloned().unwrap_or_else(|| json!({})),
            )
            .unwrap_or_default();
            let base_query = payload.get("query").and_then(Value::as_str).unwrap_or("");
            let source_raw = payload.get("source").and_then(Value::as_str).unwrap_or("pixiv");
            let source = SearchSource::parse(source_raw).unwrap_or(SearchSource::Pixiv);
            Ok(json!({
                "query": filters.effective_query_preview(base_query, source),
                "activeCount": filters.active_count(),
                "dateDisablesPopular": filters.date_filter_disables_popular()
            }))
        }
        other => Err(format!("unknown_search_op: {other}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_multi_site_sources_and_canonical_ids() {
        assert_eq!(normalize_booru_source_key("Yande.re"), "yandere");
        assert_eq!(normalize_booru_source_key("Konachan.net"), "konachan");
        assert_eq!(normalize_booru_source_key("booru.danbooru"), "danbooru");
        assert_eq!(
            canonical_booru_artwork_id("Yande.re", "12345"),
            "booru:yandere:12345"
        );
        assert_eq!(
            canonical_booru_artwork_id("konachan.net", " 678 "),
            "booru:konachan:678"
        );
    }

    #[test]
    fn resolves_r18_and_bookmark_counts_consistently() {
        assert!(is_external_rating_r18(Some("s"), Some(true)));
        assert!(!is_external_rating_r18(Some("explicit"), Some(false)));
        assert!(is_external_rating_r18(Some("nsfw"), None));
        assert!(is_external_rating_r18(Some("e"), None));
        assert!(!is_external_rating_r18(Some("safe"), None));

        assert_eq!(resolve_booru_bookmark_count(Some(420), Some(12)), 420);
        assert_eq!(resolve_booru_bookmark_count(None, Some(88)), 88);
        assert_eq!(resolve_booru_bookmark_count(None, None), 0);
    }

    #[test]
    fn builds_booru_search_and_popular_requests_with_tag_arrays() {
        let req = build_booru_search_request(
            "  blue_archive   hifumi ",
            SearchSource::Yandere,
            "按热度",
            true,
            2,
            30,
        );
        assert_eq!(req.method, "booru.search");
        assert_eq!(req.params["sourceId"], "yandere");
        assert_eq!(req.params["engine"], "moebooru");
        assert_eq!(req.params["tags"], json!(["blue_archive", "hifumi"]));
        assert_eq!(req.params["sort"], "popular_desc");
        assert_eq!(req.params["ratings"], json!(["safe"]));
        assert_eq!(req.params["page"], 2);
        assert_eq!(req.params["limit"], 30);

        let pop = build_booru_search_request("   ", SearchSource::Konachan, "最新", false, 0, 20);
        assert_eq!(pop.method, "booru.popular");
        assert_eq!(pop.params["sourceId"], "konachan");
        assert_eq!(pop.params["range"], "day");
        assert_eq!(pop.params["page"], 1);
        assert!(pop.params.get("ratings").is_none());
    }

    #[test]
    fn applies_users_tier_only_for_pixiv_without_duplication() {
        assert_eq!(
            apply_users_tier("初音未来", "1000+", SearchSource::Pixiv),
            "初音未来 1000users入り"
        );
        assert_eq!(
            apply_users_tier("初音未来 5000users入り", "1000+", SearchSource::Pixiv),
            "初音未来 5000users入り"
        );
        assert_eq!(
            apply_users_tier("miku", "1000+", SearchSource::Danbooru),
            "miku"
        );
    }

    #[test]
    fn groups_history_and_presets_and_buckets_timeline() {
        let history = vec![
            HistoryEntry {
                label: "置顶词".into(),
                pinned: true,
                updated_at_ms: Some(1_000_000),
            },
            HistoryEntry {
                label: "普通词".into(),
                pinned: false,
                updated_at_ms: Some(900_000),
            },
        ];
        let hg = group_history_entries(&history);
        assert_eq!(hg.len(), 2);
        assert_eq!(hg[0].category, "置顶");
        assert_eq!(hg[1].category, "最近搜索");

        let presets = vec![
            PresetEntry {
                id: "p1".into(),
                label: "风景".into(),
                query: "scenery".into(),
                count: Some("12篇".into()),
                provider_id: Some("pixiv".into()),
                updated_at_ms: Some(10_000),
                unread_count: Some(3),
            },
            PresetEntry {
                id: "p2".into(),
                label: "壁纸".into(),
                query: "wallpaper".into(),
                count: Some("5篇".into()),
                provider_id: Some("konachan".into()),
                updated_at_ms: Some(20_000),
                unread_count: None,
            },
        ];
        let pg = group_preset_entries(&presets);
        assert_eq!(pg.len(), 2);
        assert_eq!(pg[0].category, "Pixiv 预设");
        assert_eq!(pg[1].category, "Konachan 预设");
        assert_eq!(filter_preset_groups_by_site_scope(&pg, "Booru").len(), 1);

        let now = 40 * DAY_MS;
        assert_eq!(bucket_timeline_label(Some(now - 1000), now), "今天");
        assert_eq!(bucket_timeline_label(Some(now - DAY_MS - 1000), now), "昨天");
        assert_eq!(
            bucket_timeline_label(Some(now - 3 * DAY_MS), now),
            "近 7 天"
        );
        assert_eq!(
            bucket_timeline_label(Some(now - 15 * DAY_MS), now),
            "本月"
        );
        assert_eq!(
            bucket_timeline_label(Some(now - 35 * DAY_MS), now),
            "更早"
        );
        assert_eq!(bucket_timeline_label(None, now), "未记录时间");

        let buckets = group_by_timeline(&presets, now, |p| p.updated_at_ms);
        assert_eq!(buckets[0].items[0].id, "p2");
        assert_eq!(buckets[0].items[1].id, "p1");
    }

    #[test]
    fn workspace_state_machine_enforces_novel_coupling_and_noop_detection() {
        let mut st = SearchWorkspaceState::default();
        assert!(st.apply(SearchWorkspaceEvent::SelectMediaPill {
            pill: SearchMediaPill::Novel
        }));
        assert_eq!(st.category_tab, SearchCategoryTab::Novel);
        assert!(!st.apply(SearchWorkspaceEvent::SelectMediaPill {
            pill: SearchMediaPill::Novel
        }));
        assert!(st.apply(SearchWorkspaceEvent::SelectCategoryTab {
            tab: SearchCategoryTab::Works
        }));
        assert_eq!(st.media_pill, SearchMediaPill::All);

        assert!(st.apply(SearchWorkspaceEvent::TogglePresetGroupMode));
        assert_eq!(st.preset_group_mode, GroupMode::Timeline);
        assert!(st.apply(SearchWorkspaceEvent::ToggleHistoryHidden));
        assert!(st.history_hidden);

        let mut filters = SearchFilterState::default();
        assert_eq!(filters.active_count(), 0);
        filters.sort_label = "按热度".into();
        filters.min_bookmarks = "1000+".into();
        assert_eq!(filters.active_count(), 2);
        assert!(st.apply(SearchWorkspaceEvent::SetFilters { filters }));
        assert!(st.apply(SearchWorkspaceEvent::ResetFilters));
        assert!(!st.apply(SearchWorkspaceEvent::ResetFilters));
    }

    #[test]
    fn json_query_dispatcher_handles_all_ops() {
        let res = query(
            r#"{"op":"build_booru_request","source":"yande.re","query":"cat ears","sortLabel":"按热度","hideR18":true,"page":1,"limit":10}"#,
        )
        .unwrap();
        assert_eq!(res["method"], "booru.search");
        assert_eq!(res["params"]["tags"], json!(["cat", "ears"]));

        let norm = query(r#"{"op":"canonical_id","source":"Yande.re","nativeId":"99"}"#).unwrap();
        assert_eq!(norm["id"], "booru:yandere:99");
        assert!(query(r#"{"op":"unknown"}"#).is_err());
    }

    #[test]
    fn visibility_and_extended_filter_preview_match_spec() {
        assert_eq!(CANONICAL_SEARCH_SOURCE_IDS.len(), 8);
        assert!(resolve_source_visibility(SourceVisibilityMode::Auto, true));
        assert!(!resolve_source_visibility(SourceVisibilityMode::Auto, false));
        assert!(resolve_source_visibility(SourceVisibilityMode::ForceShow, false));
        assert!(!resolve_source_visibility(SourceVisibilityMode::ForceHide, true));

        let vis = query(r#"{"op":"visibility_sources"}"#).unwrap();
        assert_eq!(vis["sources"].as_array().unwrap().len(), 8);

        let preview = query(
            r#"{"op":"effective_query_preview","source":"pixiv","query":"miku","filters":{"min_bookmarks":"300+","date_range_preset":"custom","start_date":"2026-10-01","end_date":"2026-12-15","aspect_mode":"landscape"}}"#,
        )
        .unwrap();
        assert_eq!(preview["dateDisablesPopular"], true);
        assert_eq!(preview["activeCount"], 3);
        assert!(preview["query"].as_str().unwrap().contains("2026-10-01~2026-12-15"));
        assert!(preview["query"].as_str().unwrap().contains("横图"));
    }
}
