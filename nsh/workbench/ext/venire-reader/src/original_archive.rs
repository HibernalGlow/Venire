use super::*;

#[test]
#[ignore = "release comparison with Rossi's macOS presenter"]
fn flutter_rossi_sequence() {
    assert!(!cfg!(debug_assertions), "requires release");
    let path = std::env::var("READER_DATASET_A").unwrap();
    let adapter = pollster::block_on(
        nsh_gpu::wgpu::Instance::default().request_adapter(&Default::default()),
    ).unwrap();
    let (d, q) = pollster::block_on(adapter.request_device(&DeviceDescriptor {
        required_limits: Limits { max_texture_dimension_2d: 9504, ..Default::default() },
        ..Default::default()
    })).unwrap();
    let canvas = |width, height| Canvas {
        target: d.create_texture(&TextureDescriptor {
            label: None,
            size: Extent3d { width, height, depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: 1,
            dimension: TextureDimension::D2,
            format: FORMAT,
            usage: TextureUsages::COPY_SRC | TextureUsages::RENDER_ATTACHMENT,
            view_formats: &[],
        }),
        d: d.clone(),
        q: q.clone(),
    };
    let wide = canvas(9504, 6336);
    let tall = canvas(6336, 9504);
    let mut view = viewport::Viewport::default();
    view.set_prop("transitionMs", Some(&json!(0)));
    let mut results = vec![];
    for (op, page, c) in [("open",0,&wide), ("next",1,&tall), ("back",0,&wide)] {
        let start = Instant::now();
        match op {
            "open" => {
                let id = Reader::open(json!({"kind":"local","path":path}));
                assert_ne!(id, 0);
                view.set_prop("session", Some(&json!(id)));
            }
            "next" => Reader::next(),
            _ => Reader::prev(),
        }
        let mut draws = 0;
        loop {
            let events = c.frame(|f| view.render(f));
            draws += 1;
            assert!(start.elapsed() < Duration::from_secs(30), "timeout: {op}");
            assert!(!events.iter().any(|e| e.name.as_ref() == "error"));
            if events.iter().any(|e| e.name.as_ref() == "loadState"
                && e.data["state"] == "ready" && e.data["page"] == page
                && e.data["pageCount"] == 40) {
                break;
            }
            std::thread::sleep(Duration::from_millis(1));
        }
        let ms = start.elapsed().as_secs_f64() * 1000.;
        results.push(json!({"operation":op,"ms":ms,"draws":draws,
            "width":c.target.width(),"height":c.target.height()}));
    }
    Reader::close();
    println!("\nNSH_RESULT={}", json!(results));
}

// Run explicitly with the pinned local fixture. Only counters leave GPU memory.
#[test]
#[ignore = "requires dataset A and a GPU adapter"]
fn archive_native_pixels() {
    const W: usize = 1280;
    const H: usize = 800;
    let path = std::env::var("READER_DATASET_A").expect("set READER_DATASET_A");
    let canvas = Canvas::sized(W as u32, H as u32);
    let mut viewport = viewport::Viewport::default();
    let start = Instant::now();
    let id = Reader::open(json!({"kind":"local","path":path}));
    assert_ne!(id, 0);
    viewport.set_prop("session", Some(&json!(id)));
    for (page, (width, height)) in [(9504usize, 6336usize), (6336, 9504)]
        .into_iter()
        .enumerate()
    {
        let begin = if page == 0 { start } else { Instant::now() };
        if page > 0 {
            Reader::next();
        }
        let mut draws = 0;
        loop {
            let events = canvas.frame(|f| viewport.render(f));
            draws += 1;
            assert!(!events.iter().any(|e| e.name.as_ref() == "error"));
            assert!(
                begin.elapsed() < Duration::from_secs(30),
                "page {page} timed out"
            );
            if events.iter().any(|e| {
                e.name.as_ref() == "loadState"
                    && e.data["state"] == "ready"
                    && e.data["page"] == page
                    && e.data["pageCount"] == 40
            }) {
                break;
            }
            std::thread::sleep(Duration::from_millis(1));
        }
        let ready = begin.elapsed();
        let book = rossi_reader_engine::BookHandle::open(&path).unwrap();
        let base = book
            .render(ViewState::new(page, W as u32, H as u32))
            .unwrap()
            .base;
        assert_eq!((base.width as usize, base.height as usize), (width, height));
        let (right, bottom) = (width - W, height - H);
        let edge = canvas.d.limits().max_texture_dimension_2d as usize;
        let origins = [
            (right / 2, bottom / 2),
            (0, 0),
            (right, 0),
            (right, bottom),
            (0, bottom),
            ((edge - W / 2).min(right), (edge - H / 2).min(bottom)),
        ];
        for &(x, y) in &origins {
            // Canvas has a backing scale of two, animated offsets are in points.
            viewport.set_animated_number("panX", (right as f64 / 2. - x as f64) / 2.);
            viewport.set_animated_number("panY", (bottom as f64 / 2. - y as f64) / 2.);
            canvas.frame(|f| viewport.render(f));
            let pixels = canvas.pixels();
            assert_eq!(pixels.len(), W * H * 4);
            for (row, bytes) in pixels.chunks_exact(W * 4).enumerate() {
                let offset = ((y + row) * width + x) * 4;
                let expected = &base.rgba[offset..offset + W * 4];
                if let Some(i) = bytes.iter().zip(expected).position(|(a, b)| a != b) {
                    panic!(
                        "page {page} mismatch at ({}, {}) channel {}",
                        x + i / 4,
                        y + row,
                        i % 4
                    );
                }
            }
        }
        println!(
            "page={page} size={width}x{height} offscreen={ready:?} draws={draws} checked={}",
            origins.len() * W * H
        );
        viewport.set_animated_number("panX", 0.);
        viewport.set_animated_number("panY", 0.);
    }
    Reader::close();
}
