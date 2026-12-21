use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::strip_metrics::WorkspaceStripMetrics;

/// Parameters for [`WorkspaceLaneFocusGeometry::focus_offset`].
#[derive(Debug, Clone, Copy)]
pub struct FocusOffsetParams<'a> {
    pub lane_id: &'a str,
    pub viewport_width: f64,
    pub current_offset: f64,
    pub anchor_lane_id: Option<&'a str>,
    pub reader_lane_id: Option<&'a str>,
    pub reader_peek_width: f64,
    pub keep_reader_visible: bool,
}

impl<'a> FocusOffsetParams<'a> {
    pub fn new(lane_id: &'a str, viewport_width: f64, current_offset: f64) -> Self {
        Self {
            lane_id,
            viewport_width,
            current_offset,
            anchor_lane_id: None,
            reader_lane_id: None,
            reader_peek_width: 0.0,
            keep_reader_visible: false,
        }
    }
}

/// Strip scroll offset and minimum horizontal travel geometry.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceLaneFocusGeometry {
    pub start: BTreeMap<String, f64>,
    pub width: BTreeMap<String, f64>,
    pub content_width: f64,
}

impl WorkspaceLaneFocusGeometry {
    pub fn from_metrics(metrics: &WorkspaceStripMetrics) -> Self {
        let mut start = BTreeMap::new();
        let mut width = BTreeMap::new();
        let mut cursor = 0.0;
        for slot in &metrics.slots {
            cursor += slot.width;
            if let Some(lane_id) = &slot.lane_id {
                start.insert(lane_id.clone(), cursor - slot.width);
                width.insert(lane_id.clone(), slot.width);
            }
        }
        Self {
            start,
            width,
            content_width: metrics.content_width,
        }
    }

    pub fn contains_lane(&self, lane_id: &str) -> bool {
        self.width.contains_key(lane_id)
    }

    pub fn end_of(&self, lane_id: &str) -> f64 {
        self.start.get(lane_id).copied().unwrap_or(0.0)
            + self.width.get(lane_id).copied().unwrap_or(0.0)
    }

    pub fn max_offset(&self, viewport_width: f64) -> f64 {
        (self.content_width - viewport_width).max(0.0)
    }

    pub fn clamp_offset(&self, offset: f64, viewport_width: f64) -> f64 {
        offset.clamp(0.0, self.max_offset(viewport_width))
    }

    pub fn focus_offset(&self, params: &FocusOffsetParams<'_>) -> f64 {
        if params.viewport_width <= 0.0 {
            return 0.0;
        }
        let Some(&lane_width) = self.width.get(params.lane_id) else {
            return self.clamp_offset(params.current_offset, params.viewport_width);
        };

        let current = self.clamp_offset(params.current_offset, params.viewport_width);
        let lane_start = self.start[params.lane_id];
        let lane_end = lane_start + lane_width;
        let limit = self.max_offset(params.viewport_width);

        let mut target = if lane_width >= params.viewport_width {
            let align_start = lane_start;
            let align_end = lane_end - params.viewport_width;
            if (align_start - current).abs() <= (align_end - current).abs() {
                align_start
            } else {
                align_end
            }
        } else if current <= lane_start && lane_end <= current + params.viewport_width {
            current
        } else if lane_start < current {
            lane_start
        } else {
            lane_end - params.viewport_width
        };

        let primary_id = params.anchor_lane_id.or(params.reader_lane_id);
        if params.keep_reader_visible
            && let Some(primary) = primary_id
            && primary != params.lane_id
            && self.contains_lane(primary)
        {
            let primary_width = self.width[primary];
            let peek = params
                .reader_peek_width
                .min(primary_width.min(params.viewport_width / 2.0));
            let primary_start = self.start[primary];
            let primary_end = primary_start + primary_width;
            let mut candidate = target;
            if primary_end <= lane_start {
                candidate = target.min(primary_end - peek);
            } else if primary_start >= lane_end {
                candidate = target.max(primary_start - (params.viewport_width - peek));
            }
            if lane_width <= params.viewport_width
                && candidate <= lane_start
                && lane_end <= candidate + params.viewport_width
            {
                target = candidate;
            }
        }

        target.clamp(0.0, limit)
    }

    pub fn reveal_offset(&self, lane_id: &str, viewport_width: f64) -> f64 {
        if viewport_width <= 0.0 {
            return 0.0;
        }
        let Some(&lane_width) = self.width.get(lane_id) else {
            return 0.0;
        };
        let lane_start = self.start[lane_id];
        let lane_end = lane_start + lane_width;
        let target = if lane_width >= viewport_width {
            lane_start
        } else {
            lane_end - viewport_width
        };
        self.clamp_offset(target, viewport_width)
    }
}
