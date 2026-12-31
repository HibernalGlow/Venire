//! Workspace lifecycle. The shared engine owns selection, history and retention.
//! No file commands or platform handles are accepted by this Crux slice.
pub mod gesture;
mod persistence;
#[cfg(test)]
mod tests;

use crate::{HostOperation, StateError};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use venire_bubbles_core::*;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum BubbleEvent {
    Restore {
        state: Value,
        #[serde(default)]
        retention_config: WorkspaceRetentionConfig,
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
    Clear,
}

/// Compact chip projection, excluding persisted metadata and detail history.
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
    pub content_id: Option<u64>,
}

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
    pub live_workspace_count: usize,
    pub estimated_retained_cache_bytes: i64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct BubbleState {
    engine: BubbleEngine,
    visited: HashSet<String>,
    extensions: persistence::Extensions,
}

impl Default for BubbleState {
    fn default() -> Self {
        Self {
            engine: BubbleEngine::new(vec![], None, Default::default()),
            visited: HashSet::new(),
            extensions: Default::default(),
        }
    }
}

fn invalid(reason: &str) -> StateError {
    StateError::InvalidBubble(reason.into())
}

impl BubbleState {
    pub fn validate(&self, event: &BubbleEvent) -> Result<(), StateError> {
        use BubbleEvent::*;
        let key = match event {
            Restore { state, .. } => {
                persistence::decode(state)?;
                return Ok(());
            }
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
            SelectWorkspace { workspace_id }
            | DismissWorkspace { workspace_id }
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
        let before = self.clone();
        let e = &mut self.engine;
        let restore = matches!(event, Restore { .. });
        let clear = matches!(event, Clear);
        match event {
            Restore {
                state,
                retention_config,
            } => {
                let (saved, extras) = persistence::decode(&state)?;
                self.extensions = extras;
                self.visited.clear();
                *e = BubbleEngine::new(vec![], None, retention_config);
                e.restore_from_persisted(saved, None);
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
                let s = e.snapshot();
                if s.overflow_open {
                    e.toggle_overflow();
                } else if s.bar_state == BubbleBarVisualState::Expanded {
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
                e.report_workspace_usage(
                    &workspace_id,
                    estimated_bytes,
                    item_count,
                    is_loading,
                    None,
                );
            }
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
        if *self == before && !clear {
            return Ok(None);
        }
        let effect = if clear {
            Some(HostOperation::PersistBubbles { state: None })
        } else if !restore && before.engine.to_persisted_state() != self.engine.to_persisted_state()
        {
            Some(HostOperation::PersistBubbles {
                state: Some(self.extensions.encode(self.engine.to_persisted_state())),
            })
        } else {
            None
        };
        Ok(Some(effect))
    }

    pub fn view(&self) -> BubbleView {
        let s = self.engine.snapshot();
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
        for item in s.workspaces.iter() {
            if let Some(key) = group(item) {
                let count = counts.entry(key).or_insert(0usize);
                *count += 1;
                ordinals.insert(item.workspace_id.clone(), *count);
            }
        }
        let detail_id = self
            .engine
            .active_workspace()
            .and_then(|w| w.local_detail_stack.last().cloned());
        let workspaces = s
            .workspaces
            .into_iter()
            .map(|w| {
                let ordinal = group(&w)
                    .filter(|k| counts[k] > 1)
                    .map(|_| ordinals[&w.workspace_id]);
                let route = w.special_panel_kind.map(|kind| {
                    match kind {
                        SpecialPanelKind::Search => "search",
                        SpecialPanelKind::Settings => "settings",
                        SpecialPanelKind::QuickReview => "quickReview",
                        SpecialPanelKind::LocalRanking => "ranking",
                        SpecialPanelKind::RecommendedArtists => "following",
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
                BubbleSummary {
                    content_id,
                    mounted: self.visited.contains(&w.workspace_id),
                    ordinal,
                    route,
                    workspace_id: w.workspace_id,
                    display_title: w.display_title,
                    kind: w.kind,
                    artist_id: w.artist_id,
                    avatar_url: w.avatar_url,
                    special_panel_kind: w.special_panel_kind,
                    custom_kind: w.custom_kind,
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
            selected_workspace_id: s.selected_workspace_id,
            focus_stack: s.focus_stack,
            window_mode: s.window_mode,
            bar_state: s.bar_state,
            overflow_open: s.overflow_open,
            detail_id,
            live_workspace_count: s.live_workspace_count,
            estimated_retained_cache_bytes: s.estimated_retained_cache_bytes,
        }
    }
}
