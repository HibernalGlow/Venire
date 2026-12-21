//! 100% framework-agnostic swimlane layout & interaction geometry core for Venire.
//!
//! Pure Rust port of `flutter/packages/venire_swimlane` with zero UI/Flutter/GPUI
//! dependencies, designed for direct projection into both Flutter and NSH/TSX shells.

pub mod abi;
pub mod dwell;
pub mod lane_focus;
pub mod lane_interaction;
pub mod layout_config;
pub mod panel_bar;
pub mod reveal_zones;
pub mod strip_metrics;
pub mod workhole;

pub use abi::{
    swimlane_dwell_create, swimlane_dwell_dispatch_json, swimlane_dwell_dispose,
    swimlane_focus_offset_json, swimlane_panel_bar_op_json, swimlane_resolve_strip_json,
    swimlane_reveal_zone_op_json,
};
pub use dwell::WorkspaceDwell;
pub use lane_focus::{FocusOffsetParams, WorkspaceLaneFocusGeometry};
pub use lane_interaction::WorkspaceLaneInteraction;
pub use layout_config::{LaneConfig, LaneId, WorkspaceLayoutConfig};
pub use panel_bar::{
    PANEL_BAR_DOCK_THRESHOLD, PanelBarBounds, PanelBarDock, PanelBarLayout, PanelBarMode,
    panel_bar_dock_candidate, panel_bar_floating_offset, panel_bar_percent_from_offset,
};
pub use reveal_zones::{
    RevealCorner, RevealEdge, RevealZoneLimits, WorkspaceRevealZone, WorkspaceRevealZones,
    clamp_reveal_percent, drawn_reveal_zone, resized_reveal_zone, update_reveal_zones_with_link,
};
pub use strip_metrics::{ResolveStripParams, WorkspaceStripMetrics, WorkspaceStripSlot};
pub use workhole::WorkspaceWorkholeSize;
