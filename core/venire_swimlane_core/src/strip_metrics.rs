use std::collections::BTreeMap;
use std::fmt;

use serde::{Deserialize, Serialize};

use crate::layout_config::{LaneConfig, WorkspaceLayoutConfig};

/// A single slot in the horizontal swimlane strip: either a lane or a resizer handle.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceStripSlot {
    pub lane_id: Option<String>,
    pub width: f64,
    pub collapsed: bool,
    pub before_lane_id: Option<String>,
    pub after_lane_id: Option<String>,
}

impl WorkspaceStripSlot {
    pub fn lane(id: impl Into<String>, width: f64, collapsed: bool) -> Self {
        Self {
            lane_id: Some(id.into()),
            width,
            collapsed,
            before_lane_id: None,
            after_lane_id: None,
        }
    }

    pub fn resizer(width: f64, before: impl Into<String>, after: Option<String>) -> Self {
        Self {
            lane_id: None,
            width,
            collapsed: false,
            before_lane_id: Some(before.into()),
            after_lane_id: after,
        }
    }

    pub fn is_resizer(&self) -> bool {
        self.lane_id.is_none()
    }

    pub fn is_edge_resizer(&self) -> bool {
        self.is_resizer() && self.after_lane_id.is_none()
    }
}

impl fmt::Display for WorkspaceStripSlot {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        if self.is_resizer() {
            let before = self.before_lane_id.as_deref().unwrap_or("");
            match self.after_lane_id.as_deref() {
                Some(after) => write!(f, "resizer({}px, {before}→{after})", self.width),
                None => write!(f, "resizer({}px, {before}→edge)", self.width),
            }
        } else {
            let id = self.lane_id.as_deref().unwrap_or("");
            let suffix = if self.collapsed { ", collapsed" } else { "" };
            write!(f, "{id}({}px{suffix})", self.width)
        }
    }
}

/// Parameters for resolving horizontal swimlane strip widths.
#[derive(Debug, Clone)]
pub struct ResolveStripParams<'a> {
    pub layout: &'a WorkspaceLayoutConfig,
    pub viewport_width: f64,
    pub available_width: f64,
    pub resizer_width: f64,
    pub elastic_lane_id: Option<&'a str>,
    pub solo_lane_id: Option<&'a str>,
    pub active_lane_id: Option<&'a str>,
    pub show_lane_navigator_in_solo: bool,
}

impl<'a> ResolveStripParams<'a> {
    pub fn new(layout: &'a WorkspaceLayoutConfig, viewport_width: f64, available_width: f64) -> Self {
        Self {
            layout,
            viewport_width,
            available_width,
            resizer_width: WorkspaceStripMetrics::DEFAULT_RESIZER_WIDTH,
            elastic_lane_id: None,
            solo_lane_id: None,
            active_lane_id: None,
            show_lane_navigator_in_solo: false,
        }
    }
}

/// Width allocation result for a horizontal swimlane strip.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceStripMetrics {
    pub slots: Vec<WorkspaceStripSlot>,
    pub content_width: f64,
    pub needs_scroll: bool,
}

impl WorkspaceStripMetrics {
    pub const DEFAULT_PADDING: f64 = 8.0;
    pub const DEFAULT_RESIZER_WIDTH: f64 = 10.0;
    pub const FIT_TOLERANCE: f64 = 0.5;
    pub const MAX_LANE_VIEWPORT_FACTOR: f64 = 0.85;

    fn fit_to_viewport(lane: &LaneConfig, viewport_width: f64) -> f64 {
        let resolved = lane.resolve_width(viewport_width);
        if viewport_width <= 0.0 {
            return resolved;
        }
        let cap = viewport_width * Self::MAX_LANE_VIEWPORT_FACTOR;
        let floor = if lane.min_width < cap {
            lane.min_width
        } else {
            cap
        };
        resolved.clamp(floor, cap)
    }

    pub fn resolve(params: &ResolveStripParams<'_>) -> Self {
        let layout = params.layout;
        let effective_elastic_id = params
            .elastic_lane_id
            .or(layout.elastic_lane_id.as_deref());

        let mut widths: BTreeMap<&str, f64> = BTreeMap::new();
        let mut collapsed: BTreeMap<&str, bool> = BTreeMap::new();
        let solo = params.solo_lane_id;
        let rails_armed = solo.is_some()
            && params.show_lane_navigator_in_solo
            && solo
                .and_then(|s| layout.lanes.get(s))
                .map(|lane| !lane.collapsed)
                .unwrap_or(true);

        for lane_id in &layout.lane_order {
            let Some(lane) = layout.lanes.get(lane_id.as_str()) else {
                continue;
            };
            let is_solo = solo == Some(lane_id.as_str());
            let is_rail = rails_armed
                && params.active_lane_id != Some(lane_id.as_str())
                && !is_solo;
            let is_collapsed = lane.collapsed || is_rail;
            let width = if is_collapsed {
                WorkspaceLayoutConfig::COLLAPSED_LANE_WIDTH
            } else if is_solo {
                params.available_width
            } else {
                Self::fit_to_viewport(lane, params.viewport_width)
            };
            widths.insert(lane_id.as_str(), width);
            collapsed.insert(lane_id.as_str(), is_collapsed);
        }

        if rails_armed
            && let Some(solo_id) = solo
            && let Some(&solo_width) = widths.get(solo_id)
        {
            let mut rail_total = 0.0;
            for (&id, &w) in &widths {
                if id == solo_id {
                    continue;
                }
                if collapsed.get(id).copied() != Some(true) {
                    continue;
                }
                rail_total += w;
            }
            widths.insert(
                solo_id,
                WorkspaceLayoutConfig::COLLAPSED_LANE_WIDTH.max(solo_width - rail_total),
            );
        }

        let mut resizer_count = 0usize;
        let mut previous_lane: Option<&str> = None;
        for lane_id in &layout.lane_order {
            let id = lane_id.as_str();
            if !widths.contains_key(id) {
                continue;
            }
            let is_collapsed = collapsed[id];
            if let Some(prev) = previous_lane
                && !is_collapsed
                && !collapsed[prev]
            {
                resizer_count += 1;
            }
            previous_lane = Some(id);
        }
        let has_trailing_edge_resizer = previous_lane.is_some_and(|prev| {
            !collapsed[prev] && solo != Some(prev)
        });
        if has_trailing_edge_resizer {
            resizer_count += 1;
        }

        let mut content_width = params.resizer_width * (resizer_count as f64);
        for &w in widths.values() {
            content_width += w;
        }

        let spare = params.available_width - content_width;
        if let Some(elastic_id) = effective_elastic_id
            && let Some(&elastic_width) = widths.get(elastic_id)
            && elastic_width > 0.0
            && collapsed.get(elastic_id).copied() == Some(false)
            && spare >= -Self::FIT_TOLERANCE
            && elastic_width + spare > 0.0
        {
            widths.insert(elastic_id, elastic_width + spare);
            content_width = params.available_width;
        }

        let needs_scroll = content_width > params.available_width;

        let mut slots = Vec::with_capacity(widths.len() + resizer_count);
        let mut previous: Option<&str> = None;
        for lane_id in &layout.lane_order {
            let id = lane_id.as_str();
            let Some(&width) = widths.get(id) else {
                continue;
            };
            let is_collapsed = collapsed[id];
            if let Some(prev) = previous
                && !is_collapsed
                && !collapsed[prev]
            {
                slots.push(WorkspaceStripSlot::resizer(
                    params.resizer_width,
                    prev,
                    Some(id.to_owned()),
                ));
            }
            slots.push(WorkspaceStripSlot::lane(id, width, is_collapsed));
            previous = Some(id);
        }
        if let Some(prev) = previous
            && !collapsed[prev]
            && solo != Some(prev)
        {
            slots.push(WorkspaceStripSlot::resizer(
                params.resizer_width,
                prev,
                None,
            ));
        }

        Self {
            slots,
            content_width,
            needs_scroll,
        }
    }

    pub fn lane_width(&self, lane_id: &str) -> Option<f64> {
        self.slots
            .iter()
            .find(|s| s.lane_id.as_deref() == Some(lane_id))
            .map(|s| s.width)
    }
}
