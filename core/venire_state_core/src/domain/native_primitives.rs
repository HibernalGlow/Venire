//! Framework-independent Crux state slice for NSH-70 native primitives:
//! 1. Zoom state machine (`<Scroll minimumZoomScale maximumZoomScale>` + `zoomTo`)
//! 2. Sticky-header & viewability prefetch planner (`<List stickyHeaderIndices onViewableItemsChange>`)
//! 3. Pull-to-refresh concurrency & cooldown guard (`<Scroll/List refreshing onRefresh>`)
//! 4. Drag-and-drop payload validation & commit-on-drop reorder (`dragValue` / `canDrop` / `onDrop`)
//! 5. DockArea / Rossi `plat` layout snapshot + Undo/Redo stack + multi-monitor clamping
//! 6. `nsh/base` ToastStack queue, ColorPicker hex/LRU state, and TextView safe link/task handling
//!
//! Pure Rust only: zero NSH, Flutter, or platform-UI dependencies.

use crate::{Revisioned, VenireEffect};
use crux_core::{render::render, App, Command, Core};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;

pub const DEFAULT_MIN_ZOOM: f64 = 1.0;
pub const DEFAULT_MAX_ZOOM: f64 = 4.0;
pub const DEFAULT_DOUBLE_TAP_ZOOM: f64 = 2.5;
pub const DEFAULT_DOCK_UNDO_CAP: usize = 32;
pub const DEFAULT_TOAST_CAP: usize = 5;
pub const DEFAULT_SWATCH_LRU_CAP: usize = 8;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ZoomStateView {
    pub min_scale: f64,
    pub max_scale: f64,
    pub scale: f64,
    pub focus_x: f64,
    pub focus_y: f64,
    pub animated: bool,
    pub zoomed: bool,
}

impl Default for ZoomStateView {
    fn default() -> Self {
        Self {
            min_scale: DEFAULT_MIN_ZOOM,
            max_scale: DEFAULT_MAX_ZOOM,
            scale: DEFAULT_MIN_ZOOM,
            focus_x: 0.0,
            focus_y: 0.0,
            animated: true,
            zoomed: false,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct StickySectionSpec {
    pub id: String,
    pub item_count: usize,
}

#[derive(Debug, Default, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct StickyListView {
    pub total_rows: usize,
    pub sticky_header_indices: Vec<usize>,
    pub active_section_id: Option<String>,
    pub visible_start: Option<usize>,
    pub visible_end: Option<usize>,
    pub prefetch_indices: Vec<usize>,
}

#[derive(Debug, Default, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PullRefreshView {
    pub refreshing: bool,
    pub generation: u64,
    pub last_started_ms: u64,
    pub last_finished_ms: u64,
    pub last_error: Option<String>,
    pub trigger_accepted: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DragPayloadKind {
    Artwork,
    Download,
    Widget,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DropZoneKind {
    SearchBox,
    DownloadQueue,
    WidgetBoard,
    FavoriteFolder,
}

#[derive(Debug, Default, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DragDropView {
    pub items: Vec<String>,
    pub dragging_id: Option<String>,
    pub dragging_kind: Option<DragPayloadKind>,
    pub hover_target_id: Option<String>,
    pub hover_zone: Option<DropZoneKind>,
    pub hover_allowed: bool,
    pub last_committed_drop: Option<String>,
}

pub fn can_accept_drop(payload: DragPayloadKind, zone: DropZoneKind) -> bool {
    matches!(
        (payload, zone),
        (DragPayloadKind::Artwork, DropZoneKind::SearchBox)
            | (DragPayloadKind::Artwork, DropZoneKind::FavoriteFolder)
            | (DragPayloadKind::Download, DropZoneKind::SearchBox)
            | (DragPayloadKind::Download, DropZoneKind::DownloadQueue)
            | (DragPayloadKind::Widget, DropZoneKind::WidgetBoard)
    )
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct MonitorBounds {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DockWorkspaceView {
    pub current_layout_json: String,
    pub locked: bool,
    pub compact: bool,
    pub can_undo: bool,
    pub can_redo: bool,
    pub history_len: usize,
    pub detached_window_rect: Option<MonitorBounds>,
}

impl Default for DockWorkspaceView {
    fn default() -> Self {
        Self {
            current_layout_json: "{}".to_string(),
            locked: false,
            compact: false,
            can_undo: false,
            can_redo: false,
            history_len: 0,
            detached_window_rect: None,
        }
    }
}

pub fn clamp_detached_window(
    point_x: f64,
    point_y: f64,
    win_w: f64,
    win_h: f64,
    monitor: MonitorBounds,
) -> MonitorBounds {
    let w = win_w.max(320.0).min(monitor.width.max(320.0));
    let h = win_h.max(240.0).min(monitor.height.max(240.0));
    let max_x = (monitor.x + monitor.width - w).max(monitor.x);
    let max_y = (monitor.y + monitor.height - h).max(monitor.y);
    MonitorBounds {
        x: point_x.clamp(monitor.x, max_x),
        y: point_y.clamp(monitor.y, max_y),
        width: w,
        height: h,
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ToastItem {
    pub id: String,
    pub message: String,
    pub tone: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BasePrimitivesView {
    pub toasts: Vec<ToastItem>,
    pub toast_stack_expanded: bool,
    pub selected_hex: String,
    pub recent_swatches: Vec<String>,
    pub last_allowed_link: Option<String>,
    pub last_blocked_link: Option<String>,
}

impl Default for BasePrimitivesView {
    fn default() -> Self {
        Self {
            toasts: Vec::new(),
            toast_stack_expanded: false,
            selected_hex: "#4C662B".to_string(),
            recent_swatches: vec!["#4C662B".to_string()],
            last_allowed_link: None,
            last_blocked_link: None,
        }
    }
}

pub fn normalize_hex_color(raw: &str) -> Option<String> {
    let trimmed = raw.trim().trim_start_matches('#');
    if trimmed.len() == 6 && trimmed.chars().all(|c| c.is_ascii_hexdigit()) {
        Some(format!("#{}", trimmed.to_ascii_uppercase()))
    } else if trimmed.len() == 3 && trimmed.chars().all(|c| c.is_ascii_hexdigit()) {
        let mut out = String::with_capacity(7);
        out.push('#');
        for ch in trimmed.chars() {
            let u = ch.to_ascii_uppercase();
            out.push(u);
            out.push(u);
        }
        Some(out)
    } else {
        None
    }
}

pub fn is_safe_text_view_link(url: &str) -> bool {
    let trimmed = url.trim();
    if trimmed.starts_with('#') {
        return true;
    }
    let lower = trimmed.to_ascii_lowercase();
    lower.starts_with("https://")
        || lower.starts_with("http://")
        || lower.starts_with("ptilo://")
        || lower.starts_with("rossi://")
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum NativePrimitivesEvent {
    ZoomSetScale {
        scale: f64,
        focus_x: f64,
        focus_y: f64,
        animated: bool,
    },
    ZoomDoubleTap {
        focus_x: f64,
        focus_y: f64,
    },
    ZoomReset,
    StickyConfigure {
        sections: Vec<StickySectionSpec>,
        prefetch_margin: usize,
    },
    StickyViewableChanged {
        viewable_indices: Vec<usize>,
    },
    RefreshRequest {
        now_ms: u64,
        cooldown_ms: u64,
    },
    RefreshComplete {
        now_ms: u64,
        error: Option<String>,
    },
    DragSetItems {
        items: Vec<String>,
    },
    DragHover {
        dragging_id: String,
        payload_kind: DragPayloadKind,
        target_id: Option<String>,
        zone: DropZoneKind,
    },
    DragCommitDrop {
        dragging_id: String,
        payload_kind: DragPayloadKind,
        target_id: Option<String>,
        zone: DropZoneKind,
    },
    DragCancel,
    DockApplyLayout {
        layout_json: String,
    },
    DockUndo,
    DockRedo,
    DockSetLocked {
        locked: bool,
    },
    DockSetCompact {
        compact: bool,
    },
    DockDetachWindow {
        screen_x: f64,
        screen_y: f64,
        width: f64,
        height: f64,
        monitor: MonitorBounds,
    },
    ToastPush {
        id: String,
        message: String,
        tone: String,
    },
    ToastDismiss {
        id: String,
    },
    ToastSetExpanded {
        expanded: bool,
    },
    ColorSelect {
        hex: String,
        commit_swatch: bool,
    },
    TextViewLinkPressed {
        url: String,
    },
}

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct NativePrimitivesView {
    pub zoom: ZoomStateView,
    pub sticky: StickyListView,
    pub pull_refresh: PullRefreshView,
    pub drag_drop: DragDropView,
    pub dock: DockWorkspaceView,
    pub base: BasePrimitivesView,
}

pub struct NativePrimitivesModel {
    view: NativePrimitivesView,
    sticky_sections: Vec<(String, usize)>,
    prefetch_margin: usize,
    dock_undo: VecDeque<String>,
    dock_redo: Vec<String>,
    revision: u64,
}

impl Default for NativePrimitivesModel {
    fn default() -> Self {
        Self {
            view: NativePrimitivesView::default(),
            sticky_sections: Vec::new(),
            prefetch_margin: 4,
            dock_undo: VecDeque::new(),
            dock_redo: Vec::new(),
            revision: 0,
        }
    }
}

#[derive(Default)]
pub struct NativePrimitivesApp;

impl App for NativePrimitivesApp {
    type Model = NativePrimitivesModel;
    type ViewModel = Revisioned<NativePrimitivesView>;
    type Event = NativePrimitivesEvent;
    type Effect = VenireEffect;

    fn update(
        &self,
        event: Self::Event,
        model: &mut Self::Model,
    ) -> Command<Self::Effect, Self::Event> {
        let mut changed = false;

        match event {
            NativePrimitivesEvent::ZoomSetScale {
                scale,
                focus_x,
                focus_y,
                animated,
            } => {
                if scale.is_finite() && focus_x.is_finite() && focus_y.is_finite() {
                    let clamped = scale.clamp(model.view.zoom.min_scale, model.view.zoom.max_scale);
                    let next = ZoomStateView {
                        scale: clamped,
                        focus_x: focus_x.max(0.0),
                        focus_y: focus_y.max(0.0),
                        animated,
                        zoomed: clamped > model.view.zoom.min_scale + 0.01,
                        ..model.view.zoom
                    };
                    if next != model.view.zoom {
                        model.view.zoom = next;
                        changed = true;
                    }
                }
            }
            NativePrimitivesEvent::ZoomDoubleTap { focus_x, focus_y } => {
                let target = if model.view.zoom.zoomed {
                    model.view.zoom.min_scale
                } else {
                    DEFAULT_DOUBLE_TAP_ZOOM
                        .clamp(model.view.zoom.min_scale, model.view.zoom.max_scale)
                };
                model.view.zoom = ZoomStateView {
                    scale: target,
                    focus_x: if target > 1.01 { focus_x.max(0.0) } else { 0.0 },
                    focus_y: if target > 1.01 { focus_y.max(0.0) } else { 0.0 },
                    animated: true,
                    zoomed: target > model.view.zoom.min_scale + 0.01,
                    ..model.view.zoom
                };
                changed = true;
            }
            NativePrimitivesEvent::ZoomReset => {
                let reset = ZoomStateView::default();
                if model.view.zoom != reset {
                    model.view.zoom = reset;
                    changed = true;
                }
            }
            NativePrimitivesEvent::StickyConfigure {
                sections,
                prefetch_margin,
            } => {
                let mut cursor = 0usize;
                let mut headers = Vec::with_capacity(sections.len());
                let mut map = Vec::with_capacity(sections.len());
                for sec in sections {
                    headers.push(cursor);
                    map.push((sec.id, cursor));
                    cursor = cursor.saturating_add(1).saturating_add(sec.item_count);
                }
                model.sticky_sections = map;
                model.prefetch_margin = prefetch_margin;
                model.view.sticky = StickyListView {
                    total_rows: cursor,
                    sticky_header_indices: headers,
                    active_section_id: model.sticky_sections.first().map(|(id, _)| id.clone()),
                    visible_start: None,
                    visible_end: None,
                    prefetch_indices: Vec::new(),
                };
                changed = true;
            }
            NativePrimitivesEvent::StickyViewableChanged { viewable_indices } => {
                let visible_start = viewable_indices.iter().copied().min();
                let visible_end = viewable_indices.iter().copied().max();
                let active_section_id = visible_start.and_then(|first| {
                    model
                        .sticky_sections
                        .iter()
                        .rev()
                        .find(|(_, idx)| *idx <= first)
                        .map(|(id, _)| id.clone())
                });
                let prefetch_indices = match (visible_end, model.view.sticky.total_rows) {
                    (Some(end), total) if total > 0 => {
                        let start = end.saturating_add(1);
                        let stop = end
                            .saturating_add(model.prefetch_margin)
                            .min(total.saturating_sub(1));
                        if start <= stop {
                            (start..=stop)
                                .filter(|idx| {
                                    !model.view.sticky.sticky_header_indices.contains(idx)
                                })
                                .collect()
                        } else {
                            Vec::new()
                        }
                    }
                    _ => Vec::new(),
                };
                let next = StickyListView {
                    total_rows: model.view.sticky.total_rows,
                    sticky_header_indices: model.view.sticky.sticky_header_indices.clone(),
                    active_section_id,
                    visible_start,
                    visible_end,
                    prefetch_indices,
                };
                if next != model.view.sticky {
                    model.view.sticky = next;
                    changed = true;
                }
            }
            NativePrimitivesEvent::RefreshRequest {
                now_ms,
                cooldown_ms,
            } => {
                let within_cooldown = model.view.pull_refresh.last_started_ms > 0
                    && now_ms.saturating_sub(model.view.pull_refresh.last_started_ms)
                        < cooldown_ms;
                if model.view.pull_refresh.refreshing || within_cooldown {
                    if model.view.pull_refresh.trigger_accepted {
                        model.view.pull_refresh.trigger_accepted = false;
                        changed = true;
                    }
                } else {
                    model.view.pull_refresh.refreshing = true;
                    model.view.pull_refresh.generation =
                        model.view.pull_refresh.generation.saturating_add(1);
                    model.view.pull_refresh.last_started_ms = now_ms;
                    model.view.pull_refresh.last_error = None;
                    model.view.pull_refresh.trigger_accepted = true;
                    changed = true;
                }
            }
            NativePrimitivesEvent::RefreshComplete { now_ms, error } => {
                model.view.pull_refresh.refreshing = false;
                model.view.pull_refresh.last_finished_ms = now_ms;
                model.view.pull_refresh.last_error = error;
                model.view.pull_refresh.trigger_accepted = false;
                changed = true;
            }
            NativePrimitivesEvent::DragSetItems { items } => {
                if model.view.drag_drop.items != items {
                    model.view.drag_drop.items = items;
                    changed = true;
                }
            }
            NativePrimitivesEvent::DragHover {
                dragging_id,
                payload_kind,
                target_id,
                zone,
            } => {
                let allowed = can_accept_drop(payload_kind, zone);
                model.view.drag_drop.dragging_id = Some(dragging_id);
                model.view.drag_drop.dragging_kind = Some(payload_kind);
                model.view.drag_drop.hover_target_id = target_id;
                model.view.drag_drop.hover_zone = Some(zone);
                model.view.drag_drop.hover_allowed = allowed;
                changed = true;
            }
            NativePrimitivesEvent::DragCommitDrop {
                dragging_id,
                payload_kind,
                target_id,
                zone,
            } => {
                let allowed = can_accept_drop(payload_kind, zone);
                if allowed {
                    if let Some(target) = target_id.as_ref() {
                        if let (Some(from_idx), Some(to_idx)) = (
                            model
                                .view
                                .drag_drop
                                .items
                                .iter()
                                .position(|x| x == &dragging_id),
                            model.view.drag_drop.items.iter().position(|x| x == target),
                        ) {
                            if from_idx != to_idx {
                                let moved = model.view.drag_drop.items.remove(from_idx);
                                model.view.drag_drop.items.insert(to_idx, moved);
                            }
                        }
                    }
                    model.view.drag_drop.last_committed_drop =
                        Some(format!("{dragging_id}->{zone:?}"));
                }
                model.view.drag_drop.dragging_id = None;
                model.view.drag_drop.dragging_kind = None;
                model.view.drag_drop.hover_target_id = None;
                model.view.drag_drop.hover_zone = None;
                model.view.drag_drop.hover_allowed = false;
                changed = true;
            }
            NativePrimitivesEvent::DragCancel => {
                if model.view.drag_drop.dragging_id.is_some() {
                    model.view.drag_drop.dragging_id = None;
                    model.view.drag_drop.dragging_kind = None;
                    model.view.drag_drop.hover_target_id = None;
                    model.view.drag_drop.hover_zone = None;
                    model.view.drag_drop.hover_allowed = false;
                    changed = true;
                }
            }
            NativePrimitivesEvent::DockApplyLayout { layout_json } => {
                if !model.view.dock.locked && model.view.dock.current_layout_json != layout_json {
                    if model.dock_undo.len() >= DEFAULT_DOCK_UNDO_CAP {
                        model.dock_undo.pop_front();
                    }
                    model
                        .dock_undo
                        .push_back(model.view.dock.current_layout_json.clone());
                    model.dock_redo.clear();
                    model.view.dock.current_layout_json = layout_json;
                    model.view.dock.can_undo = !model.dock_undo.is_empty();
                    model.view.dock.can_redo = false;
                    model.view.dock.history_len = model.dock_undo.len();
                    changed = true;
                }
            }
            NativePrimitivesEvent::DockUndo => {
                if let Some(prev) = model.dock_undo.pop_back() {
                    model
                        .dock_redo
                        .push(model.view.dock.current_layout_json.clone());
                    model.view.dock.current_layout_json = prev;
                    model.view.dock.can_undo = !model.dock_undo.is_empty();
                    model.view.dock.can_redo = !model.dock_redo.is_empty();
                    model.view.dock.history_len = model.dock_undo.len();
                    changed = true;
                }
            }
            NativePrimitivesEvent::DockRedo => {
                if let Some(next) = model.dock_redo.pop() {
                    model
                        .dock_undo
                        .push_back(model.view.dock.current_layout_json.clone());
                    model.view.dock.current_layout_json = next;
                    model.view.dock.can_undo = !model.dock_undo.is_empty();
                    model.view.dock.can_redo = !model.dock_redo.is_empty();
                    model.view.dock.history_len = model.dock_undo.len();
                    changed = true;
                }
            }
            NativePrimitivesEvent::DockSetLocked { locked } => {
                if model.view.dock.locked != locked {
                    model.view.dock.locked = locked;
                    changed = true;
                }
            }
            NativePrimitivesEvent::DockSetCompact { compact } => {
                if model.view.dock.compact != compact {
                    model.view.dock.compact = compact;
                    changed = true;
                }
            }
            NativePrimitivesEvent::DockDetachWindow {
                screen_x,
                screen_y,
                width,
                height,
                monitor,
            } => {
                let rect = clamp_detached_window(screen_x, screen_y, width, height, monitor);
                model.view.dock.detached_window_rect = Some(rect);
                changed = true;
            }
            NativePrimitivesEvent::ToastPush { id, message, tone } => {
                model.view.base.toasts.retain(|t| t.id != id);
                model.view.base.toasts.push(ToastItem { id, message, tone });
                if model.view.base.toasts.len() > DEFAULT_TOAST_CAP {
                    let overflow = model.view.base.toasts.len() - DEFAULT_TOAST_CAP;
                    model.view.base.toasts.drain(0..overflow);
                }
                changed = true;
            }
            NativePrimitivesEvent::ToastDismiss { id } => {
                let before = model.view.base.toasts.len();
                model.view.base.toasts.retain(|t| t.id != id);
                if model.view.base.toasts.len() != before {
                    changed = true;
                }
            }
            NativePrimitivesEvent::ToastSetExpanded { expanded } => {
                if model.view.base.toast_stack_expanded != expanded {
                    model.view.base.toast_stack_expanded = expanded;
                    changed = true;
                }
            }
            NativePrimitivesEvent::ColorSelect { hex, commit_swatch } => {
                if let Some(norm) = normalize_hex_color(&hex) {
                    if model.view.base.selected_hex != norm {
                        model.view.base.selected_hex = norm.clone();
                        changed = true;
                    }
                    if commit_swatch {
                        model.view.base.recent_swatches.retain(|c| c != &norm);
                        model.view.base.recent_swatches.insert(0, norm);
                        model
                            .view
                            .base
                            .recent_swatches
                            .truncate(DEFAULT_SWATCH_LRU_CAP);
                        changed = true;
                    }
                }
            }
            NativePrimitivesEvent::TextViewLinkPressed { url } => {
                if is_safe_text_view_link(&url) {
                    model.view.base.last_allowed_link = Some(url);
                } else {
                    model.view.base.last_blocked_link = Some(url);
                }
                changed = true;
            }
        }

        if !changed {
            return Command::done();
        }
        model.revision = model.revision.saturating_add(1);
        render()
    }

    fn view(&self, model: &Self::Model) -> Self::ViewModel {
        Revisioned::new(model.revision, model.view.clone())
    }
}

pub struct NativePrimitivesRuntime(Core<NativePrimitivesApp>);

impl Default for NativePrimitivesRuntime {
    fn default() -> Self {
        Self(Core::new())
    }
}

impl NativePrimitivesRuntime {
    pub fn dispatch(
        &mut self,
        event: NativePrimitivesEvent,
    ) -> Option<Revisioned<NativePrimitivesView>> {
        let effects = self.0.process_event(event);
        (!effects.is_empty()).then(|| self.0.view())
    }

    pub fn view(&self) -> Revisioned<NativePrimitivesView> {
        self.0.view()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn zoom_double_tap_and_clamp_monotonic_revision() {
        let mut rt = NativePrimitivesRuntime::default();
        let v1 = rt
            .dispatch(NativePrimitivesEvent::ZoomDoubleTap {
                focus_x: 120.0,
                focus_y: 80.0,
            })
            .expect("double tap zooms in");
        assert_eq!(v1.revision, 1);
        assert!(v1.data.zoom.zoomed);
        assert!((v1.data.zoom.scale - 2.5).abs() < 1e-6);

        let v2 = rt
            .dispatch(NativePrimitivesEvent::ZoomSetScale {
                scale: 9.0,
                focus_x: 10.0,
                focus_y: 20.0,
                animated: false,
            })
            .expect("clamped zoom");
        assert_eq!(v2.revision, 2);
        assert!((v2.data.zoom.scale - 4.0).abs() < 1e-6);

        let v3 = rt
            .dispatch(NativePrimitivesEvent::ZoomDoubleTap {
                focus_x: 0.0,
                focus_y: 0.0,
            })
            .expect("double tap resets");
        assert_eq!(v3.revision, 3);
        assert!(!v3.data.zoom.zoomed);
        assert!((v3.data.zoom.scale - 1.0).abs() < 1e-6);
    }

    #[test]
    fn sticky_headers_and_viewability_prefetch() {
        let mut rt = NativePrimitivesRuntime::default();
        let cfg = rt
            .dispatch(NativePrimitivesEvent::StickyConfigure {
                sections: vec![
                    StickySectionSpec {
                        id: "today".into(),
                        item_count: 3,
                    },
                    StickySectionSpec {
                        id: "yesterday".into(),
                        item_count: 4,
                    },
                ],
                prefetch_margin: 3,
            })
            .expect("configured");
        assert_eq!(cfg.data.sticky.sticky_header_indices, vec![0, 4]);
        assert_eq!(cfg.data.sticky.total_rows, 9);

        let view = rt
            .dispatch(NativePrimitivesEvent::StickyViewableChanged {
                viewable_indices: vec![1, 2, 3],
            })
            .expect("viewable updated");
        assert_eq!(view.data.sticky.active_section_id.as_deref(), Some("today"));
        assert_eq!(view.data.sticky.prefetch_indices, vec![5, 6]);
    }

    #[test]
    fn pull_refresh_cooldown_and_inflight_lock() {
        let mut rt = NativePrimitivesRuntime::default();
        let started = rt
            .dispatch(NativePrimitivesEvent::RefreshRequest {
                now_ms: 1_000,
                cooldown_ms: 800,
            })
            .expect("refresh accepted");
        assert!(started.data.pull_refresh.refreshing);
        assert_eq!(started.data.pull_refresh.generation, 1);

        let blocked = rt
            .dispatch(NativePrimitivesEvent::RefreshRequest {
                now_ms: 1_200,
                cooldown_ms: 800,
            })
            .expect("trigger_accepted flips false");
        assert!(!blocked.data.pull_refresh.trigger_accepted);
        assert_eq!(blocked.data.pull_refresh.generation, 1);

        let done = rt
            .dispatch(NativePrimitivesEvent::RefreshComplete {
                now_ms: 1_500,
                error: None,
            })
            .expect("completed");
        assert!(!done.data.pull_refresh.refreshing);

        assert!(rt
            .dispatch(NativePrimitivesEvent::RefreshRequest {
                now_ms: 1_600,
                cooldown_ms: 800,
            })
            .is_none());

        let second = rt
            .dispatch(NativePrimitivesEvent::RefreshRequest {
                now_ms: 2_000,
                cooldown_ms: 800,
            })
            .expect("second refresh accepted");
        assert_eq!(second.data.pull_refresh.generation, 2);
    }

    #[test]
    fn drag_drop_validation_and_commit_reorder() {
        let mut rt = NativePrimitivesRuntime::default();
        rt.dispatch(NativePrimitivesEvent::DragSetItems {
            items: vec!["a".into(), "b".into(), "c".into()],
        });

        let denied = rt
            .dispatch(NativePrimitivesEvent::DragHover {
                dragging_id: "a".into(),
                payload_kind: DragPayloadKind::Widget,
                target_id: Some("c".into()),
                zone: DropZoneKind::DownloadQueue,
            })
            .expect("hover evaluated");
        assert!(!denied.data.drag_drop.hover_allowed);

        let committed = rt
            .dispatch(NativePrimitivesEvent::DragCommitDrop {
                dragging_id: "a".into(),
                payload_kind: DragPayloadKind::Download,
                target_id: Some("c".into()),
                zone: DropZoneKind::DownloadQueue,
            })
            .expect("reordered");
        assert_eq!(committed.data.drag_drop.items, vec!["b", "c", "a"]);
    }

    #[test]
    fn dock_layout_undo_redo_and_multimonitor_clamp() {
        let mut rt = NativePrimitivesRuntime::default();
        let a = rt
            .dispatch(NativePrimitivesEvent::DockApplyLayout {
                layout_json: r#"{"center":{"type":"tabs","panels":["reader"]}}"#.into(),
            })
            .expect("apply layout");
        assert!(a.data.dock.can_undo);
        assert!(!a.data.dock.can_redo);

        let u = rt.dispatch(NativePrimitivesEvent::DockUndo).expect("undo");
        assert_eq!(u.data.dock.current_layout_json, "{}");
        assert!(u.data.dock.can_redo);

        let r = rt.dispatch(NativePrimitivesEvent::DockRedo).expect("redo");
        assert!(r.data.dock.current_layout_json.contains("reader"));

        let clamped = rt
            .dispatch(NativePrimitivesEvent::DockDetachWindow {
                screen_x: 2400.0,
                screen_y: 1200.0,
                width: 800.0,
                height: 600.0,
                monitor: MonitorBounds {
                    x: 0.0,
                    y: 0.0,
                    width: 1920.0,
                    height: 1080.0,
                },
            })
            .expect("clamped detached window");
        let rect = clamped.data.dock.detached_window_rect.expect("rect");
        assert_eq!(rect.x, 1120.0);
        assert_eq!(rect.y, 480.0);
    }

    #[test]
    fn base_primitives_toast_color_and_link_guard() {
        let mut rt = NativePrimitivesRuntime::default();
        let pushed = rt
            .dispatch(NativePrimitivesEvent::ToastPush {
                id: "dl-1".into(),
                message: "已加入下载队列".into(),
                tone: "info".into(),
            })
            .expect("toast pushed");
        assert_eq!(pushed.data.base.toasts.len(), 1);

        let colored = rt
            .dispatch(NativePrimitivesEvent::ColorSelect {
                hex: "abc".into(),
                commit_swatch: true,
            })
            .expect("color normalized");
        assert_eq!(colored.data.base.selected_hex, "#AABBCC");
        assert_eq!(colored.data.base.recent_swatches[0], "#AABBCC");

        let blocked = rt
            .dispatch(NativePrimitivesEvent::TextViewLinkPressed {
                url: "javascript:alert(1)".into(),
            })
            .expect("unsafe link blocked");
        assert_eq!(
            blocked.data.base.last_blocked_link.as_deref(),
            Some("javascript:alert(1)")
        );
        assert!(blocked.data.base.last_allowed_link.is_none());
    }
}
