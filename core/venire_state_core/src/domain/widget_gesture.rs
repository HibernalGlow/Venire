//! Hosts supply frame geometry at release. Gesture policy and edit decisions
//! are independent of the host event system. Frames never enter the model.
use super::widget_board::{Edit, Placement};
use serde::{Deserialize, Serialize};

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Frame {
    id: String,
    left: f64,
    top: f64,
    width: f64,
    height: f64,
    content_height: f64,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Gesture {
    pub id: String,
    resize: bool,
    dx: f64,
    dy: f64,
    columns: i32,
    pitch: f64,
    frames: Vec<Frame>,
}

impl Gesture {
    pub(super) fn resolve(&self, items: &[Placement]) -> Option<Edit> {
        if !matches!(self.columns, 2 | 4)
            || ![self.dx, self.dy, self.pitch].iter().all(|x| x.is_finite())
            || self.dx.hypot(self.dy) < 5.0
            || self.pitch <= 0.0
            || self.frames.iter().any(|r| {
                !r.left.is_finite()
                    || !r.top.is_finite()
                    || [r.width, r.height, r.content_height]
                        .iter()
                        .any(|x| !x.is_finite() || *x <= 0.)
            })
        {
            return None;
        }
        let source = items.iter().find(|p| p.id == self.id && p.visible)?;
        let frame = self.frames.iter().find(|r| r.id == self.id)?;
        if self.resize {
            let mut item = source.clone();
            let cols = item.cols.min(self.columns);
            let new_cols = cols
                .saturating_add((self.dx / self.pitch).round() as i32)
                .clamp(1, self.columns);
            // A vertical-only resize on mobile must preserve the desktop span.
            if cols != new_cols {
                item.cols = new_cols;
            }
            if self.dy.abs() >= 5.0 {
                item.custom_height_dp = Some((frame.content_height + self.dy).clamp(96., 720.));
            }
            return (item != *source).then_some(Edit::Update { item });
        }
        let x = frame.left + frame.width * 0.5 + self.dx;
        let y = frame.top + frame.height * 0.5 + self.dy;
        let dest = self
            .frames
            .iter()
            .find(|r| x >= r.left && x < r.left + r.width && y >= r.top && y < r.top + r.height)?;
        if dest.id == self.id || !items.iter().any(|p| p.id == dest.id && p.visible) {
            return None;
        }
        Some(Edit::Drop {
            id: self.id.clone(),
            target: dest.id.clone(),
        })
    }
}
