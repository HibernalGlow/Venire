//! Pure Rust Crux domain slice for BooruFlow (`custom_multi` / `all_prisma`).
//!
//! Grounded 1:1 in Flutter source truth:
//! - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (lines 170-201)
//! - `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart` (lines 337-356)
//! - `vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher_state.dart` (lines 145-146, 238-278)
//! - `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_navigation.dart` (lines 24-60)
//! - `vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart` (lines 27-37, 158-167)
//! - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart` (lines 94-134)
//!
//! NSH TSX renders strictly from `BooruFlowViewModel` without duplicating
//! business state, filtering, MD5 deduplication, or aspect-ratio clamping.

use std::collections::HashSet;

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

pub const BOORUFLOW_MIN_ASPECT_RATIO: f32 = 0.55;
pub const BOORUFLOW_MAX_ASPECT_RATIO: f32 = 1.85;
pub const BOORUFLOW_DEFAULT_ASPECT_RATIO: f32 = 0.75;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum BooruFlowSourceId {
    #[default]
    AllPrisma,
    Danbooru,
    Yandere,
    Gelbooru,
    Wallhaven,
}

impl BooruFlowSourceId {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::AllPrisma => "all_prisma",
            Self::Danbooru => "danbooru",
            Self::Yandere => "yandere",
            Self::Gelbooru => "gelbooru",
            Self::Wallhaven => "wallhaven",
        }
    }

    pub fn display_name(self) -> &'static str {
        match self {
            Self::AllPrisma => "全部",
            Self::Danbooru => "Danbooru",
            Self::Yandere => "Yande.re",
            Self::Gelbooru => "Gelbooru",
            Self::Wallhaven => "Wallhaven",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::AllPrisma => "跨源统一",
            Self::Danbooru => "Danbooru",
            Self::Yandere => "Yande.re",
            Self::Gelbooru => "Gelbooru",
            Self::Wallhaven => "Wallhaven",
        }
    }

    pub fn is_multi_scope(self) -> bool {
        matches!(self, Self::AllPrisma)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum BooruFlowRating {
    S,
    Q,
    E,
}

impl BooruFlowRating {
    pub fn label(self) -> &'static str {
        match self {
            Self::S => "S",
            Self::Q => "Q",
            Self::E => "E",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum BooruFlowRatingFilter {
    #[default]
    All,
    S,
    Q,
    E,
}

impl BooruFlowRatingFilter {
    pub fn matches(self, rating: BooruFlowRating) -> bool {
        match self {
            Self::All => true,
            Self::S => rating == BooruFlowRating::S,
            Self::Q => rating == BooruFlowRating::Q,
            Self::E => rating == BooruFlowRating::E,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum BooruFlowDockTabId {
    Discover,
    #[default]
    Search,
    Library,
    Downloads,
    Me,
    Settings,
}

impl BooruFlowDockTabId {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Discover => "discover",
            Self::Search => "search",
            Self::Library => "library",
            Self::Downloads => "downloads",
            Self::Me => "me",
            Self::Settings => "settings",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Discover => "发现",
            Self::Search => "搜索",
            Self::Library => "收藏",
            Self::Downloads => "下载",
            Self::Me => "我的",
            Self::Settings => "设置",
        }
    }

    /// Exact multi-source BooruFlow mobile dock (`ptilo_dock_customization_dialog.dart:94-134`).
    /// Never includes `recommend`, `following`, or `ranking`.
    pub fn mobile_dock_tabs() -> &'static [Self] {
        &[
            Self::Discover,
            Self::Search,
            Self::Library,
            Self::Downloads,
            Self::Me,
        ]
    }

    pub fn desktop_rail_tabs() -> &'static [Self] {
        &[
            Self::Discover,
            Self::Search,
            Self::Library,
            Self::Downloads,
            Self::Me,
            Self::Settings,
        ]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum BooruFlowLayoutMode {
    #[default]
    Masonry,
    Grid,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum BooruFlowThemeMode {
    #[default]
    SageDark,
    SageLight,
    EnergyDark,
    EnergyLight,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum BooruFlowViewState {
    #[default]
    Normal,
    Empty,
    Error,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BooruFlowSitePreset {
    pub canonical_key: String,
    pub instance_id: String,
    pub provider_id: String,
    pub name: String,
    pub icon_text: String,
    pub subtitle: String,
    pub archetype: String,
    pub archetype_badge: String,
    pub top_bar_page_id: String,
    pub default_home_tab_name: String,
    pub is_custom_multi_source: bool,
    pub has_plugin_home: bool,
    pub enabled_source_count: u8,
    pub booru_title_mode: String,
    pub supports_single_site_network_config: bool,
    pub supports_open_in_new_window: bool,
    pub supports_save_while_browsing_toggle: bool,
}

impl Default for BooruFlowSitePreset {
    fn default() -> Self {
        Self {
            canonical_key: "booruflow".to_string(),
            instance_id: "all_prisma".to_string(),
            provider_id: "multi".to_string(),
            name: "BooruFlow".to_string(),
            icon_text: "BF".to_string(),
            subtitle: "多源聚合 · 跨源搜索与去重流".to_string(),
            archetype: "booru".to_string(),
            archetype_badge: "多源".to_string(),
            top_bar_page_id: "search".to_string(),
            default_home_tab_name: "SEARCH".to_string(),
            is_custom_multi_source: true,
            has_plugin_home: false,
            enabled_source_count: 4,
            booru_title_mode: "SEMANTIC".to_string(),
            supports_single_site_network_config: false,
            supports_open_in_new_window: false,
            supports_save_while_browsing_toggle: false,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct BooruFlowWorkItem {
    pub id: String,
    pub source_id: BooruFlowSourceId,
    pub md5: String,
    pub characters: Vec<String>,
    pub copyrights: Vec<String>,
    pub artist_name: String,
    pub bookmark_count: u32,
    pub aspect_ratio: f32,
    pub rating: BooruFlowRating,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BooruFlowFanoutStat {
    pub source_id: BooruFlowSourceId,
    pub result_count: u32,
    pub elapsed_ms: u32,
    pub retried: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum BooruFlowEvent {
    SetScope { source_id: BooruFlowSourceId },
    SetMd5Dedupe { enabled: bool },
    ToggleMd5Dedupe,
    SetRatingFilter { filter: BooruFlowRatingFilter },
    SetTagFilter { tag: Option<String> },
    ToggleLayoutMode,
    SetThemeMode { mode: BooruFlowThemeMode },
    SelectDockTab { tab: BooruFlowDockTabId },
    SetViewState { view_state: BooruFlowViewState },
    ResetFilters,
    RetrySearch,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct BooruFlowRenderedWork {
    pub id: String,
    pub source_id: BooruFlowSourceId,
    pub source_display_name: String,
    pub semantic_title: String,
    pub artist_label: String,
    pub bookmark_count: u32,
    pub clamped_aspect_ratio: f32,
    pub rating: BooruFlowRating,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct BooruFlowViewModel {
    pub revision: u64,
    pub preset: BooruFlowSitePreset,
    pub active_source: BooruFlowSourceId,
    pub active_dock_tab: BooruFlowDockTabId,
    pub md5_dedupe_enabled: bool,
    pub rating_filter: BooruFlowRatingFilter,
    pub active_tag: Option<String>,
    pub layout_mode: BooruFlowLayoutMode,
    pub theme_mode: BooruFlowThemeMode,
    pub view_state: BooruFlowViewState,
    pub show_md5_dedupe_chip: bool,
    pub show_fanout_stats: bool,
    pub show_visual_search_builder: bool,
    pub show_challenge_button: bool,
    pub visible_count: usize,
    pub deduped_count: usize,
    pub mobile_dock_tabs: Vec<BooruFlowDockTabId>,
    pub desktop_rail_tabs: Vec<BooruFlowDockTabId>,
    pub works: Vec<BooruFlowRenderedWork>,
    pub fanout_stats: Vec<BooruFlowFanoutStat>,
}

pub fn clamp_aspect_ratio(raw: f32) -> f32 {
    if !raw.is_finite() || raw <= 0.0 {
        return BOORUFLOW_DEFAULT_ASPECT_RATIO;
    }
    raw.clamp(BOORUFLOW_MIN_ASPECT_RATIO, BOORUFLOW_MAX_ASPECT_RATIO)
}

pub fn resolve_booru_card_title(
    characters: &[String],
    copyrights: &[String],
    mode: &str,
) -> String {
    if mode.eq_ignore_ascii_case("HIDDEN") {
        return String::new();
    }
    let clean_dedupe = |items: &[String]| -> Vec<String> {
        let mut out: Vec<String> = Vec::new();
        for raw in items {
            let cleaned = raw.trim().replace('_', " ");
            if !cleaned.is_empty() && !out.iter().any(|v| v.eq_ignore_ascii_case(&cleaned)) {
                out.push(cleaned);
                if out.len() == 2 {
                    break;
                }
            }
        }
        out
    };
    let chars = clean_dedupe(characters);
    let works = clean_dedupe(copyrights);
    if !chars.is_empty() {
        let char_part = chars.join(", ");
        if let Some(first_work) = works.first() {
            if !char_part
                .to_ascii_lowercase()
                .contains(&first_work.to_ascii_lowercase())
            {
                return format!("{char_part} · {first_work}");
            }
        }
        return char_part;
    }
    works.join(", ")
}

pub fn dedupe_works_by_md5(items: &[BooruFlowWorkItem], enabled: bool) -> (Vec<BooruFlowWorkItem>, usize) {
    if !enabled {
        return (items.to_vec(), 0);
    }
    let mut seen = HashSet::new();
    let mut out = Vec::with_capacity(items.len());
    let mut deduped = 0usize;
    for item in items {
        let key = item.md5.trim().to_ascii_lowercase();
        if key.is_empty() || seen.insert(key) {
            out.push(item.clone());
        } else {
            deduped += 1;
        }
    }
    (out, deduped)
}

#[derive(Debug, Clone)]
pub struct BooruFlowState {
    pub revision: u64,
    pub preset: BooruFlowSitePreset,
    pub active_source: BooruFlowSourceId,
    pub active_dock_tab: BooruFlowDockTabId,
    pub md5_dedupe_enabled: bool,
    pub rating_filter: BooruFlowRatingFilter,
    pub active_tag: Option<String>,
    pub layout_mode: BooruFlowLayoutMode,
    pub theme_mode: BooruFlowThemeMode,
    pub view_state: BooruFlowViewState,
    pub works: Vec<BooruFlowWorkItem>,
    pub fanout_stats: Vec<BooruFlowFanoutStat>,
}

impl Default for BooruFlowState {
    fn default() -> Self {
        Self {
            revision: 0,
            preset: BooruFlowSitePreset::default(),
            active_source: BooruFlowSourceId::AllPrisma,
            active_dock_tab: BooruFlowDockTabId::Search,
            md5_dedupe_enabled: true,
            rating_filter: BooruFlowRatingFilter::All,
            active_tag: None,
            layout_mode: BooruFlowLayoutMode::Masonry,
            theme_mode: BooruFlowThemeMode::SageDark,
            view_state: BooruFlowViewState::Normal,
            works: Vec::new(),
            fanout_stats: Vec::new(),
        }
    }
}

impl BooruFlowState {
    pub fn apply(&mut self, event: BooruFlowEvent) -> Result<bool, StateError> {
        let changed = match event {
            BooruFlowEvent::SetScope { source_id } => {
                if self.active_source == source_id {
                    false
                } else {
                    self.active_source = source_id;
                    true
                }
            }
            BooruFlowEvent::SetMd5Dedupe { enabled } => {
                if self.md5_dedupe_enabled == enabled {
                    false
                } else {
                    self.md5_dedupe_enabled = enabled;
                    true
                }
            }
            BooruFlowEvent::ToggleMd5Dedupe => {
                self.md5_dedupe_enabled = !self.md5_dedupe_enabled;
                true
            }
            BooruFlowEvent::SetRatingFilter { filter } => {
                if self.rating_filter == filter {
                    false
                } else {
                    self.rating_filter = filter;
                    true
                }
            }
            BooruFlowEvent::SetTagFilter { tag } => {
                let normalized = tag
                    .map(|t| t.trim().to_string())
                    .filter(|t| !t.is_empty());
                if self.active_tag == normalized {
                    false
                } else {
                    self.active_tag = normalized;
                    true
                }
            }
            BooruFlowEvent::ToggleLayoutMode => {
                self.layout_mode = match self.layout_mode {
                    BooruFlowLayoutMode::Masonry => BooruFlowLayoutMode::Grid,
                    BooruFlowLayoutMode::Grid => BooruFlowLayoutMode::Masonry,
                };
                true
            }
            BooruFlowEvent::SetThemeMode { mode } => {
                if self.theme_mode == mode {
                    false
                } else {
                    self.theme_mode = mode;
                    true
                }
            }
            BooruFlowEvent::SelectDockTab { tab } => {
                if self.active_dock_tab == tab {
                    false
                } else {
                    self.active_dock_tab = tab;
                    true
                }
            }
            BooruFlowEvent::SetViewState { view_state } => {
                if self.view_state == view_state {
                    false
                } else {
                    self.view_state = view_state;
                    true
                }
            }
            BooruFlowEvent::ResetFilters => {
                let changed = self.active_source != BooruFlowSourceId::AllPrisma
                    || self.rating_filter != BooruFlowRatingFilter::All
                    || self.active_tag.is_some()
                    || !self.md5_dedupe_enabled
                    || self.view_state != BooruFlowViewState::Normal;
                self.active_source = BooruFlowSourceId::AllPrisma;
                self.rating_filter = BooruFlowRatingFilter::All;
                self.active_tag = None;
                self.md5_dedupe_enabled = true;
                self.view_state = BooruFlowViewState::Normal;
                changed
            }
            BooruFlowEvent::RetrySearch => {
                if self.view_state == BooruFlowViewState::Normal {
                    false
                } else {
                    self.view_state = BooruFlowViewState::Normal;
                    true
                }
            }
        };

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        Ok(changed)
    }

    pub fn view(&self) -> BooruFlowViewModel {
        let is_multi_scope = self.active_source.is_multi_scope();
        let filtered: Vec<BooruFlowWorkItem> = if self.view_state == BooruFlowViewState::Empty {
            Vec::new()
        } else {
            self.works
                .iter()
                .filter(|item| {
                    if !is_multi_scope && item.source_id != self.active_source {
                        return false;
                    }
                    if !self.rating_filter.matches(item.rating) {
                        return false;
                    }
                    if let Some(tag) = &self.active_tag {
                        if !item.tags.iter().any(|t| t == tag) {
                            return false;
                        }
                    }
                    true
                })
                .cloned()
                .collect()
        };

        let (deduped_items, deduped_count) = if is_multi_scope {
            dedupe_works_by_md5(&filtered, self.md5_dedupe_enabled)
        } else {
            (filtered, 0)
        };

        let works = deduped_items
            .iter()
            .map(|item| {
                let raw_ratio = match self.layout_mode {
                    BooruFlowLayoutMode::Grid => 0.78,
                    BooruFlowLayoutMode::Masonry => item.aspect_ratio,
                };
                BooruFlowRenderedWork {
                    id: item.id.clone(),
                    source_id: item.source_id,
                    source_display_name: item.source_id.display_name().to_string(),
                    semantic_title: resolve_booru_card_title(
                        &item.characters,
                        &item.copyrights,
                        &self.preset.booru_title_mode,
                    ),
                    artist_label: format!(
                        "{} [{}]",
                        item.artist_name,
                        item.source_id.display_name()
                    ),
                    bookmark_count: item.bookmark_count,
                    clamped_aspect_ratio: clamp_aspect_ratio(raw_ratio),
                    rating: item.rating,
                    tags: item.tags.clone(),
                }
            })
            .collect::<Vec<_>>();

        let visible_count = works.len();

        BooruFlowViewModel {
            revision: self.revision,
            preset: self.preset.clone(),
            active_source: self.active_source,
            active_dock_tab: self.active_dock_tab,
            md5_dedupe_enabled: self.md5_dedupe_enabled,
            rating_filter: self.rating_filter,
            active_tag: self.active_tag.clone(),
            layout_mode: self.layout_mode,
            theme_mode: self.theme_mode,
            view_state: self.view_state,
            show_md5_dedupe_chip: is_multi_scope,
            show_fanout_stats: is_multi_scope,
            show_visual_search_builder: false,
            show_challenge_button: false,
            visible_count,
            deduped_count,
            mobile_dock_tabs: BooruFlowDockTabId::mobile_dock_tabs().to_vec(),
            desktop_rail_tabs: BooruFlowDockTabId::desktop_rail_tabs().to_vec(),
            works,
            fanout_stats: if is_multi_scope {
                self.fanout_stats.clone()
            } else {
                Vec::new()
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_state() -> BooruFlowState {
        let shared_md5 = "9f8e7d6c5b4a32109f8e7d6c5b4a3210".to_string();
        BooruFlowState {
            works: vec![
                BooruFlowWorkItem {
                    id: "db-781024".into(),
                    source_id: BooruFlowSourceId::Danbooru,
                    md5: shared_md5.clone(),
                    characters: vec!["hatsune_miku".into()],
                    copyrights: vec!["vocaloid".into()],
                    artist_name: "redjuice".into(),
                    bookmark_count: 1520,
                    aspect_ratio: 0.74,
                    rating: BooruFlowRating::S,
                    tags: vec!["highres".into(), "scenery".into()],
                },
                BooruFlowWorkItem {
                    id: "yd-1184002".into(),
                    source_id: BooruFlowSourceId::Yandere,
                    md5: shared_md5,
                    characters: vec!["hatsune_miku".into()],
                    copyrights: vec!["vocaloid".into()],
                    artist_name: "redjuice".into(),
                    bookmark_count: 1280,
                    aspect_ratio: 0.78,
                    rating: BooruFlowRating::S,
                    tags: vec!["wallpaper".into(), "highres".into()],
                },
                BooruFlowWorkItem {
                    id: "gb-9421005".into(),
                    source_id: BooruFlowSourceId::Gelbooru,
                    md5: "a1b2c3d4e5f60718293a4b5c6d7e8f90".into(),
                    characters: vec!["frieren".into()],
                    copyrights: vec!["sousou_no_frieren".into()],
                    artist_name: "kanon".into(),
                    bookmark_count: 894,
                    aspect_ratio: 0.25,
                    rating: BooruFlowRating::Q,
                    tags: vec!["landscape".into(), "highres".into()],
                },
                BooruFlowWorkItem {
                    id: "wh-k8x9m2".into(),
                    source_id: BooruFlowSourceId::Wallhaven,
                    md5: "0123456789abcdef0123456789abcdef".into(),
                    characters: vec![],
                    copyrights: vec!["original".into()],
                    artist_name: "wlop".into(),
                    bookmark_count: 2310,
                    aspect_ratio: 2.4,
                    rating: BooruFlowRating::S,
                    tags: vec!["wallpaper".into(), "absurdres".into()],
                },
                BooruFlowWorkItem {
                    id: "db-781099".into(),
                    source_id: BooruFlowSourceId::Danbooru,
                    md5: "fedcba9876543210fedcba9876543210".into(),
                    characters: vec!["azusa_nakano".into()],
                    copyrights: vec!["k_on".into()],
                    artist_name: "horiguchi_yukiko".into(),
                    bookmark_count: 642,
                    aspect_ratio: 0.82,
                    rating: BooruFlowRating::E,
                    tags: vec!["artbook".into()],
                },
            ],
            fanout_stats: vec![BooruFlowFanoutStat {
                source_id: BooruFlowSourceId::Danbooru,
                result_count: 2,
                elapsed_ms: 142,
                retried: false,
            }],
            ..BooruFlowState::default()
        }
    }

    #[test]
    fn preset_and_dock_match_flutter_source_truth() {
        let state = sample_state();
        let vm = state.view();
        assert_eq!(vm.preset.canonical_key, "booruflow");
        assert_eq!(vm.preset.instance_id, "all_prisma");
        assert_eq!(vm.preset.provider_id, "multi");
        assert!(vm.preset.is_custom_multi_source);
        assert!(!vm.preset.has_plugin_home);
        assert!(!vm.preset.supports_single_site_network_config);
        assert!(!vm.preset.supports_open_in_new_window);
        assert!(!vm.preset.supports_save_while_browsing_toggle);
        assert!(!vm.show_visual_search_builder);
        assert!(!vm.show_challenge_button);
        assert_eq!(
            vm.mobile_dock_tabs
                .iter()
                .map(|t| t.as_str())
                .collect::<Vec<_>>(),
            vec!["discover", "search", "library", "downloads", "me"]
        );
    }

    #[test]
    fn md5_dedupe_scope_rating_and_revision_behave_deterministically() {
        let mut state = sample_state();
        let v0 = state.view();
        assert_eq!(v0.revision, 0);
        assert_eq!(v0.visible_count, 4);
        assert_eq!(v0.deduped_count, 1);
        assert!(v0.show_md5_dedupe_chip);

        assert!(state.apply(BooruFlowEvent::ToggleMd5Dedupe).unwrap());
        let v1 = state.view();
        assert_eq!(v1.revision, 1);
        assert_eq!(v1.visible_count, 5);
        assert_eq!(v1.deduped_count, 0);

        assert!(
            state
                .apply(BooruFlowEvent::SetScope {
                    source_id: BooruFlowSourceId::Danbooru,
                })
                .unwrap()
        );
        let v2 = state.view();
        assert_eq!(v2.revision, 2);
        assert!(!v2.show_md5_dedupe_chip);
        assert!(!v2.show_fanout_stats);
        assert_eq!(v2.visible_count, 2);

        assert!(state.apply(BooruFlowEvent::ResetFilters).unwrap());
        let v3 = state.view();
        assert_eq!(v3.revision, 3);
        assert!(v3.show_md5_dedupe_chip);
        assert_eq!(v3.visible_count, 4);

        // No-op reset does not bump revision
        assert!(!state.apply(BooruFlowEvent::ResetFilters).unwrap());
        assert_eq!(state.view().revision, 3);
    }

    #[test]
    fn aspect_ratio_clamping_and_semantic_title_match_spec() {
        assert_eq!(clamp_aspect_ratio(0.25), BOORUFLOW_MIN_ASPECT_RATIO);
        assert_eq!(clamp_aspect_ratio(2.4), BOORUFLOW_MAX_ASPECT_RATIO);
        assert_eq!(clamp_aspect_ratio(-1.0), BOORUFLOW_DEFAULT_ASPECT_RATIO);
        assert_eq!(
            resolve_booru_card_title(
                &["hatsune_miku".into()],
                &["vocaloid".into()],
                "SEMANTIC"
            ),
            "hatsune miku · vocaloid"
        );
        assert_eq!(
            resolve_booru_card_title(&[], &["original".into()], "SEMANTIC"),
            "original"
        );
        assert_eq!(
            resolve_booru_card_title(&["frieren".into()], &["sousou_no_frieren".into()], "HIDDEN"),
            ""
        );
    }
}
