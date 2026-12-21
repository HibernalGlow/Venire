use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};

use crate::panel_bar::PanelBarLayout;
use crate::workhole::WorkspaceWorkholeSize;

/// Default lane ID constants (backwards-compatible with Rossi; hosts may supply any custom string ID).
pub struct LaneId;

impl LaneId {
    pub const LEFT: &'static str = "left";
    pub const READER: &'static str = "reader";
    pub const RIGHT: &'static str = "right";

    pub const DEFAULT_ORDER: [&'static str; 3] = [Self::LEFT, Self::READER, Self::RIGHT];
}

/// Geometry configuration for a single lane.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaneConfig {
    pub width: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width_ratio: Option<f64>,
    pub min_width: f64,
    pub max_width: f64,
    pub collapsed: bool,
    pub title: String,
    pub panel_bar: PanelBarLayout,
}

impl LaneConfig {
    pub fn new(width: f64, title: impl Into<String>) -> Self {
        Self {
            width,
            width_ratio: None,
            min_width: 220.0,
            max_width: 750.0,
            collapsed: false,
            title: title.into(),
            panel_bar: PanelBarLayout::default(),
        }
    }

    pub fn resolve_width(&self, viewport_width: f64) -> f64 {
        let raw = match self.width_ratio {
            Some(ratio) if viewport_width > 0.0 => viewport_width * ratio,
            _ => self.width,
        };
        let lo = self.min_width.min(self.max_width);
        let hi = self.max_width.max(self.min_width);
        raw.clamp(lo, hi)
    }

    pub fn to_json_value(&self) -> Value {
        let mut map = Map::new();
        map.insert("width".into(), json!(self.width));
        if let Some(ratio) = self.width_ratio {
            map.insert("widthRatio".into(), json!(ratio));
        }
        map.insert("minWidth".into(), json!(self.min_width));
        map.insert("maxWidth".into(), json!(self.max_width));
        map.insert("collapsed".into(), json!(self.collapsed));
        map.insert("title".into(), json!(self.title));
        map.insert("panelBar".into(), self.panel_bar.to_json_value());
        Value::Object(map)
    }

    pub fn from_json_map(map: &Map<String, Value>, fallback: &Self) -> Self {
        Self {
            width: map
                .get("width")
                .and_then(Value::as_f64)
                .unwrap_or(fallback.width),
            width_ratio: map
                .get("widthRatio")
                .and_then(Value::as_f64)
                .or(fallback.width_ratio),
            min_width: map
                .get("minWidth")
                .and_then(Value::as_f64)
                .unwrap_or(fallback.min_width),
            max_width: map
                .get("maxWidth")
                .and_then(Value::as_f64)
                .unwrap_or(fallback.max_width),
            collapsed: map
                .get("collapsed")
                .and_then(Value::as_bool)
                .unwrap_or(fallback.collapsed),
            title: map
                .get("title")
                .and_then(Value::as_str)
                .map(ToOwned::to_owned)
                .unwrap_or_else(|| fallback.title.clone()),
            panel_bar: map
                .get("panelBar")
                .and_then(Value::as_object)
                .map(PanelBarLayout::from_json_map)
                .unwrap_or(fallback.panel_bar),
        }
    }
}

fn positive_width(value: Option<&Value>) -> Option<f64> {
    value
        .and_then(Value::as_f64)
        .filter(|&v| v.is_finite() && v > 0.0)
}

/// Overall workspace swimlane layout configuration (supports any `elastic_lane_id`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceLayoutConfig {
    pub lane_order: Vec<String>,
    pub lanes: BTreeMap<String, LaneConfig>,
    pub elastic_lane_id: Option<String>,
    pub solo_lane_id: Option<String>,
    pub edge_left_open: bool,
    pub edge_right_open: bool,
    pub edge_top_open: bool,
    pub edge_bottom_open: bool,
    pub edge_left_size: WorkspaceWorkholeSize,
    pub edge_right_size: WorkspaceWorkholeSize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub edge_left_width: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub edge_right_width: Option<f64>,
}

impl Default for WorkspaceLayoutConfig {
    fn default() -> Self {
        Self::defaults("Bookshelf", "Reader", "Discover & Tools", LaneId::READER)
    }
}

impl WorkspaceLayoutConfig {
    pub const COLLAPSED_LANE_WIDTH: f64 = 44.0;

    pub fn defaults(
        left_title: impl Into<String>,
        reader_title: impl Into<String>,
        right_title: impl Into<String>,
        elastic_lane_id: impl Into<String>,
    ) -> Self {
        let mut lanes = BTreeMap::new();
        lanes.insert(
            LaneId::LEFT.into(),
            LaneConfig {
                width: 380.0,
                width_ratio: None,
                min_width: 300.0,
                max_width: 700.0,
                collapsed: false,
                title: left_title.into(),
                panel_bar: PanelBarLayout::default(),
            },
        );
        lanes.insert(
            LaneId::READER.into(),
            LaneConfig {
                width: 650.0,
                width_ratio: Some(0.5),
                min_width: 400.0,
                max_width: 2000.0,
                collapsed: false,
                title: reader_title.into(),
                panel_bar: PanelBarLayout::default(),
            },
        );
        lanes.insert(
            LaneId::RIGHT.into(),
            LaneConfig {
                width: 360.0,
                width_ratio: None,
                min_width: 280.0,
                max_width: 620.0,
                collapsed: false,
                title: right_title.into(),
                panel_bar: PanelBarLayout::default(),
            },
        );
        Self {
            lane_order: LaneId::DEFAULT_ORDER.iter().map(|&s| s.to_owned()).collect(),
            lanes,
            elastic_lane_id: Some(elastic_lane_id.into()),
            solo_lane_id: None,
            edge_left_open: false,
            edge_right_open: false,
            edge_top_open: false,
            edge_bottom_open: false,
            edge_left_size: WorkspaceWorkholeSize::Workbench,
            edge_right_size: WorkspaceWorkholeSize::Workbench,
            edge_left_width: None,
            edge_right_width: None,
        }
    }

    pub fn reorder_lane(&self, dragged_lane_id: &str, target_lane_id: &str) -> Self {
        if dragged_lane_id == target_lane_id {
            return self.clone();
        }
        let mut order = self.lane_order.clone();
        let Some(from) = order.iter().position(|id| id == dragged_lane_id) else {
            return self.clone();
        };
        let Some(to) = order.iter().position(|id| id == target_lane_id) else {
            return self.clone();
        };
        let item = order.remove(from);
        order.insert(to, item);
        let mut next = self.clone();
        next.lane_order = order;
        next
    }

    pub fn move_lane(&self, lane_id: &str, direction: isize) -> Option<Self> {
        let current_index = self.lane_order.iter().position(|id| id == lane_id)?;
        let dest = current_index.checked_add_signed(direction)?;
        if dest >= self.lane_order.len() {
            return None;
        }
        let mut next = self.clone();
        next.lane_order.swap(current_index, dest);
        Some(next)
    }

    pub fn to_json_value(&self) -> Value {
        let mut lanes_map = Map::new();
        for (id, lane) in &self.lanes {
            lanes_map.insert(id.clone(), lane.to_json_value());
        }
        let mut map = Map::new();
        map.insert("laneOrder".into(), json!(self.lane_order));
        map.insert("lanes".into(), Value::Object(lanes_map));
        map.insert("elasticLaneId".into(), json!(self.elastic_lane_id));
        map.insert("soloLaneId".into(), json!(self.solo_lane_id));
        map.insert("edgeLeftOpen".into(), json!(self.edge_left_open));
        map.insert("edgeRightOpen".into(), json!(self.edge_right_open));
        map.insert("edgeTopOpen".into(), json!(self.edge_top_open));
        map.insert("edgeBottomOpen".into(), json!(self.edge_bottom_open));
        map.insert(
            "edgeLeftSize".into(),
            json!(self.edge_left_size.wire_name()),
        );
        map.insert(
            "edgeRightSize".into(),
            json!(self.edge_right_size.wire_name()),
        );
        if let Some(w) = self.edge_left_width {
            map.insert("edgeLeftWidth".into(), json!(w));
        }
        if let Some(w) = self.edge_right_width {
            map.insert("edgeRightWidth".into(), json!(w));
        }
        Value::Object(map)
    }

    pub fn from_json_value(value: &Value, fallback: Option<&Self>) -> Self {
        let owned_default;
        let defaults = match fallback {
            Some(f) => f,
            None => {
                owned_default = Self::default();
                &owned_default
            }
        };
        let Some(map) = value.as_object() else {
            return defaults.clone();
        };

        let persisted: Vec<String> = map
            .get("laneOrder")
            .and_then(Value::as_array)
            .map(|arr| {
                arr.iter()
                    .filter_map(Value::as_str)
                    .map(ToOwned::to_owned)
                    .collect()
            })
            .unwrap_or_default();

        let mut lane_order: Vec<String> = persisted
            .iter()
            .filter(|id| defaults.lanes.contains_key(id.as_str()))
            .cloned()
            .collect();
        for id in &defaults.lane_order {
            if !persisted.iter().any(|p| p == id) {
                lane_order.push(id.clone());
            }
        }

        let raw_lanes = map.get("lanes").and_then(Value::as_object);
        let mut lanes = BTreeMap::new();
        for (id, lane_fallback) in &defaults.lanes {
            let lane = raw_lanes
                .and_then(|m| m.get(id))
                .and_then(Value::as_object)
                .map(|m| LaneConfig::from_json_map(m, lane_fallback))
                .unwrap_or_else(|| lane_fallback.clone());
            lanes.insert(id.clone(), lane);
        }

        let elastic_lane_id = map
            .get("elasticLaneId")
            .and_then(Value::as_str)
            .filter(|id| lanes.contains_key(*id))
            .map(ToOwned::to_owned)
            .or_else(|| defaults.elastic_lane_id.clone());

        let solo_lane_id = map
            .get("soloLaneId")
            .and_then(Value::as_str)
            .filter(|id| lanes.contains_key(*id))
            .map(ToOwned::to_owned);

        let flag = |key: &str| map.get(key).and_then(Value::as_bool).unwrap_or(false);

        Self {
            lane_order,
            lanes,
            elastic_lane_id,
            solo_lane_id,
            edge_left_open: flag("edgeLeftOpen"),
            edge_right_open: flag("edgeRightOpen"),
            edge_top_open: flag("edgeTopOpen"),
            edge_bottom_open: flag("edgeBottomOpen"),
            edge_left_size: WorkspaceWorkholeSize::from_json_value(
                map.get("edgeLeftSize"),
                WorkspaceWorkholeSize::Workbench,
            ),
            edge_right_size: WorkspaceWorkholeSize::from_json_value(
                map.get("edgeRightSize"),
                WorkspaceWorkholeSize::Workbench,
            ),
            edge_left_width: positive_width(map.get("edgeLeftWidth")),
            edge_right_width: positive_width(map.get("edgeRightWidth")),
        }
    }
}
