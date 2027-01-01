//! Pure Rust Crux domain slice for Pawchive (`creator_archive` / `pawchive`).
//!
//! Grounded 1:1 in Flutter source truth:
//! - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`
//! - `vendor/ptilo/flutter/lib/features/library/ptilo_pawchive_creators_view.dart`
//! - `vendor/ptilo/flutter/lib/features/settings/ptilo_pawchive_account_card.dart`
//! - `vendor/ptilo/flutter/lib/features/search/ptilo_pawchive_favorite_works_sliver.dart`
//!
//! NSH TSX renders strictly from `PawchiveViewModel` without duplicating
//! site-archetype gating, handle parsing, service filtering, account state
//! transitions, or responsive column calculations.

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

pub const PAWCHIVE_HANDLE_PREFIX: &str = "booru:pawchive:";
pub const PAWCHIVE_ACCENT_COLOR_ARGB: u32 = 0xFFC0_5621;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum PawchiveServiceId {
    #[default]
    All,
    Fanbox,
    Patreon,
    Fantia,
    Gumroad,
}

impl PawchiveServiceId {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::All => "all",
            Self::Fanbox => "fanbox",
            Self::Patreon => "patreon",
            Self::Fantia => "fantia",
            Self::Gumroad => "gumroad",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::All => "全部平台",
            Self::Fanbox => "Fanbox",
            Self::Patreon => "Patreon",
            Self::Fantia => "Fantia",
            Self::Gumroad => "Gumroad",
        }
    }

    pub fn from_handle_service(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "fanbox" => Some(Self::Fanbox),
            "patreon" => Some(Self::Patreon),
            "fantia" => Some(Self::Fantia),
            "gumroad" => Some(Self::Gumroad),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum PawchiveFeedTab {
    #[default]
    Latest,
    Day,
    Week,
    Month,
}

impl PawchiveFeedTab {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Latest => "latest",
            Self::Day => "day",
            Self::Week => "week",
            Self::Month => "month",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Latest => "最新",
            Self::Day => "日榜",
            Self::Week => "周榜",
            Self::Month => "月榜",
        }
    }

    pub fn supports_date(self) -> bool {
        !matches!(self, Self::Latest)
    }

    pub fn uses_ranking_layout(self) -> bool {
        !matches!(self, Self::Latest)
    }

    pub fn all() -> &'static [Self] {
        &[Self::Latest, Self::Day, Self::Week, Self::Month]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum PawchiveViewMode {
    #[default]
    Feed,
    Creators,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum PawchiveLayoutMode {
    #[default]
    Masonry,
    Stream,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum PawchiveDataState {
    #[default]
    Ready,
    Empty,
    Error,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum PawchiveAuthMode {
    #[default]
    Cookie,
    Password,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PawchiveSitePreset {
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
    pub accent_color_argb: u32,
    pub booru_title_mode: String,
    pub allowed_browse_tabs: Vec<String>,
    pub hidden_browse_tabs: Vec<String>,
}

impl Default for PawchiveSitePreset {
    fn default() -> Self {
        Self {
            canonical_key: "pawchive".to_string(),
            instance_id: "pawchive".to_string(),
            provider_id: "pawchive".to_string(),
            name: "Pawchive".to_string(),
            icon_text: "PW".to_string(),
            subtitle: "创作者归档 · Fanbox / Patreon".to_string(),
            archetype: "creator_archive".to_string(),
            archetype_badge: "归档".to_string(),
            top_bar_page_id: "archiveFollowing".to_string(),
            default_home_tab_name: "SEARCH".to_string(),
            accent_color_argb: PAWCHIVE_ACCENT_COLOR_ARGB,
            booru_title_mode: "HIDDEN".to_string(),
            allowed_browse_tabs: vec!["FOLLOWING".to_string(), "SEARCH".to_string()],
            hidden_browse_tabs: vec!["RECOMMEND".to_string(), "RANKING".to_string()],
        }
    }
}

/// Mirror of `PtiloSiteArchetype.creatorArchive.allowsTabName`.
pub fn pawchive_allows_tab_name(tab_name: &str, allow_discover_for_legacy: bool) -> bool {
    let upper = tab_name.trim().to_ascii_uppercase();
    if matches!(
        upper.as_str(),
        "LIBRARY" | "QUICKREVIEW" | "STATS" | "ME" | "DOWNLOADS" | "SETTINGS" | "BROWSER"
    ) {
        return true;
    }
    matches!(upper.as_str(), "FOLLOWING" | "SEARCH")
        || (allow_discover_for_legacy && upper == "DISCOVER")
}

/// Mirror of `PtiloSiteArchetype.creatorArchive.tabLabel`.
pub fn pawchive_tab_label<'a>(tab_name: &'a str) -> &'a str {
    match tab_name.trim().to_ascii_uppercase().as_str() {
        "FOLLOWING" => "关注创作者",
        "SEARCH" => "搜索",
        _ => tab_name,
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedPawchiveCreatorHandle {
    pub service: String,
    pub creator_id: String,
}

/// Mirror of `PtiloPawchiveCreatorsView.parse(handle)`.
pub fn parse_creator_handle(handle: &str) -> Option<ParsedPawchiveCreatorHandle> {
    if !handle.to_ascii_lowercase().starts_with("booru:") {
        return None;
    }
    let parts: Vec<&str> = handle.split(':').collect();
    if parts.len() >= 4 {
        Some(ParsedPawchiveCreatorHandle {
            service: parts[2].to_string(),
            creator_id: parts[3..].join(":"),
        })
    } else if parts.len() == 3 {
        Some(ParsedPawchiveCreatorHandle {
            service: String::new(),
            creator_id: parts[2].to_string(),
        })
    } else {
        None
    }
}

/// Mirror of `PtiloPawchiveCreatorsView` responsive column breakpoint (`width >= 1040 ? 3 : width >= 600 ? 2 : 1`).
pub fn resolve_creator_grid_columns(cross_axis_extent: f32) -> u8 {
    if cross_axis_extent >= 1040.0 {
        3
    } else if cross_axis_extent >= 600.0 {
        2
    } else {
        1
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PawchiveFeedItem {
    pub id: String,
    pub title: String,
    pub artist_name: String,
    pub service: PawchiveServiceId,
    pub bookmark_count: u32,
    pub aspect_ratio: f32,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PawchiveCreatorItem {
    pub handle: String,
    pub service: PawchiveServiceId,
    pub name: String,
    pub preview_count: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PawchiveAccountState {
    pub logged_in: bool,
    pub busy: bool,
    pub auth_mode: PawchiveAuthMode,
    pub username: String,
    pub last_imported_creators: u32,
    pub last_imported_works: u32,
    pub last_pushed_creators: u32,
    pub status_message: String,
    pub error_message: Option<String>,
}

impl Default for PawchiveAccountState {
    fn default() -> Self {
        Self {
            logged_in: false,
            busy: false,
            auth_mode: PawchiveAuthMode::Cookie,
            username: String::new(),
            last_imported_creators: 0,
            last_imported_works: 0,
            last_pushed_creators: 0,
            status_message: "已连接 · 可同步关注与收藏".to_string(),
            error_message: None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum PawchiveEvent {
    SelectFeedTab { tab: PawchiveFeedTab },
    SelectService { service: PawchiveServiceId },
    SetDateFilter { date: Option<String> },
    ToggleDateFilter { default_date: String },
    SetViewMode { mode: PawchiveViewMode },
    ToggleLayoutMode,
    SetDataState { state: PawchiveDataState },
    ToggleBookmark { item_id: String },
    SetAuthMode { mode: PawchiveAuthMode },
    TriggerSyncFollows,
    TriggerImportFavorites,
    TriggerPushCreators,
    Logout,
    ResetFilters,
    RetryLoad,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PawchiveViewModel {
    pub revision: u64,
    pub preset: PawchiveSitePreset,
    pub active_tab: PawchiveFeedTab,
    pub active_service: PawchiveServiceId,
    pub selected_date: Option<String>,
    pub view_mode: PawchiveViewMode,
    pub layout_mode: PawchiveLayoutMode,
    pub data_state: PawchiveDataState,
    pub account: PawchiveAccountState,
    pub show_date_control: bool,
    pub uses_ranking_layout: bool,
    pub service_tabs: Vec<PawchiveServiceId>,
    pub bookmarked_ids: Vec<String>,
    pub visible_items: Vec<PawchiveFeedItem>,
    pub visible_creators: Vec<PawchiveCreatorItem>,
}

#[derive(Debug, Clone)]
pub struct PawchiveState {
    pub revision: u64,
    pub preset: PawchiveSitePreset,
    pub active_tab: PawchiveFeedTab,
    pub active_service: PawchiveServiceId,
    pub selected_date: Option<String>,
    pub view_mode: PawchiveViewMode,
    pub layout_mode: PawchiveLayoutMode,
    pub data_state: PawchiveDataState,
    pub account: PawchiveAccountState,
    pub bookmarked_ids: BTreeSet<String>,
    pub items: Vec<PawchiveFeedItem>,
    pub creators: Vec<PawchiveCreatorItem>,
}

impl Default for PawchiveState {
    fn default() -> Self {
        Self {
            revision: 0,
            preset: PawchiveSitePreset::default(),
            active_tab: PawchiveFeedTab::Latest,
            active_service: PawchiveServiceId::All,
            selected_date: None,
            view_mode: PawchiveViewMode::Feed,
            layout_mode: PawchiveLayoutMode::Masonry,
            data_state: PawchiveDataState::Ready,
            account: PawchiveAccountState::default(),
            bookmarked_ids: BTreeSet::new(),
            items: Vec::new(),
            creators: Vec::new(),
        }
    }
}

impl PawchiveState {
    pub fn apply(&mut self, event: PawchiveEvent) -> Result<bool, StateError> {
        let changed = match event {
            PawchiveEvent::SelectFeedTab { tab } => {
                if self.active_tab == tab {
                    false
                } else {
                    self.active_tab = tab;
                    if !tab.supports_date() {
                        self.selected_date = None;
                    }
                    true
                }
            }
            PawchiveEvent::SelectService { service } => {
                let mut did_change = self.active_service != service;
                self.active_service = service;
                if self.data_state == PawchiveDataState::Empty {
                    self.data_state = PawchiveDataState::Ready;
                    did_change = true;
                }
                did_change
            }
            PawchiveEvent::SetDateFilter { date } => {
                let normalized = date
                    .map(|d| d.trim().to_string())
                    .filter(|d| !d.is_empty());
                if self.selected_date == normalized {
                    false
                } else {
                    self.selected_date = normalized;
                    true
                }
            }
            PawchiveEvent::ToggleDateFilter { default_date } => {
                if self.selected_date.is_some() {
                    self.selected_date = None;
                } else {
                    self.selected_date = Some(default_date);
                }
                true
            }
            PawchiveEvent::SetViewMode { mode } => {
                if self.view_mode == mode {
                    false
                } else {
                    self.view_mode = mode;
                    true
                }
            }
            PawchiveEvent::ToggleLayoutMode => {
                self.layout_mode = match self.layout_mode {
                    PawchiveLayoutMode::Masonry => PawchiveLayoutMode::Stream,
                    PawchiveLayoutMode::Stream => PawchiveLayoutMode::Masonry,
                };
                true
            }
            PawchiveEvent::SetDataState { state } => {
                if self.data_state == state {
                    false
                } else {
                    self.data_state = state;
                    true
                }
            }
            PawchiveEvent::ToggleBookmark { item_id } => {
                if self.bookmarked_ids.contains(&item_id) {
                    self.bookmarked_ids.remove(&item_id);
                } else {
                    self.bookmarked_ids.insert(item_id);
                }
                true
            }
            PawchiveEvent::SetAuthMode { mode } => {
                if self.account.auth_mode == mode {
                    false
                } else {
                    self.account.auth_mode = mode;
                    true
                }
            }
            PawchiveEvent::TriggerSyncFollows => {
                self.account.status_message = "已触发关注创作者同步".to_string();
                self.account.error_message = None;
                self.account.last_imported_creators = self.creators.len() as u32;
                true
            }
            PawchiveEvent::TriggerImportFavorites => {
                self.account.status_message = "已加入收藏导入队列".to_string();
                self.account.error_message = None;
                self.account.last_imported_works = self.items.len() as u32;
                true
            }
            PawchiveEvent::TriggerPushCreators => {
                self.account.status_message = "已触发关注创作者回推".to_string();
                self.account.error_message = None;
                self.account.last_pushed_creators = self.creators.len() as u32;
                true
            }
            PawchiveEvent::Logout => {
                self.account.logged_in = false;
                self.account.username.clear();
                self.account.status_message = "已退出 Pawchive 账户".to_string();
                self.account.error_message = None;
                true
            }
            PawchiveEvent::ResetFilters => {
                let did_change = self.active_service != PawchiveServiceId::All
                    || self.selected_date.is_some()
                    || self.data_state != PawchiveDataState::Ready;
                self.active_service = PawchiveServiceId::All;
                self.selected_date = None;
                self.data_state = PawchiveDataState::Ready;
                self.account.status_message = "已重置筛选".to_string();
                did_change
            }
            PawchiveEvent::RetryLoad => {
                let did_change = self.data_state != PawchiveDataState::Ready
                    || self.account.error_message.is_some();
                self.data_state = PawchiveDataState::Ready;
                self.account.error_message = None;
                self.account.status_message = "重连成功 · 已恢复归档内容".to_string();
                did_change
            }
        };

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        Ok(changed)
    }

    pub fn view(&self) -> PawchiveViewModel {
        let visible_items = if self.data_state != PawchiveDataState::Ready {
            Vec::new()
        } else {
            self.items
                .iter()
                .filter(|item| {
                    self.active_service == PawchiveServiceId::All
                        || item.service == self.active_service
                })
                .cloned()
                .collect()
        };

        let visible_creators = if self.data_state != PawchiveDataState::Ready {
            Vec::new()
        } else {
            self.creators
                .iter()
                .filter(|c| {
                    self.active_service == PawchiveServiceId::All
                        || c.service == self.active_service
                })
                .cloned()
                .collect()
        };

        PawchiveViewModel {
            revision: self.revision,
            preset: self.preset.clone(),
            active_tab: self.active_tab,
            active_service: self.active_service,
            selected_date: self.selected_date.clone(),
            view_mode: self.view_mode,
            layout_mode: self.layout_mode,
            data_state: self.data_state,
            account: self.account.clone(),
            show_date_control: self.active_tab.supports_date(),
            uses_ranking_layout: self.active_tab.uses_ranking_layout(),
            service_tabs: vec![
                PawchiveServiceId::All,
                PawchiveServiceId::Fanbox,
                PawchiveServiceId::Patreon,
                PawchiveServiceId::Fantia,
                PawchiveServiceId::Gumroad,
            ],
            bookmarked_ids: self.bookmarked_ids.iter().cloned().collect(),
            visible_items,
            visible_creators,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_state() -> PawchiveState {
        PawchiveState {
            items: vec![
                PawchiveFeedItem {
                    id: "fanbox:20481:1001".into(),
                    title: "Winter Sketchbook & PSD Pack".into(),
                    artist_name: "Aoi Atelier · Fanbox".into(),
                    service: PawchiveServiceId::Fanbox,
                    bookmark_count: 842,
                    aspect_ratio: 1.5,
                    tags: vec!["fanbox".into(), "psd".into()],
                },
                PawchiveFeedItem {
                    id: "patreon:30912:1002".into(),
                    title: "2026-12 Character Sheet (3P)".into(),
                    artist_name: "Mio Works · Patreon".into(),
                    service: PawchiveServiceId::Patreon,
                    bookmark_count: 1290,
                    aspect_ratio: 1.333,
                    tags: vec!["patreon".into(), "sketch".into()],
                },
            ],
            creators: vec![
                PawchiveCreatorItem {
                    handle: "booru:pawchive:fanbox:20481".into(),
                    service: PawchiveServiceId::Fanbox,
                    name: "Aoi Atelier".into(),
                    preview_count: 2,
                },
                PawchiveCreatorItem {
                    handle: "booru:pawchive:patreon:30912".into(),
                    service: PawchiveServiceId::Patreon,
                    name: "Mio Works".into(),
                    preview_count: 2,
                },
            ],
            ..PawchiveState::default()
        }
    }

    #[test]
    fn preset_and_archetype_tab_gating_match_flutter_source() {
        let state = sample_state();
        let vm = state.view();
        assert_eq!(vm.preset.canonical_key, "pawchive");
        assert_eq!(vm.preset.archetype, "creator_archive");
        assert_eq!(vm.preset.archetype_badge, "归档");
        assert_eq!(vm.preset.default_home_tab_name, "SEARCH");
        assert_eq!(vm.preset.accent_color_argb, PAWCHIVE_ACCENT_COLOR_ARGB);
        assert_eq!(vm.preset.booru_title_mode, "HIDDEN");

        assert!(pawchive_allows_tab_name("FOLLOWING", false));
        assert!(pawchive_allows_tab_name("SEARCH", false));
        assert!(pawchive_allows_tab_name("LIBRARY", false));
        assert!(!pawchive_allows_tab_name("RECOMMEND", false));
        assert!(!pawchive_allows_tab_name("RANKING", false));
        assert!(!pawchive_allows_tab_name("DISCOVER", false));
        assert!(pawchive_allows_tab_name("DISCOVER", true));
        assert_eq!(pawchive_tab_label("FOLLOWING"), "关注创作者");
        assert_eq!(pawchive_tab_label("SEARCH"), "搜索");
    }

    #[test]
    fn handle_parsing_and_responsive_columns_match_creators_view() {
        let parsed = parse_creator_handle("booru:pawchive:fanbox:20481").unwrap();
        assert_eq!(parsed.service, "fanbox");
        assert_eq!(parsed.creator_id, "20481");

        let parsed_no_service = parse_creator_handle("booru:pawchive:9912").unwrap();
        assert_eq!(parsed_no_service.service, "");
        assert_eq!(parsed_no_service.creator_id, "9912");

        assert!(parse_creator_handle("pixiv:12345").is_none());
        assert_eq!(resolve_creator_grid_columns(390.0), 1);
        assert_eq!(resolve_creator_grid_columns(720.0), 2);
        assert_eq!(resolve_creator_grid_columns(1280.0), 3);
    }

    #[test]
    fn filtering_bookmarks_account_actions_and_revision_are_deterministic() {
        let mut state = sample_state();
        assert_eq!(state.view().revision, 0);
        assert_eq!(state.view().visible_items.len(), 2);

        assert!(
            state
                .apply(PawchiveEvent::SelectService {
                    service: PawchiveServiceId::Fanbox
                })
                .unwrap()
        );
        assert_eq!(state.view().revision, 1);
        assert_eq!(state.view().visible_items.len(), 1);
        assert_eq!(state.view().visible_creators.len(), 1);

        assert!(
            state
                .apply(PawchiveEvent::SelectFeedTab {
                    tab: PawchiveFeedTab::Day
                })
                .unwrap()
        );
        assert!(state.view().show_date_control);
        assert!(state.view().uses_ranking_layout);

        assert!(
            state
                .apply(PawchiveEvent::ToggleDateFilter {
                    default_date: "2026-12-27".into()
                })
                .unwrap()
        );
        assert_eq!(state.view().selected_date.as_deref(), Some("2026-12-27"));

        assert!(
            state
                .apply(PawchiveEvent::ToggleBookmark {
                    item_id: "fanbox:20481:1001".into()
                })
                .unwrap()
        );
        assert_eq!(
            state.view().bookmarked_ids,
            vec!["fanbox:20481:1001".to_string()]
        );

        assert!(state.apply(PawchiveEvent::TriggerSyncFollows).unwrap());
        assert_eq!(
            state.view().account.status_message,
            "已触发关注创作者同步"
        );
        assert_eq!(state.view().account.last_imported_creators, 2);

        assert!(
            state
                .apply(PawchiveEvent::SetDataState {
                    state: PawchiveDataState::Error
                })
                .unwrap()
        );
        assert!(state.view().visible_items.is_empty());

        assert!(state.apply(PawchiveEvent::RetryLoad).unwrap());
        assert_eq!(state.view().data_state, PawchiveDataState::Ready);
        assert_eq!(state.view().account.status_message, "重连成功 · 已恢复归档内容");

        assert!(state.apply(PawchiveEvent::ResetFilters).unwrap());
        assert_eq!(state.view().active_service, PawchiveServiceId::All);
        assert!(state.view().selected_date.is_none());
        let rev_after_reset = state.view().revision;
        assert!(!state.apply(PawchiveEvent::ResetFilters).unwrap());
        assert_eq!(state.view().revision, rev_after_reset);
    }
}
