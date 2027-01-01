//! The strip and page overview share a bounded, session-local cache. No viewport
//! commands, full-size image handles or encoded page buffers cross the bridge.
#[path = "preview_rosier.rs"]
mod rosier;
use crate::{SESSION, core_lock, pipeline::Inputs, sr_images};
use anyhow::{Context, Result, ensure};
use image::{DynamicImage, ImageBuffer, ImageFormat, Luma, Rgba};
use nsh_core::prelude::*;
use rossi_reader_engine::super_resolution::Input;
use std::{
    collections::VecDeque,
    sync::{
        Arc, Mutex, OnceLock,
        atomic::{AtomicBool, AtomicU32, Ordering},
    },
};
use tempfile::NamedTempFile;
use venire_state_core::reader_preview::{self, StripAction};

const SIDE: u32 = 320;
// 60 full 320² frames occupy at most 23.44 MiB.
const LIMIT: usize = 60;
static MEMORY_FRAMES: AtomicBool = AtomicBool::new(false);

/// Opt in only after the host has registered the native thumbnail component.
pub fn enable_frames() {
    MEMORY_FRAMES.store(true, Ordering::Release);
}

/// The UI borrows a bounded, already converted bitmap by session and source
/// page. No raw image bytes, file paths or global image IDs are accepted.
pub fn frame(uri: &str) -> Option<Arc<image::RgbaImage>> {
    let (id, index) = uri.strip_prefix("venire-thumb://")?.split_once('/')?;
    let book = cache(id.parse().ok()?)?;
    let page = index.parse::<usize>().ok()?;
    let files = book.files.lock().unwrap();
    files.iter().find_map(|(key, preview)| match preview {
        PreviewFile::Memory(pixels) if *key == page => Some(pixels.clone()),
        _ => None,
    })
}
static CACHE: Mutex<Option<Arc<Cache>>> = Mutex::new(None);
static SEARCH_ID: AtomicU32 = AtomicU32::new(1);

struct Cache {
    id: u32,
    key: String,
    index: OnceLock<Option<rosier::Index>>,
    #[cfg(feature = "image-viewport")]
    previews: OnceLock<Option<rossi_reader_engine::BookHandle>>,
    active_strip: AtomicBool,
    scaled: Mutex<VecDeque<(usize, std::sync::Weak<rossi_reader_engine::PagePixels>)>>,
    stopped: AtomicBool,
    files: Mutex<VecDeque<(usize, PreviewFile)>>,
    matches: Mutex<(u32, Vec<u32>)>,
}

// Never delete a file owned by the detail cache. Only derived bitmaps are temporary.
enum PreviewFile {
    Shared(std::path::PathBuf),
    Generated(NamedTempFile),
    Memory(Arc<image::RgbaImage>),
}

impl PreviewFile {
    fn uri(&self, id: u32, page: usize) -> Result<String> {
        let path = match self {
            Self::Shared(path) => path.as_path(),
            Self::Generated(file) => file.path(),
            Self::Memory(_) => return Ok(format!("venire-thumb://{id}/{page}")),
        };
        url::Url::from_file_path(path)
            .map(String::from)
            .map_err(|_| anyhow::anyhow!("invalid thumbnail path"))
    }
}

pub(super) fn reset(id: u32, key: &str) {
    let next = (id != 0).then(|| {
        Arc::new(Cache {
            id,
            key: key.to_owned(),
            index: OnceLock::new(),
            #[cfg(feature = "image-viewport")]
            previews: OnceLock::new(),
            active_strip: AtomicBool::new(false),
            scaled: Mutex::default(),
            stopped: AtomicBool::new(false),
            files: Mutex::default(),
            matches: Mutex::default(),
        })
    });
    let old = std::mem::replace(&mut *CACHE.lock().unwrap(), next);
    if let Some(old) = old {
        old.stopped.store(true, Ordering::Release);
        if Arc::strong_count(&old) > 1 || old.files.try_lock().is_ok_and(|files| !files.is_empty())
        {
            std::thread::spawn(move || drop(old));
        }
    }
}

pub(super) fn trim() {
    let active = CACHE.lock().unwrap().clone();
    if let Some(book) = active {
        book.files.lock().unwrap().clear();
        book.scaled.lock().unwrap().clear();
    }
}

fn cache(id: u32) -> Option<Arc<Cache>> {
    CACHE
        .lock()
        .unwrap()
        .as_ref()
        .filter(|s| s.id == id)
        .cloned()
}

// Borrow the reader LRU without pinning large allocations past its byte budget.
pub(crate) fn remember(id: u32, page: usize, pixels: &Arc<rossi_reader_engine::PagePixels>) {
    if let Some(book) = cache(id) {
        let mut slots = book.scaled.lock().unwrap();
        slots.retain(|(index, weak)| *index != page && weak.strong_count() != 0);
        if slots.len() >= 8 {
            slots.pop_front();
        }
        slots.push_back((page, Arc::downgrade(pixels)));
    }
}

// An owned display frame becomes BGRA immediately. When the local AVIF
// strip is already in use, retain just its thumbnail in the existing LRU.
#[cfg(feature = "image-viewport")]
pub(super) fn remember_fitted(id: u32, page: usize, pixels: &rossi_reader_engine::PagePixels) {
    if !MEMORY_FRAMES.load(Ordering::Acquire) || pixels.width.max(pixels.height) < SIDE {
        return;
    }
    let Some(book) = cache(id) else { return };
    if !book.active_strip.load(Ordering::Acquire)
        || book
            .files
            .lock()
            .unwrap()
            .iter()
            .any(|(key, _)| *key == page)
    {
        return;
    }
    if let Ok(file) = rosier::scaled_thumb(pixels).and_then(generate) {
        let _ = store(&book, page, file);
    }
}

fn inputs(id: u32) -> Option<Inputs> {
    sr_images::inputs(id).or_else(|| {
        let active = SESSION.lock().unwrap();
        let session = active.as_ref().filter(|s| s.id == id)?;
        session.inputs.get().cloned()
    })
}

fn downsample(image: DynamicImage) -> DynamicImage {
    if image.width().max(image.height()) <= SIDE {
        image
    } else {
        image.thumbnail(SIDE, SIDE)
    }
}

fn decode(input: Input) -> Result<DynamicImage> {
    let pixels = match input {
        Input::Encoded(bytes) => return Ok(downsample(wulfperl::decode::decode(&bytes)?)),
        Input::Pixels(pixels) => pixels,
    };
    let (w, h) = (pixels.width, pixels.height);
    ensure!(w > 0 && h > 0, "empty page");
    let (dw, dh) = if w.max(h) <= SIDE {
        (w, h)
    } else {
        let scale = |n| (u64::from(n) * u64::from(SIDE) / u64::from(w.max(h))).max(1) as u32;
        (scale(w), scale(h))
    };
    // Borrow the reader's active frame, including native one-channel manga pages.
    let buf = pixels.rgba.as_slice();
    if buf.len() == w as usize * h as usize {
        let image = ImageBuffer::<Luma<u8>, _>::from_raw(w, h, buf).context("bad gray page")?;
        Ok(DynamicImage::ImageLuma8(image::imageops::thumbnail(
            &image, dw, dh,
        )))
    } else {
        let image = ImageBuffer::<Rgba<u8>, _>::from_raw(w, h, buf).context("bad color page")?;
        Ok(DynamicImage::ImageRgba8(image::imageops::thumbnail(
            &image, dw, dh,
        )))
    }
}

fn generate(image: DynamicImage) -> Result<PreviewFile> {
    if MEMORY_FRAMES.load(Ordering::Acquire) {
        let mut bgra = image.into_rgba8();
        for px in bgra.pixels_mut() {
            px.0.swap(0, 2);
        }
        return Ok(PreviewFile::Memory(Arc::new(bgra)));
    }
    // Hosts without a native surface still need an Image-compatible URI.
    let mut file = tempfile::Builder::new().suffix(".png").tempfile()?;
    image.write_to(file.as_file_mut(), ImageFormat::Png)?;
    Ok(PreviewFile::Generated(file))
}

fn read(input: &Inputs, page: usize, book: &Cache) -> Result<PreviewFile> {
    book.active_strip.store(true, Ordering::Release);
    let stop = &book.stopped;
    let local = |name: &str| {
        book.index
            .get_or_init(|| rosier::Index::open(std::path::Path::new(&book.key)))
            .as_ref()?
            .page(page, name, book)
    };
    match input {
        Inputs::Local(handle) => {
            if let Some(image) = handle.page_name(page).and_then(local) {
                return generate(image);
            }
            generate(decode(handle.enhancement_input(page, stop)?)?)
        }
        #[cfg(feature = "image-viewport")]
        Inputs::Archive(id) => {
            let archive = crate::local_viewport::source(*id).context("stale archive")?;
            let name = archive.source.name(page).context("unknown member")?;
            if name.to_ascii_lowercase().ends_with(".avif") {
                return generate(rosier::archive_thumb(&archive.source, page, book)?);
            }
            // Avoid a burst of full PNG/JPEG decodes while a visible page
            // or its immediate successor still owns the interactive lane.
            let _lane = rosier::thumbnail_lane();
            ensure!(!stop.load(Ordering::Acquire), "closed");
            generate(decode(Input::Encoded(archive.source.page_bytes(page)?))?)
        }
        Inputs::Remote(pages, files, latest) => {
            let entry = pages.get(page).context("unknown page")?;
            let active = latest
                .lock()
                .unwrap()
                .as_ref()
                .filter(|(i, _)| *i == page)
                .and_then(|(_, weak)| weak.upgrade());
            if let Some(pixels) = active {
                return generate(decode(Input::Pixels(pixels))?);
            }
            for src in reader_preview::candidates(
                &entry.src,
                entry.thumbnail_url.as_deref(),
                entry.standalone,
            ) {
                ensure!(!stop.load(Ordering::Acquire), "closed");
                if let Ok(asset) = files.get(page, Some(src) == entry.thumbnail_url.as_deref())
                    && !stop.load(Ordering::Acquire)
                    && let Ok((image, shared)) = rosier::file(&asset)
                {
                    if shared && Some(src) == entry.thumbnail_url.as_deref() {
                        return Ok(PreviewFile::Shared(asset.path.clone()));
                    }
                    return generate(image);
                }
            }
            anyhow::bail!("no decodable preview")
        }
    }
}

/// Blocking CPU entry for the worker and the windowless Reader benchmark.
pub fn thumbnail(id: u32, page: usize) -> Result<String> {
    let book = cache(id).context("closed")?;
    {
        let mut files = book.files.lock().unwrap();
        if let Some(pos) = files.iter().position(|(key, _)| *key == page) {
            let hit = files.remove(pos).unwrap();
            if !matches!(&hit.1, PreviewFile::Shared(path) if !path.is_file()) {
                let url = hit.1.uri(id, page)?;
                files.push_back(hit);
                return Ok(url);
            }
        }
    }
    let file = read(&inputs(id).context("unavailable")?, page, &book)?;
    store(&book, page, file)
}

fn store(book: &Cache, page: usize, file: PreviewFile) -> Result<String> {
    let id = book.id;
    let mut files = book.files.lock().unwrap();
    ensure!(!book.stopped.load(Ordering::Acquire), "closed");
    if let Some((_, hit)) = files.iter().find(|(key, _)| *key == page) {
        return hit.uri(id, page);
    }
    let url = file.uri(id, page)?;
    files.push_back((page, file));
    if files.len() > LIMIT {
        files.pop_front();
    }
    Ok(url)
}

pub(super) fn search(id: u32, ticket: u32, query: String) -> Option<u32> {
    let book = cache(id)?;
    let (count, order) = {
        let core = core_lock().lock().unwrap();
        let view = core.projection();
        if view.session != id {
            return None;
        }
        (view.page_count, view.order.clone())
    };
    let hits = match inputs(id)? {
        Inputs::Local(handle) => {
            reader_preview::search(count, &order, &query, |p| handle.page_name(p))
        }
        Inputs::Remote(pages, ..) => reader_preview::search(count, &order, &query, |p| {
            pages.get(p).map(crate::Page::display_name)
        }),
        #[cfg(feature = "image-viewport")]
        Inputs::Archive(id) => {
            let handle = crate::local_viewport::source(id)?;
            reader_preview::search(count, &order, &query, |p| handle.source.name(p))
        }
    };
    let mut matches = book.matches.lock().unwrap();
    if matches.0 > ticket || book.stopped.load(Ordering::Acquire) {
        return None;
    }
    let count = hits.len() as u32;
    *matches = (ticket, hits);
    Some(count)
}

/// Virtualized page preview for the current Reader session.
#[module]
pub struct ReaderPreview;

#[module]
impl ReaderPreview {
    /// Materialize a mounted source page on a blocking worker. Empty on failure.
    pub async fn thumbnail_uri(id: u32, page: u32) -> String {
        blocking(move || thumbnail(id, page as usize).unwrap_or_default())
            .await
            .unwrap_or_default()
    }

    /// Only expose the basename, never signed query parameters or opaque picture references.
    pub fn page_name(id: u32, page: u32) -> String {
        let i = page as usize;
        let name = |s: &str| reader_preview::filename(s).to_owned();
        match inputs(id) {
            Some(Inputs::Local(handle)) => handle.page_name(i).map(name),
            Some(Inputs::Remote(pages, ..)) => pages.get(i).map(|p| p.display_name().to_owned()),
            #[cfg(feature = "image-viewport")]
            Some(Inputs::Archive(key)) => {
                crate::local_viewport::source(key).and_then(|book| book.source.name(i).map(name))
            }
            None => None,
        }
        .unwrap_or_default()
    }

    /// Handle the vertical release without intercepting horizontal list scrolling.
    pub fn release(expanded: bool, dx: f64, dy: f64, vy: f64) -> String {
        match reader_preview::strip_release(expanded, dx, dy, vy) {
            StripAction::Toggle => "toggle",
            StripAction::Overview => "overview",
            StripAction::Ignore => "",
        }
        .into()
    }

    /// Offset into the detail thumbnail cache. A negative result disables index-based reuse.
    pub fn detail_start(chapters: u32, pages: u32, covers: u32, slots: u32, declared: u32) -> i32 {
        reader_preview::detail_start(chapters, pages, covers, slots, declared)
            .map_or(-1, |v| v as i32)
    }

    /// Page position for the overview's quick jumps.
    pub fn anchor(count: u32, percent: u32) -> u32 {
        reader_preview::anchor(count, percent)
    }

    /// Keep the result set native. Only a token and count cross the bridge.
    pub async fn filter_pages(id: u32, query: String) -> Vec<u32> {
        let ticket = SEARCH_ID.fetch_add(1, Ordering::Relaxed);
        blocking(move || {
            search(id, ticket, query)
                .map(|n| vec![ticket, n])
                .unwrap_or_default()
        })
        .await
        .unwrap_or_default()
    }

    /// Resolve one mounted filtered row to its reading position.
    pub fn match_position(id: u32, ticket: u32, row: u32) -> i32 {
        let Some(book) = cache(id) else { return -1 };
        let hits = book.matches.lock().unwrap();
        if hits.0 != ticket {
            return -1;
        }
        hits.1.get(row as usize).map_or(-1, |v| *v as i32)
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn reader_preview_declarations() {
        let declarations = nsh_core::element::declarations(&crate::registry(), &[]);
        for method in [
            "ReaderPreview",
            "thumbnailUri",
            "filterPages",
            "matchPosition",
            "pageName",
            "detailStart",
            "release",
            "anchor",
        ] {
            assert!(declarations.contains(method), "missing {method}");
        }
        if let Some(path) = std::env::var_os("VENIRE_PREVIEW_DECLARATIONS") {
            std::fs::write(path, declarations).unwrap();
        }
    }
}

#[cfg(test)]
pub(super) fn test_frames() -> impl Drop {
    struct Reset;
    impl Drop for Reset {
        fn drop(&mut self) {
            MEMORY_FRAMES.store(false, Ordering::Release);
        }
    }
    enable_frames();
    Reset
}
