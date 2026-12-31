//! AppKit presents the same decoder frames as GPUI. All Cocoa objects and the
//! repeating timer live on the main run loop and are released with the view.
use super::playback;
use block2::RcBlock;
use nsh_platform_macos::{Components, NativeComponent};
use objc2::{AnyThread, MainThreadMarker, MainThreadOnly, define_class, msg_send, rc::Retained};
use objc2_app_kit::{
    NSBitmapImageRep, NSDeviceRGBColorSpace, NSImage, NSImageScaling, NSImageView, NSView,
};
use objc2_foundation::{NSObject, NSObjectProtocol, NSPoint, NSSize, NSTimer};
use std::{
    cell::{Cell, RefCell},
    ptr::{self, NonNull},
    rc::Rc,
    sync::Arc,
};

define_class!(
    #[unsafe(super(NSImageView, objc2_app_kit::NSControl, NSView, objc2_app_kit::NSResponder, NSObject))]
    #[thread_kind = MainThreadOnly]
    #[name = "VenirePlaybackImage"]
    struct PlaybackImage;
    unsafe impl NSObjectProtocol for PlaybackImage {}
    impl PlaybackImage {
        #[unsafe(method_id(hitTest:))]
        fn hit_test(&self, _point: NSPoint) -> Option<Retained<NSView>> { None }
    }
);

struct View {
    image: Retained<NSImageView>,
    ticket: Rc<Cell<u32>>,
    timer: Retained<NSTimer>,
}
impl NativeComponent for View {
    fn view(&self) -> Retained<NSView> {
        self.image.clone().into_super().into_super()
    }
    fn set_prop(&mut self, name: &str, value: Option<&serde_json::Value>) {
        if name == "ticket" {
            self.ticket
                .set(value.and_then(|v| v.as_u64()).unwrap_or_default() as u32);
        }
    }
}
impl Drop for View {
    fn drop(&mut self) {
        self.timer.invalidate()
    }
}
fn paint(view: &NSImageView, frame: &playback::Frame) {
    let (w, h) = (frame.width as isize, frame.height as isize);
    // A nil planes argument asks AppKit to allocate and own the destination.
    let Some(bitmap) = (unsafe {
        NSBitmapImageRep::initWithBitmapDataPlanes_pixelsWide_pixelsHigh_bitsPerSample_samplesPerPixel_hasAlpha_isPlanar_colorSpaceName_bytesPerRow_bitsPerPixel(
        NSBitmapImageRep::alloc(),ptr::null_mut(),w,h,8,4,true,false,NSDeviceRGBColorSpace,w*4,32)
    }) else {
        return;
    };
    let dst = bitmap.bitmapData();
    if dst.is_null() {
        return;
    }
    let data = unsafe { std::slice::from_raw_parts_mut(dst, (w * h * 4) as usize) };
    data.copy_from_slice(&frame.pixels);
    for pixel in data.chunks_exact_mut(4) {
        pixel.swap(0, 2)
    }
    let image = NSImage::initWithSize(NSImage::alloc(), NSSize::new(w as f64, h as f64));
    image.addRepresentation(&bitmap);
    view.setImage(Some(&image));
}
pub fn register(components: &Components) {
    components.register(
        "dev.venire/media",
        Rc::new(|_| {
            let mtm = MainThreadMarker::new().expect("AppKit component on main thread");
            let image: Retained<PlaybackImage> =
                unsafe { msg_send![PlaybackImage::alloc(mtm), init] };
            let image = image.into_super();
            image.setImageScaling(NSImageScaling::ScaleProportionallyUpOrDown);
            let ticket = Rc::new(Cell::new(0));
            let current = ticket.clone();
            let view = image.clone();
            let previous = RefCell::new(None::<Arc<playback::Frame>>);
            let tick = RcBlock::new(move |_: NonNull<NSTimer>| {
                let mut prev = previous.borrow_mut();
                let Some(next) = playback::frame(current.get()) else {
                    if prev.take().is_some() {
                        view.setImage(None)
                    }
                    return;
                };
                if prev.as_ref().is_some_and(|old| Arc::ptr_eq(old, &next)) {
                    return;
                }
                paint(&view, &next);
                *prev = Some(next);
            });
            let timer = unsafe {
                NSTimer::scheduledTimerWithTimeInterval_repeats_block(1. / 60., true, &tick)
            };
            Box::new(View {
                image,
                ticket,
                timer,
            })
        }),
    );
}
