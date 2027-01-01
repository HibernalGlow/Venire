//! Read-only ViewModel projection & helper utilities for `reader_bindings` (`NSH-94`).

use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

use crate::revision::Revisioned;
use super::{
    ActionGroup, NINE_GRID_AREAS, ProjectedActionRow, RadialMenuSummary, ReaderBindingsState,
    ReaderBindingsView,
};

impl ReaderBindingsState {
    pub fn view(&self) -> Revisioned<ReaderBindingsView> {
        let conflict_ids: BTreeSet<String> = self
            .conflicts
            .iter()
            .flat_map(|c| c.binding_ids.iter().cloned())
            .collect();

        let nine_grid_map = compute_nine_grid_map(&self.bindings, self.grid_device.as_str());
        let secondary_click_action = self
            .bindings
            .iter()
            .find(|b| is_secondary_click(b) && b["enabled"].as_bool() == Some(true))
            .and_then(|b| b["action"].as_str())
            .map(str::to_string);

        let query = self.search_query.trim().to_ascii_lowercase();
        let ctx_filter = self.context_filter.trim();
        let mut implemented_rows = Vec::new();
        let mut unimplemented_rows = Vec::new();

        for item in &self.catalog {
            let group = ActionGroup::classify(&item.id, &item.category);
            if query.is_empty() && self.action_group != ActionGroup::All && group != self.action_group
            {
                continue;
            }
            let matching_rows: Vec<&Value> = self
                .bindings
                .iter()
                .filter(|b| {
                    b["action"].as_str() == Some(item.id.as_str())
                        && (ctx_filter.is_empty()
                            || ctx_filter == "all"
                            || b["context"].as_str() == Some(ctx_filter))
                })
                .collect();

            if (self.bound_only || (!ctx_filter.is_empty() && ctx_filter != "all"))
                && matching_rows.is_empty()
            {
                continue;
            }
            if !query.is_empty() {
                let mut hay = format!(
                    "{} {} {} {}",
                    item.id, item.label, item.category, item.category_label
                )
                .to_ascii_lowercase();
                for r in &matching_rows {
                    hay.push(' ');
                    hay.push_str(&r["context"].as_str().unwrap_or_default().to_ascii_lowercase());
                    hay.push(' ');
                    hay.push_str(&r["input"].to_string().to_ascii_lowercase());
                }
                if !hay.contains(&query) {
                    continue;
                }
            }
            let has_conflict = matching_rows.iter().any(|r| {
                r["id"]
                    .as_str()
                    .is_some_and(|id| conflict_ids.contains(id))
            });
            let badges: Vec<String> = matching_rows
                .iter()
                .take(2)
                .map(|r| summarize_input_badge(&r["input"]))
                .collect();
            let projected = ProjectedActionRow {
                id: item.id.clone(),
                label: if item.label.is_empty() {
                    item.id.clone()
                } else {
                    item.label.clone()
                },
                group,
                implemented: item.implemented,
                binding_count: matching_rows.len(),
                has_conflict,
                badges,
            };
            if item.implemented {
                implemented_rows.push(projected);
            } else {
                unimplemented_rows.push(projected);
            }
        }
        implemented_rows.extend(unimplemented_rows);

        let selected_action_id = self
            .selected_action_id
            .as_ref()
            .filter(|id| implemented_rows.iter().any(|r| &r.id == *id))
            .cloned()
            .or_else(|| implemented_rows.first().map(|r| r.id.clone()));

        let selected_action_bindings = selected_action_id
            .as_ref()
            .map(|act_id| {
                self.bindings
                    .iter()
                    .filter(|b| {
                        b["action"].as_str() == Some(act_id.as_str())
                            && (ctx_filter.is_empty()
                                || ctx_filter == "all"
                                || b["context"].as_str() == Some(ctx_filter))
                    })
                    .cloned()
                    .collect()
            })
            .unwrap_or_default();

        let active_menu_id = self.active_radial_menu_id();
        let radial_menus: Vec<RadialMenuSummary> = self.radial_config["menus"]
            .as_array()
            .into_iter()
            .flatten()
            .map(|m| {
                let item_count = m["layers"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(Value::as_array)
                    .map(Vec::len)
                    .sum();
                RadialMenuSummary {
                    id: m["id"].as_str().unwrap_or_default().to_string(),
                    name: m["name"].as_str().unwrap_or_default().to_string(),
                    item_count,
                }
            })
            .collect();

        let selected_radial_item = self
            .selected_radial_item_id
            .as_deref()
            .and_then(|item_id| self.find_radial_item(&active_menu_id, item_id).cloned());

        let data = ReaderBindingsView {
            tab: self.tab,
            bindings_runtime: self.bindings_runtime,
            invert_wheel_direction: self.invert_wheel_direction,
            wheel_paging: self.wheel_paging,
            dirty: self.dirty,
            can_save: self.conflicts.is_empty(),
            conflict_count: self.conflicts.len(),
            conflicts: self.conflicts.clone(),
            conflict_binding_ids: conflict_ids.into_iter().collect(),
            search_query: self.search_query.clone(),
            action_group: self.action_group,
            context_filter: self.context_filter.clone(),
            bound_only: self.bound_only,
            grid_device: self.grid_device,
            selected_grid_area: self.selected_grid_area.clone(),
            nine_grid_map,
            secondary_click_action,
            selected_action_id,
            expanded_binding_id: self.expanded_binding_id.clone(),
            visible_actions: implemented_rows,
            selected_action_bindings,
            total_binding_count: self.bindings.len(),
            radial_enabled: self.radial_config["enabled"].as_bool().unwrap_or(true),
            radial_active_menu_id: active_menu_id,
            radial_layer_count: self.radial_config["layerCount"].as_u64().unwrap_or(1) as u8,
            radial_radius: self.radial_config["radius"].as_f64().unwrap_or(120.0),
            radial_start_angle: self.radial_config["startAngle"].as_f64().unwrap_or(-90.0),
            radial_variant: self.radial_config["variant"]
                .as_str()
                .unwrap_or("slice")
                .to_string(),
            radial_menus,
            selected_radial_item_id: self.selected_radial_item_id.clone(),
            selected_radial_item,
            status_message: self.status_message.clone(),
        };

        Revisioned::new(self.revision, data)
    }

    pub(super) fn active_radial_menu_id(&self) -> String {
        let preferred = self.radial_config["activeMenuId"]
            .as_str()
            .unwrap_or_default();
        if !preferred.is_empty()
            && self.radial_config["menus"]
                .as_array()
                .is_some_and(|arr| arr.iter().any(|m| m["id"].as_str() == Some(preferred)))
        {
            return preferred.to_string();
        }
        self.radial_config["menus"]
            .as_array()
            .and_then(|arr| arr.first())
            .and_then(|m| m["id"].as_str())
            .unwrap_or("default")
            .to_string()
    }

    pub(super) fn find_radial_menu_mut(&mut self, menu_id: &str) -> Option<&mut Value> {
        self.radial_config["menus"]
            .as_array_mut()?
            .iter_mut()
            .find(|m| m["id"].as_str() == Some(menu_id))
    }

    pub(super) fn find_radial_item(&self, menu_id: &str, item_id: &str) -> Option<&Value> {
        let menu = self.radial_config["menus"]
            .as_array()?
            .iter()
            .find(|m| m["id"].as_str() == Some(menu_id))?;
        for layer in menu["layers"].as_array()? {
            if let Some(found) = layer
                .as_array()
                .and_then(|arr| arr.iter().find(|e| e["id"].as_str() == Some(item_id)))
            {
                return Some(found);
            }
        }
        None
    }

    pub(super) fn find_radial_item_mut(&mut self, menu_id: &str, item_id: &str) -> Option<&mut Value> {
        let menu = self.find_radial_menu_mut(menu_id)?;
        for layer in menu["layers"].as_array_mut()? {
            if let Some(found) = layer
                .as_array_mut()
                .and_then(|arr| arr.iter_mut().find(|e| e["id"].as_str() == Some(item_id)))
            {
                return Some(found);
            }
        }
        None
    }
}

pub(super) fn is_grid_tap(input: &Value, device: &str) -> bool {
    if input["device"].as_str() != Some(device) {
        return false;
    }
    if device == "mouse" {
        input["button"].as_u64() == Some(0) && input["action"].as_str() == Some("click")
    } else {
        input["gesture"].as_str() == Some("tap") && input["fingers"].as_u64().unwrap_or(1) == 1
    }
}

pub(super) fn is_secondary_click(row: &Value) -> bool {
    row["context"].as_str() == Some("reader")
        && row["input"]["device"].as_str() == Some("mouse")
        && row["input"]["button"].as_u64() == Some(2)
        && row["input"]["action"].as_str() == Some("press")
        && row["input"]["area"].is_null()
}

fn compute_nine_grid_map(bindings: &[Value], device: &str) -> BTreeMap<String, Option<String>> {
    let mut map: BTreeMap<String, Option<String>> = NINE_GRID_AREAS
        .iter()
        .map(|a| ((*a).to_string(), None))
        .collect();
    for ctx in ["reader", "global"] {
        for b in bindings {
            if b["enabled"].as_bool() != Some(true)
                || b["context"].as_str() != Some(ctx)
                || !is_grid_tap(&b["input"], device)
            {
                continue;
            }
            if let Some(area) = b["input"]["area"].as_str()
                && let Some(slot) = map.get_mut(area)
                && slot.is_none()
            {
                *slot = b["action"].as_str().map(str::to_string);
            }
        }
    }
    map
}

pub(super) fn default_binding_input(device: &str) -> Value {
    match device {
        "mouse" => json!({ "device": "mouse", "button": 0, "action": "click" }),
        "mouse-gesture" => {
            json!({ "device": "mouse-gesture", "button": 2, "trigger": "instant", "directions": ["right"] })
        }
        "wheel" => json!({ "device": "wheel", "direction": "down" }),
        "touch" => json!({ "device": "touch", "gesture": "tap", "fingers": 1 }),
        "gamepad" => json!({ "device": "gamepad", "button": 0 }),
        _ => json!({ "device": "keyboard", "code": "KeyJ", "trigger": "down" }),
    }
}

fn summarize_input_badge(input: &Value) -> String {
    match input["device"].as_str().unwrap_or_default() {
        "keyboard" => input["code"].as_str().unwrap_or("?").to_string(),
        "wheel" => {
            if input["direction"].as_str() == Some("up") {
                "滚轮 ↑".into()
            } else {
                "滚轮 ↓".into()
            }
        }
        "mouse" => {
            let btn = match input["button"].as_u64() {
                Some(2) => "右键",
                Some(1) => "中键",
                _ => "左键",
            };
            if let Some(area) = input["area"].as_str() {
                format!("{btn}·{area}")
            } else {
                btn.into()
            }
        }
        "touch" => format!(
            "{}指{}",
            input["fingers"].as_u64().unwrap_or(1),
            input["gesture"].as_str().unwrap_or("tap")
        ),
        "radial" => "轮盘".into(),
        "gamepad" => format!("手柄 #{}", input["button"].as_u64().unwrap_or(0)),
        other => other.to_string(),
    }
}

