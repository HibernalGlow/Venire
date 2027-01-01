use super::*;
use crate::local_viewport;

fn request(id: u32, page: usize) -> local_viewport::Frame {
    let (send, recv) = std::sync::mpsc::channel();
    assert!(local_viewport::request_frame(
        id,
        page,
        1280,
        800,
        1.,
        move |result| {
            let _ = send.send(result);
        }
    ));
    recv.recv_timeout(Duration::from_secs(10)).unwrap().unwrap()
}

#[test]
fn online_reader_uri_and_prefetched_frame_follow_the_active_session() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    local_viewport::enable_frames();
    let dir = tempfile::tempdir().unwrap();
    let mut pages = vec![];
    for i in 0..3 {
        let path = dir.path().join(format!("hashed_{i}"));
        image::RgbaImage::from_pixel(28, 12, image::Rgba([i, 77, 199, 255]))
            .save_with_format(&path, image::ImageFormat::Png)
            .unwrap();
        pages.push(json!({"src":path}));
    }
    let rt = tokio::runtime::Builder::new_current_thread()
        .build()
        .unwrap();
    for descriptor in [
        json!({"kind":"ptilo","artworkId":"123","sourceId":"pixiv","pages":pages}),
        json!({"kind":"ptilo","artworkId":"124","sourceId":"danbooru","pages":pages}),
        json!({"kind":"breezeComic","pluginId":"test","comicId":"42","chapterId":"2","pages":pages}),
    ] {
        let id = Reader::open(descriptor);
        assert_eq!(
            rt.block_on(Reader::image_page_uri(id, 0)),
            format!("venire-page://{id}/0")
        );
        assert!(rt.block_on(Reader::image_page_uri(id, 1)).is_empty());
        let first = request(id, 0);
        assert_eq!(first.tiles[0].bgra[(0, 0)].0, [199, 77, 0, 255]);
        assert!(!first.prefetched);
        let start = Instant::now();
        while !local_viewport::is_warm(id, 1) {
            assert!(start.elapsed() < Duration::from_secs(8));
            std::thread::sleep(Duration::from_millis(5));
        }
        Reader::next();
        assert_eq!(
            rt.block_on(Reader::image_page_uri(id, 1)),
            format!("venire-page://{id}/1")
        );
        let second = request(id, 1);
        assert!(second.prefetched);
        assert_eq!(second.tiles[0].bgra[(0, 0)].0, [199, 77, 1, 255]);
        Reader::close();
        assert!(rt.block_on(Reader::image_page_uri(id, 1)).is_empty());
        assert!(!local_viewport::request_frame(
            id,
            1,
            1280,
            800,
            1.,
            |_| panic!("stale callback")
        ));
    }
}

#[test]
#[ignore = "requires READER_DATASET_A, CPU only"]
fn online_and_local_avif_thumbnail_cost() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let path = std::env::var("READER_DATASET_A").unwrap();
    let id = Reader::open(json!({"kind":"local","path":path}));
    local_viewport::enable_frames();
    assert!(local_viewport::prepare(id));
    let before = Reader::get_view_model();
    let _restore = preview::test_frames();
    let mut timings = vec![];
    for page in 0..40 {
        let t = Instant::now();
        let uri = preview::thumbnail(id, page).unwrap();
        let image = preview::frame(&uri).unwrap();
        assert_eq!(image.width().max(image.height()), 320);
        timings.push(t.elapsed().as_micros());
    }
    let t = Instant::now();
    for page in 0..40 {
        assert!(preview::frame(&preview::thumbnail(id, page).unwrap()).is_some());
    }
    let hit = t.elapsed();
    timings.sort();
    eprintln!(
        "40 AVIF thumbnails p50_us={} p95_us={} all_40_cached_us={}",
        timings[19],
        timings[37],
        hit.as_micros()
    );
    assert_eq!(before, Reader::get_view_model());
    Reader::close();
}

/// Run in a fresh process with disposable HOME, FREYA_HOME and TMPDIR.
#[test]
#[ignore = "requires isolated cache root, Ptilo and Breeze dylibs"]
fn online_real_provider_caches_and_external_http() {
    use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
    use std::{
        io::{Read, Write},
        net::TcpListener,
    };
    use xxhash_rust::xxh3::xxh3_128;
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let root = std::path::PathBuf::from(std::env::var("READER_SANDBOX").unwrap());
    assert!(std::env::temp_dir().starts_with(&root));
    assert!(std::path::PathBuf::from(std::env::var("FREYA_HOME").unwrap()).starts_with(&root));
    for key in ["PTILO_NATIVE_LIB", "VENIRE_BREEZE_FFI_LIB"] {
        assert!(std::path::Path::new(&std::env::var(key).unwrap()).is_file());
    }
    let raw = venire_breeze_native::BreezeFacade::init_storage(
        json!({"baseDir":root.join("rossi")}).to_string(),
    );
    assert_eq!(serde_json::from_str::<JsonValue>(&raw).unwrap()["ok"], true);
    let mut pixiv = vec![];
    let mut breeze = vec![];
    let mut http = vec![];
    let mut bodies = vec![];
    let server = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = server.local_addr().unwrap();
    for page in 0..2 {
        let url = format!("https://i.pximg.net/img-original/test/987654321_p{page}.png");
        let hash = url.bytes().fold(0xcbf2_9ce4_8422_2325u64, |v, b| {
            (v ^ u64::from(b)).wrapping_mul(0x0100_0000_01b3)
        });
        let path = std::env::temp_dir()
            .join("ptilo_vendor_image_cache")
            .join(format!("{hash:016x}.png"));
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        image::RgbaImage::from_pixel(32, 16, image::Rgba([page, 44, 55, 255]))
            .save(&path)
            .unwrap();
        bodies.push(std::fs::read(&path).unwrap());
        pixiv.push(json!({"src":url}));
        let name = format!("{page}.png");
        let mut target = root.join("rossi/cache");
        for part in ["demo", "book", "chapter", &name] {
            target.push(format!("f_{}", xxh3_128(part.as_bytes())));
        }
        std::fs::create_dir_all(target.parent().unwrap()).unwrap();
        std::fs::copy(&path, target).unwrap();
        let payload = json!({"p":"demo","c":"book","e":"chapter","k":name,"t":"comic"});
        breeze.push(json!({"src":format!("venire-breeze://pic?d={}",URL_SAFE_NO_PAD.encode(payload.to_string()))}));
        http.push(json!({"src":format!("http://{addr}/{page}.png"),"headers":{"Referer":"https://reader.invalid/"}}));
    }
    let (seen, hits) = std::sync::mpsc::channel();
    let serve = std::thread::spawn(move || {
        for (page, body) in bodies.into_iter().enumerate() {
            let (mut socket, _) = server.accept().unwrap();
            socket
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            let mut raw = Vec::new();
            let mut buf = [0; 2048];
            while !raw.ends_with(b"\r\n\r\n") && raw.len() < 16384 {
                let n = socket.read(&mut buf).unwrap();
                if n == 0 {
                    break;
                }
                raw.extend_from_slice(&buf[..n]);
            }
            let message = String::from_utf8_lossy(&raw).to_ascii_lowercase();
            assert!(message.starts_with(&format!("get /{page}.png ")));
            assert!(message.contains("referer: https://reader.invalid/"));
            write!(socket,"HTTP/1.1 200 OK\r\nContent-Type: image/png\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",body.len()).unwrap();
            socket.write_all(&body).unwrap();
            seen.send(page).unwrap();
        }
    });
    let rt = tokio::runtime::Builder::new_current_thread()
        .build()
        .unwrap();
    local_viewport::enable_frames();
    for descriptor in [
        json!({"kind":"ptilo","artworkId":"987654321","sourceId":"pixiv","pages":pixiv}),
        json!({"kind":"breezeComic","pluginId":"demo","comicId":"book","chapterId":"chapter","pages":breeze}),
        json!({"kind":"ptilo","artworkId":"1","sourceId":"danbooru","pages":http}),
    ] {
        let external = descriptor["sourceId"] == "danbooru";
        let id = Reader::open(descriptor);
        assert_eq!(
            rt.block_on(Reader::image_page_uri(id, 0)),
            format!("venire-page://{id}/0")
        );
        assert_eq!(request(id, 0).tiles[0].bgra[(0, 0)].0, [55, 44, 0, 255]);
        let t = Instant::now();
        while !local_viewport::is_warm(id, 1) {
            assert!(
                t.elapsed() < Duration::from_secs(10),
                "prefetch timeout for session {id}"
            );
            std::thread::sleep(Duration::from_millis(5));
        }
        if external {
            assert_eq!(hits.try_iter().collect::<Vec<_>>(), vec![0, 1]);
        }
        Reader::next();
        assert_eq!(
            rt.block_on(Reader::image_page_uri(id, 1)),
            format!("venire-page://{id}/1")
        );
        let frame = request(id, 1);
        assert!(frame.prefetched);
        assert_eq!(frame.tiles[0].bgra[(0, 0)].0, [55, 44, 1, 255]);
        Reader::close();
    }
    serve.join().unwrap();
}

#[test]
fn fit_same_page_reprojects_local_and_online_without_navigation() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    local_viewport::enable_frames();
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("page.png");
    image::RgbaImage::new(1600, 2400).save(&path).unwrap();
    for descriptor in [
        json!({"kind":"local","path":dir.path()}),
        json!({"kind":"ptilo","artworkId":"123","sourceId":"pixiv","pages":[{"src":path}]}),
        json!({"kind":"breezeComic","pluginId":"demo","comicId":"42","chapterId":"2","pages":[{"src":path}]}),
    ] {
        let id = Reader::open(descriptor.clone());
        if descriptor["kind"] == "local" {
            assert!(local_viewport::prepare(id));
        }
        let check = |fit: &str, size: (u32, u32)| {
            Reader::set_fit(fit.to_owned());
            let frame = request(id, 0);
            assert_eq!(frame.source_size, (1600, 2400));
            // Rosier ceils its f32 projection, which can add one backing
            // texel at an integer boundary. Placement uses the source ratio.
            let (w, h) = frame.size;
            assert!(
                (size.0..=size.0 + 1).contains(&w) && (size.1..=size.1 + 1).contains(&h),
                "mode {fit} expected {size:?}, got {w} x {h}"
            );
        };
        check("original", (1600, 2400));
        check("fit_width", (1280, 1920));
        check("contain", (534, 800));
        check("fit_height", (534, 800));
        Reader::rotate(90);
        check("fit_width", (854, 1280));
        check("fit_height", (800, 1200));
        check("contain", (800, 1200));
        Reader::close();
    }
}

// Run the test binary under /usr/bin/time -l. Includes original tiles, page
// turns, Core ML and PNG projection, without creating a window or GPU device.
#[cfg(target_os = "macos")]
#[test]
#[ignore = "requires isolated Rossi waifu2x weights and large memory benchmark fixtures"]
fn coreml_large_page_turn_memory() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    local_viewport::enable_frames();
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("0.png");
    image::RgbaImage::from_fn(2560, 3581, |x, y| {
        image::Rgba([(x / 9) as u8, (y / 7) as u8, (x ^ y) as u8, 255])
    })
    .save(&file)
    .unwrap();
    for page in 1..3 {
        std::fs::copy(&file, dir.path().join(format!("{page}.png"))).unwrap();
    }
    let id = Reader::open(json!({"kind":"local","path":dir.path()}));
    assert!(local_viewport::prepare(id));
    Reader::set_mode("paged".into());
    Reader::set_fit("original".into());
    Reader::set_upscale_model("coreml_waifu2x".into());
    Reader::set_denoise(false);
    Reader::set_force_upscale(true);
    let mut paths = vec![];
    let mut shown = None;
    for page in 0..3 {
        if page != 0 {
            Reader::next();
        }
        let frame = request(id, page);
        assert_eq!(frame.size, (2560, 3581));
        drop(shown.replace(frame));
        let start = Instant::now();
        let uri = loop {
            let view: serde_json::Value =
                serde_json::from_str(&Reader::image_enhancement(id, 1280, 800)).unwrap();
            if let Some(uri) = view["tracks"][0]["src"].as_str() {
                assert_eq!(view["tracks"][0]["index"], page);
                break uri.to_owned();
            }
            assert!(
                start.elapsed() < Duration::from_secs(90) && view["pending"] == true,
                "{view}"
            );
            std::thread::sleep(Duration::from_millis(10));
        };
        let path = url::Url::parse(&uri).unwrap().to_file_path().unwrap();
        assert_eq!(image::image_dimensions(&path).unwrap(), (5120, 7162));
        Reader::image_presented(id, page as u32, uri, true);
        eprintln!("page {page} projected in {:?}", start.elapsed());
        paths.push(path);
        if page == 1 {
            Reader::memory_pressure();
            assert!(paths.iter().all(|p| !p.exists()));
        }
    }
    Reader::close();
    assert!(paths.iter().all(|p| !p.exists()));
}

// CPU only. Keep the displayed spread alive while preparing the next, as
// the host does. Run one fit per process to measure peak memory separately.
#[test]
#[ignore = "requires READER_DATASET_A with at least three static pages"]
fn plain_reader_page_turn_memory() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    local_viewport::enable_frames();
    let path = std::env::var("READER_DATASET_A").unwrap();
    let fit = std::env::var("READER_FIT").unwrap_or_else(|_| "contain".into());
    let id = Reader::open(json!({"kind":"local","path":path}));
    Reader::set_mode("paged".into());
    Reader::set_fit(fit.clone());
    assert!(local_viewport::prepare(id));
    Reader::set_upscale(false);
    Reader::set_force_upscale(false);
    Reader::set_denoise(false);
    let mut shown = None;
    let pages = std::env::var("READER_BENCH_PAGES")
        .ok()
        .map(|s| s.parse().unwrap())
        .unwrap_or(3);
    let dwell = std::env::var("READER_DWELL_MS")
        .ok()
        .map(|s| s.parse().unwrap())
        .unwrap_or(1500);
    // Hashing a 60 MP frame may give the decoder an artificial head start.
    let checksum = std::env::var_os("READER_SKIP_HASH").is_none();
    for page in 0..pages {
        if page > 0 {
            std::thread::sleep(Duration::from_millis(dwell));
            let stats = local_viewport::frame_stats(id).unwrap();
            eprintln!(
                "before turn: staged={:?} bytes={} planes={}",
                stats.prefetched_page, stats.encoded_bytes, stats.plane_bytes
            );
            Reader::next();
        }
        let start = Instant::now();
        let (tx, rx) = std::sync::mpsc::channel();
        assert!(local_viewport::request_frame(
            id,
            page,
            2560,
            1600,
            1.,
            move |f| {
                tx.send(f).unwrap();
            }
        ));
        let frame = rx.recv_timeout(Duration::from_secs(90)).unwrap().unwrap();
        let elapsed = start.elapsed();
        let stats = local_viewport::frame_stats(id).unwrap();
        assert_eq!((stats.full_bytes, stats.scaled_bytes), (0, 0));
        eprintln!(
            "engine hits={} staged={}",
            stats.prefetch_hits, stats.encoded_bytes
        );
        if fit == "original" {
            assert_eq!(frame.size, frame.source_size);
        }
        let bytes: usize = frame.tiles.iter().map(|t| t.bgra.len()).sum();
        assert_eq!(bytes, frame.size.0 as usize * frame.size.1 as usize * 4);
        let digest = if checksum {
            let mut hash = xxhash_rust::xxh3::Xxh3::new();
            for tile in &frame.tiles {
                hash.update(tile.bgra.as_raw());
            }
            format!("{:x}", hash.digest())
        } else {
            "skipped".to_string()
        };
        eprintln!(
            "page={page} fit={fit} size={:?} ahead={} time={elapsed:?} hash={digest}",
            frame.size, frame.prefetched,
        );
        drop(shown.replace(frame));
    }
    Reader::close();
}

#[test]
fn local_plain_reader_reuses_forward_and_backward_neighbors() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    local_viewport::enable_frames();
    let dir = tempfile::tempdir().unwrap();
    for i in 0..3 {
        image::RgbaImage::from_pixel(32, 24, image::Rgba([i, 77, 199, 255]))
            .save(dir.path().join(format!("{i}.png")))
            .unwrap();
    }
    let id = Reader::open(json!({"kind":"local","path":dir.path()}));
    assert!(local_viewport::prepare(id));
    Reader::set_mode("paged".into());
    Reader::set_fit("original".into());
    Reader::set_upscale(false);
    Reader::set_force_upscale(false);
    Reader::set_denoise(false);
    assert!(!request(id, 0).prefetched);
    let wait = |page| {
        let start = Instant::now();
        while !local_viewport::is_warm(id, page) {
            assert!(start.elapsed() < Duration::from_secs(5));
            std::thread::sleep(Duration::from_millis(5));
        }
    };
    for page in [1, 2] {
        wait(page);
        Reader::next();
        let frame = request(id, page);
        assert!(frame.prefetched);
        assert_eq!(frame.tiles[0].bgra[(0, 0)].0, [199, 77, page as u8, 255]);
    }
    Reader::prev();
    assert!(!request(id, 1).prefetched);
    wait(0);
    Reader::prev();
    let back = request(id, 0);
    assert!(back.prefetched);
    assert_eq!(back.tiles[0].bgra[(0, 0)].0, [199, 77, 0, 255]);
    let stats = local_viewport::frame_stats(id).unwrap();
    assert_eq!((stats.full_bytes, stats.scaled_bytes), (0, 0));
    Reader::close();
    assert!(local_viewport::frame_stats(id).is_none());
}

#[test]
fn local_large_window_prefetch_keeps_only_encoded_bytes_until_requested() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    local_viewport::enable_frames();
    let dir = tempfile::tempdir().unwrap();
    for i in 0..2 {
        image::RgbaImage::from_pixel(32, 24, image::Rgba([i, 77, 199, 255]))
            .save(dir.path().join(format!("{i}.png")))
            .unwrap();
    }
    let id = Reader::open(json!({"kind":"local","path":dir.path()}));
    assert!(local_viewport::prepare(id));
    Reader::set_mode("paged".into());
    Reader::set_fit("contain".into());
    let (tx, rx) = std::sync::mpsc::channel();
    assert!(local_viewport::request_frame(
        id,
        0,
        6000,
        4000,
        1.,
        move |f| tx.send(f).unwrap()
    ));
    rx.recv_timeout(Duration::from_secs(5)).unwrap().unwrap();
    let start = Instant::now();
    loop {
        let stats = local_viewport::frame_stats(id).unwrap();
        if stats.prefetched_page == Some(1) {
            assert!((1..=12 << 20).contains(&stats.encoded_bytes));
            assert_eq!((stats.full_bytes, stats.scaled_bytes), (0, 0));
            break;
        }
        assert!(start.elapsed() < Duration::from_secs(5));
        std::thread::sleep(Duration::from_millis(5));
    }
    Reader::next();
    let frame = request(id, 1);
    assert!(!frame.prefetched);
    assert_eq!(frame.tiles[0].bgra[(0, 0)].0, [199, 77, 1, 255]);
    let stats = local_viewport::frame_stats(id).unwrap();
    assert_eq!((stats.prefetch_hits, stats.encoded_bytes), (1, 0));
    Reader::close();
}

#[test]
fn fitted_preview_only_populates_an_active_strip_and_releases_on_trim() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let _restore = preview::test_frames();
    let id = Reader::open(json!({"kind":"local","path":BOOK}));
    assert!(local_viewport::prepare(id));
    let pixels = PagePixels {
        width: 640,
        height: 320,
        source_width: 1280,
        source_height: 640,
        rgba: [10, 20, 30, 255].repeat(640 * 320),
    };
    let key = format!("venire-thumb://{id}/1");
    preview::remember_fitted(id, 1, &pixels);
    assert!(preview::frame(&key).is_none());
    preview::thumbnail(id, 0).unwrap();
    preview::remember_fitted(id, 1, &pixels);
    let thumb = preview::frame(&key).unwrap();
    assert_eq!(thumb.dimensions(), (320, 160));
    assert_eq!(thumb[(0, 0)].0, [30, 20, 10, 255]);
    preview::trim();
    assert!(preview::frame(&key).is_none());
    Reader::close();
}

#[path = "open_tests.rs"]
mod opening;
