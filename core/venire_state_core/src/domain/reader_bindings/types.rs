//! Public Crux Event, Effect, and ViewModel types for `reader_bindings` (`NSH-94`).

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;

use crate::domain::reader_wheel::WheelPaging;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ReaderBindingsTab {
    #[default]
    Keyboard,
    Radial,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ActionGroup {
    #[default]
    All,
    Navigation,
    View,
    Reader,
    Video,
    Global,
}

impl ActionGroup {
    pub fn classify(action_id: &str, category: &str) -> Self {
        if action_id.starts_with("video.") || category == "video" {
            return Self::Video;
        }
        if matches!(
            action_id,
            "reader.next-page"
                | "reader.previous-page"
                | "reader.page-left"
                | "reader.page-right"
                | "reader.first-page"
                | "reader.last-page"
                | "reader.next-chapter"
                | "reader.previous-chapter"
                | "reader.back"
        ) || category == "navigation"
        {
            return Self::Navigation;
        }
        if matches!(
            action_id,
            "reader.zoom-in"
                | "reader.zoom-out"
                | "reader.fit-window"
                | "reader.actual-size"
                | "reader.reset-view"
                | "reader.rotate-clockwise"
                | "reader.rotate-180"
                | "reader.fullscreen"
        ) || category == "view"
        {
            return Self::View;
        }
        if action_id.starts_with("reader.") || action_id.starts_with("radial.") {
            return Self::Reader;
        }
        Self::Global
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum GridDevice {
    #[default]
    Mouse,
    Touch,
}

impl GridDevice {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Mouse => "mouse",
            Self::Touch => "touch",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BindingConflictItem {
    pub context: String,
    pub input_key: String,
    pub binding_ids: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActionCatalogItem {
    pub id: String,
    #[serde(default)]
    pub label: String,
    #[serde(default)]
    pub category: String,
    #[serde(default)]
    pub category_label: String,
    #[serde(default = "default_true")]
    pub implemented: bool,
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum ReaderBindingsEvent {
    Hydrate {
        bindings: Vec<Value>,
        radial_config: Value,
        catalog: Vec<ActionCatalogItem>,
        #[serde(default = "default_true")]
        bindings_runtime: bool,
        #[serde(default)]
        invert_wheel_direction: bool,
        #[serde(default)]
        wheel_paging: WheelPaging,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    SetTab {
        tab: ReaderBindingsTab,
    },
    SetRuntimeEnabled {
        enabled: bool,
    },
    SetInvertWheelDirection {
        inverted: bool,
    },
    SetWheelPaging {
        paging: WheelPaging,
    },
    ResetWheelPaging,
    SetGridDevice {
        device: GridDevice,
    },
    SelectGridArea {
        area: Option<String>,
    },
    AssignNineGridCell {
        area: String,
        action_id: Option<String>,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    SetSecondaryClick {
        action_id: String,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    SetSearchQuery {
        query: String,
    },
    SetActionGroup {
        group: ActionGroup,
    },
    SetContextFilter {
        context: String,
    },
    ToggleBoundOnly,
    ResetFilters,
    SelectAction {
        action_id: String,
    },
    ToggleExpandBinding {
        binding_id: String,
    },
    AddBinding {
        action_id: String,
        device: String,
        new_id: String,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    UpdateBinding {
        binding: Value,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    ToggleBindingEnabled {
        binding_id: String,
        enabled: bool,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    ToggleBindingIgnoreRepeat {
        binding_id: String,
        ignore_repeat: bool,
    },
    RemoveBinding {
        binding_id: String,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    CopyBindingToContext {
        binding_id: String,
        target_context: String,
        new_id: String,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    AddFollowUpAction {
        binding_id: String,
        action_id: String,
    },
    UpdateFollowUpAction {
        binding_id: String,
        index: usize,
        action_id: String,
    },
    MoveFollowUpAction {
        binding_id: String,
        index: usize,
        delta: i32,
    },
    RemoveFollowUpAction {
        binding_id: String,
        index: usize,
    },
    ApplyPreset {
        bindings: Vec<Value>,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    ApplyImportedBundle {
        bindings: Vec<Value>,
        radial_config: Option<Value>,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    RestoreFactory {
        bindings: Vec<Value>,
        radial_config: Value,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    DiscardChanges,
    MarkSaved,
    // ── Radial Editor Events ────────────────────────────────────────────────
    SetRadialEnabled {
        enabled: bool,
    },
    SelectRadialMenu {
        menu_id: String,
    },
    SetRadialLayerCount {
        layer_count: u8,
    },
    SetRadialGeometry {
        radius: Option<f64>,
        start_angle: Option<f64>,
        variant: Option<String>,
    },
    RenameRadialMenu {
        name: String,
    },
    AddRadialMenu {
        menu_id: String,
        name: String,
    },
    DeleteRadialMenu {
        menu_id: String,
    },
    SelectRadialItem {
        item_id: Option<String>,
    },
    AddRadialItemAtSlot {
        level: u8,
        slot_index: usize,
        item_id: String,
        label: String,
        action_id: String,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    BindRadialItemAction {
        item_id: String,
        action_id: String,
        label_override: Option<String>,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    PatchRadialItem {
        item_id: String,
        label: Option<String>,
        disabled: Option<bool>,
        move_to_menu_id: Option<String>,
    },
    ShiftRadialItem {
        item_id: String,
        delta: i32,
    },
    DeleteRadialItem {
        item_id: String,
        #[serde(default)]
        conflicts: Vec<BindingConflictItem>,
    },
    SetConflicts {
        conflicts: Vec<BindingConflictItem>,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ReaderBindingsEffect {
    PersistBundle,
    PublishLiveRuntime,
    Notify { message: String },
}


#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectedActionRow {
    pub id: String,
    pub label: String,
    pub group: ActionGroup,
    pub implemented: bool,
    pub binding_count: usize,
    pub has_conflict: bool,
    pub badges: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RadialMenuSummary {
    pub id: String,
    pub name: String,
    pub item_count: usize,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReaderBindingsView {
    pub tab: ReaderBindingsTab,
    pub bindings_runtime: bool,
    pub invert_wheel_direction: bool,
    pub wheel_paging: WheelPaging,
    pub dirty: bool,
    pub can_save: bool,
    pub conflict_count: usize,
    pub conflicts: Vec<BindingConflictItem>,
    pub conflict_binding_ids: Vec<String>,
    pub search_query: String,
    pub action_group: ActionGroup,
    pub context_filter: String,
    pub bound_only: bool,
    pub grid_device: GridDevice,
    pub selected_grid_area: Option<String>,
    pub nine_grid_map: BTreeMap<String, Option<String>>,
    pub secondary_click_action: Option<String>,
    pub selected_action_id: Option<String>,
    pub expanded_binding_id: Option<String>,
    pub visible_actions: Vec<ProjectedActionRow>,
    pub selected_action_bindings: Vec<Value>,
    pub total_binding_count: usize,
    pub radial_enabled: bool,
    pub radial_active_menu_id: String,
    pub radial_layer_count: u8,
    pub radial_radius: f64,
    pub radial_start_angle: f64,
    pub radial_variant: String,
    pub radial_menus: Vec<RadialMenuSummary>,
    pub selected_radial_item_id: Option<String>,
    pub selected_radial_item: Option<Value>,
    pub status_message: Option<String>,
}

