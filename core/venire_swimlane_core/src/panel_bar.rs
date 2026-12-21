use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};

/// Docking mode for a lane panel bar.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum PanelBarMode {
    #[default]
    Pinned,
    Floating,
}

impl PanelBarMode {
    pub fn parse(value: Option<&Value>) -> Self {
        if value.and_then(Value::as_str) == Some("floating") {
            Self::Floating
        } else {
            Self::Pinned
        }
    }

    pub const fn wire_name(self) -> &'static str {
        match self {
            Self::Pinned => "pinned",
            Self::Floating => "floating",
        }
    }
}

/// Which edge of a lane a pinned panel bar is docked to.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum PanelBarDock {
    Left,
    Right,
    #[default]
    Top,
    Bottom,
}

impl PanelBarDock {
    pub const ALL: [Self; 4] = [Self::Left, Self::Right, Self::Top, Self::Bottom];

    pub const fn is_horizontal(self) -> bool {
        matches!(self, Self::Top | Self::Bottom)
    }

    pub const fn wire_name(self) -> &'static str {
        match self {
            Self::Left => "left",
            Self::Right => "right",
            Self::Top => "top",
            Self::Bottom => "bottom",
        }
    }

    pub fn parse(value: Option<&Value>, fallback: Self) -> Self {
        match value.and_then(Value::as_str) {
            Some("left") => Self::Left,
            Some("right") => Self::Right,
            Some("top") => Self::Top,
            Some("bottom") => Self::Bottom,
            _ => fallback,
        }
    }

    pub const fn default_dock() -> Self {
        Self::Top
    }
}

/// Framework-agnostic rectangle bounds.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct PanelBarBounds {
    pub left: f64,
    pub top: f64,
    pub width: f64,
    pub height: f64,
}

impl PanelBarBounds {
    pub const fn new(left: f64, top: f64, width: f64, height: f64) -> Self {
        Self {
            left,
            top,
            width,
            height,
        }
    }

    pub fn right(self) -> f64 {
        self.left + self.width
    }

    pub fn bottom(self) -> f64 {
        self.top + self.height
    }

    pub fn contains_point(self, x: f64, y: f64) -> bool {
        x >= self.left && x <= self.right() && y >= self.top && y <= self.bottom()
    }
}

/// Layout bookkeeping for a lane's panel action bar.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PanelBarLayout {
    pub mode: PanelBarMode,
    pub dock: PanelBarDock,
    pub position_x: f64,
    pub position_y: f64,
    pub constrained: bool,
}

impl Default for PanelBarLayout {
    fn default() -> Self {
        Self {
            mode: PanelBarMode::Pinned,
            dock: PanelBarDock::Top,
            position_x: 50.0,
            position_y: 50.0,
            constrained: true,
        }
    }
}

impl PanelBarLayout {
    pub fn is_title_mounted(self) -> bool {
        self.mode == PanelBarMode::Pinned && self.dock == PanelBarDock::Top
    }

    pub fn to_json_value(self) -> Value {
        json!({
            "mode": self.mode.wire_name(),
            "dock": self.dock.wire_name(),
            "positionX": self.position_x,
            "positionY": self.position_y,
            "constrained": self.constrained,
        })
    }

    pub fn from_json_map(map: &Map<String, Value>) -> Self {
        Self {
            mode: PanelBarMode::parse(map.get("mode")),
            dock: PanelBarDock::parse(map.get("dock"), PanelBarDock::default_dock()),
            position_x: clamp_percent(map.get("positionX"), 50.0),
            position_y: clamp_percent(map.get("positionY"), 50.0),
            constrained: map
                .get("constrained")
                .and_then(Value::as_bool)
                .unwrap_or(true),
        }
    }
}

fn clamp_percent(value: Option<&Value>, fallback: f64) -> f64 {
    match value.and_then(Value::as_f64) {
        Some(v) if v.is_finite() => v.clamp(0.0, 100.0),
        _ => fallback,
    }
}

pub const PANEL_BAR_DOCK_THRESHOLD: f64 = 64.0;

pub fn panel_bar_dock_candidate(
    lane: PanelBarBounds,
    x: f64,
    y: f64,
    threshold: f64,
) -> Option<PanelBarDock> {
    if !lane.contains_point(x, y) {
        return None;
    }
    let distances = [
        (PanelBarDock::Left, x - lane.left),
        (PanelBarDock::Right, lane.right() - x),
        (PanelBarDock::Top, y - lane.top),
        (PanelBarDock::Bottom, lane.bottom() - y),
    ];
    let mut best = PanelBarDock::Left;
    let mut best_distance = f64::INFINITY;
    for (dock, distance) in distances {
        if distance < best_distance {
            best_distance = distance;
            best = dock;
        }
    }
    if best_distance <= threshold {
        Some(best)
    } else {
        None
    }
}

pub fn panel_bar_floating_offset(
    bounds: PanelBarBounds,
    position_x: f64,
    position_y: f64,
    bar_width: f64,
    bar_height: f64,
) -> (f64, f64) {
    let center_x = bounds.left + bounds.width * position_x / 100.0;
    let center_y = bounds.top + bounds.height * position_y / 100.0;
    let max_left = bounds.left.max(bounds.right() - bar_width);
    let max_top = bounds.top.max(bounds.bottom() - bar_height);
    (
        (center_x - bar_width / 2.0).clamp(bounds.left, max_left),
        (center_y - bar_height / 2.0).clamp(bounds.top, max_top),
    )
}

pub fn panel_bar_percent_from_offset(
    bounds: PanelBarBounds,
    left: f64,
    top: f64,
    bar_width: f64,
    bar_height: f64,
) -> (f64, f64) {
    let percent = |value: f64, total: f64| -> f64 {
        if total <= 0.0 {
            50.0
        } else {
            (value / total * 100.0).clamp(0.0, 100.0)
        }
    };
    (
        percent(left + bar_width / 2.0 - bounds.left, bounds.width),
        percent(top + bar_height / 2.0 - bounds.top, bounds.height),
    )
}
