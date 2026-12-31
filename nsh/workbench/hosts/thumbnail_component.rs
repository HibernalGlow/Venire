//! GPUI projection of a Rosier thumbnail. Mounted cells own only their atlas entry.
use app_venire_reader::preview;
use nsh_platform_gpui::{
    ComponentContext, Components, NativeComponent,
    gpui::{
        AnyElement, App, AppContext, Entity, IntoElement, ObjectFit, RenderImage, Styled,
        StyledImage, Window, img,
    },
};
use serde_json::{Value, json};
use std::{rc::Rc, sync::Arc};

struct Thumbnail {
    ctx: ComponentContext,
    src: String,
    contain: bool,
    shown: Option<Entity<Arc<RenderImage>>>,
}

impl NativeComponent for Thumbnail {
    fn takes_pointer(&self) -> bool {
        false
    }

    fn set_prop(&mut self, name: &str, value: Option<&Value>, _: &mut Window, cx: &mut App) {
        if name != "request" {
            return;
        }
        let Some(request) = value else {
            self.shown = None;
            self.src.clear();
            return;
        };
        self.contain = request["contain"] == true;
        let src = request["src"].as_str().unwrap_or_default();
        if self.src == src && self.shown.is_some() {
            self.ctx.redraw();
            return;
        }
        self.src = src.to_owned();
        self.shown = None;
        let Some(pixels) = preview::frame(src) else {
            self.ctx
                .emit("settled", json!({"src":src,"width":0,"height":0}));
            return;
        };
        let (width, height) = pixels.dimensions();
        let frame = image::Frame::new(Arc::unwrap_or_clone(pixels));
        let image = Arc::new(RenderImage::new(vec![frame]));
        self.shown = Some(cx.new(|cx| {
            cx.on_release(|image: &mut Arc<RenderImage>, cx| cx.drop_image(image.clone(), None))
                .detach();
            image
        }));
        self.ctx
            .emit("settled", json!({"src":src,"width":width,"height":height}));
        self.ctx.redraw();
    }

    fn render(&mut self, _: &mut Window, cx: &mut App) -> Option<AnyElement> {
        let image = self.shown.as_ref()?.read(cx).clone();
        let fit = if self.contain {
            ObjectFit::Contain
        } else {
            ObjectFit::Cover
        };
        Some(img(image).size_full().object_fit(fit).into_any_element())
    }
}

pub(super) fn register(components: &Components) {
    components.register(
        "dev.venire/reader-thumbnail",
        Rc::new(|ctx| {
            Box::new(Thumbnail {
                ctx,
                src: String::new(),
                contain: false,
                shown: None,
            })
        }),
    );
    preview::enable_frames();
}
