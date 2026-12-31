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
