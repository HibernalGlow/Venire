//! Single, cancellable inference lane per reader. No inference or filesystem
//! access on the render thread. A full reply slot backpressures the worker.
use crate::{Page, enhance::*, online::Files};
use anyhow::{Context, Result, ensure};
use rossi_reader_engine::{
    BookHandle, PagePixels, ViewState,
    enhance::super_resolution_targets,
    super_resolution::{self as sr, Input},
};
use std::{
    collections::VecDeque,
    sync::{
        Arc, Mutex, Weak,
        atomic::{AtomicBool, Ordering},
        mpsc,
    },
};

type LastFrame = Arc<Mutex<Option<(usize, Weak<PagePixels>)>>>;

#[derive(Clone)]
pub(crate) enum Inputs {
    Local(Arc<BookHandle>),
    Remote(Arc<Vec<Page>>, Arc<Files>, LastFrame),
    #[cfg(feature = "image-viewport")]
    Archive(u32),
}

impl Inputs {
    pub fn remote(pages: Arc<Vec<Page>>, source: String) -> Self {
        Self::Remote(pages.clone(), Files::new(pages, source), Default::default())
    }

    pub fn remember_original(&self, page: usize, pixels: &Arc<PagePixels>) {
        if let Self::Remote(_, _, latest) = self
            && (pixels.width, pixels.height) == (pixels.source_width, pixels.source_height)
        {
            *latest.lock().unwrap() = Some((page, Arc::downgrade(pixels)));
        }
    }

    fn get(&self, page: usize, visible: bool, stop: &AtomicBool) -> Result<Input> {
        match self {
            Self::Local(book) => book.enhancement_input(page, stop),
            Self::Remote(pages, source, latest) => {
                if let Some((index, weak)) = latest.lock().unwrap().as_ref()
                    && *index == page
                    && let Some(pixels) = weak.upgrade()
                {
                    return Ok(Input::Pixels(pixels));
                }
                let entry = pages.get(page).context("unknown page")?;
                ensure!(visible || !entry.standalone, "media page");
                let asset = source.get(page, false)?;
                ensure!(!stop.load(Ordering::Acquire), "superseded");
                Ok(Input::Encoded(std::fs::read(&asset.path)?))
            }
            #[cfg(feature = "image-viewport")]
            Self::Archive(id) => crate::local_viewport::input(*id, page),
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Plan {
    pub views: Vec<ViewState>,
    pub visible: usize,
    pub options: Options,
}
impl Plan {
    pub fn new(
        mut views: Vec<ViewState>,
        options: Options,
        position: usize,
        count: usize,
        distances: (usize, usize),
        source: impl Fn(usize) -> usize,
    ) -> Self {
        let visible = views.len();
        if let Some(template) = views.first().copied() {
            // At 1:1 no neighbour can pass the gain gate. Avoid opening
            // archives or downloading pages solely to rediscover that fact.
            let distances = if template.is_original()
                && !options.denoise
                && !options.force
                && options.model.is_some()
            {
                (0, 0)
            } else {
                distances
            };
            for i in super_resolution_targets(position, count, distances.0, distances.1) {
                let page = source(i);
                if !views.iter().any(|v| v.page == page) {
                    views.push(ViewState { page, ..template });
                }
            }
        }
        Self {
            views,
            visible,
            options,
        }
    }
}

#[derive(Clone)]
pub(crate) enum Output {
    Texture(Arc<PagePixels>),
    File(Arc<tempfile::TempPath>, (u32, u32)),
}

pub(crate) enum Status {
    Processing,
    Ready(Output),
    Skipped(&'static str),
    Failed(String),
}
pub(crate) struct Update {
    pub page: usize,
    pub source: (u32, u32),
    pub status: Status,
}

struct Job {
    plan: Plan,
    stop: Arc<AtomicBool>,
    retained: Vec<usize>,
}

pub(crate) struct Pipeline {
    // File leases must end synchronously on close, even while the worker is
    // waiting on the model lane or finishing an unrelated prefetch.
    file_cache: Option<Arc<Mutex<Cache>>>,
    jobs: mpsc::Sender<Job>,
    replies: mpsc::Receiver<(Arc<AtomicBool>, Update)>,
    active: Option<Job>,
    #[cfg(test)]
    pub prefetched: mpsc::Receiver<usize>,
}
impl Drop for Pipeline {
    fn drop(&mut self) {
        self.cancel();
        if let Some(cache) = self.file_cache.take() {
            let retired = std::mem::take(&mut *cache.lock().unwrap());
            drop(retired);
        }
    }
}
impl Pipeline {
    pub fn new(inputs: Inputs, files: bool, wake: impl Fn() + Send + 'static) -> Self {
        let (jobs, rx) = mpsc::channel::<Job>();
        let (tx, replies) = mpsc::sync_channel(1);
        #[cfg(test)]
        let (prefetch, prefetched) = mpsc::channel();
        let cache = Arc::new(Mutex::new(Cache::default()));
        let file_cache = files.then(|| cache.clone());
        std::thread::spawn(move || {
            let root = crate::sr_prefs::root().map(|p| p.join("models/super_resolution"));
            // Never hold this guard during inference, encoding, or publishing.
            let entries = || cache.lock().unwrap();
            #[cfg(target_os = "macos")]
            let mut used_native = false;
            while let Ok(job) = rx.recv() {
                let Job {
                    plan,
                    stop,
                    retained,
                } = job;
                if stop.load(Ordering::Acquire) {
                    continue;
                }
                let current = || !stop.load(Ordering::Acquire);
                // Keep the new window in priority order. Stale pages must not
                // fill the cache and prevent any further look-ahead.
                entries().0.retain(|(page, options, _)| {
                    (options.model == plan.options.model || options.model.is_none())
                        && options.denoise == plan.options.denoise
                        && plan.views.iter().any(|v| v.page == *page)
                });
                for (i, view) in plan.views.iter().enumerate() {
                    if !current() {
                        break;
                    }
                    let visible = i < plan.visible;
                    if visible && retained.contains(&view.page) {
                        continue;
                    }
                    // Let active reads settle before starting speculative I/O.
                    if i == plan.visible {
                        std::thread::sleep(std::time::Duration::from_millis(60));
                        if !current() {
                            break;
                        }
                    }
                    let publish = |source, status| {
                        if visible
                            && current()
                            && tx
                                .send((
                                    stop.clone(),
                                    Update {
                                        page: view.page,
                                        source,
                                        status,
                                    },
                                ))
                                .is_ok()
                        {
                            wake();
                        }
                    };
                    let mut size = (0, 0);
                    let run = || -> Result<()> {
                        let known = entries()
                            .0
                            .iter()
                            .find(|(p, _, _)| *p == view.page)
                            .map(|(_, _, p)| p.source);
                        let mut input = None;
                        size = if let Some(size) = known {
                            size
                        } else {
                            let source = inputs.get(view.page, visible, &stop)?;
                            let dims = source.size()?;
                            input = Some(source);
                            dims
                        };
                        if !current() {
                            return Ok(());
                        }
                        let options = match recipe(*view, size, &plan.options) {
                            Ok(options) => options,
                            Err(reason) => {
                                publish(size, Status::Skipped(reason));
                                return Ok(());
                            }
                        };
                        let hit = entries().take(view.page, &options);
                        let entry = if let Some(hit) = hit {
                            hit
                        } else {
                            if !visible {
                                let scale =
                                    options.model.as_deref().map_or(1, model_scale) as usize;
                                let output_bytes =
                                    size.0 as usize * size.1 as usize * scale * scale * 4;
                                if !entries().has_room(output_bytes) {
                                    return Ok(());
                                }
                            }
                            publish(size, Status::Processing);
                            ensure!(current(), "superseded");
                            let original = match input {
                                Some(source) => source,
                                None => inputs.get(view.page, visible, &stop)?,
                            }
                            .decode()?;
                            ensure!(
                                size == (original.width, original.height),
                                "source size changed"
                            );
                            let models = root.as_deref().context("missing Rossi root")?;
                            let onnx = models.join("mimage_onnx");
                            let model = options.model.as_deref();
                            let p = Arc::new(match model.and_then(coreml_variant) {
                                #[cfg(target_os = "macos")]
                                Some(native) => {
                                    let clean;
                                    let pixels = if options.denoise {
                                        clean =
                                            sr::enhance(&original, &onnx, None, true, &current)?;
                                        &clean
                                    } else {
                                        original.as_ref()
                                    };
                                    used_native = true;
                                    crate::coreml::run(pixels, models, native, &stop)?
                                }
                                #[cfg(not(target_os = "macos"))]
                                Some(_) => anyhow::bail!("Core ML unavailable"),
                                None => {
                                    sr::enhance(&original, &onnx, model, options.denoise, &current)?
                                }
                            });
                            if !current() {
                                return Ok(());
                            }
                            drop(original);
                            Cached::new(p, files, &current)?
                        };
                        let ready = visible.then(|| entry.output.clone());
                        {
                            let mut cache = entries();
                            if !current() {
                                return Ok(());
                            }
                            cache.put(view.page, options, entry);
                        }
                        if let Some(output) = ready {
                            publish(size, Status::Ready(output));
                        }
                        #[cfg(test)]
                        if !visible {
                            let _ = prefetch.send(view.page);
                        }
                        Ok(())
                    };
                    match std::panic::catch_unwind(std::panic::AssertUnwindSafe(run)) {
                        Ok(Ok(())) => {}
                        Ok(Err(e)) => publish(size, Status::Failed(e.to_string())),
                        Err(_) => publish(size, Status::Failed("model runtime failure".into())),
                    }
                }
            }
            #[cfg(target_os = "macos")]
            if used_native {
                crate::coreml::release();
            }
        });
        Self {
            file_cache,
            jobs,
            replies,
            active: None,
            #[cfg(test)]
            prefetched,
        }
    }

    pub fn token(&self) -> Option<Weak<AtomicBool>> {
        self.active.as_ref().map(|j| Arc::downgrade(&j.stop))
    }
    pub fn submit(&mut self, plan: Plan, retained: Vec<usize>) -> bool {
        if self.active.as_ref().is_some_and(|j| j.plan == plan) {
            return false;
        }
        self.cancel();
        let stop = Arc::new(AtomicBool::new(false));
        self.active = Some(Job {
            plan: plan.clone(),
            stop: stop.clone(),
            retained: vec![],
        });
        let _ = self.jobs.send(Job {
            plan,
            stop,
            retained,
        });
        true
    }
    pub fn cancel(&mut self) {
        if let Some(job) = self.active.take() {
            job.stop.store(true, Ordering::Release);
        }
        while self.replies.try_recv().is_ok() {}
    }
    pub fn poll(&self) -> Option<Update> {
        while let Ok((stop, reply)) = self.replies.try_recv() {
            if !stop.load(Ordering::Acquire) {
                return Some(reply);
            }
        }
        None
    }
}

pub(crate) fn recipe(
    view: ViewState,
    size: (u32, u32),
    options: &Options,
) -> Result<Options, &'static str> {
    let (w, h) = size;
    if u64::from(w) * u64::from(h) > MAX_UPSCALE_OUTPUT_PIXELS {
        return Err("exceeds_48mp_cap");
    }
    let mut selected = options.clone();
    selected.force = false;
    if let Some(model) = &options.model {
        let rect = view.placement(size, (0., 0.));
        let decision = evaluate_upscale_policy_gate(
            w,
            h,
            rect.width.round() as u32,
            rect.height.round() as u32,
            model_scale(model),
            options.force,
            options.threshold_max_width,
            options.conditional_enabled,
        );
        let decision = if coreml_variant(model).is_some_and(|v| !native_canvas_fits(v, w, h)) {
            UpscaleGateDecision::Skip("exceeds_48mp_cap")
        } else {
            decision
        };
        if let UpscaleGateDecision::Skip(reason) = decision {
            if !options.denoise {
                return Err(reason);
            }
            selected.model = None;
        }
    }
    Ok(selected)
}

// A projected page owns only the encoded file. Reusing its path also lets
// NSH reuse a decoded bucket when revisiting a page. The active layer keeps
// its own lease if the worker evicts this entry during a page turn.
struct Cached {
    source: (u32, u32),
    output: Output,
}
impl Cached {
    fn new(pixels: Arc<PagePixels>, files: bool, current: &impl Fn() -> bool) -> Result<Self> {
        let source = (pixels.source_width, pixels.source_height);
        let output = if files {
            let file = Self::prepare_file(&pixels, current)?;
            Output::File(Arc::new(file), (pixels.width, pixels.height))
        } else {
            Output::Texture(pixels)
        };
        Ok(Self { source, output })
    }

    // Keep the same admission cost for disk-backed results. Charging only
    // the handle would allow speculative inference on several huge pages.
    fn cost(&self) -> usize {
        match &self.output {
            Output::File(_, (w, h)) => *w as usize * *h as usize * 4,
            Output::Texture(pixels) => pixels.byte_len(),
        }
    }

    fn prepare_file(
        pixels: &PagePixels,
        current: &impl Fn() -> bool,
    ) -> Result<tempfile::TempPath> {
        use std::io::Write;
        let mut file = tempfile::Builder::new().suffix(".png").tempfile()?;
        // write_image_data buffers the entire compressed page before IDAT.
        // Stream bounded chunks directly and stop when the reader moves on.
        let mut encoder = png::Encoder::new(file.as_file_mut(), pixels.width, pixels.height);
        encoder.set_color(png::ColorType::Rgba);
        encoder.set_depth(png::BitDepth::Eight);
        encoder.set_compression(png::Compression::Fast);
        encoder.set_filter(png::Filter::Sub);
        let mut writer = encoder.write_header()?;
        let mut stream = writer.stream_writer_with_size(128 << 10)?;
        for chunk in pixels.rgba.chunks(256 << 10) {
            ensure!(current(), "superseded");
            stream.write_all(chunk)?;
        }
        stream.finish()?;
        writer.finish()?;
        Ok(file.into_temp_path())
    }
}
#[derive(Default)]
struct Cache(VecDeque<(usize, Options, Cached)>);
impl Cache {
    fn budget() -> usize {
        if wulfperl::compute_budget::is_low_memory_budget() {
            64 << 20
        } else {
            192 << 20
        }
    }
    fn has_room(&self, bytes: usize) -> bool {
        self.0.len() < 6
            && bytes + self.0.iter().map(|(_, _, p)| p.cost()).sum::<usize>() <= Self::budget()
    }

    fn take(&mut self, page: usize, options: &Options) -> Option<Cached> {
        let i = self.0.iter().position(|(p, o, _)| {
            *p == page && o.model == options.model && o.denoise == options.denoise
        })?;
        Some(self.0.remove(i)?.2)
    }
    fn put(&mut self, page: usize, options: Options, entry: Cached) {
        let budget = Self::budget();
        if entry.cost() > budget {
            return;
        }
        self.0.push_back((page, options, entry));
        while self.0.len() > 6 || self.0.iter().map(|(_, _, p)| p.cost()).sum::<usize>() > budget {
            self.0.pop_front();
        }
    }
}

#[cfg(test)]
mod cache_tests {
    use super::*;

    #[test]
    fn streamed_projection_preserves_odd_rows_and_stops_on_page_turn() {
        let pixels = PagePixels {
            width: 513,
            height: 337,
            source_width: 513,
            source_height: 337,
            rgba: (0..513 * 337 * 4).map(|n| (n ^ (n >> 11)) as u8).collect(),
        };
        let checks = std::cell::Cell::new(0);
        let cancelled = Cached::prepare_file(&pixels, &|| {
            checks.set(checks.get() + 1);
            checks.get() == 1
        });
        assert_eq!(cancelled.unwrap_err().to_string(), "superseded");
        assert_eq!(checks.get(), 2);
        let path = Cached::prepare_file(&pixels, &|| true).unwrap();
        let decoded = image::open(&path).unwrap().into_rgba8();
        assert_eq!(decoded.dimensions(), (513, 337));
        assert!(decoded.as_raw() == &pixels.rgba);
    }

    #[test]
    fn projected_cache_releases_rgba_and_shares_file_until_last_lease() {
        let pixels = Arc::new(PagePixels {
            width: 1024,
            height: 1536,
            source_width: 512,
            source_height: 768,
            rgba: vec![170; 1024 * 1536 * 4],
        });
        let weak = Arc::downgrade(&pixels);
        let entry = Cached::new(pixels, true, &|| true).unwrap();
        assert!(weak.upgrade().is_none());
        assert_eq!(entry.cost(), 6 << 20);
        let Output::File(visible, size) = entry.output.clone() else {
            panic!()
        };
        let path = visible.to_path_buf();
        assert_eq!(image::image_dimensions(&path).unwrap(), size);
        let mut cache = Cache::default();
        cache.put(3, Options::default(), entry);
        let hit = cache.take(3, &Options::default()).unwrap();
        assert_eq!(hit.source, (512, 768));
        let Output::File(cached, _) = hit.output else {
            panic!()
        };
        assert!(Arc::ptr_eq(&visible, &cached));
        drop(cached);
        assert!(path.exists());
        drop(visible);
        assert!(!path.exists());
    }
}
