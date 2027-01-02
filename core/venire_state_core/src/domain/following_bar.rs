//! Crux domain slice for Ptilo Following page header, media lenses, filter
//! toolbar, and artist rail state (NSH-79).
//!
//! Keeps business state, filter normalization, no-op deduplication, and
//! monotonic revision snapshots in pure framework-agnostic Rust so NSH TSX
//! only renders the projected view model.

use crate::{Revisioned, VenireEffect};
use crux_core::{render::render, App, Command, Core};
use serde::{Deserialize, Serialize};

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum FollowingMediaLens {
    #[default]
    All,
    Illust,
    Novel,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum FollowingRestrict {
    #[default]
    All,
    Public,
    Private,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum FollowingSortOrder {
    #[default]
    Newest,
    Popular,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum FollowingQuickBarMode {
    #[default]
    GroupAndArtists,
    ArtistsOnly,
    RestrictTabs,
    QuickToggles,
    None,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum FollowingBarEvent {
    Reset {
        restrict: FollowingRestrict,
        media_lens: FollowingMediaLens,
        quick_bar_mode: FollowingQuickBarMode,
        group_by_artist: bool,
        hide_bookmarked: bool,
        hide_ai: bool,
        selected_artist_id: Option<String>,
        show_recommended: bool,
    },
    SelectMediaLens {
        lens: FollowingMediaLens,
        available_artist_ids: Vec<String>,
    },
    SelectRestrict {
        restrict: FollowingRestrict,
    },
    ToggleSortOrder,
    SetSortOrder {
        sort_order: FollowingSortOrder,
    },
    SelectArtist {
        artist_id: Option<String>,
    },
    PruneSelectedArtist {
        available_artist_ids: Vec<String>,
    },
    ToggleGroupByArtist,
    SetGroupByArtist {
        value: bool,
    },
    ToggleHideBookmarked,
    SetHideBookmarked {
        value: bool,
    },
    ToggleHideAi,
    SetHideAi {
        value: bool,
    },
    SelectQuickBarMode {
        mode: FollowingQuickBarMode,
    },
    SetFilterSheetOpen {
        open: bool,
    },
    ToggleFilterSheet,
    SetQuickBarSheetOpen {
        open: bool,
    },
    ToggleQuickBarSheet,
    ToggleShowRecommended,
    ToggleReordering,
    ResetAllFilters,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FollowingBarView {
    pub media_lens: FollowingMediaLens,
    pub restrict: FollowingRestrict,
    pub sort_order: FollowingSortOrder,
    pub selected_artist_id: Option<String>,
    pub group_by_artist: bool,
    pub hide_bookmarked: bool,
    pub hide_ai: bool,
    pub quick_bar_mode: FollowingQuickBarMode,
    pub filter_sheet_open: bool,
    pub quick_bar_sheet_open: bool,
    pub show_recommended: bool,
    pub is_reordering: bool,
    pub has_active_filters: bool,
    pub active_filter_count: u8,
    pub show_group_toggle: bool,
    pub show_quick_toggles_desktop: bool,
    pub show_restrict_tabs: bool,
}

impl Default for FollowingBarView {
    fn default() -> Self {
        Self {
            media_lens: FollowingMediaLens::All,
            restrict: FollowingRestrict::All,
            sort_order: FollowingSortOrder::Newest,
            selected_artist_id: None,
            group_by_artist: false,
            hide_bookmarked: false,
            hide_ai: false,
            quick_bar_mode: FollowingQuickBarMode::GroupAndArtists,
            filter_sheet_open: false,
            quick_bar_sheet_open: false,
            show_recommended: true,
            is_reordering: false,
            has_active_filters: false,
            active_filter_count: 0,
            show_group_toggle: true,
            show_quick_toggles_desktop: true,
            show_restrict_tabs: false,
        }
    }
}

#[derive(Debug, Clone)]
pub struct FollowingBarModel {
    view: FollowingBarView,
    revision: u64,
}

impl Default for FollowingBarModel {
    fn default() -> Self {
        Self {
            view: FollowingBarView::default(),
            revision: 0,
        }
    }
}

fn normalize_artist_id(raw: Option<String>) -> Option<String> {
    raw.map(|s| s.trim().to_string()).filter(|s| !s.is_empty())
}

fn recompute_derived(view: &mut FollowingBarView) {
    let mut count: u8 = 0;
    if view.restrict != FollowingRestrict::All {
        count = count.saturating_add(1);
    }
    if view.media_lens != FollowingMediaLens::All {
        count = count.saturating_add(1);
    }
    if view.sort_order != FollowingSortOrder::Newest {
        count = count.saturating_add(1);
    }
    if view.selected_artist_id.is_some() {
        count = count.saturating_add(1);
    }
    if view.group_by_artist {
        count = count.saturating_add(1);
    }
    if view.hide_bookmarked {
        count = count.saturating_add(1);
    }
    if view.hide_ai {
        count = count.saturating_add(1);
    }
    view.active_filter_count = count;
    view.has_active_filters = count > 0;
    view.show_group_toggle = matches!(
        view.quick_bar_mode,
        FollowingQuickBarMode::GroupAndArtists | FollowingQuickBarMode::QuickToggles
    );
    view.show_quick_toggles_desktop = matches!(
        view.quick_bar_mode,
        FollowingQuickBarMode::GroupAndArtists | FollowingQuickBarMode::QuickToggles
    );
    view.show_restrict_tabs = view.quick_bar_mode == FollowingQuickBarMode::RestrictTabs;
}

#[derive(Default)]
pub struct FollowingBar;

impl App for FollowingBar {
    type Model = FollowingBarModel;
    type ViewModel = Revisioned<FollowingBarView>;
    type Event = FollowingBarEvent;
    type Effect = VenireEffect;

    fn update(
        &self,
        event: Self::Event,
        model: &mut Self::Model,
    ) -> Command<Self::Effect, Self::Event> {
        let mut next = model.view.clone();
        match event {
            FollowingBarEvent::Reset {
                restrict,
                media_lens,
                quick_bar_mode,
                group_by_artist,
                hide_bookmarked,
                hide_ai,
                selected_artist_id,
                show_recommended,
            } => {
                next.restrict = restrict;
                next.media_lens = media_lens;
                next.quick_bar_mode = quick_bar_mode;
                next.group_by_artist = group_by_artist;
                next.hide_bookmarked = hide_bookmarked;
                next.hide_ai = hide_ai;
                next.selected_artist_id = normalize_artist_id(selected_artist_id);
                next.show_recommended = show_recommended;
            }
            FollowingBarEvent::SelectMediaLens {
                lens,
                available_artist_ids,
            } => {
                next.media_lens = lens;
                if let Some(current) = next.selected_artist_id.as_deref() {
                    if !available_artist_ids.is_empty()
                        && !available_artist_ids.iter().any(|id| id == current)
                    {
                        next.selected_artist_id = None;
                    }
                }
            }
            FollowingBarEvent::SelectRestrict { restrict } => {
                next.restrict = restrict;
            }
            FollowingBarEvent::ToggleSortOrder => {
                next.sort_order = match next.sort_order {
                    FollowingSortOrder::Newest => FollowingSortOrder::Popular,
                    FollowingSortOrder::Popular => FollowingSortOrder::Newest,
                };
            }
            FollowingBarEvent::SetSortOrder { sort_order } => {
                next.sort_order = sort_order;
            }
            FollowingBarEvent::SelectArtist { artist_id } => {
                next.selected_artist_id = normalize_artist_id(artist_id);
            }
            FollowingBarEvent::PruneSelectedArtist {
                available_artist_ids,
            } => {
                if let Some(current) = next.selected_artist_id.as_deref() {
                    if !available_artist_ids.iter().any(|id| id == current) {
                        next.selected_artist_id = None;
                    }
                }
            }
            FollowingBarEvent::ToggleGroupByArtist => {
                next.group_by_artist = !next.group_by_artist;
            }
            FollowingBarEvent::SetGroupByArtist { value } => {
                next.group_by_artist = value;
            }
            FollowingBarEvent::ToggleHideBookmarked => {
                next.hide_bookmarked = !next.hide_bookmarked;
            }
            FollowingBarEvent::SetHideBookmarked { value } => {
                next.hide_bookmarked = value;
            }
            FollowingBarEvent::ToggleHideAi => {
                next.hide_ai = !next.hide_ai;
            }
            FollowingBarEvent::SetHideAi { value } => {
                next.hide_ai = value;
            }
            FollowingBarEvent::SelectQuickBarMode { mode } => {
                next.quick_bar_mode = mode;
            }
            FollowingBarEvent::SetFilterSheetOpen { open } => {
                next.filter_sheet_open = open;
            }
            FollowingBarEvent::ToggleFilterSheet => {
                next.filter_sheet_open = !next.filter_sheet_open;
            }
            FollowingBarEvent::SetQuickBarSheetOpen { open } => {
                next.quick_bar_sheet_open = open;
            }
            FollowingBarEvent::ToggleQuickBarSheet => {
                next.quick_bar_sheet_open = !next.quick_bar_sheet_open;
            }
            FollowingBarEvent::ToggleShowRecommended => {
                next.show_recommended = !next.show_recommended;
            }
            FollowingBarEvent::ToggleReordering => {
                next.is_reordering = !next.is_reordering;
            }
            FollowingBarEvent::ResetAllFilters => {
                next.restrict = FollowingRestrict::All;
                next.media_lens = FollowingMediaLens::All;
                next.sort_order = FollowingSortOrder::Newest;
                next.selected_artist_id = None;
                next.group_by_artist = false;
                next.hide_bookmarked = false;
                next.hide_ai = false;
            }
        }
        recompute_derived(&mut next);
        if next == model.view {
            return Command::done();
        }
        model.view = next;
        model.revision = model.revision.saturating_add(1);
        render()
    }

    fn view(&self, model: &Self::Model) -> Self::ViewModel {
        Revisioned::new(model.revision, model.view.clone())
    }
}

pub struct FollowingBarRuntime(Core<FollowingBar>);

impl Default for FollowingBarRuntime {
    fn default() -> Self {
        Self(Core::new())
    }
}

impl FollowingBarRuntime {
    pub fn dispatch(&mut self, event: FollowingBarEvent) -> Option<Revisioned<FollowingBarView>> {
        let is_reset = matches!(event, FollowingBarEvent::Reset { .. });
        let effects = self.0.process_event(event);
        (is_reset || !effects.is_empty()).then(|| self.0.view())
    }

    pub fn view(&self) -> Revisioned<FollowingBarView> {
        self.0.view()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn revision_increments_only_on_actual_state_changes() {
        let mut rt = FollowingBarRuntime::default();
        assert_eq!(rt.view().revision, 0);

        assert!(rt
            .dispatch(FollowingBarEvent::SelectRestrict {
                restrict: FollowingRestrict::All,
            })
            .is_none());
        assert_eq!(rt.view().revision, 0);

        let v1 = rt
            .dispatch(FollowingBarEvent::ToggleHideAi)
            .expect("should emit snapshot");
        assert_eq!(v1.revision, 1);
        assert!(v1.data.hide_ai);
        assert!(v1.data.has_active_filters);
        assert_eq!(v1.data.active_filter_count, 1);

        assert!(rt
            .dispatch(FollowingBarEvent::SetHideAi { value: true })
            .is_none());
        assert_eq!(rt.view().revision, 1);
    }

    #[test]
    fn switching_media_lens_prunes_unavailable_selected_artist() {
        let mut rt = FollowingBarRuntime::default();
        let _ = rt.dispatch(FollowingBarEvent::SelectArtist {
            artist_id: Some(" 1001 ".to_string()),
        });
        assert_eq!(
            rt.view().data.selected_artist_id.as_deref(),
            Some("1001")
        );

        let after_lens = rt
            .dispatch(FollowingBarEvent::SelectMediaLens {
                lens: FollowingMediaLens::Novel,
                available_artist_ids: vec!["2002".to_string()],
            })
            .expect("lens change emits");
        assert_eq!(after_lens.data.media_lens, FollowingMediaLens::Novel);
        assert_eq!(after_lens.data.selected_artist_id, None);
        assert_eq!(after_lens.data.active_filter_count, 1);
    }

    #[test]
    fn quick_bar_mode_updates_visibility_flags_and_reset_clears_filters() {
        let mut rt = FollowingBarRuntime::default();
        let _ = rt.dispatch(FollowingBarEvent::SelectRestrict {
            restrict: FollowingRestrict::Private,
        });
        let _ = rt.dispatch(FollowingBarEvent::ToggleGroupByArtist);
        let _ = rt.dispatch(FollowingBarEvent::ToggleHideBookmarked);
        let _ = rt.dispatch(FollowingBarEvent::ToggleSortOrder);
        let mode_view = rt
            .dispatch(FollowingBarEvent::SelectQuickBarMode {
                mode: FollowingQuickBarMode::RestrictTabs,
            })
            .expect("mode switch emits");
        assert!(mode_view.data.show_restrict_tabs);
        assert!(!mode_view.data.show_group_toggle);
        assert_eq!(mode_view.data.active_filter_count, 4);

        let reset = rt
            .dispatch(FollowingBarEvent::ResetAllFilters)
            .expect("reset emits");
        assert!(!reset.data.has_active_filters);
        assert_eq!(reset.data.active_filter_count, 0);
        assert_eq!(
            reset.data.quick_bar_mode,
            FollowingQuickBarMode::RestrictTabs
        );
    }
}
