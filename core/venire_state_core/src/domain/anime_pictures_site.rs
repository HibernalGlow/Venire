//! Pure Rust Crux domain slice for Anime-Pictures (`anime_pictures`).
//!
//! Grounded 1:1 in Flutter source truth:
//! - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_anime_pictures.dart`
//! - `vendor/ptilo/flutter/sites/anime_pictures/index.ts`
//! - `nsh/migration/screenshots/group_multisite_anime_pictures_real/AnimePicturesRealParity.tsx`
//!
//! NSH TSX renders strictly from `AnimePicturesViewModel` without duplicating
//! business state, sort mapping, tag filtering, rating mapping, or pagination.

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

pub const ANIME_PICTURES_DEFAULT_PAGE_SIZE: usize = 4;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum AnimePicturesSort {
    #[default]
    DateDesc,
    DateAsc,
    ScoreDesc,
}

impl AnimePicturesSort {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::DateDesc => "date_desc",
            Self::DateAsc => "date_asc",
            Self::ScoreDesc => "score_desc",
        }
    }

    /// Maps directly to Anime-Pictures API v3 `order_by` query parameter
    /// (`ptilo_qjs_anime_pictures.dart:38-49`).
    pub fn api_order_by(self) -> &'static str {
        match self {
            Self::DateDesc => "",
            Self::DateAsc => "date_r",
            Self::ScoreDesc => "rating",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum AnimePicturesHomeTab {
    #[default]
    Latest,
    Score,
}

impl AnimePicturesHomeTab {
    pub fn id(self) -> &'static str {
        match self {
            Self::Latest => "latest",
            Self::Score => "score",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Latest => "最新",
            Self::Score => "最高分",
        }
    }

    pub fn uses_ranking_layout(self) -> bool {
        matches!(self, Self::Score)
    }

    /// Anime-Pictures API v3 does not expose a date-picker ranking mode.
    pub fn supports_date(self) -> bool {
        false
    }

    pub fn all() -> &'static [Self] {
        &[Self::Latest, Self::Score]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum AnimePicturesRating {
    #[default]
    General,
    Sensitive,
    Questionable,
    Explicit,
}

impl AnimePicturesRating {
    /// Exact mapping from `erotics` integer field (`ptilo_qjs_anime_pictures.dart:81`).
    pub fn from_erotics(erotics: u8) -> Self {
        match erotics {
            0 => Self::General,
            1 => Self::Sensitive,
            2 => Self::Questionable,
            _ => Self::Explicit,
        }
    }

    pub fn badge(self) -> &'static str {
        match self {
            Self::General => "G",
            Self::Sensitive => "S",
            Self::Questionable => "Q",
            Self::Explicit => "E",
        }
    }

    pub fn is_r18(self) -> bool {
        matches!(self, Self::Questionable | Self::Explicit)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum AnimePicturesLayoutMode {
    #[default]
    Masonry,
    Grid,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum AnimePicturesFeedState {
    #[default]
    Ready,
    Empty,
    Error,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AnimePicturesSitePreset {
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
    pub home_feeds: Vec<String>,
    pub sorts: Vec<String>,
    pub content_types: Vec<String>,
    pub capabilities: Vec<String>,
    pub booru_title_mode: String,
    pub default_max_rating: String,
    pub api_version: u8,
}

impl Default for AnimePicturesSitePreset {
    fn default() -> Self {
        Self {
            canonical_key: "anime_pictures".to_string(),
            instance_id: "booru.anime_pictures".to_string(),
            provider_id: "anime_pictures".to_string(),
            name: "Anime-Pictures".to_string(),
            icon_text: "AP".to_string(),
            subtitle: "Anime-Pictures API v3".to_string(),
            archetype: "booru".to_string(),
            archetype_badge: "Booru".to_string(),
            top_bar_page_id: "booruHome".to_string(),
            default_home_tab_name: "SEARCH".to_string(),
            home_feeds: vec!["latest".to_string()],
            sorts: vec![
                "date_desc".to_string(),
                "date_asc".to_string(),
                "score_desc".to_string(),
            ],
            content_types: vec!["illustration".to_string()],
            capabilities: vec![
                "getNavigation".to_string(),
                "search".to_string(),
                "getDetail".to_string(),
                "buildWebLinks".to_string(),
            ],
            booru_title_mode: "SEMANTIC".to_string(),
            default_max_rating: "GENERAL".to_string(),
            api_version: 3,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AnimePicturesWorkItem {
    pub id: String,
    pub native_id: String,
    pub tags: Vec<String>,
    pub uploader_name: String,
    pub bookmark_count: u32,
    pub aspect_ratio: f32,
    pub rating: AnimePicturesRating,
    pub md5: String,
}

impl AnimePicturesWorkItem {
    /// Exact semantic fallback title rule (`ptilo_qjs_anime_pictures.dart:88`).
    pub fn semantic_title(&self) -> String {
        if self.tags.is_empty() {
            format!("Anime-Pictures #{}", self.native_id)
        } else {
            self.tags
                .iter()
                .take(3)
                .map(|s| s.as_str())
                .collect::<Vec<_>>()
                .join(" ")
        }
    }

    pub fn preview_path(&self) -> Option<String> {
        let md5 = self.md5.trim();
        if md5.len() == 32 && md5.bytes().all(|b| b.is_ascii_hexdigit()) {
            Some(format!("/{}/{}_cp.avif", &md5[..3], md5))
        } else {
            None
        }
    }

    pub fn sample_path(&self) -> Option<String> {
        let md5 = self.md5.trim();
        if md5.len() == 32 && md5.bytes().all(|b| b.is_ascii_hexdigit()) {
            Some(format!("/{}/{}_bp.avif", &md5[..3], md5))
        } else {
            None
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum AnimePicturesEvent {
    SelectTab { tab: AnimePicturesHomeTab },
    SetTagFilter { tag: String },
    ToggleLayoutMode,
    SetFeedState { state: AnimePicturesFeedState },
    LoadMore,
    ResetFilters,
    RetryLoad,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AnimePicturesViewModel {
    pub revision: u64,
    pub preset: AnimePicturesSitePreset,
    pub active_tab: AnimePicturesHomeTab,
    pub active_tag: String,
    pub layout_mode: AnimePicturesLayoutMode,
    pub feed_state: AnimePicturesFeedState,
    pub page: usize,
    pub page_size: usize,
    pub total_filtered_count: usize,
    pub visible_count: usize,
    pub has_more: bool,
    pub uses_ranking_layout: bool,
    pub supports_date_picker: bool,
    pub items: Vec<AnimePicturesWorkItem>,
}

#[derive(Debug, Clone)]
pub struct AnimePicturesState {
    pub revision: u64,
    pub preset: AnimePicturesSitePreset,
    pub active_tab: AnimePicturesHomeTab,
    pub active_tag: String,
    pub layout_mode: AnimePicturesLayoutMode,
    pub feed_state: AnimePicturesFeedState,
    pub page: usize,
    pub page_size: usize,
    pub items: Vec<AnimePicturesWorkItem>,
}

impl Default for AnimePicturesState {
    fn default() -> Self {
        Self {
            revision: 0,
            preset: AnimePicturesSitePreset::default(),
            active_tab: AnimePicturesHomeTab::Latest,
            active_tag: "all".to_string(),
            layout_mode: AnimePicturesLayoutMode::Masonry,
            feed_state: AnimePicturesFeedState::Ready,
            page: 1,
            page_size: ANIME_PICTURES_DEFAULT_PAGE_SIZE,
            items: Vec::new(),
        }
    }
}

impl AnimePicturesState {
    pub fn apply(&mut self, event: AnimePicturesEvent) -> Result<bool, StateError> {
        let changed = match event {
            AnimePicturesEvent::SelectTab { tab } => {
                if self.active_tab == tab {
                    false
                } else {
                    self.active_tab = tab;
                    self.page = 1;
                    true
                }
            }
            AnimePicturesEvent::SetTagFilter { tag } => {
                let normalized = if tag.trim().is_empty() {
                    "all".to_string()
                } else {
                    tag.trim().to_string()
                };
                if self.active_tag == normalized
                    && self.feed_state == AnimePicturesFeedState::Ready
                {
                    false
                } else {
                    self.active_tag = normalized;
                    self.page = 1;
                    self.feed_state = AnimePicturesFeedState::Ready;
                    true
                }
            }
            AnimePicturesEvent::ToggleLayoutMode => {
                self.layout_mode = match self.layout_mode {
                    AnimePicturesLayoutMode::Masonry => AnimePicturesLayoutMode::Grid,
                    AnimePicturesLayoutMode::Grid => AnimePicturesLayoutMode::Masonry,
                };
                true
            }
            AnimePicturesEvent::SetFeedState { state } => {
                if self.feed_state == state {
                    false
                } else {
                    self.feed_state = state;
                    true
                }
            }
            AnimePicturesEvent::LoadMore => {
                let total = self.filtered_items().len();
                if self.page.saturating_mul(self.page_size) < total {
                    self.page = self.page.saturating_add(1);
                    true
                } else {
                    false
                }
            }
            AnimePicturesEvent::ResetFilters => {
                let was_dirty = self.active_tag != "all"
                    || self.page != 1
                    || self.feed_state != AnimePicturesFeedState::Ready;
                self.active_tag = "all".to_string();
                self.page = 1;
                self.feed_state = AnimePicturesFeedState::Ready;
                was_dirty
            }
            AnimePicturesEvent::RetryLoad => {
                if self.feed_state == AnimePicturesFeedState::Ready {
                    false
                } else {
                    self.feed_state = AnimePicturesFeedState::Ready;
                    true
                }
            }
        };

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        Ok(changed)
    }

    fn filtered_items(&self) -> Vec<AnimePicturesWorkItem> {
        let mut out: Vec<AnimePicturesWorkItem> = self
            .items
            .iter()
            .filter(|item| {
                self.active_tag == "all" || item.tags.iter().any(|t| t == &self.active_tag)
            })
            .cloned()
            .collect();
        if self.active_tab.uses_ranking_layout() {
            out.sort_by(|a, b| b.bookmark_count.cmp(&a.bookmark_count));
        }
        out
    }

    pub fn view(&self) -> AnimePicturesViewModel {
        let filtered = if self.feed_state == AnimePicturesFeedState::Empty {
            Vec::new()
        } else {
            self.filtered_items()
        };
        let total_filtered_count = filtered.len();
        let limit = self.page.saturating_mul(self.page_size);
        let items: Vec<AnimePicturesWorkItem> = filtered.into_iter().take(limit).collect();
        let visible_count = items.len();
        let has_more = visible_count < total_filtered_count;

        AnimePicturesViewModel {
            revision: self.revision,
            preset: self.preset.clone(),
            active_tab: self.active_tab,
            active_tag: self.active_tag.clone(),
            layout_mode: self.layout_mode,
            feed_state: self.feed_state,
            page: self.page,
            page_size: self.page_size,
            total_filtered_count,
            visible_count,
            has_more,
            uses_ranking_layout: self.active_tab.uses_ranking_layout(),
            supports_date_picker: self.active_tab.supports_date(),
            items,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_items() -> Vec<AnimePicturesWorkItem> {
        vec![
            AnimePicturesWorkItem {
                id: "ap-834153".into(),
                native_id: "834153".into(),
                tags: vec!["ptilopsis".into(), "arknights".into(), "solo".into()],
                uploader_name: "u1".into(),
                bookmark_count: 412,
                aspect_ratio: 0.75,
                rating: AnimePicturesRating::from_erotics(0),
                md5: "abcdef0123456789abcdef0123456789".into(),
            },
            AnimePicturesWorkItem {
                id: "ap-834154".into(),
                native_id: "834154".into(),
                tags: vec!["hatsune_miku".into(), "twilight".into()],
                uploader_name: "u2".into(),
                bookmark_count: 980,
                aspect_ratio: 0.80,
                rating: AnimePicturesRating::from_erotics(1),
                md5: "".into(),
            },
            AnimePicturesWorkItem {
                id: "ap-834155".into(),
                native_id: "834155".into(),
                tags: vec!["landscape".into()],
                uploader_name: "u3".into(),
                bookmark_count: 645,
                aspect_ratio: 0.72,
                rating: AnimePicturesRating::from_erotics(2),
                md5: "".into(),
            },
            AnimePicturesWorkItem {
                id: "ap-834156".into(),
                native_id: "834156".into(),
                tags: vec!["original".into()],
                uploader_name: "u4".into(),
                bookmark_count: 318,
                aspect_ratio: 0.78,
                rating: AnimePicturesRating::from_erotics(3),
                md5: "".into(),
            },
            AnimePicturesWorkItem {
                id: "ap-834157".into(),
                native_id: "834157".into(),
                tags: vec!["landscape".into(), "autumn".into()],
                uploader_name: "u5".into(),
                bookmark_count: 527,
                aspect_ratio: 0.76,
                rating: AnimePicturesRating::from_erotics(0),
                md5: "".into(),
            },
        ]
    }

    #[test]
    fn preset_and_api_mapping_match_flutter_source_truth() {
        let state = AnimePicturesState {
            items: sample_items(),
            ..AnimePicturesState::default()
        };
        let vm = state.view();
        assert_eq!(vm.preset.canonical_key, "anime_pictures");
        assert_eq!(vm.preset.archetype, "booru");
        assert_eq!(vm.preset.sorts, vec!["date_desc", "date_asc", "score_desc"]);
        assert_eq!(AnimePicturesSort::DateDesc.api_order_by(), "");
        assert_eq!(AnimePicturesSort::DateAsc.api_order_by(), "date_r");
        assert_eq!(AnimePicturesSort::ScoreDesc.api_order_by(), "rating");
        assert!(!vm.supports_date_picker);
        assert_eq!(AnimePicturesRating::from_erotics(0).badge(), "G");
        assert_eq!(AnimePicturesRating::from_erotics(1).badge(), "S");
        assert!(AnimePicturesRating::from_erotics(2).is_r18());
        assert!(AnimePicturesRating::from_erotics(3).is_r18());
        assert_eq!(
            vm.items[0].preview_path().as_deref(),
            Some("/abc/abcdef0123456789abcdef0123456789_cp.avif")
        );
        assert_eq!(
            vm.items[0].sample_path().as_deref(),
            Some("/abc/abcdef0123456789abcdef0123456789_bp.avif")
        );
        assert_eq!(vm.items[0].semantic_title(), "ptilopsis arknights solo");
    }

    #[test]
    fn tab_sort_tag_filter_pagination_and_revision_behave_deterministically() {
        let mut state = AnimePicturesState {
            items: sample_items(),
            ..AnimePicturesState::default()
        };
        assert_eq!(state.view().revision, 0);
        assert_eq!(state.view().visible_count, 4);
        assert!(state.view().has_more);

        assert!(state.apply(AnimePicturesEvent::LoadMore).unwrap());
        assert_eq!(state.view().revision, 1);
        assert_eq!(state.view().visible_count, 5);
        assert!(!state.view().has_more);
        assert!(!state.apply(AnimePicturesEvent::LoadMore).unwrap());

        assert!(
            state
                .apply(AnimePicturesEvent::SelectTab {
                    tab: AnimePicturesHomeTab::Score
                })
                .unwrap()
        );
        let score_vm = state.view();
        assert!(score_vm.uses_ranking_layout);
        assert!(!score_vm.supports_date_picker);
        assert_eq!(score_vm.items[0].id, "ap-834154");
        assert_eq!(score_vm.page, 1);

        assert!(
            state
                .apply(AnimePicturesEvent::SetTagFilter {
                    tag: "landscape".into()
                })
                .unwrap()
        );
        assert_eq!(state.view().total_filtered_count, 2);
        assert!(!state.view().has_more);

        assert!(state.apply(AnimePicturesEvent::ResetFilters).unwrap());
        assert_eq!(state.view().active_tag, "all");
        assert!(!state.apply(AnimePicturesEvent::ResetFilters).unwrap());
    }
}
