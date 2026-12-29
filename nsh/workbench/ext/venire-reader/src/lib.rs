//! Native Reader commands. Session handles fence old views during navigation.
use nsh_core::{JsonValue, prelude::*};
use nsh_gpu::GpuRegistry;
use serde::Deserialize;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex};

#[native_module("venire-reader")]
fn native(registry: &mut Registry) {
    registry.module::<Reader>();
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
    pub fn go_to(page: u32) {
        send(Command::Go(page as usize))
    }
    pub fn next() {
        send(Command::Next)
    }
    pub fn prev() {
        send(Command::Prev)
    }
    pub fn set_mode(mode: String) {
        send(Command::Mode(match mode.as_str() {
            "paged" => Mode::Paged,
            "double" => Mode::Double,
            "vertical" => Mode::Vertical,
            _ => return,
        }))
    }
    pub fn set_direction(direction: String) {
        match direction.as_str() {
            "ltr" => send(Command::Rtl(false)),
            "rtl" => send(Command::Rtl(true)),
            _ => {}
        }
    }
    pub fn set_fit(fit: String) {
        send(Command::Fit(match fit.as_str() {
            "contain" => Fit::Contain,
            "fit_width" => Fit::Width,
            "fit_height" => Fit::Height,
            "original" => Fit::Original,
            _ => return,
        }))
    }
    pub fn zoom_to(zoom: f64) {
        if zoom.is_finite() {
            send(Command::Zoom(zoom.clamp(0.5, 8.) as f32))
        }
    }
    pub fn rotate(degrees: i32) {
        if degrees % 90 == 0 {
            send(Command::Rotate(degrees / 90))
        }
    }
    pub fn memory_pressure() {
        send(Command::Pressure)
    }
    pub fn close() {
        if let Some(session) = SESSION.lock().unwrap().take() {
            session.send(Command::Close)
        }
    }
}

mod gpu;
mod session;
#[cfg(test)]
mod tests;
mod trace;
mod viewport;
