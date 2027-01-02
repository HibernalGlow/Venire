//! Per-inspector Crux slice. Mirrors SpatialAdaptiveEngine and
//! _PtiloIllustGestures without putting pointer ticks on the workspace bus.
use super::reader_wheel::{ReaderWheel, WheelPaging};
use crate::{Revisioned, VenireEffect};
use crux_core::{App, Command, Core, render::render};
use serde::{Deserialize, Serialize};

#[derive(Debug, Copy, Clone, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Zone {
    Canvas,
    Strip,
    Content,
    Drawer,
}

#[derive(Debug, Copy, Clone, Deserialize, Serialize)]
pub struct Context {
    zone: Zone,
    width: f64,
    height: f64,
    side: bool,
    multi: bool,
    wheel_pages: bool,
    swipe_works: bool,
    reader: bool,
    at_top: bool,
    #[allow(dead_code)]
    mouse: bool,
}

#[derive(Debug, Copy, Clone, Deserialize, Serialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Event {
    Begin {
        ctx: Context,
        time: f64,
    },
    Move {
        dx: f64,
        dy: f64,
        time: f64,
    },
    End {
        dx: f64,
        dy: f64,
        time: f64,
    },
    Cancel,
    Wheel {
        ctx: Context,
        x: f64,
        y: f64,
        lines: bool,
        time: u64,
    },
    Collapse,
    CloseArtist,
    ToggleArtist {
        compact: bool,
    },
    ToggleExpand {
        compact: bool,
    },
    ContentScroll {
        offset: f64,
        max_offset: f64,
        compact: bool,
        side: bool,
    },
    Fold,
    Unfold,
    SidebarResizeBegin {
        side: SidebarResizeSide,
        page_x: f64,
        width: f64,
        viewport_width: f64,
    },
    SidebarResizeMove {
        page_x: f64,
    },
    SidebarResizeEnd,
    SidebarResizeCancel,
    SidebarResizePress,
}

#[derive(Debug, Copy, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum SidebarResizeSide {
    Left,
    Right,
}

#[derive(Debug, Copy, Clone, Serialize, Deserialize, PartialEq)]
pub struct SidebarResizeView {
    pub tracking: bool,
    pub dragging: bool,
    pub width: f64,
    pub collapse_requested: bool,
    pub resize_ended: bool,
}

const SIDEBAR_MIN_WIDTH: f64 = 280.0;
const SIDEBAR_MAX_WIDTH: f64 = 820.0;
const SIDEBAR_MIN_BACKGROUND_RESERVE: f64 = 160.0;
const SIDEBAR_RESIZE_THRESHOLD: f64 = 6.0;

fn clamp_sidebar_width(raw: f64, viewport_width: f64) -> f64 {
    let vp = if viewport_width.is_finite() && viewport_width > 0.0 {
        viewport_width
    } else {
        SIDEBAR_MAX_WIDTH + SIDEBAR_MIN_BACKGROUND_RESERVE
    };
    let max_w = (vp - SIDEBAR_MIN_BACKGROUND_RESERVE).clamp(SIDEBAR_MIN_WIDTH, SIDEBAR_MAX_WIDTH);
    let safe_raw = if raw.is_finite() {
        raw
    } else {
        SIDEBAR_MIN_WIDTH
    };
    safe_raw.clamp(SIDEBAR_MIN_WIDTH, max_w)
}

#[derive(Debug, Copy, Clone, PartialEq)]
struct SidebarResizeDrag {
    side: SidebarResizeSide,
    start_x: f64,
    last_x: f64,
    viewport_width: f64,
    tracking: bool,
    dragging: bool,
    did_drag: bool,
    width: f64,
    collapse_requested: bool,
    resize_ended: bool,
}

impl Default for SidebarResizeDrag {
    fn default() -> Self {
        Self {
            side: SidebarResizeSide::Right,
            start_x: 0.0,
            last_x: 0.0,
            viewport_width: 1280.0,
            tracking: false,
            dragging: false,
            did_drag: false,
            width: 420.0,
            collapse_requested: false,
            resize_ended: false,
        }
    }
}

#[derive(Debug, Copy, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Action {
    Reader,
    Page(i8),
    Work(i8),
}

#[derive(Debug, Copy, Clone, Serialize, Deserialize, PartialEq)]
pub struct View {
    pub x: f64,
    pub y: f64,
    pub flip: f64,
    pub cue: f64,
    pub shift: f64,
    pub claimed: bool,
    pub dock_alpha: f64,
    pub media_alpha: f64,
    pub fold_comments: bool,
    pub show_restore: bool,
    pub action: Option<Action>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sidebar_resize: Option<SidebarResizeView>,
}

impl Default for View {
    fn default() -> Self {
        Self {
            x: 0.,
            y: 0.,
            flip: 0.,
            cue: 0.,
            shift: 0.,
            claimed: false,
            dock_alpha: 0.,
            media_alpha: 1.,
            fold_comments: false,
            show_restore: false,
            action: None,
            sidebar_resize: None,
        }
    }
}

impl View {
    fn sync_projection(&mut self) {
        let expansion = self.y.max(self.flip);
        self.dock_alpha = unit((expansion - 0.55) / 0.35);
        self.media_alpha = 1. - unit((expansion - 0.35) / 0.45);
        self.fold_comments = self.flip > 0.35;
        self.show_restore = self.x.max(expansion) > 0.06;
    }
}

#[derive(Debug, Copy, Clone, PartialEq)]
enum Axis {
    Pending,
    Native,
    Details,
    Fold,
    Artist,
    Reader,
    Work,
}

struct Drag {
    ctx: Context,
    start: View,
    axis: Axis,
    last: f64,
    time: f64,
    velocity: f64,
}

#[derive(Default)]
pub struct Model {
    drag: Option<Drag>,
    sidebar_resize: SidebarResizeDrag,
    wheel: ReaderWheel,
    view: View,
    revision: u64,
}

impl Context {
    fn valid(self) -> bool {
        self.width.is_finite() && self.height.is_finite() && self.width > 0. && self.height > 0.
    }
    fn compact(self) -> bool {
        self.width < 640.
    }
    fn horizontal(self) -> f64 {
        if self.compact() {
            165.
        } else {
            (self.width * 0.42).max(180.)
        }
    }
    fn vertical(self) -> f64 {
        if self.compact() {
            210.
        } else {
            (self.height * 0.54).max(220.)
        }
    }
    fn fold(self) -> f64 {
        (self.height * 0.30).max(150.)
    }

    fn lock(self, v: View, dx: f64, dy: f64) -> Axis {
        let (x, y) = (dx.abs(), dy.abs());
        if x.max(y) < 9. {
            return Axis::Pending;
        }
        let canvas = self.zone == Zone::Canvas;
        if x > y * 1.15 {
            return if canvas {
                // Multi-page carousels own horizontal dragging directly (touch and mouse).
                if !self.multi && self.swipe_works {
                    Axis::Work
                } else {
                    Axis::Native
                }
            } else if self.side {
                Axis::Native
            } else if dx > 0. || v.x >= 0.04 || self.zone == Zone::Drawer {
                Axis::Artist
            } else if self.reader {
                Axis::Reader
            } else {
                Axis::Native
            };
        }
        if y <= x * 1.15 {
            return Axis::Pending;
        }
        if self.side || self.zone == Zone::Drawer {
            return Axis::Native;
        }
        // Coordinate vertical drags on Content with image collapse:
        // - Dragging up (dy < 0) while the image is not yet collapsed claims Axis::Details.
        // - Dragging down (dy > 0) only claims when scrolled to top and expanded/folded.
        if self.zone == Zone::Content {
            let expanded = v.y.max(v.flip);
            if dy < 0. {
                if v.y < 0.85 && v.flip < 0.5 {
                    return Axis::Details;
                }
                return Axis::Native;
            }
            if !self.at_top || expanded <= 0.05 {
                return Axis::Native;
            }
        }
        if (canvas && dy > 0. && v.y < 0.15 && v.flip < 0.95)
            || (v.flip > 0.12 && ((canvas && dy < 0.) || (!canvas && dy > 0.)))
        {
            Axis::Fold
        } else {
            Axis::Details
        }
    }
}

fn unit(v: f64) -> f64 {
    v.clamp(0., 1.)
}

fn snap(p: f64, velocity: f64, expanded: bool, compact: bool, fold: bool) -> f64 {
    if compact || fold {
        let threshold = if fold { 0.18 } else { 0.14 };
        let projected = unit(p + velocity * 0.24);
        let on = if expanded {
            projected > 1. - threshold
        } else {
            projected >= threshold
        };
        return if on { 1. } else { 0. };
    }
    let projected = unit(p + velocity * 0.16);
    [0., 0.34, 0.68, 1.]
        .into_iter()
        .min_by(|a, b| (projected - a).abs().total_cmp(&(projected - b).abs()))
        .unwrap()
}

impl Drag {
    fn sample(&mut self, v: &mut View, dx: f64, dy: f64, time: f64, end: bool) {
        let ctx = self.ctx;
        if self.axis == Axis::Pending {
            self.axis = ctx.lock(self.start, dx, dy);
        }
        if matches!(self.axis, Axis::Native | Axis::Pending) {
            return;
        }
        v.claimed = !end;
        let pos = if matches!(self.axis, Axis::Fold | Axis::Details) {
            dy
        } else {
            dx
        };
        let delta = pos - self.last;
        let elapsed = time - self.time;
        if elapsed > 80. {
            self.velocity = 0.;
        }
        if delta != 0. {
            if elapsed > 0. && elapsed <= 80. {
                self.velocity = (delta * 1000. / elapsed).clamp(-8000., 8000.);
            }
            self.last = pos;
            self.time = time;
        }
        let speed = self.velocity;
        match self.axis {
            Axis::Details => {
                v.y = unit(v.y - delta / ctx.vertical());
                if end {
                    v.y = snap(
                        v.y,
                        -speed / ctx.vertical(),
                        self.start.y > 0.5,
                        ctx.compact(),
                        false,
                    );
                }
            }
            Axis::Fold => {
                let sign = if self.start.flip > 0.5 && ctx.zone != Zone::Canvas {
                    -1.
                } else {
                    1.
                };
                v.flip = unit(v.flip + sign * delta / ctx.fold());
                if end {
                    v.flip = snap(
                        v.flip,
                        sign * speed / ctx.fold(),
                        self.start.flip > 0.5,
                        ctx.compact(),
                        true,
                    );
                }
            }
            Axis::Artist => {
                v.x = unit(self.start.x + dx / ctx.horizontal());
                if end {
                    v.x = snap(
                        v.x,
                        speed / ctx.horizontal(),
                        self.start.x > 0.5,
                        ctx.compact(),
                        false,
                    );
                }
            }
            Axis::Reader => {
                v.cue = unit(-dx / 135.);
                if end {
                    if v.cue - speed / ctx.horizontal() * 0.25 >= 0.42 {
                        v.action = Some(Action::Reader);
                    }
                    v.cue = 0.;
                }
            }
            Axis::Work => {
                v.shift = dx.clamp(-180., 180.);
                if end {
                    let threshold = ctx.width.clamp(180., 1200.) * 0.18;
                    let step = if dx > threshold || speed > 420. {
                        -1
                    } else if dx < -threshold || speed < -420. {
                        1
                    } else {
                        0
                    };
                    if step != 0 {
                        v.action = Some(Action::Work(step));
                    }
                    v.shift = 0.;
                }
            }
            _ => {}
        }
    }
}

impl Model {
    fn apply(&mut self, event: Event) {
        let v = &mut self.view;
        v.action = None;
        match event {
            Event::Begin { ctx, time } if ctx.valid() && time.is_finite() => {
                if let Some(old) = self.drag.take() {
                    *v = old.start;
                }
                self.drag = Some(Drag {
                    ctx,
                    start: *v,
                    axis: Axis::Pending,
                    last: 0.,
                    time,
                    velocity: 0.,
                });
            }
            Event::Move { dx, dy, time } | Event::End { dx, dy, time } => {
                let Some(drag) = &mut self.drag else { return };
                if !dx.is_finite() || !dy.is_finite() || !time.is_finite() || time < drag.time {
                    return;
                }
                let end = matches!(event, Event::End { .. });
                drag.sample(v, dx, dy, time, end);
                if end {
                    self.drag = None;
                }
            }
            Event::Cancel => {
                if let Some(old) = self.drag.take() {
                    *v = old.start;
                }
            }
            // Coordinate wheel scrolling across Canvas, Strip, and Content:
            // - Scrolling down over Content collapses the image first (up to y == 1.0).
            // - Scrolling up over Content restores the image once scrolled back to top.
            Event::Wheel {
                ctx,
                x,
                y,
                lines,
                time,
            } if ctx.valid() && x.is_finite() && y.is_finite() && self.drag.is_none() => {
                let horizontal = x.abs() > y.abs();
                if ctx.zone == Zone::Canvas
                    && ctx.multi
                    && ((horizontal && v.x <= 0.05) || (!horizontal && ctx.wheel_pages))
                {
                    let delta = if horizontal { x } else { y };
                    if self
                        .wheel
                        .accept(time, delta, lines, WheelPaging::default())
                    {
                        v.action = Some(Action::Page(if delta > 0. { 1 } else { -1 }));
                    }
                } else if !ctx.side {
                    let scale = if lines { 40. } else { 1. };
                    if horizontal {
                        if ctx.zone != Zone::Canvas || v.x > 0.05 {
                            v.x = unit(v.x - scale * x / ctx.horizontal());
                        }
                    } else if ctx.zone != Zone::Drawer {
                        let content_collapse =
                            ctx.zone == Zone::Content && y > 0. && v.y < 0.99 && v.flip < 0.5;
                        let content_restore = ctx.zone == Zone::Content
                            && ctx.at_top
                            && y < 0.
                            && v.y.max(v.flip) > 0.;
                        if ctx.zone != Zone::Content || content_collapse || content_restore {
                            if v.flip > 0.05 && y < 0. {
                                v.flip = unit(v.flip + scale * y / ctx.vertical());
                            } else {
                                v.y = unit(v.y + scale * y / ctx.vertical());
                            }
                        }
                    }
                }
            }
            Event::ContentScroll {
                offset,
                max_offset,
                compact,
                side,
            } if !side && self.drag.is_none() && offset.is_finite() && max_offset.is_finite() => {
                let snap_dock = if compact { 1.0 } else { 0.68 };
                if offset >= 56. && v.y < snap_dock && v.flip < 0.5 {
                    v.y = snap_dock;
                }
            }
            Event::ToggleExpand { compact } if self.drag.is_none() => {
                if v.y.max(v.flip) > 0.1 {
                    v.y = 0.;
                    v.flip = 0.;
                } else {
                    v.y = if compact { 1.0 } else { 0.68 };
                }
            }
            Event::Collapse => {
                self.drag = None;
                *v = View::default();
            }
            Event::CloseArtist if self.drag.is_none() => v.x = 0.,
            Event::ToggleArtist { compact } if self.drag.is_none() => {
                v.x = if v.x > 0.1 {
                    0.
                } else if compact {
                    1.
                } else {
                    0.68
                };
            }
            Event::SidebarResizeBegin {
                side,
                page_x,
                width,
                viewport_width,
            } if page_x.is_finite() => {
                let r = &mut self.sidebar_resize;
                r.side = side;
                r.start_x = page_x;
                r.last_x = page_x;
                r.viewport_width = viewport_width;
                r.width = clamp_sidebar_width(width, viewport_width);
                r.tracking = true;
                r.dragging = false;
                r.did_drag = false;
                r.collapse_requested = false;
                r.resize_ended = false;
                v.sidebar_resize = Some(SidebarResizeView {
                    tracking: true,
                    dragging: false,
                    width: r.width,
                    collapse_requested: false,
                    resize_ended: false,
                });
            }
            Event::SidebarResizeMove { page_x } if page_x.is_finite() => {
                let r = &mut self.sidebar_resize;
                if r.tracking {
                    if !r.dragging && (page_x - r.start_x).abs() >= SIDEBAR_RESIZE_THRESHOLD {
                        r.dragging = true;
                        r.did_drag = true;
                    }
                    if r.dragging {
                        let dx = page_x - r.last_x;
                        if dx != 0.0 {
                            let signed = match r.side {
                                SidebarResizeSide::Right => -dx,
                                SidebarResizeSide::Left => dx,
                            };
                            r.last_x = page_x;
                            r.width = clamp_sidebar_width(r.width + signed, r.viewport_width);
                        }
                    }
                    v.sidebar_resize = Some(SidebarResizeView {
                        tracking: r.tracking,
                        dragging: r.dragging,
                        width: r.width,
                        collapse_requested: false,
                        resize_ended: false,
                    });
                }
            }
            Event::SidebarResizeEnd => {
                let r = &mut self.sidebar_resize;
                let was_dragging = r.dragging;
                r.tracking = false;
                r.dragging = false;
                r.collapse_requested = false;
                r.resize_ended = was_dragging;
                v.sidebar_resize = Some(SidebarResizeView {
                    tracking: false,
                    dragging: false,
                    width: r.width,
                    collapse_requested: false,
                    resize_ended: was_dragging,
                });
            }
            Event::SidebarResizeCancel => {
                let r = &mut self.sidebar_resize;
                r.tracking = false;
                r.dragging = false;
                r.did_drag = false;
                r.collapse_requested = false;
                r.resize_ended = false;
                v.sidebar_resize = Some(SidebarResizeView {
                    tracking: false,
                    dragging: false,
                    width: r.width,
                    collapse_requested: false,
                    resize_ended: false,
                });
            }
            Event::SidebarResizePress => {
                let r = &mut self.sidebar_resize;
                let should_collapse = if r.did_drag {
                    r.did_drag = false;
                    false
                } else if r.dragging {
                    r.tracking = false;
                    r.dragging = false;
                    false
                } else {
                    true
                };
                r.collapse_requested = should_collapse;
                r.resize_ended = false;
                v.sidebar_resize = Some(SidebarResizeView {
                    tracking: r.tracking,
                    dragging: r.dragging,
                    width: r.width,
                    collapse_requested: should_collapse,
                    resize_ended: false,
                });
            }
            Event::Fold if self.drag.is_none() && v.y < 0.1 && v.flip < 0.5 => v.flip = 1.,
            Event::Unfold if self.drag.is_none() && v.flip > 0.5 => v.flip = 0.,
            _ => {}
        }
        v.sync_projection();
    }
}

#[derive(Default)]
pub struct DetailGesture;
impl App for DetailGesture {
    type Model = Model;
    type ViewModel = Revisioned<View>;
    type Event = Event;
    type Effect = VenireEffect;
    fn update(&self, event: Event, model: &mut Model) -> Command<VenireEffect, Event> {
        let mut old = model.view;
        // Actions are one-shot outputs, never replayed by the next sample.
        old.action = None;
        model.apply(event);
        if model.view == old {
            return Command::done();
        }
        model.revision = model.revision.saturating_add(1);
        render()
    }
    fn view(&self, model: &Model) -> Revisioned<View> {
        Revisioned::new(model.revision, model.view)
    }
}

pub struct Runtime(Core<DetailGesture>);
impl Default for Runtime {
    fn default() -> Self {
        Self(Core::new())
    }
}
impl Runtime {
    pub fn dispatch(&mut self, event: Event) -> Option<Revisioned<View>> {
        (!self.0.process_event(event).is_empty()).then(|| self.0.view())
    }
}

#[cfg(test)]
mod tests;
