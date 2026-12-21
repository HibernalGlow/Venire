use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

/// Viewport edge reveal zone identifier.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum RevealEdge {
    Left,
    Right,
    Top,
    Bottom,
}

impl RevealEdge {
    pub const ALL: [Self; 4] = [Self::Left, Self::Right, Self::Top, Self::Bottom];

    pub fn try_parse(value: Option<&Value>) -> Option<Self> {
        match value.and_then(Value::as_str) {
            Some("left") => Some(Self::Left),
            Some("right") => Some(Self::Right),
            Some("top") => Some(Self::Top),
            Some("bottom") => Some(Self::Bottom),
            _ => None,
        }
    }
}

/// Corner resize handle on a reveal-zone rectangle.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum RevealCorner {
    Nw,
    Ne,
    Sw,
    Se,
}

impl RevealCorner {
    pub const fn is_north(self) -> bool {
        matches!(self, Self::Nw | Self::Ne)
    }

    pub const fn is_west(self) -> bool {
        matches!(self, Self::Nw | Self::Sw)
    }
}

pub struct RevealZoneLimits;

impl RevealZoneLimits {
    pub const MIN_EXTENT: f64 = 1.0;
    pub const MAX_ORIGIN: f64 = 99.0;
    pub const MAX_EXTENT: f64 = 100.0;
}

pub fn clamp_reveal_percent(value: f64) -> f64 {
    if value.is_nan() {
        return 0.0;
    }
    let clamped = value.clamp(0.0, RevealZoneLimits::MAX_ORIGIN);
    (clamped * 10.0).round() / 10.0
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct WorkspaceRevealZone {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

impl WorkspaceRevealZone {
    pub const fn new(x: f64, y: f64, width: f64, height: f64) -> Self {
        Self {
            x,
            y,
            width,
            height,
        }
    }

    pub fn right(self) -> f64 {
        self.x + self.width
    }

    pub fn bottom(self) -> f64 {
        self.y + self.height
    }

    pub fn clamped(self) -> Self {
        let nx = clamp_reveal_percent(self.x);
        let ny = clamp_reveal_percent(self.y);
        Self {
            x: nx,
            y: ny,
            width: clamp_reveal_percent(
                (RevealZoneLimits::MAX_EXTENT - nx)
                    .min(RevealZoneLimits::MIN_EXTENT.max(self.width)),
            ),
            height: clamp_reveal_percent(
                (RevealZoneLimits::MAX_EXTENT - ny)
                    .min(RevealZoneLimits::MIN_EXTENT.max(self.height)),
            ),
        }
    }

    pub fn contains(self, x_percent: f64, y_percent: f64) -> bool {
        x_percent >= self.x
            && x_percent <= self.right()
            && y_percent >= self.y
            && y_percent <= self.bottom()
    }

    pub fn mirrored(self, horizontal: bool) -> Self {
        if horizontal {
            Self {
                x: (100.0 - self.x - self.width).max(0.0),
                ..self
            }
            .clamped()
        } else {
            Self {
                y: (100.0 - self.y - self.height).max(0.0),
                ..self
            }
            .clamped()
        }
    }

    pub fn to_pixels(self, viewport_width: f64, viewport_height: f64) -> (f64, f64, f64, f64) {
        (
            self.x / 100.0 * viewport_width,
            self.y / 100.0 * viewport_height,
            self.width / 100.0 * viewport_width,
            self.height / 100.0 * viewport_height,
        )
    }

    pub fn to_json_value(self) -> Value {
        json!({
            "x": self.x,
            "y": self.y,
            "width": self.width,
            "height": self.height,
        })
    }

    pub fn from_json_value(value: Option<&Value>, fallback: Self) -> Self {
        let Some(map) = value.and_then(Value::as_object) else {
            return fallback;
        };
        Self {
            x: finite_percent(map.get("x"), fallback.x),
            y: finite_percent(map.get("y"), fallback.y),
            width: finite_percent(map.get("width"), fallback.width),
            height: finite_percent(map.get("height"), fallback.height),
        }
        .clamped()
    }
}

fn finite_percent(value: Option<&Value>, fallback: f64) -> f64 {
    match value.and_then(Value::as_f64) {
        Some(v) if v.is_finite() => v,
        _ => fallback,
    }
}

pub fn drawn_reveal_zone(from_x: f64, from_y: f64, to_x: f64, to_y: f64) -> WorkspaceRevealZone {
    let x = from_x.min(to_x);
    let y = from_y.min(to_y);
    WorkspaceRevealZone {
        x,
        y,
        width: RevealZoneLimits::MIN_EXTENT.max((to_x - from_x).abs()),
        height: RevealZoneLimits::MIN_EXTENT.max((to_y - from_y).abs()),
    }
    .clamped()
}

pub fn resized_reveal_zone(
    zone: WorkspaceRevealZone,
    corner: RevealCorner,
    x_percent: f64,
    y_percent: f64,
) -> WorkspaceRevealZone {
    let right = zone.right();
    let bottom = zone.bottom();
    let x = if corner.is_west() {
        x_percent.min(right - 1.0)
    } else {
        zone.x
    };
    let y = if corner.is_north() {
        y_percent.min(bottom - 1.0)
    } else {
        zone.y
    };
    let next_right = if corner.is_west() {
        right
    } else {
        x_percent.max(x + 1.0)
    };
    let next_bottom = if corner.is_north() {
        bottom
    } else {
        y_percent.max(y + 1.0)
    };
    WorkspaceRevealZone {
        x: clamp_reveal_percent(x),
        y: clamp_reveal_percent(y),
        width: RevealZoneLimits::MIN_EXTENT.max((100.0 - x).min(next_right - x)),
        height: RevealZoneLimits::MIN_EXTENT.max((100.0 - y).min(next_bottom - y)),
    }
    .clamped()
}

pub fn update_reveal_zones_with_link(
    zones: WorkspaceRevealZones,
    edge: RevealEdge,
    zone: WorkspaceRevealZone,
    horizontal_linked: bool,
    vertical_linked: bool,
) -> WorkspaceRevealZones {
    let next = zones.with_zone(edge, zone);
    let horizontal = matches!(edge, RevealEdge::Left | RevealEdge::Right);
    if horizontal && horizontal_linked {
        let mirror_edge = if edge == RevealEdge::Left {
            RevealEdge::Right
        } else {
            RevealEdge::Left
        };
        return next.with_zone(mirror_edge, next.get(edge).mirrored(true));
    }
    if !horizontal && vertical_linked {
        let mirror_edge = if edge == RevealEdge::Top {
            RevealEdge::Bottom
        } else {
            RevealEdge::Top
        };
        return next.with_zone(mirror_edge, next.get(edge).mirrored(false));
    }
    next
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct WorkspaceRevealZones {
    pub left: WorkspaceRevealZone,
    pub right: WorkspaceRevealZone,
    pub top: WorkspaceRevealZone,
    pub bottom: WorkspaceRevealZone,
}

impl Default for WorkspaceRevealZones {
    fn default() -> Self {
        Self::DEFAULTS
    }
}

impl WorkspaceRevealZones {
    pub const DEFAULTS: Self = Self {
        left: WorkspaceRevealZone::new(0.0, 10.0, 1.0, 80.0),
        right: WorkspaceRevealZone::new(99.0, 10.0, 1.0, 80.0),
        top: WorkspaceRevealZone::new(10.0, 0.0, 80.0, 1.0),
        bottom: WorkspaceRevealZone::new(10.0, 99.0, 80.0, 1.0),
    };

    pub const fn get(self, edge: RevealEdge) -> WorkspaceRevealZone {
        match edge {
            RevealEdge::Left => self.left,
            RevealEdge::Right => self.right,
            RevealEdge::Top => self.top,
            RevealEdge::Bottom => self.bottom,
        }
    }

    pub fn is_authored(self, edge: RevealEdge) -> bool {
        self.get(edge) != Self::DEFAULTS.get(edge)
    }

    pub fn with_zone(self, edge: RevealEdge, zone: WorkspaceRevealZone) -> Self {
        let clamped = zone.clamped();
        match edge {
            RevealEdge::Left => Self {
                left: clamped,
                ..self
            },
            RevealEdge::Right => Self {
                right: clamped,
                ..self
            },
            RevealEdge::Top => Self {
                top: clamped,
                ..self
            },
            RevealEdge::Bottom => Self {
                bottom: clamped,
                ..self
            },
        }
    }

    pub fn edge_at(self, x_percent: f64, y_percent: f64) -> Option<RevealEdge> {
        for edge in RevealEdge::ALL {
            if self.get(edge).contains(x_percent, y_percent) {
                return Some(edge);
            }
        }
        None
    }

    pub fn to_json_value(self) -> Value {
        json!({
            "left": self.left.to_json_value(),
            "right": self.right.to_json_value(),
            "top": self.top.to_json_value(),
            "bottom": self.bottom.to_json_value(),
        })
    }

    pub fn from_json_value(value: &Value) -> Self {
        let Some(map) = value.as_object() else {
            return Self::DEFAULTS;
        };
        Self {
            left: WorkspaceRevealZone::from_json_value(map.get("left"), Self::DEFAULTS.left),
            right: WorkspaceRevealZone::from_json_value(map.get("right"), Self::DEFAULTS.right),
            top: WorkspaceRevealZone::from_json_value(map.get("top"), Self::DEFAULTS.top),
            bottom: WorkspaceRevealZone::from_json_value(map.get("bottom"), Self::DEFAULTS.bottom),
        }
    }
}
