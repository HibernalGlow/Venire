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
                    None => {
                        crate::pipeline::Inputs::remote(book.pages.clone(), book.source_id.clone())
                    }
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
                        if let Some(local) = &book.local {
                            local.trim_memory()
                        }
                    }
                    Job::Render(epoch, views) => {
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
    count: usize,
    page: usize,
    local: Option<Arc<BookHandle>>,
    remote: Option<(usize, BookHandle)>,
    pages: Arc<Vec<Page>>,
    source_id: String,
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
                .map(|p| {
                    let clean = p.src.split(['?', '#']).next().unwrap_or_default();
                    clean.rsplit('/').next().unwrap_or_default()
                })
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
        let count = local.as_ref().map_or(pages.len(), BookHandle::page_count);
        ensure!(count > 0, "no readable pages");
        let named = local
            .as_ref()
            .zip(input.initial_page_name)
            .and_then(|(book, name)| {
                (0..count).find(|&p| book.page_name(p) == Some(name.as_str()))
            });
        let page = named.or(input.page).unwrap_or_default().min(count - 1);
        Ok(Self {
            order: None,
            count,
            page,
            local: local.map(Arc::new),
            remote: None,
            pages: Arc::new(pages),
            source_id: input.source_id.unwrap_or(default_source_id),
        })
    }
    fn render(
        &mut self,
        view: ViewState,
        emit: impl Fn(FrameSet, bool),
        current: impl Fn() -> bool,
    ) -> Result<()> {
        if let Some(book) = &self.local {
            let frame = if let Some(order) = &self.order {
                let page = order
                    .position_of(view.page)
                    .ok_or_else(|| anyhow::anyhow!("invalid source page"))?;
                book.render_ordered(ViewState { page, ..view }, order)?
            } else {
                book.render(view)?
            };
            emit(frame, false);
            return Ok(());
        }
        let page = &self.pages[view.page];
        let fetch = |src: &str| -> Result<BookHandle> {
            let file = resolve(src, &self.source_id)?;
            BookHandle::open_files(vec![file])
        };
        let draw = |book: &BookHandle| -> Result<FrameSet> {
            let mut frame = book.render(ViewState { page: 0, ..view })?;
            frame.page = view.page;
            Ok(frame)
        };
        if self.remote.as_ref().map(|r| r.0) != Some(view.page) {
            self.remote = None;
            if let Some(thumb) = page.thumbnail_url.as_ref().filter(|s| *s != &page.src)
                && let Ok(frame) = fetch(thumb).and_then(|b| draw(&b))
            {
                emit(frame, true)
            }
            if !current() {
                return Ok(());
            }
            self.remote = Some((view.page, fetch(&page.src)?));
        }
        if current() {
            emit(draw(&self.remote.as_ref().unwrap().1)?, false)
        }
        Ok(())
    }
}

pub(super) fn resolve(src: &str, source_id: &str) -> Result<PathBuf> {
    if src.starts_with('/') || src.starts_with("file:///") {
        path(src)
    } else {
        reader_source::resolve_image_with_scheme(
            src,
            source_id,
            venire_ptilo_native::PtiloBackend::dispatch_json_sync,
            |url, _| {
                reader_source::is_breeze_scheme(url)
                    .then(|| venire_breeze_native::resolve_picture_sync(url))
            },
        )
        .map_err(anyhow::Error::msg)
    }
}
