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
