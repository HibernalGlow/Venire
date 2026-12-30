//! Native Reader commands. Session handles fence old views during navigation.
use nsh_core::{JsonValue, prelude::*};
use nsh_gpu::GpuRegistry;
use serde::Deserialize;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex};

#[native_module("venire-reader")]
fn native(registry: &mut Registry) {
    registry.module::<Reader>();
    registry.module::<bindings::OperationBinding>();
    registry.gpu_renderer("venire-reader/viewport", viewport::Viewport::default);
}

#[derive(Deserialize, Debug)]
#[serde(tag = "kind", rename_all = "camelCase")]
enum Source {
    Local {
        path: String,
    },
    Ptilo {
        #[serde(rename = "artworkId")]
        artwork_id: String,
        pages: Vec<Page>,
    },
}
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Page {
    src: String,
    thumbnail_url: Option<String>,
}

#[derive(Deserialize, Debug)]
struct Open {
    #[serde(flatten)]
    source: Source,
    page: Option<usize>,
    #[serde(rename = "sourceId")]
    source_id: Option<String>,
    #[serde(rename = "initialPageName")]
    initial_page_name: Option<String>,
}

impl Open {
    fn parse(v: JsonValue) -> Option<Self> {
        let input: Self = serde_json::from_value(v).ok()?;
        let valid = |src: &str| {
            src.starts_with('/')
                || src.starts_with("https://")
                || src.starts_with("http://")
                || src.starts_with("file:///")
        };
        match &input.source {
            Source::Local { path } if path.starts_with('/') || path.starts_with("file:///") => {}
            Source::Ptilo { artwork_id, pages }
                if !artwork_id.is_empty()
                    && !pages.is_empty()
                    && pages
                        .iter()
                        .all(|p| valid(&p.src) && p.thumbnail_url.as_deref().is_none_or(valid)) => {
            }
            _ => return None,
        }
        Some(input)
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq)]
enum Mode {
    Paged,
    Double,
    Vertical,
}
use controls::Sort;
use rossi_reader_engine::layout::Fit;
#[derive(Debug, Copy, Clone, PartialEq)]
enum Command {
    Go(usize),
    Next,
    Prev,
    Mode(Mode),
    Rtl(bool),
    Fit(Fit),
    Zoom(f32),
    Rotate(i32),
    Sort(Sort),
    Slideshow(u32),
    Pause(bool),
    Pressure,
    Close,
}

static SESSION: Mutex<Option<Arc<session::Session>>> = Mutex::new(None);

fn send(command: Command) {
    if let Some(session) = SESSION.lock().unwrap().as_ref() {
        session.send(command);
    }
}

/// Active Reader. Open returns the GPU session handle or zero for invalid descriptors.
#[module]
pub struct Reader;

#[module]
impl Reader {
    /// Open a local path or Ptilo page list. Returns a session ID or zero on invalid input.
    pub fn open(source_descriptor: JsonValue) -> u32 {
        static NEXT: AtomicU32 = AtomicU32::new(1);
        let Some(source) = Open::parse(source_descriptor) else {
            return 0;
        };
        let id = NEXT.fetch_add(1, Ordering::Relaxed);
        let session = session::Session::new(id, source);
        if let Some(old) = SESSION.lock().unwrap().replace(session) {
            old.send(Command::Close)
        }
        id
    }
    /// Request a zero-based page in the active book.
    pub fn go_to(page: u32) {
        send(Command::Go(page as usize))
    }
    /// Advance in reading order.
    pub fn next() {
        send(Command::Next)
    }
    /// Go back in reading order.
    pub fn prev() {
        send(Command::Prev)
    }
    /// Keep the current source image while selecting original, name, name_desc or reverse order.
    pub fn set_sort(order: String) {
        if let Some(order) = Sort::parse(&order) {
            send(Command::Sort(order))
        }
    }
    /// Start native slideshow playback at the specified dwell time in milliseconds. Zero stops it.
    pub fn set_slideshow(interval_ms: u32) {
        send(Command::Slideshow(interval_ms))
    }
    /// Pause or resume the current slideshow without changing its interval.
    pub fn pause_slideshow(paused: bool) {
        send(Command::Pause(paused))
    }
    /// Select paged, double or vertical layout.
    pub fn set_mode(mode: String) {
        send(Command::Mode(match mode.as_str() {
            "paged" => Mode::Paged,
            "double" => Mode::Double,
            "vertical" => Mode::Vertical,
            _ => return,
        }))
    }
    /// Set reading direction to ltr or rtl.
    pub fn set_direction(direction: String) {
        match direction.as_str() {
            "ltr" => send(Command::Rtl(false)),
            "rtl" => send(Command::Rtl(true)),
            _ => {}
        }
    }
    /// Select original, contain, fit_width or fit_height. Original at zoom 1 maps source pixels to physical pixels.
    pub fn set_fit(fit: String) {
        send(Command::Fit(match fit.as_str() {
            "contain" => Fit::Contain,
            "fit_width" => Fit::Width,
            "fit_height" => Fit::Height,
            "original" => Fit::Original,
            _ => return,
        }))
    }
    /// Set magnification relative to the fit mode, clamped to 0.5 through 8.
    pub fn zoom_to(zoom: f64) {
        if zoom.is_finite() {
            send(Command::Zoom(zoom.clamp(0.5, 8.) as f32))
        }
    }
    /// Rotate by a signed multiple of 90 degrees.
    pub fn rotate(degrees: i32) {
        if degrees % 90 == 0 {
            send(Command::Rotate(degrees / 90))
        }
    }
    /// Ask the reader to release optional caches.
    pub fn memory_pressure() {
        send(Command::Pressure)
    }
    /// Close the active session and detach its command target.
    pub fn close() {
        if let Some(session) = SESSION.lock().unwrap().take() {
            session.send(Command::Close)
        }
    }
}

mod bindings;
mod controls;
mod gpu;
pub mod math_core;
mod session;
#[cfg(test)]
mod tests;
mod trace;
mod viewport;
