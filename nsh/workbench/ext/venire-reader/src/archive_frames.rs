//! GPUI local and online page adapter. The Rossi engine owns the pixel LRU and AVIF plane
//! scaling. Serialize codec work and keep at most one converted spread ahead.
use super::{core_lock, source};
use crate::online::Files;
use crate::reader_core::{ReaderMode, ReaderViewModel};
#[path = "archive_tiles.rs"]
mod tiles;
use rossi_reader_engine::{
    BookHandle, ViewState,
    layout::{Fit, Layout},
};
use std::{
    collections::HashSet,
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, Ordering},
        mpsc,
    },
    time::Duration,
};
use wulfperl::LocalSource;

static REGISTERED: AtomicBool = AtomicBool::new(false);
const AHEAD_BYTES: usize = 32 << 20;

// For 1:1, transfer Rosier's full-page slot to the converted tiles
// instead of retaining a second full RGBA copy. Limit the next original
// to half the native full-resolution budget, including both spread leaves.
fn ahead_limit(view: ViewState) -> usize {
    if view.is_original() {
        (rossi_reader_engine::Budget::default().full_bytes / 2).min(256 << 20)
    } else {
        AHEAD_BYTES
    }
}

pub fn enable_frames() {
    REGISTERED.store(true, Ordering::Release);
}

pub struct Frame {
    pub source_size: (u32, u32),
    pub size: (u32, u32),
    pub tiles: Vec<tiles::Tile>,
    pub prefetched: bool,
    pub decode_us: u64,
}

type Complete = Box<dyn FnOnce(Option<Frame>) + Send>;
struct Job {
    view: ViewState,
    ahead: Vec<ViewState>,
    complete: Complete,
}
#[derive(Default)]
struct Queue {
    requests: Vec<Job>,
    trim: bool,
    previous: Option<usize>,
    backward: bool,
    loaded: Vec<(usize, ViewState)>,
    generation: u64,
    #[cfg(test)]
    warmed: Option<usize>,
}
pub(crate) struct Frames {
    queue: Arc<Mutex<Queue>>,
    wake: Arc<mpsc::SyncSender<()>>,
    engine: Backend,
}

#[derive(Clone)]
enum Backend {
    Local(Arc<BookHandle>),
    Remote(Arc<Files>),
}
// ImageReader may decode AV1 just to probe dimensions. Only use a
// single standard spatial extent box as an admission hint. The actual
// frame is checked again against the byte budget before retention.
fn avif_hint(data: &[u8]) -> Option<(u32, u32)> {
    let mut extents = data[..data.len().min(65536)]
        .windows(20)
        .filter(|p| &p[..12] == b"\0\0\0\x14ispe\0\0\0\0");
    let extent = extents.next()?;
    if extents.next().is_some() {
        return None;
    }
    let dim = |p: &[u8]| u32::from_be_bytes(p.try_into().unwrap());
    Some((dim(&extent[12..16]), dim(&extent[16..20])))
}

impl Backend {
    fn render(&self, id: u32, view: ViewState) -> Option<Frame> {
        match self {
            Self::Local(engine) => decode(engine, view, Some(id)),
            Self::Remote(files) => {
                let asset = files.get(view.page, false).ok()?;
                if !asset.still {
                    return None;
                }
                let opened = asset.open().ok()?;
                decode(&opened.book, ViewState { page: 0, ..view }, None)
            }
        }
    }
    // Width, height and 1:1 may extend far outside the window. For those
    // modes admit speculative decodes only with a known, bounded source.
    fn can_warm(&self, id: u32, view: ViewState) -> bool {
        if view.fit == Fit::Contain {
            return true;
        }
        let dimensions = || -> Option<(u32, u32)> {
            match self {
                Self::Remote(files) => {
                    let asset = files.get(view.page, false).ok()?;
                    if asset.suffix == Some("avif") {
                        use std::io::Read;
                        let mut header = Vec::new();
                        std::fs::File::open(&asset.path)
                            .ok()?
                            .take(65536)
                            .read_to_end(&mut header)
                            .ok()?;
                        return avif_hint(&header);
                    }
                    image::ImageReader::open(&asset.path)
                        .ok()?
                        .with_guessed_format()
                        .ok()?
                        .into_dimensions()
                        .ok()
                }
                Self::Local(_) => {
                    let local = source(id)?;
                    let name = &local.source.pages().get(view.page)?.name;
                    if name.to_ascii_lowercase().ends_with(".avif") {
                        avif_hint(&local.source.page_bytes(view.page).ok()?)
                    } else {
                        local.source.page_size(view.page).ok()
                    }
                }
            }
        };
        dimensions().is_some_and(|(w, h)| {
            w > 0 && h > 0 && u64::from(w) * u64::from(h) <= (ahead_limit(view) / 4) as u64
        })
    }

    fn trim(&self) {
        match self {
            Self::Local(book) => book.trim_memory(),
            Self::Remote(files) => files.trim(),
        }
    }
}
impl Frames {
    pub(super) fn open(id: u32, source: &LocalSource) -> Option<Self> {
        if !REGISTERED.load(Ordering::Acquire) || !source.pages().iter().any(|p| is_still(&p.name))
        {
            return None;
        }
        // LocalSource is authoritative for bookmarks, previews, sorting and SR.
        // Never guess if Rosier indexed a different order or ambiguous basenames.
        let engine = BookHandle::open(source.root()).ok()?;
        let mut names = HashSet::new();
        if source.len() != engine.page_count()
            || !source.pages().iter().enumerate().all(|(i, p)| {
                let name = p.name.rsplit('/').next().unwrap();
                names.insert(name) && engine.page_name(i) == Some(name)
            })
        {
            return None;
        }
        Self::start(id, Backend::Local(Arc::new(engine)))
    }

    pub(super) fn online(id: u32, files: Arc<Files>) -> Option<Self> {
        if !REGISTERED.load(Ordering::Acquire) {
            return None;
        }
        Self::start(id, Backend::Remote(files))
    }

    fn start(id: u32, engine: Backend) -> Option<Self> {
        let queue = Arc::new(Mutex::new(Queue::default()));
        let (wake, rx) = mpsc::sync_channel(1);
        let (book, work) = (engine.clone(), queue.clone());
        // Only a weak sender may live in the worker, so dropping the session closes rx.
        let wake = Arc::new(wake);
        let weak = Arc::downgrade(&wake);
        std::thread::Builder::new()
            .name("archive-frames".into())
            .spawn(move || run(id, book, work, rx, weak))
            .ok()?;
        Some(Self {
            queue,
            wake,
            engine,
        })
    }

    #[cfg(test)]
    pub(super) fn is_warm(&self, page: usize) -> bool {
        self.queue.lock().unwrap().warmed == Some(page)
    }
    pub(super) fn trim(&self) {
        let mut q = self.queue.lock().unwrap();
        q.generation += 1;
        q.trim = true;
        q.loaded.clear();
        let _ = self.wake.try_send(());
    }
}
impl Drop for Frames {
    fn drop(&mut self) {
        self.engine.trim();
    }
}

pub(super) fn is_still(name: &str) -> bool {
    name.rsplit_once('.').is_some_and(|(_, s)| {
        matches!(
            s.to_ascii_lowercase().as_str(),
            "avif" | "jpg" | "jpeg" | "png" | "jxl" | "webp" | "bmp" | "tiff" | "tif"
        )
    })
}

// Rosier viewer/pages.rs::prefetch_spread. Local archives contain image
// leaves only. Step in reading order before mapping back to source indices.
fn predict(
    model: &ReaderViewModel,
    view: ViewState,
    backward: bool,
    files: Option<&Files>,
    allowed: bool,
) -> Vec<ViewState> {
    if !allowed {
        return Vec::new();
    }
    let layout = Layout {
        spread: model.mode == ReaderMode::Double,
        ..Default::default()
    };
    let alone = |i: usize| {
        let index = model.order.get(i).copied().unwrap_or(i);
        files.is_some_and(|f| f.pages.get(index).is_none_or(|p| p.standalone))
    };
    let Some(start) = layout.step_in(
        model.page,
        if backward { -1 } else { 1 },
        model.page_count,
        &alone,
    ) else {
        return Vec::new();
    };
    let positions = layout.view_in(start, model.page_count, &alone);
    if positions.is_empty() {
        return Vec::new();
    }
    let rotated = model.rotation % 180 == 90;
    let (slot, cross) = if rotated {
        (view.height, view.width)
    } else {
        (view.width, view.height)
    };
    let slot = (slot * model.image_pages.len() as u32).div_ceil(positions.len() as u32);
    let (width, height) = if rotated {
        (cross, slot)
    } else {
        (slot, cross)
    };
    let pixels = |n: u32| (n as f64 * f64::from(view.zoom)).ceil() + 1.;
    let fits = slot <= 8000
        && pixels(width) * pixels(height) * 4. * positions.len() as f64 <= AHEAD_BYTES as f64;
    if !fits && files.is_none() {
        return Vec::new();
    }
    positions
        .into_iter()
        .map(|i| ViewState {
            page: model.order.get(i).copied().unwrap_or(i),
            // A zero width marks download only. Never allocate an oversized speculative texture.
            width: if fits { width } else { 0 },
            height,
            ..view
        })
        .collect()
}

pub fn request_frame(
    id: u32,
    page: usize,
    width: u32,
    height: u32,
    pinch: f32,
    complete: impl FnOnce(Option<Frame>) + Send + 'static,
) -> bool {
    let local = source(id);
    let remote = super::online(id);
    let Some(frames) = local
        .as_ref()
        .and_then(|book| book.frames.as_ref())
        .or(remote.as_deref())
    else {
        return false;
    };
    let files = match &frames.engine {
        Backend::Remote(files) => Some(files.as_ref()),
        _ => None,
    };
    let supported = |index: usize| match files {
        Some(files) => files.pages.get(index).is_some_and(|p| !p.standalone),
        None => local
            .as_ref()
            .and_then(|book| book.source.pages().get(index))
            .is_some_and(|p| is_still(&p.name)),
    };
    if !supported(page) {
        return false;
    }
    let core = core_lock().lock().unwrap();
    let model = core.projection();
    if model.session != id || !model.image_pages.contains(&page) {
        return false;
    }
    let mut view = model.image_view(page, width.min(8000), height.min(8000));
    view.zoom = (view.zoom * pinch).clamp(0.05, 64.);
    // Zooming in on original pixels needs no larger backing texture.
    if view.fit == Fit::Original {
        view.zoom = view.zoom.min(1.);
    }
    let mut q = frames.queue.lock().unwrap();
    if let Some(prev) = q.previous.replace(model.page)
        && prev != model.page
    {
        q.backward = model.page < prev;
    }
    let mut ahead = predict(model, view, q.backward, files, core.can_prefetch());
    ahead.retain(|v| supported(v.page));
    q.generation += 1;
    q.loaded.clear();
    // Two visible leaves maximum. Superseded component instances retire their callbacks.
    q.requests
        .retain(|j| j.view.page != page && model.image_pages.contains(&j.view.page));
    q.requests.push(Job {
        view,
        ahead,
        complete: Box::new(complete),
    });
    drop(q);
    !matches!(
        frames.wake.try_send(()),
        Err(mpsc::TrySendError::Disconnected(_))
    )
}

fn decode(book: &BookHandle, view: ViewState, local: Option<u32>) -> Option<Frame> {
    let frame = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| book.render(view)))
        .ok()?
        .ok()?;
    let pixels = frame.base;
    if let Some(id) = local {
        crate::preview::remember(id, view.page, &pixels);
    }
    if view.is_original() && pixels.rgba.len() > AHEAD_BYTES {
        book.trim_memory();
    }
    Some(Frame {
        source_size: frame.source_size,
        size: (pixels.width, pixels.height),
        tiles: tiles::split(pixels)?,
        prefetched: false,
        decode_us: frame.timings.decode_us,
    })
}

fn run(
    id: u32,
    book: Backend,
    queue: Arc<Mutex<Queue>>,
    rx: mpsc::Receiver<()>,
    wake: std::sync::Weak<mpsc::SyncSender<()>>,
) {
    let current = move |page| {
        let core = core_lock().lock().unwrap();
        let m = core.projection();
        m.session == id && m.image_pages.contains(&page)
    };
    let mut ready: Vec<(ViewState, Frame)> = Vec::with_capacity(2);
    // Keep background AVIF thumbnails behind the visible frame and its immediate
    // successor, including the short coalescing interval between both jobs.
    let mut priority = None;
    let mut warm: Vec<(usize, ViewState)> = Vec::with_capacity(2);
    loop {
        let job = {
            let mut q = queue.lock().unwrap();
            if std::mem::take(&mut q.trim) {
                ready.clear();
                warm.clear();
                book.trim();
            }
            warm.append(&mut q.loaded);
            q.requests.pop()
        };
        if let Some(job) = job {
            let page = job.view.page;
            if !current(page) {
                continue;
            }
            priority.get_or_insert_with(wulfperl::compute_budget::begin_interactive_decode);
            let result = if let Some(i) = ready.iter().position(|(key, _)| *key == job.view) {
                let (_, mut hit) = ready.swap_remove(i);
                hit.prefetched = true;
                hit.decode_us = 0;
                Some(hit)
            } else {
                book.render(id, job.view)
            };
            if current(page) {
                warm.clear();
                ready.retain(|(key, _)| current(key.page));
                if result.is_some() {
                    match &book {
                        Backend::Local(_) => {
                            warm.extend(job.ahead.into_iter().rev().map(|next| (page, next)))
                        }
                        Backend::Remote(files) if !job.ahead.is_empty() => {
                            let generation = queue.lock().unwrap().generation;
                            let (work, signal, data) = (queue.clone(), wake.clone(), files.clone());
                            files.schedule(move || {
                                for next in job.ahead {
                                    if signal.strong_count() == 0
                                        || !current(page)
                                        || work.lock().unwrap().generation != generation
                                    {
                                        break;
                                    }
                                    if data.get(next.page, false).is_ok_and(|asset| asset.still)
                                        && next.width > 0
                                        && current(page)
                                    {
                                        let mut q = work.lock().unwrap();
                                        if q.generation != generation {
                                            break;
                                        }
                                        q.loaded.push((page, next));
                                        if let Some(sender) = signal.upgrade() {
                                            let _ = sender.try_send(());
                                        }
                                    }
                                }
                            });
                        }
                        _ => {}
                    }
                }
                (job.complete)(result);
            }
        } else if let Some(&(from, view)) = warm.last() {
            // Give the other half of a spread and quick jumps priority.
            match rx.recv_timeout(Duration::from_millis(20)) {
                Ok(()) => continue,
                Err(mpsc::RecvTimeoutError::Disconnected) => break,
                Err(mpsc::RecvTimeoutError::Timeout) => {}
            }
            warm.pop();
            if current(from) && book.can_warm(id, view) && current(from) {
                if let Some(f) = book.render(id, view) {
                    // Do not retain a previous spread past the byte budget.
                    let bytes = |f: &Frame| f.size.0 as usize * f.size.1 as usize * 4;
                    let limit = ahead_limit(view);
                    if bytes(&f) <= limit {
                        while ready.len() >= 2
                            || ready.iter().map(|(_, p)| bytes(p)).sum::<usize>() + bytes(&f)
                                > limit
                        {
                            ready.remove(0);
                        }
                        ready.push((view, f));
                        #[cfg(test)]
                        {
                            queue.lock().unwrap().warmed = Some(view.page);
                        }
                    }
                }
            }
        } else {
            drop(priority.take());
            if rx.recv().is_err() {
                break;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::reader_core::ReaderDirection;
    #[test]
    fn archive_avif_hint_rejects_ambiguous_extents_and_limits_originals() {
        let header = b"\0\0\0\x14ispe\0\0\0\0\0\0\x25\x20\0\0\x18\xc0";
        assert_eq!(avif_hint(header), Some((9504, 6336)));
        assert_eq!(avif_hint(&header.repeat(2)), None);
        assert_eq!(avif_hint(&header[..18]), None);
        let mut view = ViewState::new(0, 2560, 1600);
        assert!(ahead_limit(view) <= 256 << 20);
        view.fit = Fit::Contain;
        assert_eq!(ahead_limit(view), 32 << 20);
    }

    fn next_spread(model: &ReaderViewModel, view: ViewState, backward: bool) -> Vec<ViewState> {
        predict(
            model,
            view,
            backward,
            None,
            model.memory_pressure_count == 0,
        )
    }

    #[test]
    fn archive_spread_follows_rosier_cover_reverse_order_and_direction() {
        let mut model = ReaderViewModel {
            mode: ReaderMode::Double,
            direction: ReaderDirection::Rtl,
            page_count: 6,
            image_pages: vec![5],
            order: vec![5, 4, 3, 2, 1, 0],
            ..Default::default()
        };
        let next = |model: &ReaderViewModel, width, back| {
            next_spread(model, ViewState::new(0, width, 1600), back)
                .into_iter()
                .map(|v| (v.page, v.width))
                .collect::<Vec<_>>()
        };
        assert!(next(&model, 2560, true).is_empty());
        assert_eq!(next(&model, 2560, false), [(4, 1280), (3, 1280)]);
        model.rotation = 90;
        let rotated = next_spread(&model, model.image_view(5, 2560, 1600), false);
        assert_eq!((rotated[0].width, rotated[0].height), (1600, 1280));
        model.rotation = 0;
        model.page = 2;
        model.image_pages = vec![3, 4];
        assert_eq!(next(&model, 1280, true), [(5, 2560)]);
        assert_eq!(next(&model, 1280, false), [(2, 1280), (1, 1280)]);
        model.page = 4;
        model.image_pages = vec![1, 2];
        assert_eq!(next(&model, 1280, false), [(0, 2560)]);
    }

    #[test]
    fn archive_speculation_respects_budget_pressure_and_book_ends() {
        let mut m = ReaderViewModel {
            page_count: 3,
            image_pages: vec![0],
            ..Default::default()
        };
        let v = ViewState::new(0, 2560, 1600);
        assert_eq!(next_spread(&m, v, false)[0].page, 1);
        assert!(next_spread(&m, ViewState::new(0, 6000, 4000), false).is_empty());
        m.page = 2;
        m.image_pages = vec![2];
        assert!(next_spread(&m, v, false).is_empty());
        assert_eq!(next_spread(&m, v, true)[0].page, 1);
        m.memory_pressure_count = 1;
        assert!(next_spread(&m, v, true).is_empty());
    }

    #[test]
    fn archive_pressure_does_not_disable_future_sessions() {
        let mut core = crate::reader_core::ReaderCore::new();
        core.on_session_opened(1);
        core.on_memory_pressure();
        assert!(!core.can_prefetch());
        core.on_closed();
        core.on_session_opened(2);
        assert_eq!(core.projection().memory_pressure_count, 1);
        assert!(core.can_prefetch());
    }

    #[test]
    fn archive_frame_channels_and_dimensions_match_reader() {
        let book = BookHandle::open(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../../spikes/reader-gpu/fixtures/demo.cbz"
        ))
        .unwrap();
        let mut v = ViewState::new(0, 128, 96);
        v.fit = Fit::Contain;
        let expected = book.render(v).unwrap().base;
        let result = decode(&book, v, None).unwrap().tiles.remove(0).bgra;
        assert_eq!(result.dimensions(), (expected.width, expected.height));
        for (p, q) in result.pixels().zip(expected.rgba.chunks_exact(4)) {
            assert_eq!(p.0, [q[2], q[1], q[0], q[3]]);
        }
    }
}
