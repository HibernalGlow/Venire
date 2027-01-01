use super::*;
use gpu::{Draw, Gpu, Pending};
use nsh_gpu::{GpuFrame, GpuFrameParts, GpuRenderer, wgpu::*};
use rossi_reader_engine::{FrameSet, PagePixels, ViewState};
use serde_json::json;
use std::time::{Duration, Instant};
#[path = "original_archive.rs"]
mod original_archive;
#[cfg(not(feature = "image-viewport"))]
#[path = "page_turn_tests.rs"]
mod page_turn_tests;
#[path = "preview_tests.rs"]
mod preview_tests;
const BOOK: &str = concat!(
    env!("CARGO_MANIFEST_DIR"),
    "/../../../spikes/reader-gpu/fixtures/demo.cbz"
);

#[test]
fn generated_facade_contract() {
    let declarations = nsh_core::element::declarations(&registry(), &[]);
    for name in [
        "Reader",
        "acceptWheelPage",
        "open",
        "close",
        "next",
        "prev",
        "goTo",
        "setMode",
        "setFit",
        "setDirection",
        "rotate",
        "zoomTo",
        "memoryPressure",
        "setSort",
        "setSlideshow",
        "pauseSlideshow",
        "restoreEnhancement",
        "imageEnhancement",
        "imagePresented",
        "setUpscale",
        "setForceUpscale",
        "setDenoise",
        "setOriginalPreview",
        "setUpscaleModel",
        "togglePageTranslation",
        "setTranslationVisible",
        "setTranslationDisplayMode",
        "setBilingualPanel",
        "startChapterPreTranslate",
        "pauseChapterPreTranslate",
        "stopChapterPreTranslate",
        "dispatch",
        "subscribe",
        "execute",
        "getViewModel",
    ] {
        assert!(
            declarations.contains(name),
            "Missing {name} in {declarations}"
        );
    }
}

#[test]
fn descriptor_rejects_binary_payloads() {
    assert!(
        Open::parse(
            json!({"kind":"ptilo","artworkId":"1","pages":[{"src":"data:image/png;base64,123"}]})
        )
        .is_none()
    );
    assert!(
        Open::parse(
            json!({"kind":"ptilo","artworkId":"1","pages":[{"src":"https://example.org/page"}]})
        )
        .is_some()
    );
    assert!(Open::parse(json!({"kind":"local","path":"../relative"})).is_none());
}

#[test]
fn breeze_comic_descriptor_validation_and_session_open() {
    use session::Reply;
    let valid_pic =
        "venire-breeze://pic?d=eyJwIjoiam0iLCJ1IjoiaHR0cHM6Ly9leGFtcGxlLmNvbS8xLmpwZyJ9";
    assert!(
        Open::parse(json!({
            "kind":"breezeComic",
            "pluginId":"jm",
            "comicId":"12345",
            "chapterId":"ch-1",
            "pages":[{"src":valid_pic},{"src":"https://example.org/2.jpg"}]
        }))
        .is_some()
    );
    // Reject empty identifiers, empty pages, or malformed breeze URLs
    assert!(
        Open::parse(json!({
            "kind":"breezeComic",
            "pluginId":" ",
            "comicId":"12345",
            "chapterId":"ch-1",
            "pages":[{"src":valid_pic}]
        }))
        .is_none()
    );
    assert!(
        Open::parse(json!({
            "kind":"breezeComic",
            "pluginId":"jm",
            "comicId":"12345",
            "chapterId":"ch-1",
            "pages":[{"src":"venire-breeze://pic"}]
        }))
        .is_none()
    );
    assert!(
        Open::parse(json!({
            "kind":"breezeComic",
            "pluginId":"jm",
            "comicId":"12345",
            "chapterId":"ch-1",
            "pages":[{"src":"data:image/png;base64,123"}]
        }))
        .is_none()
    );

    let session = session::Session::new(
        93,
        Open::parse(json!({
            "kind":"breezeComic",
            "pluginId":"jm",
            "comicId":"12345",
            "chapterId":"ch-1",
            "page":1,
            "pages":[
                {"src":valid_pic},
                {"src":"venire-breeze://pic?d=eyJwIjoiam0iLCJ1IjoiaHR0cHM6Ly9leGFtcGxlLmNvbS8yLmpwZyJ9"}
            ]
        }))
        .unwrap(),
    );
    let reply = session
        .replies
        .lock()
        .unwrap()
        .recv_timeout(Duration::from_secs(5))
        .unwrap();
    assert!(matches!(reply, Reply::Opened { count: 2, page: 1 }));
    session.send(Command::Close);
}

#[test]
fn worker_clamps_and_discards_obsolete_requests() {
    use session::Reply;
    let session = session::Session::new(
        77,
        Open::parse(json!({"kind":"local","path":BOOK,"page":90})).unwrap(),
    );
    let read = || {
        session
            .replies
            .lock()
            .unwrap()
            .recv_timeout(Duration::from_secs(10))
            .unwrap()
    };
    assert!(matches!(read(), Reply::Opened { count: 2, page: 1 }));
    let outdated = session.request(vec![ViewState::new(1, 128, 192)]);
    let last = session.request(vec![ViewState::new(0, 128, 192)]);
    assert!(!session.current(outdated));
    loop {
        match read() {
            Reply::Frame { epoch, frame, .. } if epoch == last => {
                assert_eq!(frame.page, 0);
                break;
            }
            Reply::Frame { epoch, .. } if epoch == outdated => continue,
            Reply::Error { message, .. } => panic!("{message}"),
            _ => panic!("unexpected worker result"),
        }
    }
    session.send(Command::Close);
    assert!(!session.current(last));
}

struct Canvas {
    d: Device,
    q: Queue,
    target: Texture,
}
const FORMAT: TextureFormat = TextureFormat::Rgba8Unorm;
static FACADE: Mutex<()> = Mutex::new(());
impl Canvas {
    fn new() -> Self {
        Self::sized(128, 192)
    }
    fn sized(width: u32, height: u32) -> Self {
        let a = pollster::block_on(
            nsh_gpu::wgpu::Instance::default().request_adapter(&Default::default()),
        )
        .unwrap();
        let (d, q) = pollster::block_on(a.request_device(&Default::default())).unwrap();
        let target = d.create_texture(&TextureDescriptor {
            label: None,
            size: Extent3d {
                width,
                height,
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: TextureDimension::D2,
            format: FORMAT,
            usage: TextureUsages::COPY_SRC | TextureUsages::RENDER_ATTACHMENT,
            view_formats: &[],
        });
        Self { d, q, target }
    }
    fn frame(&self, render: impl FnOnce(&mut GpuFrame)) -> Vec<nsh_gpu::GpuEvent> {
        self.frame_at(Duration::ZERO, render)
    }
    fn frame_at(
        &self,
        time: Duration,
        render: impl FnOnce(&mut GpuFrame),
    ) -> Vec<nsh_gpu::GpuEvent> {
        let mut encoder = self.d.create_command_encoder(&Default::default());
        let view = self.target.create_view(&Default::default());
        let mut events = vec![];
        let mut f = GpuFrame::new(GpuFrameParts::new(
            &self.d,
            &self.q,
            &view,
            FORMAT,
            (self.target.width(), self.target.height()),
            2.,
            time,
            &mut encoder,
            &mut events,
        ));
        render(&mut f);
        let done = f.take_on_gpu_done();
        self.q.submit([encoder.finish()]);
        for callback in done {
            self.q.on_submitted_work_done(callback)
        }
        self.d.poll(PollType::wait_indefinitely()).unwrap();
        events
    }
    fn pixels(&self) -> Vec<u8> {
        let buf = self.d.create_buffer(&BufferDescriptor {
            label: None,
            size: u64::from(self.target.width() * self.target.height() * 4),
            usage: BufferUsages::MAP_READ | BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let mut enc = self.d.create_command_encoder(&Default::default());
        enc.copy_texture_to_buffer(
            self.target.as_image_copy(),
            TexelCopyBufferInfo {
                buffer: &buf,
                layout: TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(self.target.width() * 4),
                    rows_per_image: Some(self.target.height()),
                },
            },
            self.target.size(),
        );
        self.q.submit([enc.finish()]);
        buf.slice(..)
            .map_async(MapMode::Read, |result| result.unwrap());
        self.d.poll(PollType::wait_indefinitely()).unwrap();
        buf.slice(..).get_mapped_range().unwrap().to_vec()
    }
}

#[test]
fn gpu_tiles_and_detail_match_exact_pixels() {
    let c = Canvas::new();
    let pixels = |width, height, color: [u8; 4]| {
        Arc::new(PagePixels {
            width,
            height,
            source_width: width,
            source_height: height,
            rgba: color.repeat((width * height) as usize),
        })
    };
    let mut pending = Pending::new(
        FrameSet {
            epoch: 1,
            page: 0,
            source_size: (128, 192),
            base: pixels(128, 192, [10, 30, 90, 255]),
            detail: Some(rossi_reader_engine::Detail {
                rect: [0.25, 0.25, 0.75, 0.75],
                pixels: pixels(64, 96, [90, 30, 10, 255]),
            }),
            timings: Default::default(),
        },
        65,
    );
    let mut gpu = None;
    let mut done = false;
    for _ in 0..64 {
        c.frame(|f| {
            let g = gpu.get_or_insert_with(|| Gpu::new(f));
            done = g.step(f, &mut pending);
            let rect = ViewState::new(0, 128, 192).viewport();
            if done {
                g.draw(
                    f,
                    &[Draw {
                        image: &pending.image,
                        alpha: 1.,
                        clip: rect,
                        rect,
                        turn: 0,
                    }],
                )
            }
        });
        if done {
            break;
        }
    }
    assert!(done);
    for (i, p) in c.pixels().chunks_exact(4).enumerate() {
        let detail = (32..96).contains(&(i % 128)) && (48..144).contains(&(i / 128));
        assert_eq!(
            p,
            if detail {
                [90, 30, 10, 255]
            } else {
                [10, 30, 90, 255]
            },
            "pixel {i}"
        );
    }
}

#[test]
fn over_device_limit_keeps_adjacent_texels_at_one_to_one() {
    let c = Canvas::sized(64, 8);
    let limit = c.d.limits().max_texture_dimension_2d;
    let width = limit + 32;
    let rgba = (0..width * 8)
        .flat_map(|i| {
            [
                (i % 256) as u8,
                ((i % 2) * 255) as u8,
                (i / width) as u8,
                255,
            ]
        })
        .collect();
    let pixels = Arc::new(PagePixels {
        width,
        height: 8,
        source_width: width,
        source_height: 8,
        rgba,
    });
    let mut pending = Pending::new(
        FrameSet {
            epoch: 1,
            page: 0,
            source_size: (width, 8),
            base: pixels.clone(),
            detail: None,
            timings: Default::default(),
        },
        limit,
    );
    let mut gpu = None;
    for last in [false, true] {
        c.frame(|f| {
            let gpu = gpu.get_or_insert_with(|| Gpu::new(f));
            assert_eq!(gpu.step(f, &mut pending), last);
            if last {
                let clip = ViewState::new(0, 64, 8).viewport();
                let rect = rossi_reader_engine::layout::Rect {
                    x: 32. - limit as f32,
                    width: width as f32,
                    ..clip
                };
                gpu.draw(
                    f,
                    &[Draw {
                        image: &pending.image,
                        alpha: 1.,
                        clip,
                        rect,
                        turn: 0,
                    }],
                );
            }
        });
    }
    for (y, row) in c.pixels().chunks_exact(64 * 4).enumerate() {
        let start = ((y + 1) * width as usize - 64) * 4;
        assert_eq!(row, &pixels.rgba[start..start + 64 * 4]);
    }
}

#[test]
fn facade_to_offscreen_cbz_and_animated_props() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let c = Canvas::sized(64, 96);
    let book = rossi_reader_engine::BookHandle::open(BOOK).unwrap();
    let source = |p| {
        let mut v = ViewState::new(p, 128, 192);
        v.fit = Fit::Original;
        book.render(v).unwrap().base
    };
    let assert_region = |image: &[u8], source: &PagePixels, x: usize, y: usize, zoom: usize| {
        for (i, pixel) in image.chunks_exact(4).enumerate() {
            let offset = ((y + i / 64 / zoom) * 128 + x + i % 64 / zoom) * 4;
            assert_eq!(
                pixel,
                &source.rgba[offset..offset + 4],
                "pixel {i}, origin ({x},{y})"
            );
        }
    };
    let id = Reader::open(json!({"kind":"local","path":BOOK}));
    assert_ne!(id, 0);
    let mut renderer = viewport::Viewport::default();
    renderer.set_prop("session", Some(&json!(id)));
    let mut previous = vec![];
    for page in 0..2 {
        if page == 1 {
            Reader::next()
        }
        let start = Instant::now();
        loop {
            let events = c.frame(|f| renderer.render(f));
            assert!(!events.iter().any(|e| e.name.as_ref() == "error"));
            if events.iter().any(|e| {
                e.name.as_ref() == "loadState"
                    && e.data["state"] == "ready"
                    && e.data["page"] == page
                    && e.data["pageCount"] == 2
            }) {
                break;
            }
            assert!(start.elapsed() < Duration::from_secs(10));
            std::thread::sleep(Duration::from_millis(5));
        }
        let image = c.pixels();
        assert_region(&image, &source(page), 32, 48, 1);
        assert!(image.iter().any(|x| *x != 0));
        assert_ne!(previous, image);
        previous = image;
    }
    let original = source(1);
    for (dx, dy, x, y) in [
        (1.26, -2.1, 29, 52),
        (999., 999., 0, 0),
        (-999., 999., 64, 0),
        (999., -999., 0, 96),
        (-999., -999., 64, 96),
    ] {
        renderer.set_animated_number("panX", dx);
        renderer.set_animated_number("panY", dy);
        let events = c.frame(|f| renderer.render(f));
        assert!(events.is_empty());
        assert_region(&c.pixels(), &original, x, y, 1);
    }
    assert_ne!(c.pixels(), previous);
    Reader::set_fit("contain".into());
    c.frame(|f| renderer.render(f));
    assert_ne!(c.pixels(), previous);
    Reader::set_fit("original".into());
    c.frame(|f| renderer.render(f));
    assert_eq!(c.pixels(), previous);
    renderer.set_animated_number("pinchScale", 2.);
    c.frame(|f| renderer.render(f));
    assert_region(&c.pixels(), &original, 48, 72, 2);
    Reader::zoom_to(1.);
    c.frame(|f| renderer.render(f));
    assert_eq!(c.pixels(), previous);
    Reader::rotate(90);
    // Keep the same GPU device across size changes, like the host.
    let landscape = Canvas {
        target: c.d.create_texture(&TextureDescriptor {
            label: None,
            size: Extent3d {
                width: 192,
                height: 128,
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: TextureDimension::D2,
            format: FORMAT,
            usage: TextureUsages::COPY_SRC | TextureUsages::RENDER_ATTACHMENT,
            view_formats: &[],
        }),
        d: c.d.clone(),
        q: c.q.clone(),
    };
    for _ in 0..250 {
        let events = landscape.frame(|f| renderer.render(f));
        if events.iter().any(|e| e.data["state"] == "ready") {
            break;
        }
        std::thread::sleep(Duration::from_millis(4));
    }
    for (i, pixel) in landscape.pixels().chunks_exact(4).enumerate() {
        let offset = ((191 - i % 192) * 128 + i / 192) * 4;
        assert_eq!(
            pixel,
            &original.rgba[offset..offset + 4],
            "rotated pixel {i}"
        );
    }
    Reader::close();
    c.frame(|f| renderer.render(f));
    assert!(c.pixels().iter().all(|&x| x == 0));
}

#[test]
fn online_order_uses_source_filename_and_retains_original_indices() {
    use session::Reply;
    let session = session::Session::new(
        42,
        Open::parse(json!({
            "kind":"ptilo","artworkId":"7","pages":[
                {"src":"https://example.org/a/10.jpg?q=4"},
                {"src":"https://example.org/c/2.jpg"},
                {"src":"https://example.org/b/20.jpg#7"}
            ]
        }))
        .unwrap(),
    );
    let recv = || {
        session
            .replies
            .lock()
            .unwrap()
            .recv_timeout(Duration::from_secs(5))
            .unwrap()
    };
    assert!(matches!(recv(), Reply::Opened { count: 3, .. }));
    for (sort, expected) in [
        (Sort::Name, [1, 0, 2]),
        (Sort::Descending, [2, 0, 1]),
        (Sort::Reverse, [2, 1, 0]),
        (Sort::Original, [0, 1, 2]),
    ] {
        session.sort(sort);
        let Reply::Sorted(mode, order) = recv() else {
            panic!("expected a sorted mapping")
        };
        assert_eq!(mode, sort);
        assert_eq!(order.indices(), expected);
    }
    session.send(Command::Close);
}

#[test]
fn facade_sort_pause_resume_and_wait_for_original() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let c = Canvas::sized(64, 96);
    let id = Reader::open(json!({"kind":"local","path":BOOK}));
    let mut renderer = viewport::Viewport::default();
    let (wake, rx) = std::sync::mpsc::channel();
    renderer.prepare(
        &nsh_gpu::GpuContext::new(&c.d, &c.q).with_waker(nsh_gpu::GpuWaker::new(move || {
            let _ = wake.send(());
        })),
    );
    renderer.set_prop("session", Some(&json!(id)));
    let draw = |r: &mut viewport::Viewport| c.frame(|f| r.render(f));
    let wait = |r: &mut viewport::Viewport, name: &str, key: &str, expected: JsonValue| {
        let start = Instant::now();
        let mut events = vec![];
        loop {
            events.extend(draw(r));
            assert!(!events.iter().any(|e| e.name.as_ref() == "error"));
            if events
                .iter()
                .any(|e| e.name.as_ref() == name && e.data[key] == expected)
            {
                return events;
            }
            assert!(
                start.elapsed() < Duration::from_secs(10),
                "missing {name}.{key}={expected}"
            );
            std::thread::sleep(Duration::from_millis(3));
        }
    };
    let first = wait(&mut renderer, "loadState", "state", json!("ready"));
    assert!(first.iter().any(|e| e.name.as_ref() == "settingsChanged"
        && e.data["fit"] == "original"
        && e.data["intervalMs"] == 0));
    let first_pixels = c.pixels();
    Reader::set_sort("reverse".into());
    let sorted = wait(&mut renderer, "orderChanged", "order", json!([1, 0]));
    assert!(sorted.iter().any(|e| e.name.as_ref() == "pageChanged"
        && e.data["page"] == 1
        && e.data["sourcePage"] == 0));
    assert_eq!(first_pixels, c.pixels());
    Reader::go_to(0);
    let changed = wait(&mut renderer, "loadState", "state", json!("ready"));
    assert!(changed.iter().any(|e| e.name.as_ref() == "pageChanged"
        && e.data["page"] == 0
        && e.data["sourcePage"] == 1));
    assert_ne!(first_pixels, c.pixels());
    Reader::set_slideshow(40);
    Reader::pause_slideshow(true);
    let paused = wait(&mut renderer, "settingsChanged", "paused", json!(true));
    assert!(paused.iter().any(|e| e.data["intervalMs"] == 40));
    std::thread::sleep(Duration::from_millis(55));
    assert!(draw(&mut renderer).is_empty());
    Reader::memory_pressure();
    draw(&mut renderer);
    while rx.try_recv().is_ok() {}
    Reader::pause_slideshow(false);
    rx.recv_timeout(Duration::from_secs(5))
        .expect("resume command wakes the renderer");
    wait(&mut renderer, "settingsChanged", "paused", json!(false));
    rx.recv_timeout(Duration::from_secs(5))
        .expect("native deadline should wake the renderer");
    let pending = draw(&mut renderer);
    assert!(!pending.iter().any(|e| e.name.as_ref() == "pageChanged"));
    assert_ne!(first_pixels, c.pixels());
    let advanced = wait(&mut renderer, "pageChanged", "page", json!(1));
    assert!(advanced.iter().any(|e| e.data["sourcePage"] == 0));
    assert_eq!(first_pixels, c.pixels());
    wait(&mut renderer, "settingsChanged", "intervalMs", json!(0));
    Reader::set_direction("rtl".into());
    Reader::set_mode("double".into());
    Reader::set_fit("fit_width".into());
    Reader::zoom_to(1.5);
    Reader::rotate(-90);
    let events = draw(&mut renderer);
    let changes = events
        .iter()
        .filter(|e| e.name.as_ref() == "settingsChanged")
        .collect::<Vec<_>>();
    assert_eq!(changes.len(), 1);
    assert_eq!(
        changes[0].data,
        json!({
            "session":id,"mode":"double","direction":"rtl","fit":"fit_width",
            "sort":"reverse","zoom":1.5,"rotation":270,"paused":false,"intervalMs":0
        })
    );
    assert!(
        !draw(&mut renderer)
            .iter()
            .any(|e| e.name.as_ref() == "settingsChanged")
    );
    Reader::set_slideshow(3000);
    wait(&mut renderer, "settingsChanged", "intervalMs", json!(3000));
    Reader::set_slideshow(0);
    wait(&mut renderer, "settingsChanged", "intervalMs", json!(0));
    Reader::close();
    draw(&mut renderer);
}

#[test]
fn reader_facade_dispatch_subscribe_execute_and_get_view_model() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let parse = |raw: String| -> JsonValue { serde_json::from_str(&raw).unwrap() };

    let reset = parse(Reader::execute(
        json!({"kind":"reset_for_test"}).to_string(),
    ));
    assert_eq!(reset["ok"], true);
    assert_eq!(reset["revision"], 0);

    let ping = parse(Reader::execute(json!({"kind":"ping"}).to_string()));
    assert_eq!(ping["ok"], true);
    assert_eq!(ping["detail"], "pong");

    let bad_open = parse(Reader::dispatch(
        json!({"type":"open","source":{"kind":"local","path":"relative.cbz"}}).to_string(),
    ));
    assert_eq!(bad_open["ok"], false);
    assert_eq!(bad_open["error"], "invalid_source_descriptor");
    let vm_err = parse(Reader::get_view_model());
    assert_eq!(vm_err["data"]["lastError"], "invalid_source_descriptor");

    let opened = parse(Reader::dispatch(
        json!({"type":"open","source":{"kind":"local","path":BOOK}}).to_string(),
    ));
    assert_eq!(opened["ok"], true);
    assert_eq!(opened["changed"], true);
    let session_id = opened["session"].as_u64().unwrap() as u32;
    assert!(session_id > 0);
    let rev1 = opened["revision"].as_u64().unwrap() as u32;

    let sub_changed = parse(Reader::subscribe(0));
    assert_eq!(sub_changed["changed"], true);
    assert_eq!(sub_changed["view_model"]["data"]["session"], session_id);
    let sub_same = parse(Reader::subscribe(rev1));
    assert_eq!(sub_same["changed"], false);
    assert!(sub_same.get("view_model").is_none());

    #[cfg(feature = "image-viewport")]
    assert!(local_viewport::prepare(session_id));
    #[cfg(not(feature = "image-viewport"))]
    {
        let c = Canvas::sized(64, 96);
        let mut renderer = viewport::Viewport::default();
        renderer.set_prop("session", Some(&json!(session_id)));
        let start = Instant::now();
        loop {
            let events = c.frame(|f| renderer.render(f));
            assert!(!events.iter().any(|e| e.name.as_ref() == "error"));
            if events
                .iter()
                .any(|e| e.name.as_ref() == "loadState" && e.data["state"] == "ready")
            {
                break;
            }
            assert!(start.elapsed() < Duration::from_secs(10));
            std::thread::sleep(Duration::from_millis(4));
        }
    }
    let vm_ready = parse(Reader::get_view_model());
    assert_eq!(vm_ready["data"]["loadState"], "ready");
    assert_eq!(vm_ready["data"]["page"], 0);
    assert_eq!(vm_ready["data"]["sourcePage"], 0);
    assert_eq!(vm_ready["data"]["pageCount"], 2);

    let bad_mode = parse(Reader::dispatch(
        json!({"type":"set_mode","mode":"grid"}).to_string(),
    ));
    assert_eq!(bad_mode["ok"], false);
    let set_dir = parse(Reader::dispatch(
        json!({"type":"set_direction","direction":"rtl"}).to_string(),
    ));
    assert_eq!(set_dir["ok"], true);
    assert_eq!(set_dir["changed"], true);
    let set_dir_dup = parse(Reader::dispatch(
        json!({"type":"set_direction","direction":"rtl"}).to_string(),
    ));
    assert_eq!(set_dir_dup["ok"], true);
    assert_eq!(set_dir_dup["changed"], false);

    let mp = parse(Reader::execute(
        json!({"kind":"memory_pressure"}).to_string(),
    ));
    assert_eq!(mp["ok"], true);
    assert_eq!(mp["detail"], "pressure_count:1");
    let closed = parse(Reader::execute(json!({"kind":"close"}).to_string()));
    assert_eq!(closed["ok"], true);
    assert_eq!(closed["detail"], "closed");
    assert_eq!(closed["session"], 0);
    let closed_again = parse(Reader::execute(json!({"kind":"close"}).to_string()));
    assert_eq!(closed_again["ok"], true);
    assert_eq!(closed_again["detail"], "already_idle");
}

#[path = "sr_tests.rs"]
mod sr_tests;

#[test]
fn wheel_page_gate_is_session_scoped_and_does_not_publish_input_noise() {
    use bindings::OperationBinding;
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let sample = |id, dy| OperationBinding::accept_wheel_page(id, dy, false, 40, 600, 200);
    let open = |id| {
        let mut core = core_lock().lock().unwrap();
        core.on_session_opened(id);
        core.revision()
    };
    let revision = open(91);
    assert!(!sample(91, 24.));
    assert!(!sample(90, 80.));
    assert!(sample(91, 16.));
    assert!(!sample(91, 80.));
    assert_eq!(core_lock().lock().unwrap().revision(), revision);
    open(92);
    assert!(!sample(91, 80.));
    assert!(OperationBinding::accept_wheel_page(92, 1., true, 0, 0, 0));
    core_lock().lock().unwrap().on_closed();
    assert!(!sample(92, 80.));
}

#[cfg(feature = "image-viewport")]
#[test]
fn wheel_burst_moves_the_default_rossi_binding_by_one_page() {
    use bindings::OperationBinding;
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let defaults: serde_json::Value =
        serde_json::from_str(&OperationBinding::default_config()).unwrap();
    let prefs = &defaults["data"]["wheelPaging"]["defaults"];
    assert_eq!(
        prefs,
        &json!({"threshold":24, "intervalMs":280, "reverseMs":120})
    );
    let resolution = OperationBinding::resolve_input(
        defaults["data"]["bindings"].to_string(),
        json!({"device":"wheel","direction":"down","ctrl":false,"shift":false,
               "alt":false,"meta":false})
        .to_string(),
        json!(["reader", "global"]).to_string(),
        "ltr".into(),
    );
    let resolved: serde_json::Value = serde_json::from_str(&resolution).unwrap();
    assert_eq!(resolved["data"]["pageTurn"], "next");
    let id = Reader::open(json!({
        "kind":"breezeComic", "pluginId":"test", "comicId":"sample", "chapterId":"1",
        "page":2, "pages":(0..47).map(|i| json!({"src":format!("/sample/{i}.png")})).collect::<Vec<_>>(),
    }));
    assert_ne!(id, 0);
    for _ in 0..100 {
        if OperationBinding::accept_wheel_page(id, 36., false, 24, 280, 120) {
            Reader::next();
        }
    }
    assert_eq!(core_lock().lock().unwrap().view().data.page, 3);
    Reader::close();
}

#[cfg(feature = "image-viewport")]
#[path = "online_view_tests.rs"]
mod online_view_tests;
