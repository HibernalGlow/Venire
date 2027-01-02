//! Workspace lifecycle. The shared engine owns selection, history and retention.
//! No file commands or platform handles are accepted by this Crux slice.
pub mod content;
pub mod gesture;
use crate::domain::artist_workspace::ArtistWorkspaceTab;
mod persistence;
#[cfg(test)]
mod tests;

use crate::{HostOperation, StateError};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use venire_bubbles_core::*;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum BubbleEvent {
    Restore {
        state: Value,
        #[serde(default)]
        retention_config: WorkspaceRetentionConfig,
        #[serde(default)]
        cold_start: bool,
    },
    Configure {
        restore_on_startup: bool,
        single_bubble_window_mode: String,
    },
    OpenTagSearch {
        tag: String,
    },
    OpenArtist {
        artist_id: String,
        artist_name: String,
        #[serde(default)]
        avatar_url: String,
        #[serde(default)]
        force_new: bool,
    },
    OpenSpecialPanel {
        panel_kind: SpecialPanelKind,
        single_instance: bool,
        initial_window_mode: Option<WorkspaceWindowMode>,
    },
    OpenNovel {
        workspace_id: String,
        novel_title: String,
        #[serde(default)]
        cover_url: String,
        #[serde(default)]
        progress: f64,
    },
    OpenNovelSeries {
        series_id: String,
        series_title: String,
        #[serde(default)]
        cover_url: String,
        #[serde(default)]
        chapter_count: i64,
    },
    OpenOrFocus {
        item: Box<WorkspaceBubbleItem>,
    },
    SelectWorkspace {
        workspace_id: String,
    },
    DismissWorkspace {
        workspace_id: String,
    },
    DismissWorkspaces {
        workspace_ids: Vec<String>,
    },
    DismissOtherWorkspaces {
        keep_workspace_id: String,
    },
    DismissWorkspacesBefore {
        workspace_id: String,
    },
    DismissWorkspacesAfter {
        workspace_id: String,
    },
    DismissDormantWorkspaces {
        keep_workspace_id: Option<String>,
    },
    ConsumeWakeupMessage,
    PinWorkspaceAsBubble {
        workspace_id: String,
    },
    SwipeCycleWorkspace {
        step: i32,
    },
    OpenLocalDetail {
        workspace_id: String,
        work_id: String,
    },
    CloseAllLocalDetails {
        workspace_id: String,
    },
    NavigateBackInWorkspace,
    SetBarState {
        state: BubbleBarVisualState,
    },
    SetWindowMode {
        mode: WorkspaceWindowMode,
    },
    ToggleFloatingMode,
    ToggleBarExpanded,
    ToggleOverflow,
    TrimUnderMemoryPressure {
        memory_snapshot: Option<WorkspaceMemorySnapshot>,
    },
    ReportWorkspaceUsage {
        workspace_id: String,
        estimated_bytes: i64,
        item_count: i64,
        is_loading: bool,
    },
    SelectArtistTab {
        workspace_id: String,
        tab: ArtistWorkspaceTab,
    },
    ContentPage {
        workspace_id: String,
        next: Option<u32>,
    },
    Clear,
}

/// Compact chip projection, excluding persisted metadata and detail history.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BubbleSummary {
    pub workspace_id: String,
    pub display_title: String,
    pub kind: WorkspaceBubbleKind,
    pub artist_id: String,
    pub avatar_url: Option<String>,
    pub special_panel_kind: Option<SpecialPanelKind>,
    pub custom_kind: Option<String>,
    pub progress: f64,
    pub item_count: i64,
    pub chapter_count: i64,
    pub dormant: bool,
    pub background_loading: bool,
    pub ordinal: Option<usize>,
    pub mounted: bool,
    pub route: Option<String>,
    pub search_query: Option<String>,
    pub content_id: Option<u64>,
    pub tab: ArtistWorkspaceTab,
    pub offset: u32,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BubbleView {
    pub workspaces: Vec<BubbleSummary>,
    pub mounted_ids: Vec<String>,
    pub selected_workspace_id: Option<String>,
    pub focus_stack: Vec<String>,
    pub window_mode: WorkspaceWindowMode,
    pub bar_state: BubbleBarVisualState,
    pub overflow_open: bool,
    pub detail_id: Option<String>,
    pub detail_page: usize,
    /// Visible portion of the active workspace's history, oldest first.
    #[serde(default)]
    pub detail_tab_ids: Vec<String>,
    pub last_wakeup_message: Option<String>,
    pub live_workspace_count: usize,
    pub estimated_retained_cache_bytes: i64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct BubbleState {
    engine: BubbleEngine,
    persist: bool,
    visited: HashSet<String>,
    extensions: persistence::Extensions,
    positions: HashMap<String, content::Position>,
}

impl Default for BubbleState {
    fn default() -> Self {
        Self {
            persist: true,
            engine: BubbleEngine::new(vec![], None, Default::default()),
            visited: HashSet::new(),
            extensions: Default::default(),
            positions: Default::default(),
        }
    }
}

fn invalid(reason: &str) -> StateError {
    StateError::InvalidBubble(reason.into())
}

impl BubbleState {
    // A site with its own page routes shares the shell engine without writing
    // those routes to a Pixiv account's saved workspace.
    pub(super) fn for_pages() -> Self {
        Self {
            persist: false,
            ..Self::default()
        }
    }

    pub(super) fn engine(&self) -> &BubbleEngine {
        &self.engine
    }

    pub(super) fn page_meta(&mut self, id: &str, title: Option<String>, cover: Option<String>) {
        self.engine
            .update_workspace_meta(id, title, cover, None, None, None);
    }

    pub fn validate(&self, event: &BubbleEvent) -> Result<(), StateError> {
        use BubbleEvent::*;
        let key = match event {
            Restore { state, .. } => {
                persistence::decode(state)?;
                return Ok(());
            }
            OpenTagSearch { tag } => tag.trim().trim_start_matches('#'),
            OpenArtist { artist_id, .. } => artist_id,
            OpenNovel {
                workspace_id,
                progress,
                ..
            } => {
                if !progress.is_finite() {
                    return Err(StateError::NonFiniteProgress);
                }
                workspace_id
            }
            OpenNovelSeries { series_id, .. } => series_id,
            OpenOrFocus { item } => &item.workspace_id,
            OpenLocalDetail {
                workspace_id,
                work_id,
            } => {
                if !self.engine.is_workspace_focused()
                    || self.engine.effective_selected_id() != Some(workspace_id)
                {
                    return Err(invalid("inactive detail owner"));
                }
                work_id
            }
            SelectArtistTab { workspace_id, tab } => {
                if *tab == ArtistWorkspaceTab::Bookmarks
                    || !self.engine.is_workspace_focused()
                    || !self.engine.active_workspace().is_some_and(|w| {
                        w.workspace_id == *workspace_id && w.kind == WorkspaceBubbleKind::Artist
                    })
                {
                    return Err(invalid("invalid artist tab owner"));
                }
                workspace_id
            }
            ContentPage { workspace_id, next } => {
                let offset = self
                    .positions
                    .get(workspace_id)
                    .and_then(|p| p.history.last())
                    .copied()
                    .unwrap_or(0);
                if !self.engine.is_workspace_focused()
                    || self.engine.effective_selected_id() != Some(workspace_id)
                    || next.map_or(offset == 0, |n| n <= offset)
                {
                    return Err(invalid("invalid page cursor"));
                }
                workspace_id
            }
            DismissWorkspaces { workspace_ids } => {
                if workspace_ids.iter().any(|id| id.trim().is_empty()) {
                    return Err(invalid("empty identifier"));
                }
                return Ok(());
            }
            DismissOtherWorkspaces { keep_workspace_id } => {
                if !self
                    .engine
                    .workspaces()
                    .iter()
                    .any(|w| w.workspace_id == *keep_workspace_id)
                {
                    return Err(invalid("unknown workspace"));
                }
                keep_workspace_id
            }
            SelectWorkspace { workspace_id }
            | DismissWorkspace { workspace_id }
            | DismissWorkspacesBefore { workspace_id }
            | DismissWorkspacesAfter { workspace_id }
            | PinWorkspaceAsBubble { workspace_id }
            | ReportWorkspaceUsage { workspace_id, .. }
            | CloseAllLocalDetails { workspace_id } => {
                if !self
                    .engine
                    .workspaces()
                    .iter()
                    .any(|w| w.workspace_id == *workspace_id)
                {
                    return Err(invalid("unknown workspace"));
                }
                workspace_id
            }
            SetWindowMode { mode }
                if *mode != WorkspaceWindowMode::Collapsed
                    && self.engine.workspaces().is_empty() =>
            {
                return Err(invalid("empty workspace"));
            }
            SwipeCycleWorkspace { step: 0 } => return Err(invalid("zero step")),
            _ => return Ok(()),
        };
        if key.trim().is_empty() {
            return Err(invalid("empty identifier"));
        }
        Ok(())
    }

    pub(crate) fn apply(
        &mut self,
        event: BubbleEvent,
    ) -> Result<Option<Option<HostOperation>>, StateError> {
        use BubbleEvent::*;
        self.validate(&event)?;
        // A viewport change has no storage effect and never clones the engine.
        match &event {
            SelectArtistTab { workspace_id, tab } => {
                if self
                    .positions
                    .get(workspace_id)
                    .map(|v| v.tab)
                    .unwrap_or_default()
                    == *tab
                {
                    return Ok(None);
                }
                self.positions.insert(
                    workspace_id.clone(),
                    content::Position {
                        tab: *tab,
                        history: vec![],
                    },
                );
                return Ok(Some(None));
            }
            ContentPage { workspace_id, next } => {
                let history = &mut self
                    .positions
                    .entry(workspace_id.clone())
                    .or_default()
                    .history;
                if let Some(cursor) = next {
                    history.push(*cursor);
                } else {
                    history.pop();
                }
                return Ok(Some(None));
            }
            _ => {}
        }
        let before = self.engine.clone();
        let persisted_before = self.persist;
        let restore_previous = matches!(event, Restore { .. }).then(|| {
            (
                self.extensions.clone(),
                self.positions.clone(),
                self.visited.clone(),
            )
        });
        let e = &mut self.engine;
        let restore = matches!(event, Restore { .. });
        let clear = matches!(event, Clear);
        match event {
            Restore {
                state,
                retention_config,
                cold_start,
            } => {
                let (saved, extras) = persistence::decode(&state)?;
                self.extensions = extras;
                self.visited.clear();
                self.positions.clear();
                *e = BubbleEngine::new(vec![], None, retention_config);
                e.restore_from_persisted(saved, None);
                if cold_start {
                    e.collapse_to_feed();
                    e.set_bar_state(BubbleBarVisualState::Collapsed);
                }
            }
            Configure {
                restore_on_startup,
                single_bubble_window_mode,
            } => {
                self.persist = restore_on_startup;
                e.set_single_bubble_window_mode(
                    if single_bubble_window_mode
                        .trim()
                        .eq_ignore_ascii_case("floating")
                    {
                        WorkspaceWindowMode::Floating
                    } else {
                        WorkspaceWindowMode::Fullscreen
                    },
                );
            }
            OpenTagSearch { tag } => {
                let query = tag.trim().trim_start_matches('#').trim();
                let id = format!("search_tag:pixiv:0:{query}");
                if !e.select_workspace(&id, true, true, None) {
                    let item = WorkspaceBubbleItem {
                        workspace_id: id,
                        display_title: query.into(),
                        kind: WorkspaceBubbleKind::Custom,
                        custom_kind: Some("search_query".into()),
                        artist_id: String::new(),
                        avatar_url: None,
                        item_count: 0,
                        progress: 0.,
                        chapter_count: 0,
                        special_panel_kind: None,
                        last_used_at: 0,
                        dormant: false,
                        background_loading: false,
                        pinned_as_bubble: true,
                        preferred_window_mode: WorkspaceWindowMode::Fullscreen,
                        local_detail_stack: vec![],
                        metadata: [
                            ("query".into(), query.into()),
                            ("sourceId".into(), "pixiv".into()),
                            ("mode".into(), "0".into()),
                        ]
                        .into(),
                    };
                    e.open_or_focus(item, true, None);
                }
            }
            OpenArtist {
                artist_id,
                artist_name,
                avatar_url,
                force_new,
            } => {
                e.open_artist(
                    artist_id,
                    artist_name,
                    avatar_url,
                    force_new,
                    true,
                    None,
                    None,
                );
            }
            OpenSpecialPanel {
                panel_kind,
                single_instance,
                initial_window_mode,
            } => {
                e.open_special_panel(panel_kind, single_instance, true, initial_window_mode, None);
            }
            OpenNovel {
                workspace_id,
                novel_title,
                cover_url,
                progress,
            } => {
                e.open_novel(
                    workspace_id,
                    novel_title,
                    cover_url,
                    progress.clamp(0., 1.),
                    true,
                    None,
                    true,
                    None,
                );
            }
            OpenNovelSeries {
                series_id,
                series_title,
                cover_url,
                chapter_count,
            } => {
                e.open_novel_series(
                    series_id,
                    series_title,
                    cover_url,
                    chapter_count,
                    true,
                    WorkspaceWindowMode::Fullscreen,
                    None,
                );
            }
            OpenOrFocus { item } => {
                e.open_or_focus(*item, true, None);
            }
            SelectWorkspace { workspace_id } => {
                e.select_workspace(&workspace_id, true, true, None);
            }
            DismissWorkspace { workspace_id } => {
                e.dismiss_workspace(&workspace_id, None);
                if e.workspaces().is_empty() {
                    e.set_bar_state(BubbleBarVisualState::Collapsed);
                }
            }
            DismissWorkspaces { workspace_ids } => {
                e.dismiss_workspaces(&workspace_ids, None);
                if e.workspaces().is_empty() {
                    e.set_bar_state(BubbleBarVisualState::Collapsed);
                }
            }
            DismissOtherWorkspaces { keep_workspace_id } => {
                e.dismiss_other_workspaces(&keep_workspace_id, None);
            }
            DismissWorkspacesBefore { workspace_id } => {
                e.dismiss_workspaces_before(&workspace_id, None);
            }
            DismissWorkspacesAfter { workspace_id } => {
                e.dismiss_workspaces_after(&workspace_id, None);
            }
            DismissDormantWorkspaces { keep_workspace_id } => {
                e.dismiss_dormant_workspaces(keep_workspace_id.as_deref(), None);
            }
            ConsumeWakeupMessage => {
                e.consume_wakeup_message();
            }
            PinWorkspaceAsBubble { workspace_id } => e.pin_workspace_as_bubble(&workspace_id, None),
            SwipeCycleWorkspace { step } => {
                e.swipe_cycle_workspace(step, None);
            }
            OpenLocalDetail {
                workspace_id,
                work_id,
            } => {
                e.open_local_detail(&workspace_id, work_id, None);
            }
            CloseAllLocalDetails { workspace_id } => {
                e.close_all_local_details(&workspace_id);
            }
            NavigateBackInWorkspace => {
                if e.overflow_open() {
                    e.toggle_overflow();
                } else if e.bar_state() == BubbleBarVisualState::Expanded {
                    e.set_bar_state(BubbleBarVisualState::Collapsed)
                } else {
                    e.navigate_back_in_workspace(None);
                }
            }
            SetBarState { state } => e.set_bar_state(state),
            SetWindowMode { mode } => e.set_window_mode(mode, None),
            ToggleFloatingMode => e.toggle_floating_mode(None),
            ToggleBarExpanded => e.toggle_bar_expanded(),
            ToggleOverflow => e.toggle_overflow(),
            TrimUnderMemoryPressure { memory_snapshot } => {
                e.trim_under_memory_pressure(memory_snapshot);
            }
            ReportWorkspaceUsage {
                workspace_id,
                estimated_bytes,
                item_count,
                is_loading,
            } => {
                if !is_loading
                    && e.workspaces()
                        .iter()
                        .any(|w| w.workspace_id == workspace_id && !w.dormant)
                {
                    e.update_workspace_meta(
                        &workspace_id,
                        None,
                        None,
                        None,
                        Some(item_count),
                        None,
                    );
                }
                e.report_workspace_usage(
                    &workspace_id,
                    estimated_bytes,
                    item_count,
                    is_loading,
                    None,
                );
            }
            SelectArtistTab { .. } | ContentPage { .. } => unreachable!(),
            Clear => {
                self.extensions = Default::default();
                e.restore_from_persisted(None, None);
            }
        }
        self.extensions.retain(e.workspaces());
        self.visited.retain(|id| {
            e.workspaces().iter().any(|w| {
                w.workspace_id == *id
                    && (!w.dormant
                        || w.custom_kind.as_deref() == Some("search_query")
                        || matches!(
                            w.special_panel_kind,
                            Some(
                                SpecialPanelKind::Search
                                    | SpecialPanelKind::LocalRanking
                                    | SpecialPanelKind::QuickReview
                            )
                        ))
            })
        });
        if e.is_workspace_focused()
            && let Some(id) = e.effective_selected_id()
        {
            self.visited.insert(id.to_owned());
        }
        self.positions.retain(|id, _| self.visited.contains(id));
        if self.engine == before
            && persisted_before == self.persist
            && !clear
            && restore_previous.as_ref().is_none_or(|(x, p, v)| {
                x == &self.extensions && p == &self.positions && v == &self.visited
            })
        {
            return Ok(None);
        }
        let effect = if !self.persist {
            None
        } else if clear {
            Some(HostOperation::PersistBubbles { state: None })
        } else if !restore {
            let current = self.engine.to_persisted_state();
            (!persisted_before || before.to_persisted_state() != current).then(|| {
                HostOperation::PersistBubbles {
                    state: Some(self.extensions.encode(current)),
                }
            })
        } else {
            None
        };
        Ok(Some(effect))
    }

    pub fn view(&self) -> BubbleView {
        let s = &self.engine;
        let mut counts = HashMap::new();
        let mut ordinals = HashMap::new();
        let group = |w: &WorkspaceBubbleItem| match w.kind {
            WorkspaceBubbleKind::Artist if !w.artist_id.is_empty() => {
                Some(format!("artist:{}", w.artist_id))
            }
            WorkspaceBubbleKind::SpecialPanel => w.special_panel_kind.map(|k| format!("{k:?}")),
            WorkspaceBubbleKind::Custom => w.custom_kind.as_ref().map(|k| format!("custom:{k}")),
            WorkspaceBubbleKind::Artist => None,
            kind => Some(format!("{kind:?}")),
        };
        for item in s.workspaces().iter() {
            if let Some(key) = group(item) {
                let count = counts.entry(key).or_insert(0usize);
                *count += 1;
                ordinals.insert(item.workspace_id.clone(), *count);
            }
        }
        // A popped-out illustration is the root of its own workspace.
        // Nested links pop normally; back at the root collapses the bubble.
        let active = self.engine.active_workspace();
        let root = active.filter(|w| {
            w.custom_kind.as_deref() == Some("imageDetail") && w.local_detail_stack.is_empty()
        });
        let detail_id = active
            .and_then(|w| w.local_detail_stack.last().cloned())
            .or_else(|| root?.metadata.get("artworkId").cloned());
        let detail_page = root
            .and_then(|w| w.metadata.get("page")?.parse().ok())
            .unwrap_or(0);
        let workspaces = s
            .workspaces()
            .iter()
            .map(|w| {
                let ordinal = group(w)
                    .filter(|k| counts[k] > 1)
                    .map(|_| ordinals[&w.workspace_id]);
                let search_query = w
                    .metadata
                    .get("query")
                    .filter(|_| w.custom_kind.as_deref() == Some("search_query"))
                    .cloned();
                let route = w.special_panel_kind.map(|kind| {
                    match kind {
                        SpecialPanelKind::Search => "search",
                        SpecialPanelKind::Settings => "settings",
                        SpecialPanelKind::QuickReview => "quickReview",
                        SpecialPanelKind::LocalRanking => "ranking",
                        SpecialPanelKind::RecommendedArtists => "recommendedArtists",
                    }
                    .to_owned()
                });
                let content_id = match w.kind {
                    WorkspaceBubbleKind::Artist => w.artist_id.parse().ok(),
                    WorkspaceBubbleKind::Novel => {
                        w.workspace_id.trim_start_matches("novel:").parse().ok()
                    }
                    WorkspaceBubbleKind::NovelSeries | WorkspaceBubbleKind::Manga => {
                        w.workspace_id.trim_start_matches("series:").parse().ok()
                    }
                    _ => None,
                };
                let position = self.positions.get(&w.workspace_id);
                BubbleSummary {
                    offset: position
                        .and_then(|p| p.history.last())
                        .copied()
                        .unwrap_or(0),
                    tab: position.map(|p| p.tab).unwrap_or_default(),
                    content_id,
                    mounted: self.visited.contains(&w.workspace_id),
                    ordinal,
                    route: route.or_else(|| search_query.as_ref().map(|_| "search".into())),
                    search_query,
                    workspace_id: w.workspace_id.clone(),
                    display_title: w.display_title.clone(),
                    kind: w.kind,
                    artist_id: w.artist_id.clone(),
                    avatar_url: w.avatar_url.clone(),
                    special_panel_kind: w.special_panel_kind,
                    custom_kind: w.custom_kind.clone(),
                    progress: w.progress,
                    item_count: w.item_count,
                    chapter_count: w.chapter_count,
                    dormant: w.dormant,
                    background_loading: w.background_loading,
                }
            })
            .collect();
        BubbleView {
            mounted_ids: self
                .engine
                .workspaces()
                .iter()
                .filter(|w| self.visited.contains(&w.workspace_id))
                .map(|w| w.workspace_id.clone())
                .collect(),
            workspaces,
            selected_workspace_id: s.effective_selected_id().map(str::to_owned),
            focus_stack: s.focus_stack().to_vec(),
            window_mode: s.window_mode(),
            bar_state: s.bar_state(),
            overflow_open: s.overflow_open(),
            detail_id,
            detail_page,
            detail_tab_ids: active
                .map(|w| {
                    let ids = &w.local_detail_stack;
                    ids[ids.len().saturating_sub(12)..].to_vec()
                })
                .unwrap_or_default(),
            last_wakeup_message: s.last_wakeup_message().map(str::to_owned),
            live_workspace_count: s.live_workspace_count(),
            estimated_retained_cache_bytes: s.estimated_retained_cache_bytes(),
        }
    }
}
