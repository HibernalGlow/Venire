//! Native Reader commands. Session handles fence old views during navigation.
use nsh_core::{JsonValue, prelude::*};
use nsh_gpu::GpuRegistry;
use reader_core::{
    ReaderCore, ReaderDirection, ReaderDispatchResult, ReaderEvent, ReaderExecuteResult,
    ReaderFacadeCommand, ReaderFit, ReaderGestureMode, ReaderMode, ReaderSort,
};
use serde::Deserialize;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex, OnceLock};

#[native_module("venire-reader")]
fn native(registry: &mut Registry) {
    registry.module::<Reader>();
    registry.module::<preview::ReaderPreview>();
    registry.module::<bindings::OperationBinding>();
    registry.gpu_renderer("venire-reader/viewport", viewport::Viewport::default);
}

#[derive(Deserialize, Debug)]
#[serde(tag = "kind", rename_all = "camelCase", rename_all_fields = "camelCase")]
enum Source {
    Local {
        path: String,
    },
    Ptilo {
        artwork_id: String,
        pages: Vec<Page>,
    },
    BreezeComic {
        plugin_id: String,
        comic_id: String,
        chapter_id: String,
        pages: Vec<Page>,
    },
}
mod local_read_copy;
mod online;
use online::Page;

#[derive(Deserialize, Debug)]
struct Open {
    #[serde(flatten)]
    source: Source,
    page: Option<usize>,
    #[serde(rename = "sourceId")]
    source_id: Option<String>,
    #[serde(rename = "initialPageName")]
    initial_page_name: Option<String>,
    #[serde(default, rename = "matchedPages")]
    matched_pages: Option<Vec<String>>,
}

impl Open {
    fn parse(v: JsonValue) -> Option<Self> {
        let input: Self = serde_json::from_value(v).ok()?;
        let valid = |src: &str| {
            src.starts_with('/')
                || src.starts_with("https://")
                || src.starts_with("http://")
                || src.starts_with("file:///")
                || venire_state_core::reader_source::is_valid_breeze_picture_url(src)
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
            Source::BreezeComic {
                plugin_id,
                comic_id,
                chapter_id,
                pages,
            } if !plugin_id.trim().is_empty()
                && !comic_id.trim().is_empty()
                && !chapter_id.trim().is_empty()
                && !pages.is_empty()
                && pages
                    .iter()
                    .all(|p| valid(&p.src) && p.thumbnail_url.as_deref().is_none_or(valid)) => {}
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
static CORE: OnceLock<Mutex<ReaderCore>> = OnceLock::new();

pub(crate) fn core_lock() -> &'static Mutex<ReaderCore> {
    CORE.get_or_init(|| Mutex::new(ReaderCore::new()))
}

fn send(command: Command) {
    if command == Command::Pressure {
        std::thread::spawn(|| {
            preview::trim();
            #[cfg(feature = "image-viewport")]
            local_viewport::trim();
            #[cfg(target_os = "macos")]
            coreml::release();
            rossi_reader_engine::super_resolution::release_sessions();
        });
    }
    #[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
    {
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        let revision = core.revision();
        if core.image_command(command) {
            let changed = core.revision() != revision;
            drop(core);
            if changed || command == Command::Pressure {
                sr_images::invalidate(command == Command::Pressure);
            }
            return;
        }
    }
    if let Some(session) = SESSION.lock().unwrap_or_else(|e| e.into_inner()).as_ref() {
        session.send(command);
    }
}

fn open_internal(source_descriptor: JsonValue) -> Result<u32, &'static str> {
    static NEXT: AtomicU32 = AtomicU32::new(1);
    let mixed = source_descriptor["mixedMedia"] == true;
    let Some(source) = Open::parse(source_descriptor) else {
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.on_open_failed("invalid_source_descriptor");
        return Err("invalid_source_descriptor");
    };
    let id = NEXT.fetch_add(1, Ordering::Relaxed);
    let book_key = sr_prefs::key(&source.source, source.source_id.as_deref());
    preview::reset(id, &book_key);
    sr_images::clear();
    #[cfg(feature = "image-viewport")]
    {
        local_viewport::clear();
        if matches!(source.source, Source::Local { .. }) {
            if let Some(old) = SESSION.lock().unwrap_or_else(|e| e.into_inner()).take() {
                old.send(Command::Close);
            }
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            core.on_session_opened(id);
            core.book_key = book_key;
            drop(core);
            sr_images::begin(id, pipeline::Inputs::Archive(id));
            local_viewport::begin(id, source);
            return Ok(id);
        }
    }
    #[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
    if let Source::BreezeComic { pages, .. } | Source::Ptilo { pages, .. } = &source.source
        && (mixed || cfg!(feature = "image-viewport"))
    {
        if let Some(old) = SESSION.lock().unwrap_or_else(|e| e.into_inner()).take() {
            old.send(Command::Close);
        }
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.open_images(id, pages, source.page.unwrap_or_default());
        core.book_key = book_key;
        drop(core);
        let source_id = source.source_id.unwrap_or_else(|| match &source.source {
            Source::BreezeComic { plugin_id, .. } => plugin_id.clone(),
            _ => "pixiv".into(),
        });
        let pages = match source.source {
            Source::Ptilo { pages, .. } | Source::BreezeComic { pages, .. } => pages,
            _ => unreachable!(),
        };
        sr_images::begin(id, pipeline::Inputs::remote(Arc::new(pages), source_id));
        return Ok(id);
    }
    let session = session::Session::new(id, source);
    let old = SESSION
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .replace(session);
    if let Some(old) = old {
        old.send(Command::Close);
    }
    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
    core.on_session_opened(id);
    core.book_key = book_key;
    Ok(id)
}

fn close_internal() -> bool {
    preview::reset(0, "");
    sr_images::clear();
    #[cfg(feature = "image-viewport")]
    local_viewport::clear();
    let old = SESSION.lock().unwrap_or_else(|e| e.into_inner()).take();
    if let Some(session) = old {
        session.send(Command::Close);
    }
    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
    core.on_closed()
}

/// Active Reader. Open returns the GPU session handle or zero for invalid descriptors.
/// Also exposes the stable framework-agnostic nshm Facade (`dispatch`, `subscribe`,
/// `execute`, `get_view_model`) so TSX consumes a single Rust source of truth.
#[module]
pub struct Reader;

#[module]
impl Reader {
    pub async fn media_probe(src: String, headers: JsonValue) -> String {
        venire_media_core::probe::inspect(&src, &headers)
            .await
            .to_owned()
    }
    pub fn media_reader_visible(visible: bool) {
        #[cfg(unix)]
        playback::reader_visible(visible);
    }
    pub fn media_available() -> bool {
        cfg!(all(
            unix,
            any(
                feature = "image-viewport",
                all(target_os = "macos", feature = "appkit-media")
            )
        ))
    }
    pub fn media_attach(input: JsonValue) -> u32 {
        #[cfg(unix)]
        return playback::mount(input);
        #[cfg(not(unix))]
        0
    }
    pub fn media_detach(ticket: u32) {
        #[cfg(unix)]
        playback::unmount(ticket);
    }
    pub fn media_status(ticket: u32) -> String {
        #[cfg(unix)]
        return playback::status(ticket).to_string();
        #[cfg(not(unix))]
        String::from("null")
    }
    pub fn media_control(ticket: u32, command: JsonValue) {
        #[cfg(unix)]
        playback::control(ticket, command);
    }

    /// Open a local path or Ptilo page list. Returns a session ID or zero on invalid input.
    pub fn open(source_descriptor: JsonValue) -> u32 {
        open_internal(source_descriptor).unwrap_or(0)
    }
    pub async fn prepare_local(session: u32) -> bool {
        #[cfg(feature = "image-viewport")]
        return blocking(move || local_viewport::prepare(session))
            .await
            .unwrap_or(false);
        #[cfg(not(feature = "image-viewport"))]
        {
            session != 0
        } // GPU worker prepares its own book.
    }
    pub async fn local_page_uri(session: u32, index: u32) -> String {
        #[cfg(feature = "image-viewport")]
        return local_viewport::page_uri(session, index as usize).await;
        #[cfg(not(feature = "image-viewport"))]
        {
            let _ = (session, index);
            String::new()
        }
    }
    pub async fn image_page_uri(session: u32, index: u32) -> String {
        blocking(move || online::visible(session, index as usize).unwrap_or_default())
            .await
            .unwrap_or_default()
    }
    /// Restore Rossi preferences without blocking the first frame.
    pub async fn restore_enhancement(session: u32) -> bool {
        blocking(move || sr_prefs::restore(session))
            .await
            .unwrap_or(false)
    }
    /// Project enhanced image handles for hosts without GpuView.
    pub fn image_enhancement(session: u32, width: u32, height: u32) -> String {
        sr_images::project(session, width, height)
    }
    /// Acknowledge decoding before reporting a projected image as applied.
    pub fn image_presented(session: u32, page: u32, uri: String, ok: bool) {
        sr_images::presented(session, page as usize, &uri, ok);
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
            send(Command::Sort(order));
            let core_sort = match order {
                Sort::Original => ReaderSort::Original,
                Sort::Name => ReaderSort::Name,
                Sort::Descending => ReaderSort::NameDesc,
                Sort::Reverse => ReaderSort::Reverse,
            };
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            core.set_sort(core_sort);
        }
    }
    /// Start native slideshow playback at the specified dwell time in milliseconds. Zero stops it.
    pub fn set_slideshow(interval_ms: u32) {
        send(Command::Slideshow(interval_ms));
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.set_slideshow(interval_ms);
    }
    /// Pause or resume the current slideshow without changing its interval.
    pub fn pause_slideshow(paused: bool) {
        send(Command::Pause(paused));
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.pause_slideshow(paused);
    }
    /// Select paged, double or vertical layout.
    pub fn set_mode(mode: String) {
        let Some(parsed) = ReaderMode::parse(&mode) else {
            return;
        };
        send(Command::Mode(match parsed {
            ReaderMode::Paged => Mode::Paged,
            ReaderMode::Double => Mode::Double,
            ReaderMode::Vertical => Mode::Vertical,
        }));
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.set_mode(parsed);
    }
    /// Set reading direction to ltr or rtl.
    pub fn set_direction(direction: String) {
        let Some(parsed) = ReaderDirection::parse(&direction) else {
            return;
        };
        send(Command::Rtl(parsed == ReaderDirection::Rtl));
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.set_direction(parsed);
    }
    /// Select original, contain, fit_width or fit_height. Original at zoom 1 maps source pixels to physical pixels.
    pub fn set_fit(fit: String) {
        let Some(parsed) = ReaderFit::parse(&fit) else {
            return;
        };
        send(Command::Fit(match parsed {
            ReaderFit::Contain => Fit::Contain,
            ReaderFit::FitWidth => Fit::Width,
            ReaderFit::FitHeight => Fit::Height,
            ReaderFit::Original => Fit::Original,
        }));
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.set_fit(parsed);
    }
    /// Set magnification relative to the fit mode, clamped to 0.5 through 8.
    pub fn zoom_to(zoom: f64) {
        if zoom.is_finite() {
            let clamped = zoom.clamp(0.5, 8.) as f32;
            send(Command::Zoom(clamped));
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            core.set_zoom(clamped);
        }
    }
    /// Rotate by a signed multiple of 90 degrees.
    pub fn rotate(degrees: i32) {
        if degrees % 90 == 0 {
            let quarters = degrees / 90;
            send(Command::Rotate(quarters));
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            core.rotate_quarters(quarters);
        }
    }
    /// Enable or disable book-level AI super-resolution.
    pub fn set_upscale(enabled: bool) {
        sr_prefs::change(ReaderEvent::SetUpscale { enabled });
    }
    /// Temporarily force super-resolution even when source meets display size.
    pub fn set_force_upscale(enabled: bool) {
        sr_prefs::change(ReaderEvent::SetForceUpscale { enabled });
    }
    /// Enable or disable AI image denoise.
    pub fn set_denoise(enabled: bool) {
        sr_prefs::change(ReaderEvent::SetDenoise { enabled });
    }
    /// Toggle or hold original image comparison (bypasses upscale & overlays).
    pub fn set_original_preview(enabled: bool) {
        sr_prefs::change(ReaderEvent::SetOriginalPreview { enabled });
    }
    /// Select active super-resolution model id.
    pub fn set_upscale_model(model_id: String) {
        sr_prefs::change(ReaderEvent::SetUpscaleModel { model_id });
    }
    /// Toggle translation on the current page.
    pub fn toggle_page_translation() {
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.toggle_page_translation();
    }
    /// Explicitly show or hide current page translation.
    pub fn set_translation_visible(visible: bool) {
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.set_translation_visible(visible);
    }
    /// Set translation display mode: overlay or baked.
    pub fn set_translation_display_mode(mode: String) {
        if let Some(parsed) = translate::TranslateDisplayMode::parse(&mode) {
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            core.set_translation_display_mode(parsed);
        }
    }
    /// Open or close the bilingual dialogue side panel.
    pub fn set_bilingual_panel(open: bool) {
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.set_bilingual_panel(open);
    }
    /// Start chapter pre-translation job.
    pub fn start_chapter_pre_translate() {
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.start_chapter_pre_translate();
    }
    /// Pause active chapter pre-translation job.
    pub fn pause_chapter_pre_translate() {
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.pause_chapter_pre_translate();
    }
    /// Stop chapter pre-translation job.
    pub fn stop_chapter_pre_translate() {
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.stop_chapter_pre_translate();
    }
    /// Transitions the mutually exclusive Rust gesture arbitration lock
    /// (`idle | pan | pinch | loupe | radial`). Returns `"ok"` or an error string.
    pub fn set_gesture_mode(mode: String) -> String {
        let Some(parsed) = ReaderGestureMode::parse(&mode) else {
            return format!("invalid_gesture_mode:{mode}");
        };
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        match core.set_gesture_mode(parsed) {
            Ok(_) => "ok".to_string(),
            Err(err) => err,
        }
    }
    /// Ask the reader to release optional caches.
    pub fn memory_pressure() {
        send(Command::Pressure);
        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        core.on_memory_pressure();
    }
    /// Close the active session and detach its command target.
    pub fn close() {
        close_internal();
    }

    /// Validates and dispatches a structured `ReaderEvent` JSON payload into the
    /// framework-agnostic `ReaderCore` and forwards the corresponding command to
    /// the active GPU `Session`.
    pub fn dispatch(event_json: String) -> String {
        let parsed: Result<ReaderEvent, _> = serde_json::from_str(&event_json);
        let result = match parsed {
            Err(err) => {
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                ReaderDispatchResult {
                    ok: false,
                    changed: false,
                    revision: core.revision(),
                    session: core.session(),
                    error: Some(format!("invalid_event_json: {err}")),
                }
            }
            Ok(ReaderEvent::Open { source }) => match open_internal(source) {
                Ok(session) => {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderDispatchResult {
                        ok: true,
                        changed: true,
                        revision: core.revision(),
                        session,
                        error: None,
                    }
                }
                Err(code) => {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderDispatchResult {
                        ok: false,
                        changed: true,
                        revision: core.revision(),
                        session: core.session(),
                        error: Some(code.to_string()),
                    }
                }
            },
            Ok(ReaderEvent::GoTo { page }) => {
                send(Command::Go(page as usize));
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                ReaderDispatchResult {
                    ok: true,
                    changed: false,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::Next) => {
                send(Command::Next);
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                ReaderDispatchResult {
                    ok: true,
                    changed: false,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::Prev) => {
                send(Command::Prev);
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                ReaderDispatchResult {
                    ok: true,
                    changed: false,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::SetMode { mode }) => match ReaderMode::parse(&mode) {
                Some(parsed) => {
                    send(Command::Mode(match parsed {
                        ReaderMode::Paged => Mode::Paged,
                        ReaderMode::Double => Mode::Double,
                        ReaderMode::Vertical => Mode::Vertical,
                    }));
                    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    let changed = core.set_mode(parsed);
                    ReaderDispatchResult {
                        ok: true,
                        changed,
                        revision: core.revision(),
                        session: core.session(),
                        error: None,
                    }
                }
                None => {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderDispatchResult {
                        ok: false,
                        changed: false,
                        revision: core.revision(),
                        session: core.session(),
                        error: Some(format!("invalid_mode: {mode}")),
                    }
                }
            },
            Ok(ReaderEvent::SetDirection { direction }) => match ReaderDirection::parse(&direction)
            {
                Some(parsed) => {
                    send(Command::Rtl(parsed == ReaderDirection::Rtl));
                    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    let changed = core.set_direction(parsed);
                    ReaderDispatchResult {
                        ok: true,
                        changed,
                        revision: core.revision(),
                        session: core.session(),
                        error: None,
                    }
                }
                None => {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderDispatchResult {
                        ok: false,
                        changed: false,
                        revision: core.revision(),
                        session: core.session(),
                        error: Some(format!("invalid_direction: {direction}")),
                    }
                }
            },
            Ok(ReaderEvent::SetFit { fit }) => match ReaderFit::parse(&fit) {
                Some(parsed) => {
                    send(Command::Fit(match parsed {
                        ReaderFit::Contain => Fit::Contain,
                        ReaderFit::FitWidth => Fit::Width,
                        ReaderFit::FitHeight => Fit::Height,
                        ReaderFit::Original => Fit::Original,
                    }));
                    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    let changed = core.set_fit(parsed);
                    ReaderDispatchResult {
                        ok: true,
                        changed,
                        revision: core.revision(),
                        session: core.session(),
                        error: None,
                    }
                }
                None => {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderDispatchResult {
                        ok: false,
                        changed: false,
                        revision: core.revision(),
                        session: core.session(),
                        error: Some(format!("invalid_fit: {fit}")),
                    }
                }
            },
            Ok(ReaderEvent::ZoomTo { zoom }) => {
                if zoom.is_finite() {
                    let clamped = zoom.clamp(0.5, 8.) as f32;
                    send(Command::Zoom(clamped));
                    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    let changed = core.set_zoom(clamped);
                    ReaderDispatchResult {
                        ok: true,
                        changed,
                        revision: core.revision(),
                        session: core.session(),
                        error: None,
                    }
                } else {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderDispatchResult {
                        ok: false,
                        changed: false,
                        revision: core.revision(),
                        session: core.session(),
                        error: Some("invalid_zoom: non_finite".to_string()),
                    }
                }
            }
            Ok(ReaderEvent::Rotate { degrees }) => {
                if degrees % 90 == 0 {
                    let quarters = degrees / 90;
                    send(Command::Rotate(quarters));
                    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    let changed = core.rotate_quarters(quarters);
                    ReaderDispatchResult {
                        ok: true,
                        changed,
                        revision: core.revision(),
                        session: core.session(),
                        error: None,
                    }
                } else {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderDispatchResult {
                        ok: false,
                        changed: false,
                        revision: core.revision(),
                        session: core.session(),
                        error: Some(format!("invalid_rotation: {degrees}")),
                    }
                }
            }
            Ok(ReaderEvent::SetSort { order }) => {
                match (Sort::parse(&order), ReaderSort::parse(&order)) {
                    (Some(cmd_sort), Some(core_sort)) => {
                        send(Command::Sort(cmd_sort));
                        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                        let changed = core.set_sort(core_sort);
                        ReaderDispatchResult {
                            ok: true,
                            changed,
                            revision: core.revision(),
                            session: core.session(),
                            error: None,
                        }
                    }
                    _ => {
                        let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                        ReaderDispatchResult {
                            ok: false,
                            changed: false,
                            revision: core.revision(),
                            session: core.session(),
                            error: Some(format!("invalid_sort: {order}")),
                        }
                    }
                }
            }
            Ok(ReaderEvent::SetSlideshow { interval_ms }) => {
                send(Command::Slideshow(interval_ms));
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.set_slideshow(interval_ms);
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::PauseSlideshow { paused }) => {
                send(Command::Pause(paused));
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.pause_slideshow(paused);
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(
                event @ (ReaderEvent::SetUpscale { .. } | ReaderEvent::SetForceUpscale { .. }
                | ReaderEvent::SetOriginalPreview { .. } | ReaderEvent::SetDenoise { .. }
                | ReaderEvent::SetUpscaleModel { .. } | ReaderEvent::SetUpscaleAuto { .. }
                | ReaderEvent::SetUpscaleResolutionThreshold { .. }
                | ReaderEvent::SetUpscaleConditional { .. }
                | ReaderEvent::SetTranslatePreprocessStage { .. }
                | ReaderEvent::SetTranslateAutoPage { .. }
                | ReaderEvent::SetTranslateSkipInpaint { .. }),
            ) => sr_prefs::change(event),
            Ok(ReaderEvent::SetTranslationVisible { visible }) => {
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.set_translation_visible(visible);
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::TogglePageTranslation) => {
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.toggle_page_translation();
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::SetTranslationDisplayMode { mode }) => {
                match translate::TranslateDisplayMode::parse(&mode) {
                    Some(parsed) => {
                        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                        let changed = core.set_translation_display_mode(parsed);
                        ReaderDispatchResult {
                            ok: true,
                            changed,
                            revision: core.revision(),
                            session: core.session(),
                            error: None,
                        }
                    }
                    None => {
                        let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                        ReaderDispatchResult {
                            ok: false,
                            changed: false,
                            revision: core.revision(),
                            session: core.session(),
                            error: Some(format!("invalid_display_mode: {mode}")),
                        }
                    }
                }
            }
            Ok(ReaderEvent::SetBilingualPanel { open }) => {
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.set_bilingual_panel(open);
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::StartChapterPreTranslate) => {
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.start_chapter_pre_translate();
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::PauseChapterPreTranslate) => {
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.pause_chapter_pre_translate();
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::StopChapterPreTranslate) => {
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.stop_chapter_pre_translate();
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::SetGestureMode { mode }) => match ReaderGestureMode::parse(&mode) {
                Some(parsed) => {
                    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    match core.set_gesture_mode(parsed) {
                        Ok(changed) => ReaderDispatchResult {
                            ok: true,
                            changed,
                            revision: core.revision(),
                            session: core.session(),
                            error: None,
                        },
                        Err(err) => ReaderDispatchResult {
                            ok: false,
                            changed: false,
                            revision: core.revision(),
                            session: core.session(),
                            error: Some(err),
                        },
                    }
                }
                None => {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderDispatchResult {
                        ok: false,
                        changed: false,
                        revision: core.revision(),
                        session: core.session(),
                        error: Some(format!("invalid_gesture_mode: {mode}")),
                    }
                }
            },
            Ok(ReaderEvent::MemoryPressure) => {
                send(Command::Pressure);
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let changed = core.on_memory_pressure();
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
            Ok(ReaderEvent::Close) => {
                let changed = close_internal();
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                ReaderDispatchResult {
                    ok: true,
                    changed,
                    revision: core.revision(),
                    session: core.session(),
                    error: None,
                }
            }
        };
        serde_json::to_string(&result).unwrap_or_else(|_| {
            "{\"ok\":false,\"changed\":false,\"revision\":0,\"session\":0,\"error\":\"serialize_failed\"}"
                .to_string()
        })
    }

    /// Incremental revision subscription check (`since_revision: u32` widened losslessly to `u64`).
    /// Returns `{ revision, changed, view_model? }` with the lightweight projection only on change.
    pub fn subscribe(since_revision: u32) -> String {
        let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        serde_json::to_string(&core.subscribe(since_revision))
            .unwrap_or_else(|_| "{\"revision\":0,\"changed\":false}".to_string())
    }

    /// Returns the lightweight `RevisionedReaderViewModel` JSON snapshot (never pixel/archive bytes).
    pub fn get_view_model() -> String {
        let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
        serde_json::to_string(&core.view())
            .unwrap_or_else(|_| "{\"error\":\"serialize_failed\"}".to_string())
    }

    /// Executes a structured reader lifecycle/diagnostic command and returns an explicit receipt.
    pub fn execute(command_json: String) -> String {
        let parsed: Result<ReaderFacadeCommand, _> = serde_json::from_str(&command_json);
        let result = match parsed {
            Err(err) => {
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                ReaderExecuteResult {
                    ok: false,
                    command: "invalid".to_string(),
                    revision: core.revision(),
                    session: core.session(),
                    detail: None,
                    error: Some(format!("invalid_command_json: {err}")),
                }
            }
            Ok(ReaderFacadeCommand::Ping) => {
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                ReaderExecuteResult {
                    ok: true,
                    command: "ping".to_string(),
                    revision: core.revision(),
                    session: core.session(),
                    detail: Some("pong".to_string()),
                    error: None,
                }
            }
            Ok(ReaderFacadeCommand::Open { source }) => match open_internal(source) {
                Ok(session) => {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderExecuteResult {
                        ok: true,
                        command: "open".to_string(),
                        revision: core.revision(),
                        session,
                        detail: Some(format!("session:{session}")),
                        error: None,
                    }
                }
                Err(code) => {
                    let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    ReaderExecuteResult {
                        ok: false,
                        command: "open".to_string(),
                        revision: core.revision(),
                        session: core.session(),
                        detail: None,
                        error: Some(code.to_string()),
                    }
                }
            },
            Ok(ReaderFacadeCommand::MemoryPressure) => {
                send(Command::Pressure);
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                core.on_memory_pressure();
                let count = core.view().data.memory_pressure_count;
                ReaderExecuteResult {
                    ok: true,
                    command: "memory_pressure".to_string(),
                    revision: core.revision(),
                    session: core.session(),
                    detail: Some(format!("pressure_count:{count}")),
                    error: None,
                }
            }
            Ok(ReaderFacadeCommand::CacheStats) => {
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let data = core.view().data;
                let detail = serde_json::json!({
                    "page": data.page,
                    "sourcePage": data.source_page,
                    "pageCount": data.page_count,
                    "gestureMode": data.gesture_mode,
                    "memoryPressureCount": data.memory_pressure_count,
                    "canPrefetch": core.can_prefetch(),
                })
                .to_string();
                ReaderExecuteResult {
                    ok: true,
                    command: "cache_stats".to_string(),
                    revision: core.revision(),
                    session: core.session(),
                    detail: Some(detail),
                    error: None,
                }
            }
            Ok(ReaderFacadeCommand::TrimMemory) => {
                send(Command::Pressure);
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                core.on_memory_pressure();
                let count = core.view().data.memory_pressure_count;
                ReaderExecuteResult {
                    ok: true,
                    command: "trim_memory".to_string(),
                    revision: core.revision(),
                    session: core.session(),
                    detail: Some(format!("trimmed:pressure_count:{count}")),
                    error: None,
                }
            }
            Ok(ReaderFacadeCommand::Prefetch {
                around_page,
                ahead,
                behind,
            }) => {
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                let (start, end, count) = core.prefetch_window(around_page, ahead, behind);
                ReaderExecuteResult {
                    ok: true,
                    command: "prefetch".to_string(),
                    revision: core.revision(),
                    session: core.session(),
                    detail: Some(format!("window:{start}..={end}:count:{count}")),
                    error: None,
                }
            }
            Ok(ReaderFacadeCommand::Close) => {
                let changed = close_internal();
                let core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                ReaderExecuteResult {
                    ok: true,
                    command: "close".to_string(),
                    revision: core.revision(),
                    session: core.session(),
                    detail: Some(if changed { "closed" } else { "already_idle" }.to_string()),
                    error: None,
                }
            }
            Ok(ReaderFacadeCommand::ResetForTest) => {
                close_internal();
                let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                core.reset_for_test();
                ReaderExecuteResult {
                    ok: true,
                    command: "reset_for_test".to_string(),
                    revision: core.revision(),
                    session: core.session(),
                    detail: Some("reset".to_string()),
                    error: None,
                }
            }
        };
        serde_json::to_string(&result).unwrap_or_else(|_| {
            "{\"ok\":false,\"command\":\"serialize\",\"revision\":0,\"session\":0,\"error\":\"serialize_failed\"}"
                .to_string()
        })
    }
}

mod bindings;
mod controls;
#[cfg(target_os = "macos")]
mod coreml;
pub mod enhance;
mod gpu;
#[cfg(feature = "image-viewport")]
pub mod local_viewport;
pub mod math_core;
pub mod ocr_pipeline;
mod pipeline;
pub mod preview;
pub mod reader_core;
mod session;
mod sr_images;
mod sr_prefs;
#[cfg(test)]
mod tests;
mod trace;
pub mod translate;
mod viewport;
#[cfg(all(target_os = "macos", feature = "appkit-media"))]
mod appkit_media;
#[cfg(unix)]
pub mod playback;
#[cfg(all(target_os = "macos", feature = "appkit-media"))]
#[nsh_core::prelude::native_components(macos)]
fn register_macos_native_components(components: &nsh_platform_macos::Components) {
    appkit_media::register(components);
}
