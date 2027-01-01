//! GPUI local and online pages. Keep one converted spread ahead and use the
//! Rossi staging slot for encoded data and optional native AVIF planes.
use super::{core_lock, source};
use crate::online::Files;
use crate::reader_core::{ReaderMode, ReaderViewModel};
#[path = "archive_tiles.rs"]
mod tiles;
use rossi_reader_engine::{
    BasePixels, BookHandle, ViewState,
    layout::{Fit, Layout},
};
use std::{
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, Ordering},
        mpsc,
    },
    time::Duration,
};
use wulfperl::reader_source::ReaderSource;

static REGISTERED: AtomicBool = AtomicBool::new(false);
const AHEAD_BYTES: usize = 32 << 20;

// The current and pending spreads already own their tiles. Allow one
// ordinary 2560 × 3581 page ahead on desktop, never a second huge spread.
fn ahead_limit(view: ViewState) -> usize {
    if view.is_original() {
        (rossi_reader_engine::Budget::default().full_bytes / 4).min(48 << 20)
    } else {
        AHEAD_BYTES
    }
}

// For a large 4:4:4 original, finishing conversion while idle costs only
// one extra byte per pixel once the decoder planes have been dropped.
// Never use this headroom for another neighbour or a second spread.
fn tile_allowance(planes: usize, pixels: usize, free: u64) -> Option<usize> {
    let bytes = pixels.checked_mul(4)?;
    (planes > 0
        && pixels <= 64_000_000
        && free >= 3 << 30
        && bytes.saturating_sub(planes) <= 64 << 20)
        .then_some(bytes)
}

fn reusable(key: ViewState, next: ViewState) -> bool {
    key == next || (key.page == next.page && key.is_original() && next.is_original())
}

pub fn enable_frames() {
    REGISTERED.store(true, Ordering::Release);
}

pub struct Frame {
    /// Keep this with the presentation textures until their last owner drops.
    pub display_lease: Option<Arc<()>>,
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
    opening: Option<ViewState>,
    requests: Vec<Job>,
    trim: bool,
    previous: Option<usize>,
    backward: bool,
    moved: bool,
    loaded: Vec<(usize, ViewState)>,
    generation: u64,
    #[cfg(test)]
    warmed: Vec<usize>,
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

fn fits_ahead(view: ViewState, source: (u32, u32), remaining: usize) -> bool {
    let (w, h) = source;
    if w == 0 || h == 0 {
        return false;
    }
    // Fit-width and fit-height can expose an arbitrarily long strip. Use
    // the same physical layout as render_base, including the active zoom.
    let drawn = view.placement(source, (0., 0.));
    let bound = |n: f32, original: u32| {
        let extent = (n.ceil() as u32).max(1);
        if view.crisp {
            extent
        } else {
            extent.min(original)
        }
    };
    u64::from(bound(drawn.width, w)) * u64::from(bound(drawn.height, h)) <= (remaining / 4) as u64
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
    fn can_warm(&self, id: u32, view: ViewState, remaining: usize, single: bool) -> bool {
        if view.width == 0 {
            if let Self::Local(book) = self {
                let _ = book.preload_encoded(view.page, |_| ((), false));
            }
            return false;
        }
        if view.fit == Fit::Contain {
            let extent = |n: u32| (n as f64 * f64::from(view.zoom)).ceil() + 1.;
            return extent(view.width) * extent(view.height) * 4. <= remaining as f64;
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
                Self::Local(book) => {
                    let local = source(id)?;
                    let name = local.source.name(view.page)?;
                    let avif = name.to_ascii_lowercase().ends_with(".avif");
                    let probe = |bytes: &[u8]| {
                        if avif {
                            avif_hint(bytes)
                        } else {
                            wulfperl::decode::probe_size(bytes).ok()
                        }
                    };
                    // Keep the encoded page even if it cannot fit as pixels.
                    match book
                        .preload_encoded(view.page, |bytes| {
                            let size = probe(bytes);
                            let prepare = single
                                && avif
                                && view.is_original()
                                && size.is_some_and(|(w, h)| {
                                    let area = u64::from(w) * u64::from(h);
                                    area > (remaining / 4) as u64 && area <= 64_000_000
                                })
                                && !wulfperl::compute_budget::should_pause_background_prefetch();
                            (size, prepare)
                        })
                        .ok()?
                    {
                        Some(size) => size,
                        None => None,
                    }
                }
            }
        };
        dimensions().is_some_and(|size| fits_ahead(view, size, remaining))
    }

    fn staged_allowance(&self, page: usize) -> Option<usize> {
        let Self::Local(book) = self else { return None };
        let stats = book.cache_stats();
        if stats.prefetched_page != Some(page) || stats.plane_bytes == 0 {
            return None;
        }
        let snap = wulfperl::compute_budget::memory_pressure_snapshot()?;
        if snap.level != wulfperl::compute_budget::MemoryPressureLevel::Normal {
            return None;
        }
        tile_allowance(stats.plane_bytes, stats.plane_pixels, snap.available_bytes)
    }

    fn trim(&self) {
        match self {
            Self::Local(book) => book.trim_memory(),
            Self::Remote(files) => files.trim(),
        }
    }
}
impl Frames {
    pub(super) fn open(id: u32, source: &Arc<ReaderSource>) -> Option<Self> {
        if !REGISTERED.load(Ordering::Acquire) || !source.names().any(is_still) {
            return None;
        }
        // Bookmarks, previews, SR and display all use the same source slots.
        // GPUI owns the only presentation copy. Reserve the engine budget
        // for compressed source data, not a second copy of the fitted frame.
        let engine = BookHandle::from_index(
            source.clone(),
            rossi_reader_engine::Budget {
                cache_bytes: 12 << 20,
                // One single-page AVIF may instead keep native YUV planes.
                // The renderer never retains full RGBA in the engine.
                full_bytes: (rossi_reader_engine::Budget::default().full_bytes / 2).min(192 << 20),
                ..Default::default()
            },
        )
        .ok()?;
        Self::start(id, Backend::Local(Arc::new(engine)))
    }

    // 1:1 originals can start before the native element receives its bounds.
    // Other fits must wait for the physical slot to avoid a second decode.
    pub(super) fn prime(&self, model: &ReaderViewModel, source: &ReaderSource) {
        let [page] = model.image_pages.as_slice() else {
            return;
        };
        let view = model.image_view(*page, 1, 1);
        if !view.is_original() || !source.name(*page).is_some_and(native_still) {
            return;
        }
        self.queue.lock().unwrap().opening = Some(view);
        let _ = self.wake.try_send(());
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
        self.queue.lock().unwrap().warmed.contains(&page)
    }
    #[cfg(test)]
    pub(super) fn stats(&self) -> Option<rossi_reader_engine::CacheStats> {
        match &self.engine {
            Backend::Local(book) => Some(book.cache_stats()),
            _ => None,
        }
    }
    pub(super) fn trim(&self) {
        let mut q = self.queue.lock().unwrap();
        q.generation += 1;
        q.trim = true;
        q.opening = None;
        q.loaded.clear();
        let _ = self.wake.try_send(());
    }
}
impl Drop for Frames {
    fn drop(&mut self) {
        self.engine.trim();
    }
}

pub(super) fn native_still(name: &str) -> bool {
    is_still(name) && !name.to_ascii_lowercase().ends_with(".webp")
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
    let step = if backward { -1 } else { 1 };
    let positions = if layout.spread {
        let Some(start) = layout.step_in(model.page, step, model.page_count, &alone) else {
            return Vec::new();
        };
        layout.view_in(start, model.page_count, &alone)
    } else {
        let Some(next) = model
            .page
            .checked_add_signed(step)
            .filter(|&i| i < model.page_count)
        else {
            return Vec::new();
        };
        vec![next]
    };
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
        && (view.is_original()
            || pixels(width) * pixels(height) * 4. * positions.len() as f64 <= AHEAD_BYTES as f64);
    positions
        .into_iter()
        .map(|i| ViewState {
            page: model.order.get(i).copied().unwrap_or(i),
            // A zero width marks encoded prefetch only. Never allocate an oversized speculative texture.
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
            .and_then(|book| book.source.name(index))
            .is_some_and(is_still),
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
    q.opening = None;
    if let Some(prev) = q.previous.replace(model.page)
        && prev != model.page
    {
        q.backward = model.page < prev;
        q.moved = true;
    }
    let mut ahead = predict(model, view, q.backward, files, core.can_prefetch());
    // Before the first turn there's no reading direction yet. Prefer the
    // successor; after a resume, also try the previous page in spare space.
    if !q.moved && files.is_none() && model.mode == ReaderMode::Paged {
        ahead.extend(predict(model, view, true, files, core.can_prefetch()));
    }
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
    let (pixels, timings) = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        book.render_base(view, 1024)
    }))
    .ok()?
    .ok()?;
    let (source_size, size, tiles) = match pixels {
        BasePixels::Rgba(pixels) => {
            let source = (pixels.source_width, pixels.source_height);
            let size = (pixels.width, pixels.height);
            if let Some(id) = local
                && pixels.rgba.len() <= AHEAD_BYTES
                && book
                    .page_name(view.page)
                    .is_some_and(|name| name.to_ascii_lowercase().ends_with(".avif"))
            {
                crate::preview::remember_fitted(id, view.page, &pixels);
            }
            (source, size, tiles::split(pixels)?)
        }
        BasePixels::BgraTiles {
            width,
            height,
            edge,
            tiles,
        } => {
            let size = (width, height);
            (size, size, tiles::from_bgra(width, height, edge, tiles)?)
        }
    };
    Some(Frame {
        display_lease: None,
        source_size,
        size,
        tiles,
        prefetched: false,
        decode_us: timings.decode_us,
    })
}

fn can_expand(displays: &Arc<()>, rx: &mpsc::Receiver<()>) -> bool {
    // Wait at most 384 ms on the background worker. A new request, trim or
    // disconnect always wins, even if the last outgoing frame just dropped.
    for _ in 0..24 {
        if Arc::strong_count(displays) <= 2 {
            return true;
        }
        if !matches!(
            rx.recv_timeout(Duration::from_millis(16)),
            Err(mpsc::RecvTimeoutError::Timeout)
        ) {
            return false;
        }
    }
    Arc::strong_count(displays) <= 2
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
    let displays = Arc::new(());
    let mut warm: Vec<(usize, ViewState)> = Vec::with_capacity(2);
    loop {
        let (job, opening) = {
            let mut q = queue.lock().unwrap();
            if std::mem::take(&mut q.trim) {
                ready.clear();
                warm.clear();
                book.trim();
            }
            warm.append(&mut q.loaded);
            (q.requests.pop(), q.opening.take())
        };
        if let Some(view) = opening {
            let _priority = wulfperl::compute_budget::begin_interactive_decode();
            if current(view.page)
                && let Some(frame) = book.render(id, view)
                && current(view.page)
            {
                ready.push((view, frame));
                #[cfg(test)]
                queue.lock().unwrap().warmed.push(view.page);
            }
            continue;
        }
        if let Some(job) = job {
            let page = job.view.page;
            if !current(page) {
                continue;
            }
            priority.get_or_insert_with(wulfperl::compute_budget::begin_interactive_decode);
            // Discard stale tiles before allocating the next visible frame.
            ready.retain(|(key, _)| {
                if key.page == page {
                    reusable(*key, job.view)
                } else {
                    current(key.page)
                }
            });
            let mut result =
                if let Some(i) = ready.iter().position(|(key, _)| reusable(*key, job.view)) {
                    let (_, mut hit) = ready.swap_remove(i);
                    // The launch frame is a visible decode, not a predicted turn.
                    if hit.prefetched {
                        hit.decode_us = 0;
                    }
                    Some(hit)
                } else {
                    book.render(id, job.view)
                };
            if current(page) {
                warm.clear();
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
                if let Some(frame) = &mut result {
                    frame.display_lease = Some(displays.clone());
                }
                (job.complete)(result);
            }
        } else if let Some(&(from, view)) = warm.last() {
            let paged = core_lock().lock().unwrap().projection().mode == ReaderMode::Paged;
            let single = ready.is_empty() && paged;
            // Give the other half of a spread and quick jumps priority.
            match rx.recv_timeout(Duration::from_millis(if single { 3 } else { 20 })) {
                Ok(()) => continue,
                Err(mpsc::RecvTimeoutError::Disconnected) => break,
                Err(mpsc::RecvTimeoutError::Timeout) => {}
            }
            warm.pop();
            // Reserve both leaves against one budget before decoding either
            // oversized neighbour. Recheck the actual frame for bad size hints.
            let bytes = |f: &Frame| f.size.0 as usize * f.size.1 as usize * 4;
            let used = ready.iter().map(|(_, p)| bytes(p)).sum::<usize>();
            let mut remaining = ahead_limit(view).saturating_sub(used);
            if remaining == 0
                || ready.len() >= 2
                || ready.iter().any(|(key, _)| key.page == view.page)
                || !current(from)
            {
                continue;
            }
            if !book.can_warm(id, view, remaining, single) {
                // A failed pixel admission may already own the single encoded
                // or planar slot. Never replace it with the secondary guess.
                if single
                    && let Backend::Local(handle) = &book
                    && handle.cache_stats().prefetched_page == Some(view.page)
                {
                    warm.clear();
                }
                if !single || !view.is_original() || !current(from) {
                    continue;
                }
                let Some(limit) = book.staged_allowance(view.page) else {
                    continue;
                };
                // Worker + one displayed frame. While an outgoing spread still
                // owns its textures, never expand a third original. A new turn
                // interrupts this wait and consumes the staged planes directly.
                if !can_expand(&displays, &rx) || wake.strong_count() == 0 {
                    continue;
                }
                remaining = limit;
            }
            if current(from)
                && let Some(mut f) = book.render(id, view)
                && bytes(&f) <= remaining
                && (current(from) || current(view.page))
            {
                f.prefetched = true;
                ready.push((view, f));
                #[cfg(test)]
                {
                    queue.lock().unwrap().warmed = ready.iter().map(|(v, _)| v.page).collect();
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
    fn outgoing_texture_blocks_expansion_and_foreground_work_interrupts_wait() {
        let (tx, rx) = mpsc::sync_channel(1);
        let displays = Arc::new(());
        let _front = displays.clone();
        let old = displays.clone();
        tx.send(()).unwrap();
        assert!(!can_expand(&displays, &rx));
        drop(old);
        assert!(can_expand(&displays, &rx));
        let _another = displays.clone();
        drop(tx);
        assert!(!can_expand(&displays, &rx));
    }
    #[test]
    fn idle_conversion_requires_measured_headroom_and_only_reuses_originals() {
        let planes = 182_476_800;
        let pixels = 9504 * 6336;
        assert_eq!(tile_allowance(planes, pixels, 2 << 30), None);
        assert_eq!(tile_allowance(0, pixels, 5 << 30), None);
        assert_eq!(tile_allowance(planes / 2, pixels, 4 << 30), None);
        assert_eq!(tile_allowance(planes, pixels, 4 << 30), Some(pixels * 4));
        let a = ViewState::new(0, 2560, 1600);
        let mut b = ViewState::new(0, 2559, 1600);
        assert!(reusable(a, b));
        b.page = 1;
        assert!(!reusable(a, b));
        b.page = 0;
        b.zoom = 0.5;
        assert!(!reusable(a, b));
    }
    #[test]
    fn archive_avif_hint_rejects_ambiguous_extents_and_limits_originals() {
        let header = b"\0\0\0\x14ispe\0\0\0\0\0\0\x25\x20\0\0\x18\xc0";
        assert_eq!(avif_hint(header), Some((9504, 6336)));
        assert_eq!(avif_hint(&header.repeat(2)), None);
        assert_eq!(avif_hint(&header[..18]), None);
        let mut view = ViewState::new(0, 2560, 1600);
        assert!(ahead_limit(view) <= 48 << 20);
        assert!(!fits_ahead(view, (9504, 6336), ahead_limit(view)));
        view.fit = Fit::Width;
        assert!(fits_ahead(view, (9504, 6336), ahead_limit(view)));
        assert!(!fits_ahead(view, (6336, 9504), ahead_limit(view)));
        view.fit = Fit::Height;
        assert!(fits_ahead(view, (6336, 9504), ahead_limit(view)));
        view.zoom = 3.;
        assert!(!fits_ahead(view, (6336, 9504), ahead_limit(view)));
        view.fit = Fit::Contain;
        assert_eq!(ahead_limit(view), 32 << 20);
    }

    #[test]
    fn spread_preflight_charges_the_first_leaf_before_decoding_the_second() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("leaf.png");
        image::RgbaImage::new(320, 480).save(&path).unwrap();
        let page = serde_json::from_value(serde_json::json!({"src": path})).unwrap();
        let book = Backend::Remote(Files::new(Arc::new(vec![page]), String::new()));
        let mut view = ViewState::new(0, 160, 240);
        let bytes = 320 * 480 * 4;
        assert!(book.can_warm(0, view, bytes, false));
        assert!(!book.can_warm(0, view, bytes - 1, false));
        view.fit = Fit::Contain;
        assert!(book.can_warm(0, view, bytes / 2, false));
        assert!(!book.can_warm(0, view, 0, false));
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
        let mut large = ViewState::new(0, 6000, 4000);
        // A small 1:1 source can still fit, even on a large desktop.
        assert_eq!(next_spread(&m, large, false)[0].width, 6000);
        large.fit = Fit::Contain;
        assert_eq!(next_spread(&m, large, false)[0].width, 0);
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
    fn original_handoff_leaves_no_second_rgba_page_in_rosier() {
        let book = BookHandle::open(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../../spikes/reader-gpu/fixtures/demo.cbz"
        ))
        .unwrap();
        for local in [Some(0), None] {
            let frame = decode(&book, ViewState::new(0, 128, 192), local).unwrap();
            assert!(!frame.tiles.is_empty());
            assert_eq!(book.cache_stats().full_bytes, 0);
            assert_eq!(book.cache_stats().scaled_bytes, 0);
        }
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
