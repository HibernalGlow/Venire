// Offscreen wgpu textures only. No window, NSH host or desktop interaction.
use super::*;

fn page(path: &std::path::Path, color: [u8; 4]) {
    image::RgbaImage::from_pixel(64, 96, image::Rgba(color))
        .save(path)
        .unwrap();
}

fn open(pages: JsonValue) -> viewport::Viewport {
    let id = Reader::open(json!({"kind":"ptilo","artworkId":"turn","pages":pages}));
    assert_ne!(id, 0);
    let mut view = viewport::Viewport::default();
    view.set_prop("session", Some(&json!(id)));
    view.set_prop("transitionMs", Some(&json!(0)));
    view
}

fn until(canvas: &Canvas, view: &mut viewport::Viewport, state: &str, check: impl Fn(&[u8])) {
    let start = Instant::now();
    loop {
        let events = canvas.frame(|f| view.render(f));
        if events
            .iter()
            .any(|e| e.name.as_ref() == "loadState" && e.data["state"] == state)
        {
            return;
        }
        check(&canvas.pixels());
        assert!(start.elapsed() < Duration::from_secs(10), "missing {state}");
        std::thread::sleep(Duration::from_millis(2));
    }
}

#[test]
fn no_animation_keeps_both_pages_through_pressure_and_a_failed_half() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let dir = tempfile::tempdir().unwrap();
    let paths = (0..5)
        .map(|i| dir.path().join(format!("{i}.png")))
        .collect::<Vec<_>>();
    for (i, path) in paths.iter().take(4).enumerate() {
        page(path, [50 * (i as u8 + 1), 80, 120, 255]);
    }
    let c = Canvas::sized(64, 96);
    let mut view = open(JsonValue::Array(
        paths.iter().map(|p| json!({"src":p})).collect(),
    ));
    Reader::set_mode("double".into());
    until(&c, &mut view, "ready", |_| {});
    let cover = c.pixels();
    Reader::next();
    until(&c, &mut view, "ready", |pixels| assert_eq!(pixels, cover));
    let spread = c.pixels();
    assert_eq!(&spread[..4], &[100, 80, 120, 255]);
    assert_eq!(&spread[32 * 4..33 * 4], &[150, 80, 120, 255]);
    Reader::next();
    c.frame(|f| view.render(f));
    assert_eq!(c.pixels(), spread);
    Reader::memory_pressure();
    until(&c, &mut view, "error", |pixels| assert_eq!(pixels, spread));
    assert_eq!(c.pixels(), spread);
    Reader::close();
}

#[test]
fn a_preview_can_bridge_another_turn_before_the_original_is_ready() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let dir = tempfile::tempdir().unwrap();
    let preview = dir.path().join("preview.png");
    let next = dir.path().join("next.png");
    page(&preview, [20, 100, 240, 255]);
    page(&next, [230, 100, 20, 255]);
    let c = Canvas::sized(64, 96);
    let mut view = open(json!([
        {"src":dir.path().join("missing.png"), "thumbnailUrl":preview},
        {"src":next}
    ]));
    until(&c, &mut view, "error", |_| {});
    let first = c.pixels();
    assert_eq!(&first[..4], &[20, 100, 240, 255]);
    Reader::next();
    until(&c, &mut view, "ready", |pixels| assert_eq!(pixels, first));
    assert_eq!(&c.pixels()[..4], &[230, 100, 20, 255]);
    Reader::close();
}

#[test]
fn fade_composites_over_opaque_pixels_and_off_switches_in_one_frame() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let dir = tempfile::tempdir().unwrap();
    let a = dir.path().join("a.png");
    let b = dir.path().join("b.png");
    page(&a, [200, 0, 0, 255]);
    page(&b, [0, 200, 0, 255]);
    let c = Canvas::sized(64, 96);
    let mut view = open(json!([{"src":a}, {"src":b}]));
    until(&c, &mut view, "ready", |_| {});
    let first = c.pixels();
    Reader::next();
    until(&c, &mut view, "ready", |pixels| assert_eq!(pixels, first));
    let second = c.pixels();
    view.set_prop("transitionMs", Some(&json!(100)));
    Reader::prev();
    for ms in [0, 25, 50, 75, 100] {
        c.frame_at(Duration::from_millis(ms), |f| view.render(f));
        for p in c.pixels().chunks_exact(4) {
            assert_eq!(p[3], 255);
            assert!((i16::from(p[0]) - 2 * ms as i16).abs() <= 1);
            assert!((i16::from(p[1]) - (200 - 2 * ms as i16)).abs() <= 1);
        }
    }
    assert_eq!(c.pixels(), first);
    view.set_prop("transitionMs", Some(&json!(0)));
    Reader::next();
    c.frame_at(Duration::from_millis(101), |f| view.render(f));
    assert_eq!(c.pixels(), second);
    assert!(!view.animating());
    Reader::close();
}
