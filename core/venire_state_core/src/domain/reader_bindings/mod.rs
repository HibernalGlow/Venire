//! Venire Reader operation bindings, 3×3 nine-grid & radial editor Crux domain (`NSH-94`).
//!
//! 100% framework-agnostic Rust core (`Event -> Model -> Effect -> ViewModel`,
//! monotonically increasing `revision: u64`, error atomicity).
//! Ported from `vendor/rossi/lib/page/setting/operation_binding/`.

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

use crate::domain::reader_wheel::WheelPaging;
use crate::revision::{Revisioned, StateError};

pub const BACK: &str = "reader.back";
pub const MAX_FOLLOW_UP_ACTIONS: usize = 7;

pub const NINE_GRID_AREAS: [&str; 9] = [
    "top-left",
    "top-center",
    "top-right",
    "middle-left",
    "middle-center",
    "middle-right",
    "bottom-left",
    "bottom-center",
    "bottom-right",
];

pub fn reader_defaults(rows: &mut Value) {
    let Some(rows) = rows.as_array_mut() else {
        return;
    };
    // Migrate only the unchanged factory gesture. Deleted, disabled, remapped
    // or extended rows (including explicit radial menus) stay user-owned.
    for row in rows {
        if row["id"] == "legacy-radial-open-default-reader-0"
            && row["action"] == "radial.open-default"
            && row["context"] == "reader"
            && row["enabled"] == true
            && row["input"]["device"] == "mouse"
            && row["input"]["button"] == 2
            && row["input"]["action"] == "press"
            && row["input"]["area"].is_null()
            && row["followUpActions"].as_array().is_none_or(Vec::is_empty)
        {
            row["id"] = json!("venire-reader-back-secondary");
            row["action"] = json!(BACK);
        }
    }
}


mod types;
mod view;
#[cfg(test)]
mod tests;

pub use types::*;
use view::{default_binding_input, is_grid_tap, is_secondary_click};

#[derive(Debug, Clone)]
pub struct ReaderBindingsState {
    revision: u64,
    pub tab: ReaderBindingsTab,
    pub bindings_runtime: bool,
    pub invert_wheel_direction: bool,
    pub wheel_paging: WheelPaging,
    pub bindings: Vec<Value>,
    pub radial_config: Value,
    pub catalog: Vec<ActionCatalogItem>,
    pub conflicts: Vec<BindingConflictItem>,
    pub dirty: bool,
    pub search_query: String,
    pub action_group: ActionGroup,
    pub context_filter: String,
    pub bound_only: bool,
    pub grid_device: GridDevice,
    pub selected_grid_area: Option<String>,
    pub selected_action_id: Option<String>,
    pub expanded_binding_id: Option<String>,
    pub selected_radial_item_id: Option<String>,
    pub status_message: Option<String>,
    // Persisted snapshot for clean DiscardChanges
    persisted_bindings: Vec<Value>,
    persisted_radial: Value,
    persisted_runtime: bool,
    persisted_invert_wheel: bool,
    persisted_wheel_paging: WheelPaging,
}

impl Default for ReaderBindingsState {
    fn default() -> Self {
        Self {
            revision: 0,
            tab: ReaderBindingsTab::Keyboard,
            bindings_runtime: true,
            invert_wheel_direction: false,
            wheel_paging: WheelPaging::default(),
            bindings: Vec::new(),
            radial_config: default_radial_value(),
            catalog: Vec::new(),
            conflicts: Vec::new(),
            dirty: false,
            search_query: String::new(),
            action_group: ActionGroup::All,
            context_filter: String::new(),
            bound_only: false,
            grid_device: GridDevice::Mouse,
            selected_grid_area: None,
            selected_action_id: None,
            expanded_binding_id: None,
            selected_radial_item_id: None,
            status_message: None,
            persisted_bindings: Vec::new(),
            persisted_radial: default_radial_value(),
            persisted_runtime: true,
            persisted_invert_wheel: false,
            persisted_wheel_paging: WheelPaging::default(),
        }
    }
}

fn default_radial_value() -> Value {
    json!({
        "enabled": true,
        "activeMenuId": "default",
        "layerCount": 1,
        "radius": 120.0,
        "innerRadius": 40.0,
        "startAngle": -90.0,
        "variant": "slice",
        "menus": [
            { "id": "default", "name": "默认轮盘", "layers": [[]] }
        ]
    })
}


impl ReaderBindingsState {
    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn validate(&self, event: &ReaderBindingsEvent) -> Result<(), StateError> {
        match event {
            ReaderBindingsEvent::MarkSaved => {
                if !self.conflicts.is_empty() {
                    return Err(StateError::InvalidTransition {
                        domain: "reader_bindings".into(),
                        from: format!("conflicts({})", self.conflicts.len()),
                        to: "saved".into(),
                    });
                }
                Ok(())
            }
            ReaderBindingsEvent::AssignNineGridCell { area, .. } => {
                if !NINE_GRID_AREAS.contains(&area.as_str()) {
                    return Err(StateError::EmptyIdentifier {
                        field: "nine_grid_area".into(),
                    });
                }
                Ok(())
            }
            ReaderBindingsEvent::AddBinding {
                action_id, new_id, ..
            } => {
                if action_id.trim().is_empty() || new_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "binding_id".into(),
                    });
                }
                Ok(())
            }
            ReaderBindingsEvent::AddFollowUpAction {
                binding_id,
                action_id,
            } => {
                if action_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "follow_up_action".into(),
                    });
                }
                let row = self
                    .bindings
                    .iter()
                    .find(|b| b["id"].as_str() == Some(binding_id.as_str()))
                    .ok_or_else(|| StateError::EmptyIdentifier {
                        field: "binding_id".into(),
                    })?;
                let current_len = row["followUpActions"].as_array().map_or(0, Vec::len);
                if current_len >= MAX_FOLLOW_UP_ACTIONS {
                    return Err(StateError::InvalidTransition {
                        domain: "reader_bindings".into(),
                        from: format!("follow_ups({current_len})"),
                        to: format!("follow_ups({})", current_len + 1),
                    });
                }
                Ok(())
            }
            ReaderBindingsEvent::SetRadialLayerCount { layer_count } => {
                if !(1..=3).contains(layer_count) {
                    return Err(StateError::InvalidTransition {
                        domain: "reader_bindings".into(),
                        from: "radial_layers".into(),
                        to: format!("{layer_count}"),
                    });
                }
                Ok(())
            }
            ReaderBindingsEvent::SetRadialGeometry {
                radius,
                start_angle,
                variant,
            } => {
                if let Some(r) = radius
                    && !(*r >= 60.0 && *r <= 300.0)
                {
                    return Err(StateError::InvalidTransition {
                        domain: "reader_bindings".into(),
                        from: "radial_radius".into(),
                        to: format!("{r}"),
                    });
                }
                if let Some(a) = start_angle
                    && !(*a >= -180.0 && *a <= 180.0)
                {
                    return Err(StateError::InvalidTransition {
                        domain: "reader_bindings".into(),
                        from: "radial_start_angle".into(),
                        to: format!("{a}"),
                    });
                }
                if let Some(v) = variant
                    && v != "slice"
                    && v != "bubble"
                {
                    return Err(StateError::InvalidTransition {
                        domain: "reader_bindings".into(),
                        from: "radial_variant".into(),
                        to: v.clone(),
                    });
                }
                Ok(())
            }
            ReaderBindingsEvent::DeleteRadialMenu { .. } => {
                let count = self.radial_config["menus"].as_array().map_or(0, Vec::len);
                if count <= 1 {
                    return Err(StateError::InvalidTransition {
                        domain: "reader_bindings".into(),
                        from: "radial_menus(1)".into(),
                        to: "radial_menus(0)".into(),
                    });
                }
                Ok(())
            }
            ReaderBindingsEvent::AddRadialMenu { menu_id, name } => {
                if menu_id.trim().is_empty() || name.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "radial_menu".into(),
                    });
                }
                Ok(())
            }
            ReaderBindingsEvent::AddRadialItemAtSlot { level, item_id, .. } => {
                if !(1..=3).contains(level) || item_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "radial_item".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(
        &mut self,
        event: ReaderBindingsEvent,
    ) -> Result<Vec<ReaderBindingsEffect>, StateError> {
        self.validate(&event)?;
        let mut effects = Vec::new();
        let mut changed = true;

        match event {
            ReaderBindingsEvent::Hydrate {
                bindings,
                radial_config,
                catalog,
                bindings_runtime,
                invert_wheel_direction,
                wheel_paging,
                conflicts,
            } => {
                self.bindings = bindings.clone();
                self.persisted_bindings = bindings;
                self.radial_config = radial_config.clone();
                self.persisted_radial = radial_config;
                self.catalog = catalog;
                self.bindings_runtime = bindings_runtime;
                self.persisted_runtime = bindings_runtime;
                self.invert_wheel_direction = invert_wheel_direction;
                self.persisted_invert_wheel = invert_wheel_direction;
                self.wheel_paging = wheel_paging.clamp();
                self.persisted_wheel_paging = self.wheel_paging;
                self.conflicts = conflicts;
                self.dirty = false;
                self.status_message = None;
                if self.selected_action_id.is_none() {
                    self.selected_action_id = self.catalog.first().map(|c| c.id.clone());
                }
            }
            ReaderBindingsEvent::SetTab { tab } => {
                self.tab = tab;
            }
            ReaderBindingsEvent::SetRuntimeEnabled { enabled } => {
                self.bindings_runtime = enabled;
                self.dirty = true;
            }
            ReaderBindingsEvent::SetInvertWheelDirection { inverted } => {
                self.invert_wheel_direction = inverted;
                self.dirty = true;
            }
            ReaderBindingsEvent::SetWheelPaging { paging } => {
                self.wheel_paging = paging.clamp();
                self.dirty = true;
                self.status_message = None;
            }
            ReaderBindingsEvent::ResetWheelPaging => {
                self.wheel_paging = WheelPaging::default();
                self.dirty = true;
                self.status_message = Some("已恢复默认滚轮参数".into());
            }
            ReaderBindingsEvent::SetGridDevice { device } => {
                self.grid_device = device;
                self.selected_grid_area = None;
            }
            ReaderBindingsEvent::SelectGridArea { area } => {
                self.selected_grid_area = if self.selected_grid_area == area {
                    None
                } else {
                    area
                };
            }
            ReaderBindingsEvent::AssignNineGridCell {
                area,
                action_id,
                conflicts,
            } => {
                let device = self.grid_device.as_str();
                self.bindings.retain(|b| {
                    !(b["context"].as_str() == Some("reader")
                        && is_grid_tap(&b["input"], device)
                        && b["input"]["area"].as_str() == Some(area.as_str()))
                });
                if let Some(act) = action_id.filter(|s| !s.trim().is_empty()) {
                    let input = if device == "touch" {
                        json!({ "device": "touch", "area": area, "gesture": "tap", "fingers": 1 })
                    } else {
                        json!({ "device": "mouse", "area": area, "button": 0, "action": "click" })
                    };
                    self.bindings.push(json!({
                        "id": format!("custom-nine-grid-{device}-{area}"),
                        "action": act,
                        "context": "reader",
                        "enabled": true,
                        "ignoreRepeat": false,
                        "input": input,
                    }));
                }
                self.selected_grid_area = None;
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::SetSecondaryClick {
                action_id,
                conflicts,
            } => {
                if let Some(row) = self.bindings.iter_mut().find(|b| is_secondary_click(b)) {
                    row["action"] = json!(action_id);
                    row["enabled"] = json!(true);
                } else {
                    self.bindings.push(json!({
                        "id": "venire-reader-back-secondary",
                        "context": "reader",
                        "action": action_id,
                        "enabled": true,
                        "input": { "device": "mouse", "button": 2, "action": "press" }
                    }));
                }
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::SetSearchQuery { query } => {
                self.search_query = query;
            }
            ReaderBindingsEvent::SetActionGroup { group } => {
                self.action_group = group;
                self.search_query.clear();
            }
            ReaderBindingsEvent::SetContextFilter { context } => {
                self.context_filter = context;
            }
            ReaderBindingsEvent::ToggleBoundOnly => {
                self.bound_only = !self.bound_only;
            }
            ReaderBindingsEvent::ResetFilters => {
                self.search_query.clear();
                self.action_group = ActionGroup::All;
                self.context_filter.clear();
                self.bound_only = false;
            }
            ReaderBindingsEvent::SelectAction { action_id } => {
                self.selected_action_id = Some(action_id);
            }
            ReaderBindingsEvent::ToggleExpandBinding { binding_id } => {
                if self.expanded_binding_id.as_deref() == Some(binding_id.as_str()) {
                    self.expanded_binding_id = None;
                } else {
                    self.expanded_binding_id = Some(binding_id);
                }
            }
            ReaderBindingsEvent::AddBinding {
                action_id,
                device,
                new_id,
                conflicts,
            } => {
                let ctx = if !self.context_filter.is_empty() && self.context_filter != "all" {
                    self.context_filter.clone()
                } else if action_id.starts_with("video.") {
                    "video".into()
                } else if action_id.starts_with("reader.") || action_id.starts_with("radial.") {
                    "reader".into()
                } else {
                    "global".into()
                };
                self.bindings.push(json!({
                    "id": new_id,
                    "action": action_id,
                    "context": ctx,
                    "enabled": true,
                    "ignoreRepeat": false,
                    "input": default_binding_input(&device),
                }));
                self.expanded_binding_id = Some(new_id);
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::UpdateBinding { binding, conflicts } => {
                let target_id = binding["id"].as_str().unwrap_or_default().to_string();
                if let Some(row) = self
                    .bindings
                    .iter_mut()
                    .find(|b| b["id"].as_str() == Some(target_id.as_str()))
                {
                    *row = binding;
                } else {
                    self.bindings.push(binding);
                }
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::ToggleBindingEnabled {
                binding_id,
                enabled,
                conflicts,
            } => {
                if let Some(row) = self
                    .bindings
                    .iter_mut()
                    .find(|b| b["id"].as_str() == Some(binding_id.as_str()))
                {
                    row["enabled"] = json!(enabled);
                }
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::ToggleBindingIgnoreRepeat {
                binding_id,
                ignore_repeat,
            } => {
                if let Some(row) = self
                    .bindings
                    .iter_mut()
                    .find(|b| b["id"].as_str() == Some(binding_id.as_str()))
                {
                    row["ignoreRepeat"] = json!(ignore_repeat);
                    self.dirty = true;
                } else {
                    changed = false;
                }
            }
            ReaderBindingsEvent::RemoveBinding {
                binding_id,
                conflicts,
            } => {
                self.bindings
                    .retain(|b| b["id"].as_str() != Some(binding_id.as_str()));
                if self.expanded_binding_id.as_deref() == Some(binding_id.as_str()) {
                    self.expanded_binding_id = None;
                }
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::CopyBindingToContext {
                binding_id,
                target_context,
                new_id,
                conflicts,
            } => {
                if let Some(orig) = self
                    .bindings
                    .iter()
                    .find(|b| b["id"].as_str() == Some(binding_id.as_str()))
                    .cloned()
                {
                    let mut copy = orig;
                    copy["id"] = json!(new_id);
                    copy["context"] = json!(target_context);
                    self.bindings.push(copy);
                    self.conflicts = conflicts;
                    self.dirty = true;
                } else {
                    changed = false;
                }
            }
            ReaderBindingsEvent::AddFollowUpAction {
                binding_id,
                action_id,
            } => {
                if let Some(row) = self
                    .bindings
                    .iter_mut()
                    .find(|b| b["id"].as_str() == Some(binding_id.as_str()))
                {
                    let arr = row
                        .as_object_mut()
                        .unwrap()
                        .entry("followUpActions")
                        .or_insert_with(|| json!([]));
                    if let Some(list) = arr.as_array_mut() {
                        list.push(json!(action_id));
                        self.dirty = true;
                    }
                }
            }
            ReaderBindingsEvent::UpdateFollowUpAction {
                binding_id,
                index,
                action_id,
            } => {
                if let Some(row) = self
                    .bindings
                    .iter_mut()
                    .find(|b| b["id"].as_str() == Some(binding_id.as_str()))
                    && let Some(list) = row["followUpActions"].as_array_mut()
                    && index < list.len()
                {
                    list[index] = json!(action_id);
                    self.dirty = true;
                } else {
                    changed = false;
                }
            }
            ReaderBindingsEvent::MoveFollowUpAction {
                binding_id,
                index,
                delta,
            } => {
                if let Some(row) = self
                    .bindings
                    .iter_mut()
                    .find(|b| b["id"].as_str() == Some(binding_id.as_str()))
                    && let Some(list) = row["followUpActions"].as_array_mut()
                    && index < list.len()
                {
                    let target = index as isize + delta as isize;
                    if target >= 0 && (target as usize) < list.len() {
                        list.swap(index, target as usize);
                        self.dirty = true;
                    } else {
                        changed = false;
                    }
                } else {
                    changed = false;
                }
            }
            ReaderBindingsEvent::RemoveFollowUpAction { binding_id, index } => {
                if let Some(row) = self
                    .bindings
                    .iter_mut()
                    .find(|b| b["id"].as_str() == Some(binding_id.as_str()))
                    && let Some(list) = row["followUpActions"].as_array_mut()
                    && index < list.len()
                {
                    list.remove(index);
                    self.dirty = true;
                } else {
                    changed = false;
                }
            }
            ReaderBindingsEvent::ApplyPreset {
                bindings,
                conflicts,
            } => {
                self.bindings = bindings;
                self.conflicts = conflicts;
                self.dirty = true;
                self.status_message = Some("已应用预设".into());
            }
            ReaderBindingsEvent::ApplyImportedBundle {
                bindings,
                radial_config,
                conflicts,
            } => {
                self.bindings = bindings;
                if let Some(rc) = radial_config {
                    self.radial_config = rc;
                }
                self.conflicts = conflicts;
                self.dirty = true;
                self.status_message = Some("绑定包已导入并通过校验".into());
            }
            ReaderBindingsEvent::RestoreFactory {
                bindings,
                radial_config,
                conflicts,
            } => {
                self.bindings = bindings;
                self.radial_config = radial_config;
                self.wheel_paging = WheelPaging::default();
                self.conflicts = conflicts;
                self.selected_radial_item_id = None;
                self.expanded_binding_id = None;
                self.dirty = true;
                self.status_message = Some("已恢复出厂默认绑定".into());
            }
            ReaderBindingsEvent::DiscardChanges => {
                self.bindings = self.persisted_bindings.clone();
                self.radial_config = self.persisted_radial.clone();
                self.bindings_runtime = self.persisted_runtime;
                self.invert_wheel_direction = self.persisted_invert_wheel;
                self.wheel_paging = self.persisted_wheel_paging;
                self.dirty = false;
                self.status_message = Some("已放弃未保存的更改".into());
            }
            ReaderBindingsEvent::MarkSaved => {
                self.persisted_bindings = self.bindings.clone();
                self.persisted_radial = self.radial_config.clone();
                self.persisted_runtime = self.bindings_runtime;
                self.persisted_invert_wheel = self.invert_wheel_direction;
                self.persisted_wheel_paging = self.wheel_paging;
                self.dirty = false;
                self.status_message = Some("绑定已保存并实时生效".into());
                effects.push(ReaderBindingsEffect::PersistBundle);
                effects.push(ReaderBindingsEffect::PublishLiveRuntime);
            }
            // ── Radial Editor Mutations ─────────────────────────────────────
            ReaderBindingsEvent::SetRadialEnabled { enabled } => {
                self.radial_config["enabled"] = json!(enabled);
                self.dirty = true;
            }
            ReaderBindingsEvent::SelectRadialMenu { menu_id } => {
                self.radial_config["activeMenuId"] = json!(menu_id);
                self.selected_radial_item_id = None;
                self.dirty = true;
            }
            ReaderBindingsEvent::SetRadialLayerCount { layer_count } => {
                self.radial_config["layerCount"] = json!(layer_count);
                self.dirty = true;
            }
            ReaderBindingsEvent::SetRadialGeometry {
                radius,
                start_angle,
                variant,
            } => {
                if let Some(r) = radius {
                    self.radial_config["radius"] = json!(r);
                }
                if let Some(a) = start_angle {
                    self.radial_config["startAngle"] = json!(a);
                }
                if let Some(v) = variant {
                    self.radial_config["variant"] = json!(v);
                }
                self.dirty = true;
            }
            ReaderBindingsEvent::RenameRadialMenu { name } => {
                let active_id = self.active_radial_menu_id();
                if let Some(menu) = self.find_radial_menu_mut(&active_id) {
                    menu["name"] = json!(name);
                    self.dirty = true;
                } else {
                    changed = false;
                }
            }
            ReaderBindingsEvent::AddRadialMenu { menu_id, name } => {
                if let Some(menus) = self.radial_config["menus"].as_array_mut() {
                    menus.push(json!({
                        "id": menu_id,
                        "name": name,
                        "layers": [[], [], []]
                    }));
                    self.radial_config["activeMenuId"] = json!(menu_id);
                    self.selected_radial_item_id = None;
                    self.dirty = true;
                }
            }
            ReaderBindingsEvent::DeleteRadialMenu { menu_id } => {
                if let Some(menus) = self.radial_config["menus"].as_array_mut() {
                    menus.retain(|m| m["id"].as_str() != Some(menu_id.as_str()));
                    if let Some(first_id) = menus
                        .first()
                        .and_then(|m| m["id"].as_str())
                        .map(str::to_string)
                    {
                        self.radial_config["activeMenuId"] = json!(first_id);
                    }
                    self.bindings.retain(|b| {
                        !(b["input"]["device"].as_str() == Some("radial")
                            && b["input"]["menuId"].as_str() == Some(menu_id.as_str()))
                    });
                    self.selected_radial_item_id = None;
                    self.dirty = true;
                }
            }
            ReaderBindingsEvent::SelectRadialItem { item_id } => {
                self.selected_radial_item_id = item_id;
            }
            ReaderBindingsEvent::AddRadialItemAtSlot {
                level,
                slot_index,
                item_id,
                label,
                action_id,
                conflicts,
            } => {
                let active_id = self.active_radial_menu_id();
                let layer_idx = (level.saturating_sub(1)) as usize;
                if let Some(menu) = self.find_radial_menu_mut(&active_id) {
                    let layers = menu
                        .as_object_mut()
                        .unwrap()
                        .entry("layers")
                        .or_insert_with(|| json!([]));
                    if let Some(arr) = layers.as_array_mut() {
                        while arr.len() <= layer_idx {
                            arr.push(json!([]));
                        }
                        if let Some(layer) = arr[layer_idx].as_array_mut() {
                            layer.push(json!({
                                "id": item_id,
                                "label": label,
                                "slotIndex": slot_index,
                                "disabled": false,
                            }));
                        }
                    }
                }
                self.bindings.push(json!({
                    "id": format!("radial-{active_id}-{item_id}"),
                    "action": action_id,
                    "context": "reader",
                    "enabled": true,
                    "input": {
                        "device": "radial",
                        "menuId": active_id,
                        "itemId": item_id
                    }
                }));
                self.selected_radial_item_id = Some(item_id);
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::BindRadialItemAction {
                item_id,
                action_id,
                label_override,
                conflicts,
            } => {
                let active_id = self.active_radial_menu_id();
                self.bindings.retain(|b| {
                    !(b["input"]["device"].as_str() == Some("radial")
                        && b["input"]["menuId"].as_str() == Some(active_id.as_str())
                        && b["input"]["itemId"].as_str() == Some(item_id.as_str()))
                });
                if !action_id.trim().is_empty() {
                    self.bindings.push(json!({
                        "id": format!("radial-{active_id}-{item_id}"),
                        "action": action_id,
                        "context": "reader",
                        "enabled": true,
                        "input": {
                            "device": "radial",
                            "menuId": active_id,
                            "itemId": item_id
                        }
                    }));
                }
                if let Some(new_label) = label_override
                    && let Some(item) = self.find_radial_item_mut(&active_id, &item_id)
                {
                    item["label"] = json!(new_label);
                }
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::PatchRadialItem {
                item_id,
                label,
                disabled,
                move_to_menu_id,
            } => {
                let active_id = self.active_radial_menu_id();
                if let Some(item) = self.find_radial_item_mut(&active_id, &item_id) {
                    if let Some(l) = label {
                        item["label"] = json!(l);
                    }
                    if let Some(d) = disabled {
                        item["disabled"] = json!(d);
                    }
                    if let Some(target) = move_to_menu_id {
                        if target.is_empty() {
                            if let Some(obj) = item.as_object_mut() {
                                obj.remove("moveToMenuId");
                            }
                        } else {
                            item["moveToMenuId"] = json!(target);
                        }
                    }
                    self.dirty = true;
                } else {
                    changed = false;
                }
            }
            ReaderBindingsEvent::ShiftRadialItem { item_id, delta } => {
                let active_id = self.active_radial_menu_id();
                let mut shifted = false;
                if let Some(menu) = self.find_radial_menu_mut(&active_id)
                    && let Some(layers) = menu["layers"].as_array_mut()
                {
                    for layer in layers.iter_mut() {
                        if let Some(items) = layer.as_array_mut()
                            && let Some(pos) = items
                                .iter()
                                .position(|e| e["id"].as_str() == Some(item_id.as_str()))
                        {
                            let target = pos as isize + delta as isize;
                            if target >= 0 && (target as usize) < items.len() {
                                let a = items[pos]["slotIndex"].as_u64().unwrap_or(pos as u64);
                                let b = items[target as usize]["slotIndex"]
                                    .as_u64()
                                    .unwrap_or(target as u64);
                                items[pos]["slotIndex"] = json!(b);
                                items[target as usize]["slotIndex"] = json!(a);
                                items.swap(pos, target as usize);
                                shifted = true;
                            }
                            break;
                        }
                    }
                }
                if shifted {
                    self.dirty = true;
                } else {
                    changed = false;
                }
            }
            ReaderBindingsEvent::DeleteRadialItem { item_id, conflicts } => {
                let active_id = self.active_radial_menu_id();
                if let Some(menu) = self.find_radial_menu_mut(&active_id)
                    && let Some(layers) = menu["layers"].as_array_mut()
                {
                    for layer in layers.iter_mut() {
                        if let Some(items) = layer.as_array_mut() {
                            items.retain(|e| e["id"].as_str() != Some(item_id.as_str()));
                        }
                    }
                }
                self.bindings.retain(|b| {
                    !(b["input"]["device"].as_str() == Some("radial")
                        && b["input"]["menuId"].as_str() == Some(active_id.as_str())
                        && b["input"]["itemId"].as_str() == Some(item_id.as_str()))
                });
                if self.selected_radial_item_id.as_deref() == Some(item_id.as_str()) {
                    self.selected_radial_item_id = None;
                }
                self.conflicts = conflicts;
                self.dirty = true;
            }
            ReaderBindingsEvent::SetConflicts { conflicts } => {
                self.conflicts = conflicts;
            }
        }

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        Ok(effects)
    }

}
