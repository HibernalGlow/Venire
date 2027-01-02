use super::*;
use crate::trace::Trace;
use anyhow::{Result, ensure};
use nsh_gpu::GpuWaker;
use rossi_reader_engine::sorting::{PageOrder, SortMode};
use rossi_reader_engine::{BookHandle, FrameSet, ViewState};
use std::time::Instant;
use std::{
    path::PathBuf,
    sync::{atomic::AtomicU64, mpsc},
};
use venire_state_core::reader_source;

pub struct Session {
    pub id: u32,
    pub commands: Mutex<Vec<(Command, Option<Trace>)>>,
    pub wake: Mutex<Option<GpuWaker>>,
    pub replies: Mutex<mpsc::Receiver<Reply>>,
    jobs: mpsc::Sender<Job>,
    generation: AtomicU64,
    pub enhancement: Mutex<Option<std::sync::Weak<std::sync::atomic::AtomicBool>>>,
    pub inputs: OnceLock<crate::pipeline::Inputs>,
    pub startup: Mutex<Option<Trace>>,
}

pub enum Reply {
    Sorted(Sort, PageOrder),
    Opened {
        page: usize,
        count: usize,
    },
    Frame {
        epoch: u64,
        view: ViewState,
        frame: FrameSet,
        preview: bool,
    },
    Error {
        epoch: u64,
        message: String,
    },
}
enum Job {
    Sort(Sort),
    Alarm(Option<Instant>),
    Render(u64, Vec<ViewState>),
    Trim,
    Stop,
}

impl Session {
    pub fn new(id: u32, open: Open) -> Arc<Self> {
        let (jobs, rx) = mpsc::channel();
        let (tx, replies) = mpsc::sync_channel(2);
        let this = Arc::new(Self {
            id,
            commands: Mutex::default(),
            wake: Mutex::default(),
            jobs,
            replies: Mutex::new(replies),
            generation: AtomicU64::new(0),
            inputs: OnceLock::new(),
            enhancement: Mutex::default(),
            startup: Mutex::new(Trace::start("startup")),
        });
        let weak = Arc::downgrade(&this);
        std::thread::spawn(move || {
            let notify = |reply| {
                if tx.send(reply).is_ok()
                    && let Some(s) = weak.upgrade()
                {
                    s.wake()
                }
            };
            let current = |epoch| weak.upgrade().is_some_and(|s| s.current(epoch));
            let mut book = match Book::open(open) {
                Ok(book) => book,
                Err(e) => {
                    notify(Reply::Error {
                        epoch: 0,
                        message: e.to_string(),
                    });
                    return;
                }
            };
            if let Some(s) = weak.upgrade() {
                let _ = s.inputs.set(match &book.local {
                    Some(book) => crate::pipeline::Inputs::Local(book.clone()),
                    None => crate::pipeline::Inputs::Remote(
                        book.pages.clone(),
                        book.files.clone(),
                        Default::default(),
                    ),
                });
            }
            notify(Reply::Opened {
                page: book.page,
                count: book.count,
            });
            let mut alarm: Option<Instant> = None;
            loop {
                let job = if let Some(deadline) = alarm {
                    match rx.recv_timeout(deadline.saturating_duration_since(Instant::now())) {
                        Ok(job) => job,
                        Err(mpsc::RecvTimeoutError::Timeout) => {
                            alarm = None;
                            if let Some(s) = weak.upgrade() {
                                s.wake()
                            }
                            continue;
                        }
                        Err(_) => break,
                    }
                } else if let Ok(job) = rx.recv() {
                    job
                } else {
                    break;
                };
                match job {
                    Job::Alarm(deadline) => alarm = deadline,
                    Job::Sort(sort) => {
                        let order = book.order(sort);
                        book.order = Some(order.clone());
                        notify(Reply::Sorted(sort, order))
                    }
                    Job::Stop => break,
                    Job::Trim => {
                        book.remote = None;
                        book.files.trim();
                        if let Some(local) = &book.local {
                            local.trim_memory()
                        }
                    }
                    Job::Render(epoch, views) => {
                        let visible = views.iter().map(|v| v.page).collect::<Vec<_>>();
                        for view in views {
                            if !current(epoch) {
                                break;
                            }
                            let _interactive = wulfperl::compute_budget::begin_interactive_decode();
                            let result = book.render(
                                view,
                                |frame, preview| {
                                    if current(epoch) {
                                        if !preview
                                            && let Some(session) = weak.upgrade()
                                            && let Some(inputs) = session.inputs.get()
                                        {
                                            if matches!(inputs, crate::pipeline::Inputs::Local(_)) {
                                                crate::preview::remember(
                                                    id,
                                                    view.page,
                                                    &frame.base,
                                                );
                                            }
                                            inputs.remember_original(view.page, &frame.base);
                                        }
                                        notify(Reply::Frame {
                                            epoch,
                                            view,
                                            frame,
                                            preview,
                                        })
                                    }
                                },
                                || current(epoch),
                            );
                            if let Err(e) = result
                                && current(epoch)
                            {
                                notify(Reply::Error {
                                    epoch,
                                    message: e.to_string(),
                                });
                            }
                        }
                        if current(epoch) && book.local.is_none() && !visible.is_empty() {
                            book.warm(&visible, weak.clone(), epoch);
                        }
                    }
                }
            }
        });
        this
    }
    pub fn wake(&self) {
        if let Some(w) = self.wake.lock().unwrap().clone() {
            w.wake()
        }
    }
    pub fn send(&self, cmd: Command) {
        if cmd == Command::Pressure {
            let _ = self.jobs.send(Job::Trim);
        }
        if cmd == Command::Close {
            if let Some(token) = self
                .enhancement
                .lock()
                .unwrap()
                .take()
                .and_then(|w| w.upgrade())
            {
                token.store(true, Ordering::Release);
            }
            self.generation.fetch_add(1, Ordering::Release);
            let _ = self.jobs.send(Job::Stop);
        }
        let input = match cmd {
            Command::Next => "next",
            Command::Prev => "prev",
            Command::Go(_) => "goTo",
            Command::Zoom(_) => "zoomTo",
            Command::Mode(_) => "setMode",
            Command::Fit(_) => "setFit",
            Command::Rtl(_) => "setDirection",
            Command::Rotate(_) => "rotate",
            Command::Sort(_) => "setSort",
            Command::Slideshow(_) => "setSlideshow",
            Command::Pause(_) => "pauseSlideshow",
            Command::Pressure => "memoryPressure",
            Command::Close => "close",
        };
        self.commands
            .lock()
            .unwrap()
            .push((cmd, Trace::start(input)));
        self.wake()
    }
    pub fn current(&self, epoch: u64) -> bool {
        self.generation.load(Ordering::Acquire) == epoch
    }
    pub fn alarm(&self, deadline: Option<Instant>) {
        let _ = self.jobs.send(Job::Alarm(deadline));
    }
    pub fn sort(&self, sort: Sort) {
        let _ = self.jobs.send(Job::Sort(sort));
    }
    pub fn request(&self, views: Vec<ViewState>) -> u64 {
        let epoch = self.generation.fetch_add(1, Ordering::AcqRel) + 1;
        if !views.is_empty() {
            let _ = self.jobs.send(Job::Render(epoch, views));
        }
        epoch
    }
}

struct Book {
    order: Option<PageOrder>,
    matched_indices: Option<Vec<usize>>,
    count: usize,
    page: usize,
    local: Option<Arc<BookHandle>>,
    remote: Option<(usize, online::Opened)>,
    pages: Arc<Vec<Page>>,
    files: Arc<online::Files>,
    previous: Option<usize>,
}

pub(crate) fn filter_matched_indices<'a>(
    names: impl IntoIterator<Item = &'a str>,
    matched: Option<&[String]>,
) -> Option<Vec<usize>> {
    let matched = matched?;
    let allowed: std::collections::HashSet<&str> = matched
        .iter()
        .map(String::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .collect();
    if allowed.is_empty() {
        return None;
    }
    let collected: Vec<&str> = names.into_iter().collect();
    let exact: Vec<usize> = collected
        .iter()
        .enumerate()
        .filter(|(_, name)| allowed.contains(**name))
        .map(|(i, _)| i)
        .collect();
    if !exact.is_empty() {
        return Some(exact);
    }
    fn base(s: &str) -> &str {
        s.rsplit(['/', '\\']).next().unwrap_or(s)
    }
    let allowed_bases: std::collections::HashSet<&str> = allowed.into_iter().map(base).collect();
    let by_base: Vec<usize> = collected
        .iter()
        .enumerate()
        .filter(|(_, name)| allowed_bases.contains(base(name)))
        .map(|(i, _)| i)
        .collect();
    (!by_base.is_empty()).then_some(by_base)
}

pub(super) fn path(src: &str) -> Result<PathBuf> {
    if src.starts_with("file:///") {
        url::Url::parse(src)?
            .to_file_path()
            .map_err(|_| anyhow::anyhow!("invalid local URL"))
    } else {
        Ok(PathBuf::from(src))
    }
}

impl Page {
    pub(super) fn display_name(&self) -> &str {
        venire_state_core::reader_preview::filename(
            self.original_name.as_deref().unwrap_or(&self.src),
        )
    }
}

impl Book {
    fn order(&self, sort: Sort) -> PageOrder {
        let mode = match sort {
            Sort::Original => SortMode::Source,
            Sort::Reverse => SortMode::Reverse,
            Sort::Name | Sort::Descending => SortMode::Natural,
        };
        let compute = |mode| {
            if let Some(local) = &self.local {
                return local.page_order(mode);
            }
            let names = self
                .pages
                .iter()
                .map(Page::display_name)
                .collect::<Vec<_>>();
            PageOrder::new(&names, mode)
        };
        let order = compute(mode);
        if sort == Sort::Descending {
            compute(SortMode::Custom(
                order.indices().iter().rev().copied().collect(),
            ))
        } else {
            order
        }
    }
    fn open(input: Open) -> Result<Self> {
        let mut default_source_id = "pixiv".to_string();
        let (local, pages) = match input.source {
            Source::Local { path: src } => (Some(BookHandle::open(path(&src)?)?), vec![]),
            Source::Ptilo { pages, .. } => (None, pages),
            Source::BreezeComic {
                plugin_id, pages, ..
            } => {
                default_source_id = plugin_id;
                (None, pages)
            }
        };
        let raw_count = local.as_ref().map_or(pages.len(), BookHandle::page_count);
        ensure!(raw_count > 0, "no readable pages");
        let matched_indices = local.as_ref().and_then(|book| {
            filter_matched_indices(
                (0..raw_count).filter_map(|p| book.page_name(p)),
                input.matched_pages.as_deref(),
            )
        });
        let count = matched_indices.as_ref().map_or(raw_count, Vec::len);
        let named = local
            .as_ref()
            .zip(input.initial_page_name)
            .and_then(|(book, name)| {
                let target_base = name.rsplit(['/', '\\']).next().unwrap_or(name.as_str());
                let find = |predicate: &dyn Fn(&str) -> bool| {
                    if let Some(sub) = matched_indices.as_deref() {
                        sub.iter()
                            .position(|&p| book.page_name(p).is_some_and(predicate))
                    } else {
                        (0..raw_count).find(|&p| book.page_name(p).is_some_and(predicate))
                    }
                };
                find(&|p| p == name)
                    .or_else(|| find(&|p| p.rsplit(['/', '\\']).next().unwrap_or(p) == target_base))
            });
        let page = named.or(input.page).unwrap_or_default().min(count - 1);
        let pages = Arc::new(pages);
        Ok(Self {
            order: None,
            matched_indices,
            count,
            page,
            local: local.map(Arc::new),
            remote: None,
            files: online::Files::new(pages.clone(), input.source_id.unwrap_or(default_source_id)),
            previous: None,
            pages,
        })
    }
    fn warm(&mut self, visible: &[usize], session: std::sync::Weak<Session>, epoch: u64) {
        let position = |i: usize| {
            self.order
                .as_ref()
                .and_then(|o| o.position_of(i))
                .unwrap_or(i)
        };
        let first = visible.iter().copied().map(position).min().unwrap();
        let last = visible.iter().copied().map(position).max().unwrap();
        let backward = self.previous.replace(first).is_some_and(|p| p > first);
        let index = if backward {
            first.checked_sub(1)
        } else {
            (last + 1 < self.count).then_some(last + 1)
        };
        let Some(i) = index else { return };
        let page = self
            .order
            .as_ref()
            .and_then(|o| o.source_index(i))
            .unwrap_or(i);
        if self.pages[page].standalone {
            return;
        }
        let files = self.files.clone();
        self.files.schedule(move || {
            if session.upgrade().is_some_and(|s| s.current(epoch))
                && core_lock().lock().unwrap().can_prefetch()
            {
                let _ = files.get(page, false);
            }
        });
    }
    fn render(
        &mut self,
        view: ViewState,
        emit: impl Fn(FrameSet, bool),
        current: impl Fn() -> bool,
    ) -> Result<()> {
        if let Some(book) = &self.local {
            let mut frame = if let Some(sub) = &self.matched_indices {
                let source_page = *sub
                    .get(view.page)
                    .ok_or_else(|| anyhow::anyhow!("invalid matched page"))?;
                book.render(ViewState {
                    page: source_page,
                    ..view
                })?
            } else if let Some(order) = &self.order {
                let page = order
                    .position_of(view.page)
                    .ok_or_else(|| anyhow::anyhow!("invalid source page"))?;
                book.render_ordered(ViewState { page, ..view }, order)?
            } else {
                book.render(view)?
            };
            frame.page = view.page;
            emit(frame, false);
            return Ok(());
        }
        let page = &self.pages[view.page];
        let fetch = |thumbnail| self.files.get(view.page, thumbnail)?.open();
        let draw = |book: &BookHandle| -> Result<FrameSet> {
            let mut frame = book.render(ViewState { page: 0, ..view })?;
            frame.page = view.page;
            Ok(frame)
        };
        if self.remote.as_ref().map(|r| r.0) != Some(view.page) {
            self.remote = None;
            if page.thumbnail_url.as_ref().is_some_and(|s| *s != page.src)
                && let Ok(frame) = fetch(true).and_then(|b| draw(&b.book))
            {
                emit(frame, true)
            }
            if !current() {
                return Ok(());
            }
            self.remote = Some((view.page, fetch(false)?));
        }
        if current() {
            emit(draw(&self.remote.as_ref().unwrap().1.book)?, false)
        }
        Ok(())
    }
}

pub(super) fn resolve(src: &str, source_id: &str, page: &Page, thumbnail: bool) -> Result<PathBuf> {
    if src.starts_with('/') || src.starts_with("file:///") {
        path(src)
    } else {
        reader_source::resolve_page_image(
            src,
            source_id,
            &page.headers,
            thumbnail,
            venire_ptilo_native::PtiloBackend::dispatch_json_sync,
            |url, _| {
                reader_source::is_breeze_scheme(url)
                    .then(|| venire_breeze_native::resolve_picture_sync(url))
            },
        )
        .map_err(anyhow::Error::msg)
    }
}
