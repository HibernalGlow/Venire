use crate::{
    Command, Fit, Mode, SESSION,
    controls::{Settings, Slideshow, Sort},
    core_lock,
    gpu::{self, Draw, Gpu, Image, Pending},
    reader_core::{ReaderDirection, ReaderFit, ReaderLoadState, ReaderMode, ReaderSort},
    session::{Reply, Session},
    trace::Trace,
};
use nsh_gpu::{GpuContext, GpuFrame, GpuRenderer, GpuWaker};
use rossi_reader_engine::{
    ViewState,
    layout::{self, Column, Layout, Rect},
    sorting::PageOrder,
};
use serde_json::{Value, json};
use std::{
    collections::{HashMap, VecDeque},
    sync::Arc,
    time::{Duration, Instant},
};

#[path = "sr_gpu.rs"]
mod sr_gpu;

// Aligned with `core/venire_state_core::domain::reader_tile_budget`.
const WHOLE_MAX_DESKTOP: u32 = 8192;
const GPU_BUDGET_BYTES_DESKTOP: u64 = 384 << 20;
const GPU_BUDGET_BYTES_MOBILE: u64 = 96 << 20;

#[derive(Default)]
struct Input {
    pan_x: f32,
    pan_y: f32,
    scroll: f32,
    pinch: Option<f32>,
    loupe_x: f32,
    loupe_y: f32,
    loupe_size: f32,
    loupe_zoom: f32,
    transition: f32,
}
struct Cached {
    view: ViewState,
    image: Image,
    used: u64,
    preview: bool,
}
struct Upload {
    view: ViewState,
    data: Pending,
    preview: bool,
}

#[derive(Default)]
pub struct Viewport {
    session: Option<Arc<Session>>,
    waker: Option<GpuWaker>,
    gpu: Option<Gpu>,
    input: Input,
    mode: Option<Mode>,
    fit: Option<Fit>,
    rtl: bool,
    turn: u8,
    anchor: usize,
    scroll_origin: f32,
    page: Option<usize>,
    order: Option<PageOrder>,
    sort: Sort,
    sorting: bool,
    slideshow: Slideshow,
    alarm: Option<Instant>,
    settings: Option<Settings>,
    pending_slide: Vec<ViewState>,
    sizes: Vec<(u32, u32)>,
    column: Option<Column>,
    zoom: Option<f32>,
    frame: u64,
    cache: HashMap<usize, Cached>,
    sr: sr_gpu::Tracks,
    requests: Vec<ViewState>,
    failed: bool,
    uploading: Option<Upload>,
    state: Option<&'static str>,
    // Last visible composition, independent of the requested page and of
    // full-resolution readiness. Textures stay in the bounded cache.
    previous: Vec<(usize, Rect)>,
    previous_double: bool,
    previous_turn: u8,
    transition_start: Option<Duration>,
    op: Option<Trace>,
    pressure: bool,
    deferred: VecDeque<Command>,
    again: bool,
    gesture_until: Option<Instant>,
}

impl Viewport {
    fn attach(&mut self, id: u32) {
        if self.session.as_ref().is_some_and(|s| s.id == id) {
            return;
        }
        let session = SESSION.lock().unwrap().clone().filter(|s| s.id == id);
        if let Some(s) = &session {
            *s.wake.lock().unwrap() = self.waker.clone()
        }
        *self = Self {
            gpu: self.gpu.take(),
            waker: self.waker.take(),
            input: std::mem::take(&mut self.input),
            session,
            ..Default::default()
        };
    }
    fn spread(&self) -> Vec<usize> {
        self.pages_at(self.anchor)
    }
    fn pages_at(&self, position: usize) -> Vec<usize> {
        let mut layout = Layout::default();
        layout.spread = self.mode == Some(Mode::Double);
        layout.rtl = self.rtl;
        layout::spread(layout, position, self.sizes.len(), |_| false)
    }
    fn source(&self, position: usize) -> usize {
        self.order
            .as_ref()
            .and_then(|o| o.source_index(position))
            .unwrap_or(position)
    }
    fn position(&self, source: usize) -> usize {
        self.order
            .as_ref()
            .and_then(|o| o.position_of(source))
            .unwrap_or(source)
    }
    fn jump(&mut self, p: usize) {
        self.slideshow.restart();
        self.pending_slide.clear();
        self.anchor = p.min(self.sizes.len() - 1);
        self.scroll_origin = self.input.scroll;
        self.reset_transform();
    }
    fn reset_transform(&mut self) {
        self.input.pan_x = 0.;
        self.input.pan_y = 0.;
        self.input.pinch = None;
        self.gesture_until = None;
    }
    fn command(&mut self, cmd: Command, f: &mut GpuFrame, id: u32) {
        match cmd {
            Command::Sort(sort) => {
                if self.sort != sort
                    && let Some(session) = &self.session
                {
                    self.sorting = true;
                    session.sort(sort);
                }
            }
            Command::Slideshow(interval) => {
                self.slideshow.set(interval);
                self.pending_slide.clear();
            }
            Command::Pause(paused) => self.slideshow.pause(paused, Instant::now()),
            Command::Mode(m) => {
                self.mode = Some(m);
                self.jump(self.page.unwrap_or(self.anchor))
            }
            Command::Fit(fit) => {
                self.fit = Some(fit);
                self.reset_transform();
                self.zoom = Some(1.);
            }
            Command::Rtl(rtl) => self.rtl = rtl,
            Command::Rotate(q) => {
                self.turn = (self.turn as i32 + q).rem_euclid(4) as u8;
                self.column = None
            }
            Command::Zoom(z) => {
                self.reset_transform();
                self.zoom = Some(z);
                f.emit("zoomChanged", json!({"session":id,"zoom":z}))
            }
            Command::Go(p) => self.jump(p),
            Command::Next | Command::Prev => {
                let pages = self.spread();
                let (first, last) = if self.mode == Some(Mode::Vertical) {
                    let page = self.page.unwrap_or(self.anchor);
                    (page, page)
                } else {
                    (*pages.iter().min().unwrap(), *pages.iter().max().unwrap())
                };
                self.jump(if cmd == Command::Next && last + 1 < self.sizes.len() {
                    last + 1
                } else if cmd == Command::Prev {
                    first.saturating_sub(1)
                } else {
                    self.anchor
                });
            }
            Command::Pressure => {
                self.pressure = true;
                self.sr = Default::default();
                // evict() drops unpinned textures after marking the drawn
                // spread. self.page may already point to a cold destination.
                self.requests.clear();
                self.pending_slide.clear()
            }
            Command::Close => self.session = None,
        }
    }
    fn plan(&mut self, screen: Rect, scale: f32) -> Vec<(ViewState, Rect)> {
        let zoom = (self.zoom.unwrap_or(1.) * self.input.pinch.unwrap_or(1.)).clamp(0.5, 8.);
        let pan = (self.input.pan_x * scale, self.input.pan_y * scale);
        let mut plan = vec![];
        if self.mode == Some(Mode::Vertical) {
            let width = screen.width * zoom;
            if self
                .column
                .as_ref()
                .is_none_or(|c| c.pages[0].width != width)
            {
                let sizes = (0..self.sizes.len())
                    .map(|i| layout::rotated_size(self.sizes[self.source(i)], self.turn))
                    .collect::<Vec<_>>();
                self.column = Some(Column::new(&sizes, width, 8. * scale));
            }
            let col = self.column.as_ref().unwrap();
            let scroll = (col.pages[self.anchor].y
                + (self.input.scroll - self.scroll_origin) * scale
                - pan.1)
                .clamp(0., (col.height - screen.height).max(0.));
            for p in col.visible(scroll, screen.height, 0.) {
                let mut rect = col.pages[p];
                rect.y -= scroll;
                rect.x = (screen.width - width) * 0.5 + pan.0;
                let mut view =
                    ViewState::new(self.source(p), screen.width as u32, screen.height as u32);
                view.fit = Fit::Width;
                view.zoom = zoom;
                plan.push((view, rect));
            }
        } else {
            let pages = self.spread();
            let width = screen.width / pages.len() as f32;
            for (i, p) in pages.into_iter().enumerate() {
                let p = self.source(p);
                let size = layout::rotated_size(self.sizes[p], self.turn);
                let mut view = ViewState::new(p, (width as u32).max(1), screen.height as u32);
                view.zoom = zoom;
                let base_fit = self.fit.unwrap_or(Fit::Original);
                // Progressive thumbnail -> original seamless replacement: while only
                // the low-res preview texture is in cache, project it with Fit::Contain
                // instead of tiny 1:1 physical pixels so swapping in the full-res
                // original stays visually seamless without a stamp-to-full jump.
                let is_preview = self.cache.get(&p).is_some_and(|c| c.preview);
                view.fit = if is_preview && base_fit == Fit::Original {
                    Fit::Contain
                } else {
                    base_fit
                };
                let mut rect = view.placement(size, pan);
                // Layout uses physical pixels. Convert logical pan once, then
                // snap the origin and keep every edge reachable without overscroll.
                let align = |pos: f32, space: f32, len: f32| {
                    if len <= space {
                        ((space - len) * 0.5).round()
                    } else {
                        pos.round().clamp(space - len, 0.)
                    }
                };
                rect.x = align(rect.x, width, rect.width) + (width * i as f32).round();
                rect.y = align(rect.y, screen.height, rect.height);
                plan.push((view, rect))
            }
        }
        for (v, r) in &mut plan {
            if self.turn % 2 == 1 {
                std::mem::swap(&mut v.width, &mut v.height);
                v.fit = match v.fit {
                    Fit::Width => Fit::Height,
                    Fit::Height => Fit::Width,
                    f => f,
                };
            }
            // Keep a full source texture through zoom, pan and explicit fit.
            // Only the presentation rectangle changes. This also avoids
            // reusing a downscaled fit texture during the next pinch.
            if self.mode != Some(Mode::Vertical) {
                v.fit = Fit::Original;
                v.zoom = 1.;
                continue;
            }
            let source = self.sizes[v.page];
            if source.0.max(source.1) > WHOLE_MAX_DESKTOP
                && r.width.max(r.height) > WHOLE_MAX_DESKTOP as f32
                && let Some([a, b, c, d]) = r.visible_in(screen)
            {
                let (x, y) = gpu::rotate(a, b, 4 - self.turn);
                let (u, w) = gpu::rotate(c, d, 4 - self.turn);
                v.visible = [x.min(u), y.min(w), x.max(u), y.max(w)];
            }
        }
        plan
    }
    fn status(&mut self, f: &mut GpuFrame, id: u32, state: &'static str) {
        if self.state != Some(state) {
            self.state = Some(state);
            let page = self.page.unwrap_or(self.anchor);
            let source_page = self.source(page);
            let count = self.sizes.len();
            f.emit("loadState",json!({"session":id,"state":state,"page":page,"sourcePage":source_page,"pageCount":count}));
            let core_state = match state {
                "loading" => ReaderLoadState::Loading,
                "ready" => ReaderLoadState::Ready,
                "error" => ReaderLoadState::Error,
                _ => ReaderLoadState::Idle,
            };
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            core.on_viewport_load_state(id, core_state, page, source_page, count);
        }
    }
    fn replies(&mut self, s: &Session, f: &mut GpuFrame) {
        while self.uploading.is_none() {
            let Ok(item) = s.replies.lock().unwrap().try_recv() else {
                break;
            };
            match item {
                Reply::Sorted(sort, order) => {
                    let current = self.source(if self.mode == Some(Mode::Vertical) {
                        self.page.unwrap_or(self.anchor)
                    } else {
                        self.anchor
                    });
                    let position = order.position_of(current).unwrap_or_default();
                    self.sort = sort;
                    self.sorting = false;
                    self.column = None;
                    self.jump(position);
                    self.page = None;
                    self.state = None;
                    f.emit(
                        "orderChanged",
                        json!({"session":s.id,"order":order.indices()}),
                    );
                    {
                        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                        core.on_viewport_order(s.id, order.indices().to_vec());
                    }
                    self.order = Some(order);
                }
                Reply::Opened { page, count } => {
                    self.sizes = vec![(0, 0); count];
                    self.anchor = page;
                    self.op = s.startup.lock().unwrap().take();
                    let source_page = self.source(page);
                    f.emit(
                        "pageChanged",
                        json!({"session":s.id,"page":page,"sourcePage":source_page,"pageCount":count}),
                    );
                    let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                    core.on_viewport_page(s.id, page, source_page, count);
                }
                Reply::Error { epoch, message } if s.current(epoch) => {
                    self.failed = true;
                    f.emit("error", json!({"session":s.id,"message":message}));
                    {
                        let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
                        core.on_viewport_error(s.id, message);
                    }
                    self.status(f, s.id, "error");
                }
                Reply::Frame {
                    epoch,
                    view,
                    frame,
                    preview,
                } if s.current(epoch) => {
                    if !preview
                        && view.fit == Fit::Original
                        && (frame.base.width, frame.base.height) != frame.source_size
                    {
                        self.failed = true;
                        f.emit(
                            "error",
                            json!({"session":s.id,"message":"reader_original_size_mismatch"}),
                        );
                        self.status(f, s.id, "error");
                        continue;
                    }
                    if let Some(op) = self.op.as_mut() {
                        op.timing.read_us += frame.timings.read_us;
                        op.timing.decode_us += frame.timings.decode_us;
                        op.timing.resize_us += frame.timings.resize_us;
                        op.upload_start = Some(Instant::now());
                    }
                    self.sizes[view.page] = frame.source_size;
                    self.column = None;
                    self.uploading = Some(Upload {
                        view,
                        preview,
                        data: Pending::new(frame, f.device().limits().max_texture_dimension_2d),
                    });
                }
                _ => {}
            }
        }
    }
    fn publish(&mut self, s: &Session, f: &mut GpuFrame) {
        if self.failed && self.slideshow.interval > 0 {
            self.slideshow.set(0);
            self.pending_slide.clear();
        }
        if self.alarm != self.slideshow.deadline {
            self.alarm = self.slideshow.deadline;
            s.alarm(self.alarm);
        }
        let settings = Settings {
            sort: self.sort,
            interval: self.slideshow.interval,
            paused: self.slideshow.paused,
            mode: self.mode.unwrap_or(Mode::Paged),
            rtl: self.rtl,
            fit: self.fit.unwrap_or(Fit::Original),
            zoom: self.zoom.unwrap_or(1.),
            turn: self.turn,
        };
        if self.settings != Some(settings) {
            self.settings = Some(settings);
            f.emit("settingsChanged", settings.event(s.id));
            let core_sort = match settings.sort {
                Sort::Original => ReaderSort::Original,
                Sort::Name => ReaderSort::Name,
                Sort::Descending => ReaderSort::NameDesc,
                Sort::Reverse => ReaderSort::Reverse,
            };
            let core_mode = match settings.mode {
                Mode::Paged => ReaderMode::Paged,
                Mode::Double => ReaderMode::Double,
                Mode::Vertical => ReaderMode::Vertical,
            };
            let core_fit = match settings.fit {
                Fit::Original => ReaderFit::Original,
                Fit::Width => ReaderFit::FitWidth,
                Fit::Height => ReaderFit::FitHeight,
                _ => ReaderFit::Contain,
            };
            let core_dir = if settings.rtl {
                ReaderDirection::Rtl
            } else {
                ReaderDirection::Ltr
            };
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            core.on_viewport_settings(
                s.id,
                core_sort,
                settings.interval,
                settings.paused,
                core_mode,
                core_dir,
                core_fit,
                settings.zoom,
                u16::from(settings.turn) * 90,
            );
        }
    }
    fn tick(&mut self, s: &Session, screen: Rect) {
        if self.sorting
            || self.failed
            || self.state != Some("ready")
            || !self.slideshow.due(Instant::now())
        {
            return;
        }
        let vertical = self.mode == Some(Mode::Vertical);
        let next = if vertical {
            self.page.unwrap_or(self.anchor) + 1
        } else {
            self.spread().into_iter().max().unwrap_or(self.anchor) + 1
        };
        if next >= self.sizes.len() || (vertical && next <= self.anchor) {
            self.slideshow.set(0);
            self.pending_slide.clear();
            return;
        }
        if !vertical {
            // Keep rendering the old spread until every original texture has
            // been uploaded. Synthetic previews never unlock auto-advance.
            let pages = self.pages_at(next);
            let mut views = vec![];
            for &p in &pages {
                let mut v = ViewState::new(
                    self.source(p),
                    (screen.width as u32 / pages.len() as u32).max(1),
                    screen.height as u32,
                );
                v.fit = Fit::Original;
                if self.turn % 2 == 1 {
                    std::mem::swap(&mut v.width, &mut v.height)
                }
                views.push(v);
            }
            let missing = views
                .iter()
                .copied()
                .filter(|v| {
                    self.cache
                        .get(&v.page)
                        .is_none_or(|c| c.preview || c.view != *v)
                })
                .collect::<Vec<_>>();
            if !missing.is_empty() {
                if self.pending_slide != views {
                    self.pending_slide = views;
                    s.request(missing);
                }
                return;
            }
        }
        self.jump(next);
        self.op = Trace::start("slideshow");
    }
    fn update(&mut self, f: &mut GpuFrame, s: &Session, screen: Rect) {
        let cmds = std::mem::take(&mut *s.commands.lock().unwrap());
        for (cmd, op) in cmds {
            if cmd == Command::Close {
                self.session = None;
                self.cache.clear();
                self.sr = Default::default();
                self.uploading = None;
                return;
            }
            self.deferred.push_back(cmd);
            if self.page.is_some() {
                self.op = op;
            }
        }
        self.replies(s, f);
        if self.sizes.is_empty() {
            if !self.failed {
                self.status(f, s.id, "loading")
            }
            return;
        }
        while !self.sorting
            && let Some(cmd) = self.deferred.pop_front()
        {
            self.command(cmd, f, s.id)
        }
        self.tick(s, screen);
        let plan = self.plan(screen, f.scale());
        let page = if self.mode == Some(Mode::Vertical) {
            plan.first()
                .map_or(self.anchor, |p| self.position(p.0.page))
        } else {
            self.anchor
        };
        if self.page != Some(page) {
            self.slideshow.restart();
            self.page = Some(page);
            let source_page = self.source(page);
            let count = self.sizes.len();
            f.emit(
                "pageChanged",
                json!({"session":s.id,"page":page,"sourcePage":source_page,"pageCount":count}),
            );
            let mut core = core_lock().lock().unwrap_or_else(|e| e.into_inner());
            core.on_viewport_page(s.id, page, source_page, count);
        }
        // Reproject existing textures immediately during a gesture. Defer
        // expensive detail requests unless a new page enters the viewport.
        let moving = self.gesture_until.is_some_and(|end| Instant::now() < end);
        self.again |= moving;
        let wanted = plan
            .iter()
            .map(|p| {
                if moving && let Some(old) = self.requests.iter().find(|v| v.page == p.0.page) {
                    *old
                } else {
                    p.0
                }
            })
            .collect::<Vec<_>>();
        if self.requests != wanted {
            if self
                .requests
                .iter()
                .map(|v| v.page)
                .ne(wanted.iter().map(|v| v.page))
            {
                self.transition_start = None;
            }
            self.pending_slide.clear();
            self.requests = wanted;
            self.uploading = None;
            self.failed = false;
            let missing = self
                .requests
                .iter()
                .copied()
                .filter(|v| {
                    self.cache
                        .get(&v.page)
                        .is_none_or(|c| c.view != *v || c.preview)
                })
                .collect();
            if let Some(op) = self.op.as_mut() {
                op.requested()
            }
            s.request(missing);
        }
        let raw_upload = self.uploading.is_some();
        if let Some(up) = self.uploading.as_mut() {
            self.again = true;
            if self.gpu.as_mut().unwrap().upload_frame(f, &mut up.data) {
                let up = self.uploading.take().unwrap();
                if let Some(op) = self.op.as_mut()
                    && let Some(start) = op.upload_start.take()
                {
                    op.upload_us += start.elapsed().as_micros() as u64
                }
                self.cache.insert(
                    up.view.page,
                    Cached {
                        view: up.view,
                        preview: up.preview,
                        image: up.data.image,
                        used: self.frame,
                    },
                );
            }
        }
        let ready = !self.requests.is_empty()
            && self.requests.iter().all(|v| {
                self.cache
                    .get(&v.page)
                    .is_some_and(|c| !c.preview && c.view == *v)
            });
        let current = plan.iter().map(|(v, r)| (v.page, *r)).collect::<Vec<_>>();
        let changed = self
            .previous
            .iter()
            .map(|a| a.0)
            .ne(current.iter().map(|a| a.0));
        let vertical = self.mode == Some(Mode::Vertical);
        let double = self.mode == Some(Mode::Double) && current.len() == 2;
        let has_image = |(p, _): &(usize, Rect)| self.cache.contains_key(p);
        let drawable = current.iter().any(has_image);
        // A column can scroll progressively. Paged turns are atomic, even at
        // zero duration: neither a missing half nor an empty plan replaces ink.
        let swapping = changed && !self.previous.is_empty();
        let mut alpha = 1.;
        if !drawable || (swapping && !vertical && !current.iter().all(has_image)) {
            alpha = 0.;
        } else if swapping && !vertical && self.input.transition > 0. {
            let start = *self.transition_start.get_or_insert(f.time());
            alpha = (f.time().saturating_sub(start).as_secs_f32() * 1000. / self.input.transition)
                .min(1.);
            self.again |= alpha < 1.;
        }
        if !self.failed {
            self.status(
                f,
                s.id,
                if ready && alpha >= 1. {
                    "ready"
                } else {
                    "loading"
                },
            )
        }
        if alpha >= 1. {
            // A displayed preview can bridge a rapid second turn. It must
            // never start the slideshow clock or report original readiness.
            self.previous.clone_from(&current);
            self.previous_double = double;
            self.previous_turn = self.turn;
            self.transition_start = None;
            if ready {
                self.slideshow.ready(Instant::now());
            }
        }
        self.publish(s, f);
        for view in &self.pending_slide {
            if let Some(c) = self.cache.get_mut(&view.page) {
                c.used = self.frame
            }
        }
        for (page, _) in current.iter().chain(self.previous.iter()) {
            if let Some(c) = self.cache.get_mut(page) {
                c.used = self.frame
            }
        }
        self.enhance(s, f, ready, moving, raw_upload);
        self.evict();
        let mut draws = vec![];
        let pane = |index: usize, split_spread: bool| {
            if !split_spread {
                return screen;
            }
            let split = (screen.width * 0.5).round();
            if index == 0 {
                Rect {
                    width: split,
                    ..screen
                }
            } else {
                Rect {
                    x: split,
                    width: screen.width - split,
                    ..screen
                }
            }
        };
        if alpha < 1. {
            for (i, (p, r)) in self.previous.iter().enumerate() {
                if let Some(c) = self.cache.get(p) {
                    draws.push(Draw {
                        image: self.sr.image(*p, &c.image),
                        rect: *r,
                        clip: pane(i, self.previous_double),
                        turn: self.previous_turn,
                        alpha: 1.,
                    })
                }
            }
        }
        if alpha > 0. {
            for (i, (p, r)) in current.iter().enumerate() {
                if let Some(c) = self.cache.get(p) {
                    draws.push(Draw {
                        image: self.sr.image(*p, &c.image),
                        rect: *r,
                        clip: pane(i, double),
                        turn: self.turn,
                        alpha,
                    })
                }
            }
        }
        if self.input.loupe_size > 0. {
            let scale = f.scale();
            let loupe_zoom = if self.input.loupe_zoom > 0. {
                self.input.loupe_zoom.clamp(1.25, 8.)
            } else {
                2.
            };
            let (dst, src) = layout::loupe(
                (screen.width, screen.height),
                (self.input.loupe_x * scale, self.input.loupe_y * scale),
                self.input.loupe_size * scale / (screen.width * 0.32).clamp(360., 900.),
                loupe_zoom,
            );
            let (visible, turn) = if alpha == 0. {
                (&self.previous, self.previous_turn)
            } else {
                (&current, self.turn)
            };
            for (p, r) in visible {
                if let Some(c) = self.cache.get(p) {
                    let rect = Rect {
                        x: dst.x + (r.x - src.x) * loupe_zoom,
                        y: dst.y + (r.y - src.y) * loupe_zoom,
                        width: r.width * loupe_zoom,
                        height: r.height * loupe_zoom,
                    };
                    draws.push(Draw {
                        image: self.sr.image(*p, &c.image),
                        rect,
                        clip: dst,
                        turn,
                        alpha: 1.,
                    })
                }
            }
        }
        self.gpu.as_ref().unwrap().draw(f, &draws);
        if ready
            && !self.sorting
            && !moving
            && alpha == 1.
            && let Some(op) = self.op.take()
        {
            op.finish(f)
        }
    }
    fn evict(&mut self) {
        let budget = if self.pressure {
            0
        } else if cfg!(target_os = "android") {
            GPU_BUDGET_BYTES_MOBILE
        } else {
            GPU_BUDGET_BYTES_DESKTOP
        };
        let mut total = self.sr.bytes() + self.cache.values().map(|c| c.image.bytes).sum::<u64>();
        while total > budget {
            let Some((&page, c)) = self
                .cache
                .iter()
                .filter(|(_, c)| c.used != self.frame)
                .min_by_key(|(_, c)| c.used)
            else {
                break;
            };
            total -= c.image.bytes;
            self.cache.remove(&page);
        }
    }
}

impl GpuRenderer for Viewport {
    fn prepare(&mut self, cx: &GpuContext) {
        self.waker = Some(cx.waker());
        if let Some(s) = &self.session {
            *s.wake.lock().unwrap() = self.waker.clone()
        }
    }
    fn set_prop(&mut self, name: &str, value: Option<&Value>) {
        if name == "session" {
            self.attach(value.and_then(Value::as_u64).unwrap_or_default() as u32)
        } else {
            self.set_animated_number(
                name,
                value.and_then(Value::as_f64).unwrap_or(
                    if matches!(name, "pinch" | "pinchScale") {
                        1.
                    } else {
                        0.
                    },
                ),
            )
        }
    }
    fn set_animated_number(&mut self, name: &str, value: f64) {
        let v = value as f32;
        if !v.is_finite() {
            return;
        }
        match name {
            "panX" => self.input.pan_x = v,
            "panY" => self.input.pan_y = v,
            "scrollY" => self.input.scroll = v,
            "pinch" | "pinchScale" => self.input.pinch = Some(v),
            "loupeX" => self.input.loupe_x = v,
            "loupeY" => self.input.loupe_y = v,
            "loupeSize" => self.input.loupe_size = v,
            "loupeZoom" => self.input.loupe_zoom = v.clamp(1.25, 8.),
            "transitionMs" => self.input.transition = v,
            _ => return,
        }
        if self.page.is_some()
            && matches!(name, "panX" | "panY" | "scrollY" | "pinch" | "pinchScale")
        {
            self.gesture_until = Some(Instant::now() + Duration::from_millis(75));
            if self.op.is_none() {
                self.op = Trace::start("gesture")
            }
        }
    }
    fn animating(&self) -> bool {
        self.again
    }
    fn render(&mut self, f: &mut GpuFrame) {
        self.frame += 1;
        self.again = false;
        if self.gpu.as_ref().is_none_or(|g| !g.compatible(f)) {
            self.gpu = Some(Gpu::new(f));
            self.cache.clear();
            self.previous.clear();
            self.transition_start = None;
            self.sr = Default::default();
            self.requests.clear();
        }
        let screen = Rect {
            x: 0.,
            y: 0.,
            width: f.width() as f32,
            height: f.height() as f32,
        };
        if let Some(s) = self.session.clone() {
            self.update(f, &s, screen)
        }
        if self.session.is_none() || self.sizes.is_empty() {
            self.gpu.as_ref().unwrap().draw(f, &[])
        }
    }
}
