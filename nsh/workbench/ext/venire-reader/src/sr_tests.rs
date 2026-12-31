use super::*;
use crate::{
    enhance::{Options, UpscalePhase},
    pipeline::Plan,
};
use serde_json::Value;

#[test]
fn planning_respects_source_order_and_spread_priority() {
    let p = Plan::new(
        vec![ViewState::new(4, 400, 600), ViewState::new(3, 400, 600)],
        Options::default(),
        2,
        7,
        (3, 1),
        |i| 6 - i,
    );
    assert_eq!(p.visible, 2);
    assert_eq!(
        p.views.iter().map(|v| v.page).collect::<Vec<_>>(),
        [4, 3, 5, 2, 1]
    );
}

#[test]
fn settings_never_predict_applied_or_accept_old_pages() {
    let mut c = ReaderCore::new();
    c.on_session_opened(42);
    c.on_viewport_page(42, 0, 2, 3);
    c.set_upscale(true);
    let mut state = c.upscale().clone();
    assert_eq!(state.phase, UpscalePhase::Queued);
    state.present((100, 100), UpscalePhase::Applied, Some((400, 400)), None);
    assert!(!c.report_upscale(41, 2, state.clone()));
    assert!(!c.report_upscale(42, 0, state.clone()));
    assert!(c.report_upscale(42, 2, state.clone()));
    c.set_upscale_model("mangajanai_2x");
    assert!(!c.report_upscale(42, 2, state.clone()));
    assert_eq!(c.upscale().enhanced_width, 0);
    assert_eq!(c.upscale().scale, 2);
    c.set_original_preview(true);
    assert_eq!(c.upscale().phase, UpscalePhase::OriginalPreview);
    c.on_viewport_page(42, 1, 1, 3);
    assert_eq!(c.upscale().source_width, 0);
    c.on_closed();
    assert_eq!(c.upscale().phase, UpscalePhase::Disabled);
}

#[cfg(not(feature = "image-viewport"))]
fn read_state() -> Value {
    serde_json::from_str::<Value>(&Reader::get_view_model()).unwrap()["data"]["upscale"].clone()
}

#[cfg(not(feature = "image-viewport"))]
fn drive(canvas: &Canvas, renderer: &mut viewport::Viewport, phase: &str) -> Value {
    let start = Instant::now();
    loop {
        let events = canvas.frame(|f| renderer.render(f));
        assert!(!events.iter().any(|e| e.name.as_ref() == "error"));
        let state = read_state();
        if state["phase"] == phase && state["sourceWidth"] == 128 {
            return state;
        }
        assert!(
            start.elapsed() < Duration::from_secs(90) && state["phase"] != "failed",
            "{state}"
        );
        std::thread::sleep(Duration::from_millis(5));
    }
}

#[cfg(not(feature = "image-viewport"))]
#[test]
fn missing_model_keeps_original_and_remains_readable() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let canvas = Canvas::sized(128, 192);
    let id = Reader::open(json!({"kind":"local","path":BOOK}));
    let mut renderer = viewport::Viewport::default();
    renderer.set_prop("session", Some(&json!(id)));
    drive(&canvas, &mut renderer, "disabled");
    let raw = canvas.pixels();
    Reader::set_upscale(true);
    drive(&canvas, &mut renderer, "skipped");
    assert_eq!(canvas.pixels(), raw);
    Reader::set_upscale_model("mangajanai_2x".into());
    if crate::sr_prefs::root()
        .unwrap()
        .join("models/super_resolution/mimage_onnx/mangajanai")
        .exists()
    {
        Reader::close();
        return;
    }
    Reader::set_force_upscale(true);
    let state = drive(&canvas, &mut renderer, "failed");
    assert_eq!(state["enhancedWidth"], 0);
    assert_eq!(canvas.pixels(), raw);
    assert_eq!(
        core_lock().lock().unwrap().projection().load_state,
        reader_core::ReaderLoadState::Ready
    );
    Reader::close();
}

#[cfg(not(feature = "image-viewport"))]
#[test]
#[ignore = "requires installed Rossi Real-CUGAN and a headless GPU"]
fn real_model_offscreen_toggle_compare_turn_and_disable() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let canvas = Canvas::sized(128, 192);
    let start = Instant::now();
    let id = Reader::open(json!({"kind":"local","path":BOOK}));
    let mut renderer = viewport::Viewport::default();
    renderer.set_prop("session", Some(&json!(id)));
    drive(&canvas, &mut renderer, "disabled");
    let raw = canvas.pixels();
    eprintln!("first original {:?}", start.elapsed());
    Reader::set_upscale_model("realcugan_4x".into());
    let receipt: Value = serde_json::from_str(&Reader::dispatch(
        json!({"type":"set_force_upscale","enabled":true}).to_string(),
    ))
    .unwrap();
    assert_eq!(receipt["changed"], true);
    assert_eq!(read_state()["phase"], "queued");
    let state = drive(&canvas, &mut renderer, "applied");
    assert_eq!(state["enhancedWidth"], 512);
    assert_eq!(state["enhancedHeight"], 768);
    let enhanced = canvas.pixels();
    assert_eq!(renderer.enhanced_bytes(), 512 * 768 * 4);
    assert_ne!(enhanced, raw);
    eprintln!("first enhancement {:?}", start.elapsed());
    for preview in [true, false, true, false] {
        Reader::set_original_preview(preview);
        canvas.frame(|f| renderer.render(f));
        assert_eq!(
            read_state()["phase"],
            if preview {
                "original_preview"
            } else {
                "applied"
            }
        );
        assert_eq!(&canvas.pixels(), if preview { &raw } else { &enhanced });
    }
    Reader::zoom_to(1.25);
    canvas.frame(|f| renderer.render(f));
    assert_eq!(read_state()["phase"], "applied");
    Reader::zoom_to(1.0);
    canvas.frame(|f| renderer.render(f));
    assert_eq!(canvas.pixels(), enhanced);
    Reader::next();
    canvas.frame(|f| renderer.render(f));
    drive(&canvas, &mut renderer, "applied");
    assert_ne!(canvas.pixels(), enhanced);
    Reader::prev();
    canvas.frame(|f| renderer.render(f));
    drive(&canvas, &mut renderer, "applied");
    assert_eq!(canvas.pixels(), enhanced);
    Reader::set_force_upscale(false);
    canvas.frame(|f| renderer.render(f));
    assert_eq!(renderer.enhanced_bytes(), 0);
    assert_eq!(canvas.pixels(), raw);
    Reader::close();
}

#[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
#[test]
#[ignore = "requires installed Rossi Real-CUGAN"]
fn real_model_image_projection_requires_matching_load_ack() {
    check_projection("realcugan_4x", (512, 768), false);
}

#[cfg(all(
    target_os = "macos",
    any(feature = "image-viewport", feature = "appkit-media")
))]
#[test]
#[ignore = "requires isolated Rossi waifu2x and RealPLKSR models"]
fn coreml_image_projection_with_denoise() {
    check_projection("coreml_waifu2x", (256, 384), true);
}

#[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
fn check_projection(model: &str, output: (u32, u32), denoise: bool) {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let temp = tempfile::tempdir().unwrap();
    let file = temp.path().join("image.png");
    let bytes = wulfperl::LocalSource::open(BOOK)
        .unwrap()
        .page_bytes(0)
        .unwrap();
    std::fs::write(&file, bytes).unwrap();
    let id = Reader::open(
        json!({"kind":"ptilo","artworkId":"fixture","mixedMedia":true,"pages":[{"src":file}]}),
    );
    Reader::set_upscale_model(model.into());
    Reader::set_denoise(denoise);
    Reader::set_force_upscale(true);
    let project =
        || serde_json::from_str::<Value>(&Reader::image_enhancement(id, 128, 192)).unwrap();
    let start = Instant::now();
    let uri = loop {
        let view = project();
        if let Some(uri) = view["tracks"][0]["src"].as_str() {
            break uri.to_owned();
        }
        assert!(
            start.elapsed() < Duration::from_secs(90) && view["pending"] == true,
            "{view}"
        );
        std::thread::sleep(Duration::from_millis(10));
    };
    let path = url::Url::parse(&uri).unwrap().to_file_path().unwrap();
    assert_eq!(image::image_dimensions(&path).unwrap(), output);
    Reader::image_presented(id, 0, "file:///stale".into(), true);
    assert_eq!(project()["upscale"]["phase"], "processing");
    Reader::image_presented(id, 0, uri.clone(), true);
    assert_eq!(project()["upscale"]["phase"], "applied");
    Reader::set_original_preview(true);
    assert_eq!(project()["upscale"]["phase"], "original_preview");
    Reader::set_original_preview(false);
    assert_eq!(project()["tracks"][0]["src"], uri);
    Reader::zoom_to(1.5);
    assert_eq!(project()["tracks"][0]["src"], uri);
    assert_eq!(project()["tracks"][0]["loaded"], true);
    Reader::close();
    assert!(!path.exists());
}

#[test]
fn denoise_survives_the_display_gain_gate() {
    let mut view = ViewState::new(0, 128, 192);
    let options = Options {
        model: Some("realcugan_4x".into()),
        denoise: true,
        force: false,
        ..Default::default()
    };
    let select = |v| crate::pipeline::recipe(v, (128, 192), &options).unwrap();
    assert_eq!(select(view).model, None);
    assert!(select(view).denoise);
    view.zoom = 1.5;
    assert_eq!(select(view), options);
}

#[test]
#[ignore = "requires installed Rossi Real-CUGAN and RealPLKSR"]
fn real_model_prefetch_hit_and_cancel_stale_denoise() {
    use crate::pipeline::{Inputs, Output, Pipeline, Status};
    use rossi_reader_engine::BookHandle;
    let book = Arc::new(BookHandle::open(BOOK).unwrap());
    let mut pipeline = Pipeline::new(Inputs::Local(book), false, || {});
    let plan = |page, force| {
        Plan::new(
            vec![ViewState::new(page, 128, 192)],
            Options {
                model: Some("realcugan_4x".into()),
                denoise: true,
                force,
                ..Default::default()
            },
            page,
            2,
            (1, 1),
            |i| i,
        )
    };
    let poll = |p: &Pipeline| {
        let start = Instant::now();
        loop {
            if let Some(update) = p.poll() {
                break update;
            }
            assert!(start.elapsed() < Duration::from_secs(90));
            std::thread::sleep(Duration::from_millis(5));
        }
    };
    let expect_frame = |p: &Pipeline, page, width| {
        let event = poll(p);
        assert_eq!(event.page, page);
        match event.status {
            Status::Ready(Output::Texture(p)) => assert_eq!(p.width, width),
            Status::Failed(e) => panic!("{e}"),
            _ => panic!("expected ready pixels for page {page}"),
        }
    };
    pipeline.submit(plan(0, true), vec![]);
    assert!(matches!(poll(&pipeline).status, Status::Processing));
    expect_frame(&pipeline, 0, 512);
    assert_eq!(
        pipeline
            .prefetched
            .recv_timeout(Duration::from_secs(90))
            .unwrap(),
        1
    );
    pipeline.submit(plan(1, true), vec![]);
    // A cache miss would first send Processing.
    expect_frame(&pipeline, 1, 512);
    pipeline.submit(plan(1, false), vec![]);
    assert!(matches!(poll(&pipeline).status, Status::Processing));
    let stale = pipeline.token().unwrap().upgrade().unwrap();
    pipeline.submit(plan(0, true), vec![]);
    assert!(stale.load(Ordering::Acquire));
    expect_frame(&pipeline, 0, 512);
    pipeline.submit(plan(1, false), vec![]);
    let event = poll(&pipeline);
    match event.status {
        Status::Processing => expect_frame(&pipeline, 1, 128),
        Status::Ready(Output::Texture(p)) => assert_eq!(p.width, 128),
        _ => panic!("expected independent denoise"),
    }
}

#[cfg(target_os = "macos")]
#[test]
#[ignore = "requires the two Rossi MacOS-iOS models in an isolated FREYA_HOME"]
fn coreml_prefetch_switch_and_cancel() {
    use crate::pipeline::{Inputs, Output, Pipeline, Status};
    use rossi_reader_engine::BookHandle;
    let book = Arc::new(BookHandle::open(BOOK).unwrap());
    let mut worker = Pipeline::new(Inputs::Local(book), false, || {});
    let plan = |page, model: &str| {
        Plan::new(
            vec![ViewState::new(page, 128, 192)],
            Options {
                model: Some(model.into()),
                denoise: false,
                force: true,
                ..Default::default()
            },
            page,
            2,
            (1, 1),
            |i| i,
        )
    };
    let poll = |p: &Pipeline, page| {
        let start = Instant::now();
        loop {
            if let Some(event) = p.poll() {
                assert_eq!(event.page, page);
                break event.status;
            }
            assert!(start.elapsed() < Duration::from_secs(60));
            std::thread::sleep(Duration::from_millis(2));
        }
    };
    let ready = |p: &Pipeline, page| match poll(p, page) {
        Status::Ready(Output::Texture(p)) => {
            assert_eq!((p.width, p.height), (256, 384));
            assert_eq!((p.source_width, p.source_height), (128, 192));
            assert!(p.rgba.chunks_exact(4).any(|px| px[0] > 50));
            p
        }
        Status::Failed(e) => panic!("{e}"),
        _ => panic!("expected ready pixels for page {page}"),
    };
    let start = Instant::now();
    worker.submit(plan(0, "coreml_waifu2x"), vec![]);
    assert!(matches!(poll(&worker, 0), Status::Processing));
    ready(&worker, 0);
    eprintln!("waifu2x first page {:?}", start.elapsed());
    assert_eq!(
        worker
            .prefetched
            .recv_timeout(Duration::from_secs(60))
            .unwrap(),
        1
    );
    let start = Instant::now();
    worker.submit(plan(1, "coreml_waifu2x"), vec![]);
    let cached = ready(&worker, 1); // cache hit skips Processing
    eprintln!("waifu2x prefetched page {:?}", start.elapsed());
    worker.submit(plan(1, "coreml_realcugan"), vec![]);
    assert!(matches!(poll(&worker, 1), Status::Processing));
    let other = ready(&worker, 1);
    assert_ne!(cached.rgba, other.rgba);
    worker.submit(plan(0, "coreml_waifu2x"), vec![]);
    assert!(matches!(poll(&worker, 0), Status::Processing));
    let old = worker.token().unwrap().upgrade().unwrap();
    worker.submit(plan(1, "coreml_realcugan"), vec![]);
    assert!(old.load(Ordering::Acquire));
    assert!(matches!(poll(&worker, 1), Status::Processing));
    ready(&worker, 1);
}

#[test]
fn coreml_gate_counts_reflected_padding_before_decode() {
    let view = ViewState::new(0, 512, 768);
    let mut options = Options {
        model: Some("coreml_waifu2x".into()),
        force: true,
        denoise: false,
        ..Default::default()
    };
    assert_eq!(
        crate::pipeline::recipe(view, (3000, 4000), &options),
        Err("exceeds_48mp_cap")
    );
    options.denoise = true;
    let fallback = crate::pipeline::recipe(view, (3000, 4000), &options).unwrap();
    assert!(fallback.denoise && fallback.model.is_none());
}

#[test]
fn conditional_threshold_skips_upscale_but_keeps_denoise() {
    let mut view = ViewState::new(0, 800, 1200);
    view.zoom = 2.0;
    let mut options = Options {
        model: Some("realcugan_4x".into()),
        denoise: false,
        force: false,
        threshold_max_width: Some(720),
        conditional_enabled: true,
    };
    assert_eq!(
        crate::pipeline::recipe(view, (800, 1200), &options),
        Err("exceeds_resolution_threshold")
    );
    options.denoise = true;
    let fallback = crate::pipeline::recipe(view, (800, 1200), &options).unwrap();
    assert!(fallback.denoise && fallback.model.is_none());
    options.force = true;
    assert_eq!(
        crate::pipeline::recipe(view, (800, 1200), &options)
            .unwrap()
            .model
            .as_deref(),
        Some("realcugan_4x")
    );
}
