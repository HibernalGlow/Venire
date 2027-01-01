//! GPUI does not mount NSH GpuView. Accept only Reader's opaque session/page
//! keys. All decoding, resizing and channel conversion stay off the UI thread.
use app_venire_reader::{local_viewport, reader_core::ReaderFit};
use nsh_platform_gpui::{
    ComponentContext, Components, NativeComponent,
    gpui::{
        AnyElement, App, AppContext, Bounds, Entity, IntoElement, Pixels, RenderImage, Styled,
        Window, canvas, point, size,
    },
};
use serde_json::Value;
use std::{
    cell::Cell,
    rc::Rc,
    sync::{Arc, Mutex},
};

struct PageTextures {
    tiles: Vec<([f32; 4], Arc<RenderImage>)>,
    _display_lease: Option<Arc<()>>,
}
type Textures = Arc<PageTextures>;
type Pending = Mutex<Option<Textures>>;
struct Page {
    ctx: ComponentContext,
    pending: Arc<Pending>,
    requested: Option<Request>,
    shown: Option<Textures>,
    uploaded: Option<Entity<Rc<[Cell<bool>]>>>,
}

#[derive(Clone, Copy, PartialEq)]
struct Request {
    session: u32,
    page: usize,
    width: u32,
    height: u32,
    rotation: u64,
    fit: ReaderFit,
    zoom: f32,
    pinch: f32,
}

impl Request {
    fn same_texture(self, other: Self) -> bool {
        // The original tile set is independent of viewport size and zoom
        // above 1:1. Its box still moves and scales on the host.
        let full = |r: Self| r.fit == ReaderFit::Original && r.zoom * r.pinch >= 1.;
        self == other
            || (full(self)
                && full(other)
                && self.session == other.session
                && self.page == other.page
                && self.rotation == other.rotation)
    }
}

fn parse(value: &Value, scale: f32) -> Option<Request> {
    let (session, page) = value["src"]
        .as_str()?
        .strip_prefix("venire-page://")?
        .split_once('/')?;
    let pixels = |n: &Value| Some((n.as_f64()? * f64::from(scale)).ceil().clamp(1., 8192.) as u32);
    Some(Request {
        session: session.parse().ok()?,
        page: page.parse().ok()?,
        width: pixels(&value["width"])?,
        height: pixels(&value["height"])?,
        rotation: value["rotation"].as_u64().unwrap_or(0),
        fit: ReaderFit::parse(value["fit"].as_str()?)?,
        zoom: value["zoom"].as_f64()? as f32,
        pinch: value["pinch"].as_f64()? as f32,
    })
}

impl NativeComponent for Page {
    fn takes_pointer(&self) -> bool {
        false
    }

    fn set_prop(&mut self, name: &str, value: Option<&Value>, window: &mut Window, _: &mut App) {
        if name != "request" {
            return;
        }
        let Some(key) = value.and_then(|v| parse(v, window.scale_factor())) else {
            self.pending = Arc::default();
            self.requested = None;
            self.shown = None;
            self.uploaded = None;
            self.ctx.emit("settled", Value::Bool(false));
            return;
        };
        if self.requested.is_some_and(|old| old.same_texture(key)) {
            return;
        }
        self.requested = Some(key);
        let Request {
            session,
            page,
            width,
            height,
            rotation,
            pinch,
            ..
        } = key;
        self.pending = Arc::default();
        let pending = Arc::downgrade(&self.pending);
        let ctx = self.ctx.clone();
        let accepted =
            local_viewport::request_frame(session, page, width, height, pinch, move |frame| {
                if pending.strong_count() == 0 {
                    return;
                }
                let Some(frame) = frame else {
                    ctx.emit("settled", Value::Bool(false));
                    return;
                };
                let (source_width, source_height) = frame.source_size;
                // GPUI positions native elements in the transformed bounding box.
                // Their texture must follow the reader's quarter turn as well.
                let images = frame
                    .tiles
                    .into_iter()
                    .map(|tile| {
                        let tile = tile.rotate(rotation);
                        (
                            tile.rect,
                            Arc::new(RenderImage::new(vec![image::Frame::new(tile.bgra)])),
                        )
                    })
                    .collect();
                let Some(slot) = pending.upgrade() else {
                    return;
                };
                *slot.lock().unwrap() = Some(Arc::new(PageTextures {
                    tiles: images,
                    _display_lease: frame.display_lease,
                }));
                // The pending layer is transparent until this event. Its render()
                // may not run at all until promotion, so acknowledge here.
                ctx.emit(
                    "dimensions",
                    serde_json::json!({"width": source_width, "height": source_height}),
                );
                ctx.emit("settled", Value::Bool(true));
                ctx.redraw();
            });
        if !accepted {
            self.ctx.emit("settled", Value::Bool(false));
        }
    }

    fn placed(&mut self, bounds: Option<Bounds<Pixels>>) {
        if bounds.is_none() {
            // Keep the decoded frame for a transition or a quick return.
            // The surface no longer paints it, so release just the atlas.
            self.uploaded = None;
        }
    }

    fn render(&mut self, _: &mut Window, cx: &mut App) -> Option<AnyElement> {
        if let Some(image) = self.pending.lock().unwrap().take() {
            self.uploaded = None;
            self.shown = Some(image);
        }
        let image = self.shown.clone()?;
        let uploaded = self
            .uploaded
            .get_or_insert_with(|| {
                let held = image.clone();
                cx.new(|cx| {
                    cx.on_release(move |flags: &mut Rc<[Cell<bool>]>, cx| {
                        for (painted, (_, tile)) in flags.iter().zip(&held.tiles) {
                            if painted.get() {
                                cx.drop_image(tile.clone(), None);
                            }
                        }
                    })
                    .detach();
                    (0..image.tiles.len()).map(|_| Cell::new(false)).collect()
                })
            })
            .read(cx)
            .clone();
        Some(
            // The outer node already has Rosier's fitted box. A GPUI Img
            // adds its own intrinsic aspect ratio to flex layout and can
            // expand a portrait past its slot before object-fit runs.
            canvas(
                |_, _, _| (),
                move |bounds, _, window, _| {
                    let mask = window.content_mask().bounds;
                    let x = |n: f32| bounds.origin.x + bounds.size.width * n;
                    let y = |n: f32| bounds.origin.y + bounds.size.height * n;
                    for (painted, &([l, t, r, b], ref tile)) in uploaded.iter().zip(&image.tiles) {
                        let dest = Bounds::new(point(x(l), y(t)), size(x(r) - x(l), y(b) - y(t)));
                        if !mask.intersects(&dest) {
                            if painted.replace(false) {
                                let _ = window.drop_image(tile.clone());
                            }
                            continue;
                        }
                        if let Err(error) = window.paint_image(
                            dest,
                            dest,
                            Default::default(),
                            tile.clone(),
                            0,
                            false,
                        ) {
                            eprintln!("Reader page paint failed: {error}");
                        } else {
                            painted.set(true);
                        }
                    }
                },
            )
            .size_full()
            .into_any_element(),
        )
    }
}

pub(super) fn register(components: &Components) {
    components.register(
        "dev.venire/archive-page",
        Rc::new(|ctx| {
            Box::new(Page {
                ctx,
                pending: Arc::default(),
                requested: None,
                shown: None,
                uploaded: None,
            })
        }),
    );
    local_viewport::enable_frames();
}
