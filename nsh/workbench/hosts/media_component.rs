//! Shared by both GPUI hosts. The surface owns only the current atlas entry.
#[path = "archive_component.rs"]
mod archive_component;
#[path = "thumbnail_component.rs"]
mod thumbnail_component;
use app_venire_reader::playback::{self, Frame};
use nsh_platform_gpui::{
    ComponentContext, Components, NativeComponent,
    gpui::{
        AnyElement, App, IntoElement, ObjectFit, RenderImage, Styled, StyledImage, Window, img,
    },
};
use serde_json::Value;
use std::{rc::Rc, sync::Arc};

struct MediaView {
    ctx: ComponentContext,
    ticket: u32,
    shown: Option<(Arc<Frame>, Arc<RenderImage>)>,
}
impl Drop for MediaView {
    fn drop(&mut self) {
        playback::unsubscribe_frame(self.ticket);
    }
}
impl NativeComponent for MediaView {
    fn takes_pointer(&self) -> bool {
        false
    }
    fn render(&mut self, window: &mut Window, _: &mut App) -> Option<AnyElement> {
        if self.ticket == 0 {
            return None;
        }
        let next = playback::frame(self.ticket);
        let unchanged = self
            .shown
            .as_ref()
            .zip(next.as_ref())
            .is_some_and(|((old, _), new)| Arc::ptr_eq(old, new));
        if !unchanged {
            if let Some((_, old)) = self.shown.take() {
                let _ = window.drop_image(old);
            }
            let data = next?;
            let rgba = image::RgbaImage::from_raw(data.width, data.height, data.pixels.clone())?;
            let image = Arc::new(RenderImage::new(vec![image::Frame::new(rgba)]));
            self.shown = Some((data, image));
        }
        let (_, image) = self.shown.as_ref()?;
        Some(
            img(image.clone())
                .size_full()
                .object_fit(ObjectFit::Contain)
                .into_any_element(),
        )
    }
    fn set_prop(&mut self, name: &str, value: Option<&Value>, _: &mut Window, _: &mut App) {
        if name == "ticket" {
            playback::unsubscribe_frame(self.ticket);
            self.ticket = value.and_then(Value::as_u64).unwrap_or_default() as u32;
            if self.ticket != 0 {
                let ctx = self.ctx.clone();
                playback::subscribe_frame(self.ticket, Arc::new(move || ctx.redraw()));
                self.ctx.redraw();
            }
        }
    }
}
pub fn register(components: &Components) {
    archive_component::register(components);
    thumbnail_component::register(components);
    components.register(
        "dev.venire/media",
        Rc::new(|ctx| {
            Box::new(MediaView {
                ctx,
                ticket: 0,
                shown: None,
            })
        }),
    );
}
