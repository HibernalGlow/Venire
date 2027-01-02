//! Pure Rust Crux domain slice for Connected Button Group state machine (NSH-33).
//!
//! Mirrors Flutter `venire_connected_button_models.dart` & `venire_connected_button_group.dart`:
//! - Topology derivation (`Single`, `Leading`, `Middle`, `Trailing`)
//! - Five size tiers (`Xs`, `S`, `M`, `L`, `Xl`) with exact height/padding/icon/font/corner specs
//! - Four-corner resolution (`pressed > selected/hovered > resting`) for horizontal/vertical & RTL
//! - Single-select, multi-select (`empty_allowed`), and action modes with disabled guards
//! - Display mode (`Expanded`, `IconOnly`, `SelectedLabel`) + narrow-width label collapse
//! - Overflow slicing (`max_visible_items` / `auto_overflow`) and overflow menu open/close state
//!
//! All state transitions run synchronously through `Crux` (`Event -> Model -> Effect -> ViewModel`)
//! returning monotonic `Revisioned<ConnectedGroupView>` snapshots. NSH TSX only renders the projection.

use crate::{Revisioned, VenireEffect};
use crux_core::{App, Command, Core, render::render};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

/// Topology position of a segment inside a connected group.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConnectedGroupPosition {
    Single,
    Leading,
    Middle,
    Trailing,
}

/// Layout axis of a connected group.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConnectedGroupAxis {
    #[default]
    Horizontal,
    Vertical,
}

/// Material 3 Expressive Connected Button Group size tiers (XS..XL).
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConnectedGroupSize {
    Xs,
    S,
    #[default]
    M,
    L,
    Xl,
}

/// Exact geometric metrics matching Flutter `ConnectedButtonSize`.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct ConnectedGroupSizeSpec {
    pub height: f64,
    pub horizontal_padding: f64,
    pub icon_size: f64,
    pub font_size: f64,
    pub inner_corner: f64,
    pub pressed_corner: f64,
}

impl ConnectedGroupSize {
    pub const fn spec(self) -> ConnectedGroupSizeSpec {
        match self {
            Self::Xs => ConnectedGroupSizeSpec {
                height: 32.0,
                horizontal_padding: 10.0,
                icon_size: 15.0,
                font_size: 12.0,
                inner_corner: 6.0,
                pressed_corner: 4.0,
            },
            Self::S => ConnectedGroupSizeSpec {
                height: 36.0,
                horizontal_padding: 12.0,
                icon_size: 16.0,
                font_size: 13.0,
                inner_corner: 8.0,
                pressed_corner: 4.0,
            },
            Self::M => ConnectedGroupSizeSpec {
                height: 40.0,
                horizontal_padding: 16.0,
                icon_size: 18.0,
                font_size: 14.0,
                inner_corner: 8.0,
                pressed_corner: 4.0,
            },
            Self::L => ConnectedGroupSizeSpec {
                height: 48.0,
                horizontal_padding: 20.0,
                icon_size: 20.0,
                font_size: 15.0,
                inner_corner: 10.0,
                pressed_corner: 6.0,
            },
            Self::Xl => ConnectedGroupSizeSpec {
                height: 56.0,
                horizontal_padding: 24.0,
                icon_size: 22.0,
                font_size: 16.0,
                inner_corner: 12.0,
                pressed_corner: 6.0,
            },
        }
    }
}

/// Visual emphasis style (`Filled`, `Tonal`, `Outlined`).
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConnectedGroupStyle {
    Filled,
    #[default]
    Tonal,
    Outlined,
}

/// Content display mode matching Flutter `ConnectedButtonDisplayMode`.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConnectedGroupDisplayMode {
    #[default]
    Expanded,
    IconOnly,
    SelectedLabel,
}

impl ConnectedGroupDisplayMode {
    pub fn from_wire(raw: &str, fallback: Self) -> Self {
        match raw {
            "expanded" => Self::Expanded,
            "iconOnly" | "icon_only" | "compact" => Self::IconOnly,
            "selectedLabel" | "selected_label" | "selectedOnly" => Self::SelectedLabel,
            _ => fallback,
        }
    }
}

/// Selection state-machine mode for a connected group.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ConnectedGroupSelectionMode {
    #[default]
    Single,
    Multi {
        empty_allowed: bool,
    },
    Action,
}

/// Independent four-corner radii (in logical dp).
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct ConnectedGroupCorners {
    pub top_left: f64,
    pub top_right: f64,
    pub bottom_left: f64,
    pub bottom_right: f64,
}

impl ConnectedGroupCorners {
    pub const fn all(radius: f64) -> Self {
        Self {
            top_left: radius,
            top_right: radius,
            bottom_left: radius,
            bottom_right: radius,
        }
    }

    pub fn for_position(
        position: ConnectedGroupPosition,
        axis: ConnectedGroupAxis,
        outer: f64,
        inner: f64,
        rtl: bool,
    ) -> Self {
        if position == ConnectedGroupPosition::Single {
            return Self::all(outer);
        }
        match axis {
            ConnectedGroupAxis::Horizontal => {
                let effective_pos = if rtl {
                    match position {
                        ConnectedGroupPosition::Leading => ConnectedGroupPosition::Trailing,
                        ConnectedGroupPosition::Trailing => ConnectedGroupPosition::Leading,
                        other => other,
                    }
                } else {
                    position
                };
                match effective_pos {
                    ConnectedGroupPosition::Single => Self::all(outer),
                    ConnectedGroupPosition::Leading => Self {
                        top_left: outer,
                        top_right: inner,
                        bottom_left: outer,
                        bottom_right: inner,
                    },
                    ConnectedGroupPosition::Middle => Self::all(inner),
                    ConnectedGroupPosition::Trailing => Self {
                        top_left: inner,
                        top_right: outer,
                        bottom_left: inner,
                        bottom_right: outer,
                    },
                }
            }
            ConnectedGroupAxis::Vertical => match position {
                ConnectedGroupPosition::Single => Self::all(outer),
                ConnectedGroupPosition::Leading => Self {
                    top_left: outer,
                    top_right: outer,
                    bottom_left: inner,
                    bottom_right: inner,
                },
                ConnectedGroupPosition::Middle => Self::all(inner),
                ConnectedGroupPosition::Trailing => Self {
                    top_left: inner,
                    top_right: inner,
                    bottom_left: outer,
                    bottom_right: outer,
                },
            },
        }
    }

    /// Resolve corners with strict priority: `pressed > selected/hovered > resting`.
    #[allow(clippy::too_many_arguments)]
    pub fn resolve(
        position: ConnectedGroupPosition,
        axis: ConnectedGroupAxis,
        outer_corner: f64,
        inner_corner: f64,
        selected_corner: f64,
        pressed_inner_corner: f64,
        pressed_outer_corner: f64,
        selected: bool,
        pressed: bool,
        hovered: bool,
        rtl: bool,
    ) -> Self {
        if pressed {
            return Self::for_position(position, axis, pressed_outer_corner, pressed_inner_corner, rtl);
        }
        if selected || hovered {
            return Self::all(selected_corner);
        }
        Self::for_position(position, axis, outer_corner, inner_corner, rtl)
    }
}

/// Derive segment topology position from `(index, count)`.
pub const fn resolve_position(index: usize, count: usize) -> ConnectedGroupPosition {
    if count <= 1 {
        ConnectedGroupPosition::Single
    } else if index == 0 {
        ConnectedGroupPosition::Leading
    } else if index + 1 >= count {
        ConnectedGroupPosition::Trailing
    } else {
        ConnectedGroupPosition::Middle
    }
}

/// Input descriptor for a single connected button item.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ConnectedGroupItemInput {
    pub id: String,
    pub label: Option<String>,
    pub has_icon: bool,
    pub enabled: bool,
    pub corners_override: Option<ConnectedGroupCorners>,
}

/// Configuration for a connected group domain slice.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ConnectedGroupConfig {
    pub items: Vec<ConnectedGroupItemInput>,
    pub initial_selected: Vec<String>,
    pub selection_mode: ConnectedGroupSelectionMode,
    pub axis: ConnectedGroupAxis,
    pub size: ConnectedGroupSize,
    pub style: ConnectedGroupStyle,
    pub display_mode: ConnectedGroupDisplayMode,
    pub collapse_labels_on_overflow: bool,
    pub available_width: Option<f64>,
    pub spacing: f64,
    pub height_override: Option<f64>,
    pub outer_corner: f64,
    pub inner_corner_override: Option<f64>,
    pub selected_corner: f64,
    pub pressed_inner_override: Option<f64>,
    pub pressed_outer_corner: f64,
    pub show_selected_checkmark: bool,
    pub max_visible_items: Option<usize>,
    pub auto_overflow: bool,
    pub min_overflow_item_width: Option<f64>,
    pub has_extra_overflow_items: bool,
    pub rtl: bool,
}

impl Default for ConnectedGroupConfig {
    fn default() -> Self {
        Self {
            items: Vec::new(),
            initial_selected: Vec::new(),
            selection_mode: ConnectedGroupSelectionMode::Single,
            axis: ConnectedGroupAxis::Horizontal,
            size: ConnectedGroupSize::M,
            style: ConnectedGroupStyle::Tonal,
            display_mode: ConnectedGroupDisplayMode::Expanded,
            collapse_labels_on_overflow: true,
            available_width: None,
            spacing: 2.0,
            height_override: None,
            outer_corner: 999.0,
            inner_corner_override: None,
            selected_corner: 999.0,
            pressed_inner_override: None,
            pressed_outer_corner: 12.0,
            show_selected_checkmark: false,
            max_visible_items: None,
            auto_overflow: false,
            min_overflow_item_width: None,
            has_extra_overflow_items: false,
            rtl: false,
        }
    }
}

/// Projected view of a single visible segment ready for TSX rendering.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ConnectedGroupSegmentView {
    pub id: String,
    pub position: ConnectedGroupPosition,
    pub selected: bool,
    pub enabled: bool,
    pub pressed: bool,
    pub hovered: bool,
    pub show_label: bool,
    pub show_checkmark: bool,
    pub corners: ConnectedGroupCorners,
}

/// Projected immutable view snapshot emitted by Crux.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ConnectedGroupView {
    pub visible_segments: Vec<ConnectedGroupSegmentView>,
    pub hidden_ids: Vec<String>,
    pub has_overflow: bool,
    pub overflow_open: bool,
    pub overflow_selected: bool,
    pub overflow_position: Option<ConnectedGroupPosition>,
    pub overflow_corners: Option<ConnectedGroupCorners>,
    pub effective_display_mode: ConnectedGroupDisplayMode,
    pub selected_ids: Vec<String>,
    pub size_spec: ConnectedGroupSizeSpec,
    pub effective_height: f64,
}

impl Default for ConnectedGroupView {
    fn default() -> Self {
        Self {
            visible_segments: Vec::new(),
            hidden_ids: Vec::new(),
            has_overflow: false,
            overflow_open: false,
            overflow_selected: false,
            overflow_position: None,
            overflow_corners: None,
            effective_display_mode: ConnectedGroupDisplayMode::Expanded,
            selected_ids: Vec::new(),
            size_spec: ConnectedGroupSize::M.spec(),
            effective_height: 40.0,
        }
    }
}

/// Events accepted by the ConnectedGroup Crux slice.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ConnectedGroupEvent {
    Configure { config: ConnectedGroupConfig },
    Select { id: String },
    SetPressed { id: Option<String> },
    SetHovered { id: Option<String> },
    ToggleOverflow,
    SetOverflowOpen { open: bool },
    UpdateAvailableWidth { width: Option<f64> },
    SetDisplayMode { mode: ConnectedGroupDisplayMode },
    Reset,
}

#[derive(Default)]
pub struct ConnectedGroupModel {
    config: ConnectedGroupConfig,
    selected_ids: BTreeSet<String>,
    pressed_id: Option<String>,
    hovered_id: Option<String>,
    overflow_open: bool,
    view: ConnectedGroupView,
    revision: u64,
}

#[derive(Default)]
pub struct ConnectedGroup;

fn should_show_label(
    item: &ConnectedGroupItemInput,
    mode: ConnectedGroupDisplayMode,
    selected: bool,
) -> bool {
    let has_label = item.label.as_deref().is_some_and(|s| !s.is_empty());
    if !has_label {
        return false;
    }
    if !item.has_icon {
        return true;
    }
    match mode {
        ConnectedGroupDisplayMode::Expanded => true,
        ConnectedGroupDisplayMode::IconOnly => false,
        ConnectedGroupDisplayMode::SelectedLabel => selected,
    }
}

fn estimate_expanded_width(
    items: &[ConnectedGroupItemInput],
    has_overflow: bool,
    spec: ConnectedGroupSizeSpec,
    spacing: f64,
    effective_height: f64,
) -> f64 {
    let icon_pad = ((effective_height - spec.icon_size) / 2.0).clamp(8.0, 14.0);
    let mut total = 0.0;
    for item in items {
        let label_len = item.label.as_deref().map_or(0, |s| s.chars().count());
        if label_len > 0 {
            total += spec.horizontal_padding * 2.0
                + if item.has_icon { spec.icon_size + 6.0 } else { 0.0 }
                + (label_len as f64) * spec.font_size
                + 2.0;
        } else {
            total += icon_pad * 2.0 + spec.icon_size;
        }
    }
    if has_overflow {
        total += icon_pad * 2.0 + spec.icon_size;
    }
    let slots = items.len() + usize::from(has_overflow);
    if slots > 1 {
        total += ((slots - 1) as f64) * spacing;
    }
    total
}

fn project(model: &ConnectedGroupModel) -> ConnectedGroupView {
    let cfg = &model.config;
    let spec = cfg.size.spec();
    let effective_height = cfg.height_override.unwrap_or(spec.height);
    let inner_corner = cfg.inner_corner_override.unwrap_or(spec.inner_corner);
    let pressed_inner = cfg.pressed_inner_override.unwrap_or(spec.pressed_corner);

    // Step 1: initial cap from `max_visible_items`
    let mut cap = cfg
        .max_visible_items
        .map_or(cfg.items.len(), |m| m.min(cfg.items.len()));

    // Step 2: effective display mode (narrow-width label collapse)
    let mut effective_display_mode = cfg.display_mode;
    if cfg.collapse_labels_on_overflow
        && cfg.axis == ConnectedGroupAxis::Horizontal
        && effective_display_mode != ConnectedGroupDisplayMode::IconOnly
        && let Some(available) = cfg.available_width
        && available.is_finite()
    {
        let initial_slice = &cfg.items[..cap];
        let can_collapse = initial_slice
            .iter()
            .any(|it| it.label.as_deref().is_some_and(|s| !s.is_empty()))
            && initial_slice.iter().all(|it| {
                !it.label.as_deref().is_some_and(|s| !s.is_empty()) || it.has_icon
            });
        if can_collapse {
            let has_ovf = cap < cfg.items.len() || cfg.has_extra_overflow_items;
            let est = estimate_expanded_width(
                initial_slice,
                has_ovf,
                spec,
                cfg.spacing,
                effective_height,
            );
            if est > available {
                effective_display_mode = ConnectedGroupDisplayMode::IconOnly;
            }
        }
    }

    // Step 3: `auto_overflow` width budget calculation
    if cfg.auto_overflow
        && cfg.axis == ConnectedGroupAxis::Horizontal
        && let Some(available) = cfg.available_width
        && available.is_finite()
        && !cfg.items.is_empty()
    {
        let overflow_btn_width = effective_height + 6.0;
        let has_visible_labels = cfg.items.iter().any(|it| {
            let sel = model.selected_ids.contains(&it.id);
            should_show_label(it, effective_display_mode, sel)
        });
        let item_budget = cfg
            .min_overflow_item_width
            .unwrap_or(if has_visible_labels {
                88.0
            } else {
                overflow_btn_width
            });
        let total_slots = cfg.items.len() + usize::from(cfg.has_extra_overflow_items);
        let estimated_full = (cfg.items.len() as f64) * item_budget
            + if cfg.has_extra_overflow_items {
                overflow_btn_width
            } else {
                0.0
            }
            + if total_slots > 1 {
                ((total_slots - 1) as f64) * cfg.spacing
            } else {
                0.0
            };
        if estimated_full > available {
            let budget_for_primary = (available - overflow_btn_width - cfg.spacing).max(0.0);
            let fit_count = ((budget_for_primary + cfg.spacing) / (item_budget + cfg.spacing))
                .floor() as isize;
            let clamped = fit_count.clamp(1, cfg.items.len() as isize) as usize;
            cap = cap.min(clamped);
        }
    }

    let visible_slice = &cfg.items[..cap];
    let hidden_slice = &cfg.items[cap..];
    let has_overflow = !hidden_slice.is_empty() || cfg.has_extra_overflow_items;
    let total_rendered = visible_slice.len() + usize::from(has_overflow);

    let visible_segments = visible_slice
        .iter()
        .enumerate()
        .map(|(idx, item)| {
            let pos = resolve_position(idx, total_rendered);
            let selected = model.selected_ids.contains(&item.id);
            let pressed = item.enabled && model.pressed_id.as_deref() == Some(item.id.as_str());
            let hovered = item.enabled && model.hovered_id.as_deref() == Some(item.id.as_str());
            let corners = item.corners_override.unwrap_or_else(|| {
                ConnectedGroupCorners::resolve(
                    pos,
                    cfg.axis,
                    cfg.outer_corner,
                    inner_corner,
                    cfg.selected_corner,
                    pressed_inner,
                    cfg.pressed_outer_corner,
                    selected,
                    pressed,
                    hovered,
                    cfg.rtl,
                )
            });
            ConnectedGroupSegmentView {
                id: item.id.clone(),
                position: pos,
                selected,
                enabled: item.enabled,
                pressed,
                hovered,
                show_label: should_show_label(item, effective_display_mode, selected),
                show_checkmark: cfg.show_selected_checkmark && selected && !item.has_icon,
                corners,
            }
        })
        .collect();

    let hidden_ids = hidden_slice.iter().map(|it| it.id.clone()).collect();
    let overflow_selected = hidden_slice
        .iter()
        .any(|it| model.selected_ids.contains(&it.id))
        || model.overflow_open;
    let (overflow_position, overflow_corners) = if has_overflow {
        let pos = resolve_position(visible_slice.len(), total_rendered);
        let corners = ConnectedGroupCorners::resolve(
            pos,
            cfg.axis,
            cfg.outer_corner,
            inner_corner,
            cfg.selected_corner,
            pressed_inner,
            cfg.pressed_outer_corner,
            overflow_selected,
            false,
            false,
            cfg.rtl,
        );
        (Some(pos), Some(corners))
    } else {
        (None, None)
    };

    ConnectedGroupView {
        visible_segments,
        hidden_ids,
        has_overflow,
        overflow_open: has_overflow && model.overflow_open,
        overflow_selected,
        overflow_position,
        overflow_corners,
        effective_display_mode,
        selected_ids: model.selected_ids.iter().cloned().collect(),
        size_spec: spec,
        effective_height,
    }
}

impl App for ConnectedGroup {
    type Model = ConnectedGroupModel;
    type ViewModel = Revisioned<ConnectedGroupView>;
    type Event = ConnectedGroupEvent;
    type Effect = VenireEffect;

    fn update(
        &self,
        event: Self::Event,
        model: &mut Self::Model,
    ) -> Command<Self::Effect, Self::Event> {
        let force_render = matches!(event, ConnectedGroupEvent::Configure { .. });
        match event {
            ConnectedGroupEvent::Configure { config } => {
                model.selected_ids = config.initial_selected.iter().cloned().collect();
                model.pressed_id = None;
                model.hovered_id = None;
                model.overflow_open = false;
                model.config = config;
            }
            ConnectedGroupEvent::Select { id } => {
                let Some(item) = model.config.items.iter().find(|it| it.id == id) else {
                    return Command::done();
                };
                if !item.enabled {
                    return Command::done();
                }
                match model.config.selection_mode {
                    ConnectedGroupSelectionMode::Action => {
                        model.overflow_open = false;
                    }
                    ConnectedGroupSelectionMode::Single => {
                        model.selected_ids.clear();
                        model.selected_ids.insert(id);
                        model.overflow_open = false;
                    }
                    ConnectedGroupSelectionMode::Multi { empty_allowed } => {
                        if model.selected_ids.contains(&id) {
                            if model.selected_ids.len() > 1 || empty_allowed {
                                model.selected_ids.remove(&id);
                            }
                        } else {
                            model.selected_ids.insert(id);
                        }
                    }
                }
            }
            ConnectedGroupEvent::SetPressed { id } => {
                if let Some(ref target) = id
                    && !model
                        .config
                        .items
                        .iter()
                        .any(|it| &it.id == target && it.enabled)
                {
                    return Command::done();
                }
                model.pressed_id = id;
            }
            ConnectedGroupEvent::SetHovered { id } => {
                if let Some(ref target) = id
                    && !model
                        .config
                        .items
                        .iter()
                        .any(|it| &it.id == target && it.enabled)
                {
                    return Command::done();
                }
                model.hovered_id = id;
            }
            ConnectedGroupEvent::ToggleOverflow => {
                model.overflow_open = !model.overflow_open;
            }
            ConnectedGroupEvent::SetOverflowOpen { open } => {
                model.overflow_open = open;
            }
            ConnectedGroupEvent::UpdateAvailableWidth { width } => {
                model.config.available_width = width;
            }
            ConnectedGroupEvent::SetDisplayMode { mode } => {
                model.config.display_mode = mode;
            }
            ConnectedGroupEvent::Reset => {
                model.selected_ids = model.config.initial_selected.iter().cloned().collect();
                model.pressed_id = None;
                model.hovered_id = None;
                model.overflow_open = false;
            }
        }

        let next = project(model);
        if !force_render && next == model.view {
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

pub struct ConnectedGroupRuntime(Core<ConnectedGroup>);

impl Default for ConnectedGroupRuntime {
    fn default() -> Self {
        Self(Core::new())
    }
}

impl ConnectedGroupRuntime {
    pub fn dispatch(&mut self, event: ConnectedGroupEvent) -> Option<Revisioned<ConnectedGroupView>> {
        let is_configure = matches!(event, ConnectedGroupEvent::Configure { .. });
        let effects = self.0.process_event(event);
        (is_configure || !effects.is_empty()).then(|| self.0.view())
    }

    pub fn view(&self) -> Revisioned<ConnectedGroupView> {
        self.0.view()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_items() -> Vec<ConnectedGroupItemInput> {
        vec![
            ConnectedGroupItemInput {
                id: "home".into(),
                label: Some("首页".into()),
                has_icon: true,
                enabled: true,
                corners_override: None,
            },
            ConnectedGroupItemInput {
                id: "discover".into(),
                label: Some("发现".into()),
                has_icon: true,
                enabled: true,
                corners_override: None,
            },
            ConnectedGroupItemInput {
                id: "search".into(),
                label: Some("搜索".into()),
                has_icon: true,
                enabled: true,
                corners_override: None,
            },
            ConnectedGroupItemInput {
                id: "me".into(),
                label: Some("我的".into()),
                has_icon: true,
                enabled: true,
                corners_override: None,
            },
            ConnectedGroupItemInput {
                id: "settings".into(),
                label: Some("设置".into()),
                has_icon: true,
                enabled: false,
                corners_override: None,
            },
        ]
    }

    #[test]
    fn derives_single_leading_middle_trailing_topology() {
        assert_eq!(resolve_position(0, 1), ConnectedGroupPosition::Single);
        assert_eq!(resolve_position(0, 4), ConnectedGroupPosition::Leading);
        assert_eq!(resolve_position(1, 4), ConnectedGroupPosition::Middle);
        assert_eq!(resolve_position(2, 4), ConnectedGroupPosition::Middle);
        assert_eq!(resolve_position(3, 4), ConnectedGroupPosition::Trailing);
    }

    #[test]
    fn resolves_four_corners_with_priority_and_rtl_symmetry() {
        let leading = ConnectedGroupCorners::resolve(
            ConnectedGroupPosition::Leading,
            ConnectedGroupAxis::Horizontal,
            999.0,
            8.0,
            999.0,
            4.0,
            12.0,
            false,
            false,
            false,
            false,
        );
        let trailing = ConnectedGroupCorners::resolve(
            ConnectedGroupPosition::Trailing,
            ConnectedGroupAxis::Horizontal,
            999.0,
            8.0,
            999.0,
            4.0,
            12.0,
            false,
            false,
            false,
            false,
        );
        assert_eq!(leading.top_left, trailing.top_right);
        assert_eq!(leading.bottom_left, trailing.bottom_right);
        assert_eq!(leading.top_right, 8.0);

        let rtl_leading = ConnectedGroupCorners::resolve(
            ConnectedGroupPosition::Leading,
            ConnectedGroupAxis::Horizontal,
            999.0,
            8.0,
            999.0,
            4.0,
            12.0,
            false,
            false,
            false,
            true,
        );
        assert_eq!(rtl_leading, trailing);

        // Pressed beats selected
        let pressed = ConnectedGroupCorners::resolve(
            ConnectedGroupPosition::Leading,
            ConnectedGroupAxis::Horizontal,
            999.0,
            8.0,
            999.0,
            4.0,
            12.0,
            true,
            true,
            true,
            false,
        );
        assert_eq!(pressed.top_left, 12.0);
        assert_eq!(pressed.top_right, 4.0);
    }

    #[test]
    fn size_specs_scale_monotonically_and_match_flutter_baselines() {
        let sizes = [
            ConnectedGroupSize::Xs,
            ConnectedGroupSize::S,
            ConnectedGroupSize::M,
            ConnectedGroupSize::L,
            ConnectedGroupSize::Xl,
        ];
        for pair in sizes.windows(2) {
            let prev = pair[0].spec();
            let curr = pair[1].spec();
            assert!(curr.height > prev.height);
            assert!(curr.horizontal_padding > prev.horizontal_padding);
            assert!(curr.icon_size > prev.icon_size);
            assert!(curr.font_size > prev.font_size);
        }
        assert_eq!(ConnectedGroupSize::Xs.spec().height, 32.0);
        assert_eq!(ConnectedGroupSize::M.spec().height, 40.0);
        assert_eq!(ConnectedGroupSize::Xl.spec().height, 56.0);
    }

    #[test]
    fn single_select_ignores_disabled_and_closes_overflow() {
        let mut rt = ConnectedGroupRuntime::default();
        let initial = rt
            .dispatch(ConnectedGroupEvent::Configure {
                config: ConnectedGroupConfig {
                    items: sample_items(),
                    initial_selected: vec!["home".into()],
                    max_visible_items: Some(3),
                    ..Default::default()
                },
            })
            .expect("configure emits initial view");
        assert_eq!(initial.value.visible_segments.len(), 3);
        assert_eq!(initial.value.hidden_ids, vec!["me", "settings"]);
        assert!(initial.value.has_overflow);
        assert_eq!(
            initial.value.overflow_position,
            Some(ConnectedGroupPosition::Trailing)
        );

        let rev1 = initial.revision;
        let toggled = rt.dispatch(ConnectedGroupEvent::ToggleOverflow).unwrap();
        assert!(toggled.value.overflow_open);
        assert!(toggled.revision > rev1);

        // Disabled item must not update selection or emit a new revision
        assert!(
            rt.dispatch(ConnectedGroupEvent::Select {
                id: "settings".into()
            })
            .is_none()
        );
        assert_eq!(rt.view().value.selected_ids, vec!["home"]);

        // Selecting a valid item switches selection and closes overflow
        let switched = rt
            .dispatch(ConnectedGroupEvent::Select {
                id: "discover".into(),
            })
            .unwrap();
        assert_eq!(switched.value.selected_ids, vec!["discover"]);
        assert!(!switched.value.overflow_open);
    }

    #[test]
    fn multi_select_enforces_empty_allowed_guard() {
        let mut rt = ConnectedGroupRuntime::default();
        rt.dispatch(ConnectedGroupEvent::Configure {
            config: ConnectedGroupConfig {
                items: sample_items(),
                initial_selected: vec!["home".into()],
                selection_mode: ConnectedGroupSelectionMode::Multi {
                    empty_allowed: false,
                },
                ..Default::default()
            },
        });
        // Cannot deselect the last remaining selected item
        assert!(
            rt.dispatch(ConnectedGroupEvent::Select { id: "home".into() })
                .is_none()
        );
        assert_eq!(rt.view().value.selected_ids, vec!["home"]);

        // Can add another and then remove the first
        let added = rt
            .dispatch(ConnectedGroupEvent::Select {
                id: "search".into(),
            })
            .unwrap();
        assert_eq!(added.value.selected_ids, vec!["home", "search"]);

        let removed = rt
            .dispatch(ConnectedGroupEvent::Select { id: "home".into() })
            .unwrap();
        assert_eq!(removed.value.selected_ids, vec!["search"]);
    }

    #[test]
    fn narrow_width_collapses_labels_to_icon_only() {
        let mut rt = ConnectedGroupRuntime::default();
        let snap = rt
            .dispatch(ConnectedGroupEvent::Configure {
                config: ConnectedGroupConfig {
                    items: sample_items(),
                    initial_selected: vec!["home".into()],
                    max_visible_items: Some(3),
                    available_width: Some(180.0),
                    ..Default::default()
                },
            })
            .unwrap();
        assert_eq!(
            snap.value.effective_display_mode,
            ConnectedGroupDisplayMode::IconOnly
        );
        assert!(snap.value.visible_segments.iter().all(|s| !s.show_label));

        let expanded = rt
            .dispatch(ConnectedGroupEvent::UpdateAvailableWidth { width: Some(600.0) })
            .unwrap();
        assert_eq!(
            expanded.value.effective_display_mode,
            ConnectedGroupDisplayMode::Expanded
        );
        assert!(expanded.value.visible_segments.iter().all(|s| s.show_label));
    }

    #[test]
    fn display_mode_wire_aliases_match_flutter() {
        assert_eq!(
            ConnectedGroupDisplayMode::from_wire("compact", ConnectedGroupDisplayMode::Expanded),
            ConnectedGroupDisplayMode::IconOnly
        );
        assert_eq!(
            ConnectedGroupDisplayMode::from_wire(
                "selectedOnly",
                ConnectedGroupDisplayMode::Expanded
            ),
            ConnectedGroupDisplayMode::SelectedLabel
        );
        assert_eq!(
            ConnectedGroupDisplayMode::from_wire("unknown", ConnectedGroupDisplayMode::Expanded),
            ConnectedGroupDisplayMode::Expanded
        );
    }
}
