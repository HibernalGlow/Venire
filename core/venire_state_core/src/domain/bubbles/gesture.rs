//! Stateless sampling avoids model revisions, DB writes and re-mounts on pointer moves.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Edge {
    Left,
    Right,
    Up,
    Down,
}

#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Sample {
    pub edge: Edge,
    pub dx: f64,
    pub dy: f64,
    pub elapsed_ms: f64,
    pub in_drop_zone: bool,
    pub was_dragging: bool,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Feedback {
    Idle,
    Dragging,
    OverDropZone,
    Previous,
    Next,
}

pub fn classify(s: Sample) -> Feedback {
    let (distance, cross) = match s.edge {
        Edge::Left => (-s.dx, s.dy),
        Edge::Right => (s.dx, s.dy),
        Edge::Up => (-s.dy, s.dx),
        Edge::Down => (s.dy, s.dx),
    };
    let horizontal = matches!(s.edge, Edge::Up | Edge::Down);
    if !s.was_dragging && horizontal && cross.abs() > distance.abs() && cross.abs() >= 48. {
        return if cross > 0. {
            Feedback::Previous
        } else {
            Feedback::Next
        };
    }
    let slop = if s.elapsed_ms >= 220. { 3. } else { 8. };
    if !s.was_dragging && (distance.abs() < slop || distance.abs() < cross.abs()) {
        return Feedback::Idle;
    }
    if distance >= 64. || (s.in_drop_zone && distance >= slop) {
        Feedback::OverDropZone
    } else {
        Feedback::Dragging
    }
}

// Flutter WorkspaceDynamicIsland and WorkspaceFullscreenIslandHandle share a
// locked-axis gesture. The transient recognizer never enters the durable model.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IslandSample {
    pub dx: f64,
    pub dy: f64,
    pub vx: f64,
    pub vy: f64,
    #[serde(default)]
    pub release: bool,
}

#[derive(Default)]
pub struct Island {
    horizontal: Option<bool>,
    cycled: bool,
}

#[derive(Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IslandFeedback {
    pub claimed: bool,
    pub progress: f64,
    pub hint: Option<&'static str>,
    pub haptic: Option<&'static str>,
    #[serde(skip)]
    pub command: Option<super::BubbleEvent>,
}

impl Island {
    pub fn sample(&mut self, s: IslandSample, owner: &str) -> IslandFeedback {
        use super::{BubbleEvent::*, WorkspaceWindowMode};
        let mut f = IslandFeedback::default();
        let (x, y) = (s.dx.abs(), s.dy.abs());
        if self.horizontal.is_none() && x.max(y) >= 8. {
            self.horizontal = Some(x >= y);
        }
        f.claimed = self.horizontal.is_some();
        match self.horizontal {
            Some(true)
                if !self.cycled && (x >= 28. || s.release && s.vx.abs() > 300. && x >= 14.) =>
            {
                self.cycled = true;
                f.command = Some(SwipeCycleWorkspace {
                    step: if s.dx < 0. { 1 } else { -1 },
                });
                f.haptic = Some("selection");
            }
            Some(false) => {
                let close = s.dy <= -36. || s.release && s.vy < -380. && s.dy <= -14.;
                let collapse = s.dy >= 36. || s.release && s.vy > 360. && s.dy >= 16.;
                f.hint = if close {
                    Some("drop")
                } else if collapse {
                    Some("releaseCollapse")
                } else if s.dy <= -8. {
                    Some("push")
                } else if s.dy >= 8. {
                    Some("pull")
                } else {
                    None
                };
                f.progress = (s.dy / 72.).clamp(0., 1.);
                if s.release && close {
                    f.command = Some(DismissWorkspace {
                        workspace_id: owner.to_owned(),
                    });
                    f.haptic = Some("medium");
                } else if s.release && collapse {
                    f.command = Some(SetWindowMode {
                        mode: WorkspaceWindowMode::Collapsed,
                    });
                    f.haptic = Some("light");
                }
            }
            _ => {}
        }
        if s.release {
            *self = Self::default();
        }
        f
    }
}
