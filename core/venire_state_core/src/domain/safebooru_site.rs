//! Pure Rust Crux domain slice for Safebooru (`safebooru`).
//!
//! Grounded 1:1 in Flutter source truth:
//! - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`
//! - `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart`
//! - `nsh/migration/screenshots/group_safebooru_r240g/safebooru_contract.ts`
//!
//! Enforces Safebooru's Gelbooru DAPI search dialect and strictly all-ages
//! (`general`) rating policy. NSH TSX renders strictly from `SafebooruViewModel`.

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

pub const SAFEBOORU_BASE_ORIGIN: &str = "https://safebooru.org";
pub const SAFEBOORU_API_PAGE_SIZE: usize = 40;
pub const SAFEBOORU_DEFAULT_VIEW_PAGE_SIZE: usize = 4;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SafebooruRating {
    #[default]
    General,
}

impl SafebooruRating {
    /// Safebooru is strictly all-ages; any incoming rating normalizes to `General`.
    pub fn normalize(_raw: &str) -> Self {
        Self::General
    }

    pub fn code(self) -> &'static str {
        "G"
    }

    pub fn as_str(self) -> &'static str {
        "general"
    }

    pub fn is_r18(self) -> bool {
        false
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SafebooruSort {
    #[default]
    DateDesc,
    DateAsc,
    ScoreDesc,
    UpdatedDesc,
}

impl SafebooruSort {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::DateDesc => "date_desc",
            Self::DateAsc => "date_asc",
            Self::ScoreDesc => "score_desc",
            Self::UpdatedDesc => "updated_desc",
        }
    }

    /// Maps directly to Gelbooru/Safebooru DAPI `sort:` tag qualifier.
    pub fn dapi_sort_token(self) -> &'static str {
        match self {
            Self::DateDesc => "sort:id:desc",
            Self::DateAsc => "sort:id:asc",
            Self::ScoreDesc => "sort:score:desc",
            Self::UpdatedDesc => "sort:change:desc",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::DateDesc => "Latest",
            Self::DateAsc => "Oldest",
            Self::ScoreDesc => "Score",
            Self::UpdatedDesc => "Updated",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SafebooruTagCategoryFilter {
    #[default]
    All,
    Original,
    Scenery,
    Portrait,
    Concept,
}

impl SafebooruTagCategoryFilter {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::All => "all",
            Self::Original => "original",
            Self::Scenery => "scenery",
            Self::Portrait => "portrait",
            Self::Concept => "concept",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SafebooruFeedState {
    #[default]
    Ready,
    Empty,
    Error,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SafebooruLayoutMode {
    #[default]
    Masonry,
    Grid,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SafebooruSitePreset {
    pub canonical_key: String,
    pub instance_id: String,
    pub provider_id: String,
    pub name: String,
    pub icon_text: String,
    pub subtitle: String,
    pub archetype: String,
    pub top_bar_page_id: String,
    pub default_home_tab_name: String,
    pub accent_color: String,
    pub default_max_rating: String,
    pub api_page_size: usize,
    pub sorts: Vec<String>,
    pub content_types: Vec<String>,
}

impl Default for SafebooruSitePreset {
    fn default() -> Self {
        Self {
            canonical_key: "safebooru".to_string(),
            instance_id: "booru.safebooru".to_string(),
            provider_id: "gelbooru".to_string(),
            name: "Safebooru".to_string(),
            icon_text: "SA".to_string(),
            subtitle: "Safebooru DAPI".to_string(),
            archetype: "booru".to_string(),
            top_bar_page_id: "booruHome".to_string(),
            default_home_tab_name: "SEARCH".to_string(),
            accent_color: "#4F9D69".to_string(),
            default_max_rating: "GENERAL".to_string(),
            api_page_size: SAFEBOORU_API_PAGE_SIZE,
            sorts: vec![
                "date_desc".to_string(),
                "date_asc".to_string(),
                "score_desc".to_string(),
                "updated_desc".to_string(),
            ],
            content_types: vec!["illustration".to_string(), "video".to_string()],
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SafebooruWorkItem {
    pub id: String,
    pub native_id: String,
    pub artist_name: String,
    pub characters: Vec<String>,
    pub copyrights: Vec<String>,
    pub tags: Vec<String>,
    pub score: i32,
    pub updated_at: u64,
    pub rating: SafebooruRating,
    pub aspect_ratio: f32,
}

impl SafebooruWorkItem {
    pub fn post_url(&self) -> String {
        let clean_id = self
            .native_id
            .trim()
            .strip_prefix("sb-")
            .or_else(|| self.native_id.trim().strip_prefix("SB-"))
            .unwrap_or(self.native_id.trim());
        format!("{SAFEBOORU_BASE_ORIGIN}/index.php?page=post&s=view&id={clean_id}")
    }

    pub fn semantic_title(&self) -> String {
        if !self.characters.is_empty() {
            return self.characters.iter().take(2).cloned().collect::<Vec<_>>().join(" ");
        }
        if !self.tags.is_empty() {
            return self.tags.iter().take(3).cloned().collect::<Vec<_>>().join(" ");
        }
        format!("Safebooru #{}", self.native_id)
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum SafebooruEvent {
    SetQuery { query: String },
    SelectSort { sort: SafebooruSort },
    SelectCategory { category: SafebooruTagCategoryFilter },
    ToggleLayoutMode,
    SetFeedState { state: SafebooruFeedState },
    GoToPage { page: usize },
    ResetFilters,
    RetryLoad,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SafebooruViewModel {
    pub revision: u64,
    pub preset: SafebooruSitePreset,
    pub query: String,
    pub effective_dapi_query: String,
    pub sort: SafebooruSort,
    pub category: SafebooruTagCategoryFilter,
    pub rating: SafebooruRating,
    pub layout_mode: SafebooruLayoutMode,
    pub feed_state: SafebooruFeedState,
    pub page: usize,
    pub total_pages: usize,
    pub page_size: usize,
    pub total_filtered_count: usize,
    pub has_prev: bool,
    pub has_next: bool,
    pub items: Vec<SafebooruWorkItem>,
}

#[derive(Debug, Clone)]
pub struct SafebooruState {
    pub revision: u64,
    pub preset: SafebooruSitePreset,
    pub query: String,
    pub sort: SafebooruSort,
    pub category: SafebooruTagCategoryFilter,
    pub layout_mode: SafebooruLayoutMode,
    pub feed_state: SafebooruFeedState,
    pub page: usize,
    pub page_size: usize,
    pub items: Vec<SafebooruWorkItem>,
}

impl Default for SafebooruState {
    fn default() -> Self {
        Self {
            revision: 0,
            preset: SafebooruSitePreset::default(),
            query: String::new(),
            sort: SafebooruSort::DateDesc,
            category: SafebooruTagCategoryFilter::All,
            layout_mode: SafebooruLayoutMode::Masonry,
            feed_state: SafebooruFeedState::Ready,
            page: 1,
            page_size: SAFEBOORU_DEFAULT_VIEW_PAGE_SIZE,
            items: Vec::new(),
        }
    }
}

impl SafebooruState {
    /// Builds the Gelbooru/Safebooru DAPI tag query string with enforced `rating:general`.
    pub fn build_dapi_query(&self) -> String {
        let mut tokens: Vec<String> = self
            .query
            .split_whitespace()
            .filter(|tok| !tok.to_ascii_lowercase().starts_with("rating:"))
            .filter(|tok| !tok.to_ascii_lowercase().starts_with("sort:"))
            .map(str::to_string)
            .collect();
        tokens.push("rating:general".to_string());
        tokens.push(self.sort.dapi_sort_token().to_string());
        tokens.join(" ")
    }

    pub fn apply(&mut self, event: SafebooruEvent) -> Result<bool, StateError> {
        let changed = match event {
            SafebooruEvent::SetQuery { query } => {
                let normalized = query.trim().to_string();
                if self.query == normalized && self.feed_state == SafebooruFeedState::Ready {
                    false
                } else {
                    self.query = normalized;
                    self.page = 1;
                    self.feed_state = SafebooruFeedState::Ready;
                    true
                }
            }
            SafebooruEvent::SelectSort { sort } => {
                if self.sort == sort {
                    false
                } else {
                    self.sort = sort;
                    self.page = 1;
                    true
                }
            }
            SafebooruEvent::SelectCategory { category } => {
                if self.category == category && self.feed_state == SafebooruFeedState::Ready {
                    false
                } else {
                    self.category = category;
                    self.page = 1;
                    self.feed_state = SafebooruFeedState::Ready;
                    true
                }
            }
            SafebooruEvent::ToggleLayoutMode => {
                self.layout_mode = match self.layout_mode {
                    SafebooruLayoutMode::Masonry => SafebooruLayoutMode::Grid,
                    SafebooruLayoutMode::Grid => SafebooruLayoutMode::Masonry,
                };
                true
            }
            SafebooruEvent::SetFeedState { state } => {
                if self.feed_state == state {
                    false
                } else {
                    self.feed_state = state;
                    true
                }
            }
            SafebooruEvent::GoToPage { page } => {
                let total_pages = self.compute_total_pages(self.filtered_items().len());
                let clamped = page.clamp(1, total_pages);
                if self.page == clamped {
                    false
                } else {
                    self.page = clamped;
                    true
                }
            }
            SafebooruEvent::ResetFilters => {
                let dirty = !self.query.is_empty()
                    || self.category != SafebooruTagCategoryFilter::All
                    || self.sort != SafebooruSort::DateDesc
                    || self.page != 1
                    || self.feed_state != SafebooruFeedState::Ready;
                self.query.clear();
                self.category = SafebooruTagCategoryFilter::All;
                self.sort = SafebooruSort::DateDesc;
                self.page = 1;
                self.feed_state = SafebooruFeedState::Ready;
                dirty
            }
            SafebooruEvent::RetryLoad => {
                if self.feed_state == SafebooruFeedState::Ready {
                    false
                } else {
                    self.feed_state = SafebooruFeedState::Ready;
                    true
                }
            }
        };

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        Ok(changed)
    }

    fn compute_total_pages(&self, count: usize) -> usize {
        let size = self.page_size.max(1);
        count.div_ceil(size).max(1)
    }

    fn filtered_items(&self) -> Vec<SafebooruWorkItem> {
        let q = self.query.trim().to_ascii_lowercase();
        let cat = self.category.as_str();
        let mut out: Vec<SafebooruWorkItem> = self
            .items
            .iter()
            .filter(|item| {
                if self.category != SafebooruTagCategoryFilter::All {
                    let matched_cat = item
                        .copyrights
                        .iter()
                        .chain(item.tags.iter())
                        .any(|t| t.to_ascii_lowercase().contains(cat));
                    if !matched_cat {
                        return false;
                    }
                }
                if q.is_empty() {
                    return true;
                }
                item.id.to_ascii_lowercase().contains(&q)
                    || item.artist_name.to_ascii_lowercase().contains(&q)
                    || item.characters.iter().any(|c| c.to_ascii_lowercase().contains(&q))
                    || item.copyrights.iter().any(|c| c.to_ascii_lowercase().contains(&q))
                    || item.tags.iter().any(|t| t.to_ascii_lowercase().contains(&q))
            })
            .cloned()
            .collect();

        match self.sort {
            SafebooruSort::DateDesc => out.sort_by(|a, b| b.native_id.cmp(&a.native_id)),
            SafebooruSort::DateAsc => out.sort_by(|a, b| a.native_id.cmp(&b.native_id)),
            SafebooruSort::ScoreDesc => out.sort_by(|a, b| b.score.cmp(&a.score)),
            SafebooruSort::UpdatedDesc => out.sort_by(|a, b| b.updated_at.cmp(&a.updated_at)),
        }
        out
    }

    pub fn view(&self) -> SafebooruViewModel {
        let filtered = if self.feed_state == SafebooruFeedState::Empty {
            Vec::new()
        } else {
            self.filtered_items()
        };
        let total_filtered_count = filtered.len();
        let safe_size = self.page_size.max(1);
        let total_pages = self.compute_total_pages(total_filtered_count);
        let page = self.page.clamp(1, total_pages);
        let start = (page - 1) * safe_size;
        let items = filtered
            .into_iter()
            .skip(start)
            .take(safe_size)
            .collect::<Vec<_>>();

        SafebooruViewModel {
            revision: self.revision,
            preset: self.preset.clone(),
            query: self.query.clone(),
            effective_dapi_query: self.build_dapi_query(),
            sort: self.sort,
            category: self.category,
            rating: SafebooruRating::General,
            layout_mode: self.layout_mode,
            feed_state: self.feed_state,
            page,
            total_pages,
            page_size: safe_size,
            total_filtered_count,
            has_prev: page > 1,
            has_next: page < total_pages,
            items,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_items() -> Vec<SafebooruWorkItem> {
        vec![
            SafebooruWorkItem {
                id: "sb-101".into(),
                native_id: "101".into(),
                artist_name: "alice".into(),
                characters: vec!["miku".into()],
                copyrights: vec!["original".into()],
                tags: vec!["blue_eyes".into(), "scenery".into()],
                score: 42,
                updated_at: 1000,
                rating: SafebooruRating::normalize("explicit"),
                aspect_ratio: 0.75,
            },
            SafebooruWorkItem {
                id: "sb-102".into(),
                native_id: "102".into(),
                artist_name: "bob".into(),
                characters: vec![],
                copyrights: vec!["concept".into()],
                tags: vec!["sunset".into(), "scenery".into()],
                score: 120,
                updated_at: 2000,
                rating: SafebooruRating::General,
                aspect_ratio: 1.33,
            },
        ]
    }

    #[test]
    fn enforces_general_rating_and_dapi_sort_dialect() {
        let mut state = SafebooruState {
            items: sample_items(),
            ..SafebooruState::default()
        };
        assert_eq!(SafebooruRating::normalize("explicit"), SafebooruRating::General);
        assert!(!SafebooruRating::General.is_r18());
        assert_eq!(
            state.items[0].post_url(),
            "https://safebooru.org/index.php?page=post&s=view&id=101"
        );
        assert_eq!(state.view().effective_dapi_query, "rating:general sort:id:desc");

        assert!(state
            .apply(SafebooruEvent::SetQuery {
                query: "blue_eyes rating:explicit sort:id:asc".into()
            })
            .unwrap());
        assert_eq!(state.view().revision, 1);
        assert_eq!(
            state.view().effective_dapi_query,
            "blue_eyes rating:general sort:id:desc"
        );
        assert_eq!(state.view().total_filtered_count, 0);

        assert!(state.apply(SafebooruEvent::ResetFilters).unwrap());
        assert_eq!(state.view().revision, 2);
        assert_eq!(state.view().total_filtered_count, 2);
    }

    #[test]
    fn sort_category_layout_and_empty_error_states_are_deterministic() {
        let mut state = SafebooruState {
            items: sample_items(),
            ..SafebooruState::default()
        };
        assert!(state
            .apply(SafebooruEvent::SelectSort {
                sort: SafebooruSort::ScoreDesc
            })
            .unwrap());
        assert_eq!(state.view().items[0].id, "sb-102");
        assert!(!state
            .apply(SafebooruEvent::SelectSort {
                sort: SafebooruSort::ScoreDesc
            })
            .unwrap());

        assert!(state
            .apply(SafebooruEvent::SelectCategory {
                category: SafebooruTagCategoryFilter::Original
            })
            .unwrap());
        assert_eq!(state.view().total_filtered_count, 1);
        assert_eq!(state.view().items[0].semantic_title(), "miku");

        assert!(state
            .apply(SafebooruEvent::SetFeedState {
                state: SafebooruFeedState::Empty
            })
            .unwrap());
        assert_eq!(state.view().total_filtered_count, 0);
        assert!(state.apply(SafebooruEvent::RetryLoad).unwrap());
        assert_eq!(state.view().feed_state, SafebooruFeedState::Ready);
    }
}
