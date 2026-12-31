// No window, GPU or network. Exercise both the image projection and GPU worker inputs.
use super::*;
use crate::preview::{self, ReaderPreview};

fn wait_for_book(id: u32) {
    #[cfg(feature = "image-viewport")]
    if SESSION.lock().unwrap().is_none() {
        return;
    }
    let active = SESSION.lock().unwrap().clone().unwrap();
    let reply = active
        .replies
        .lock()
        .unwrap()
        .recv_timeout(Duration::from_secs(5))
        .unwrap();
    let session::Reply::Opened { page, count } = reply else {
        panic!("open failed")
    };
    core_lock()
        .lock()
        .unwrap()
        .on_viewport_page(id, page, page, count);
}

fn preview_image(uri: &str) -> image::RgbaImage {
    let context = nsh_core::image::loader::Context::default();
    let location = context.resolve(uri).unwrap();
    let data = nsh_core::image::loader::read_now(&location, &context).unwrap();
    image::load_from_memory(data.bytes()).unwrap().to_rgba8()
}

#[test]
fn reader_preview_real_cbz_does_not_move_reader() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let id = Reader::open(json!({"kind":"local","path":BOOK}));
    #[cfg(feature = "image-viewport")]
    assert!(local_viewport::prepare(id));
    wait_for_book(id);
    let before = Reader::get_view_model();
    let a = preview::thumbnail(id, 0).unwrap();
    let b = preview::thumbnail(id, 1).unwrap();
    assert_ne!(preview_image(&a), preview_image(&b));
    assert_eq!(preview::thumbnail(id, 0).unwrap(), a);
    assert!(preview::thumbnail(id, 2).is_err());
    assert_eq!(Reader::get_view_model(), before);
    Reader::close();
    assert!(preview::thumbnail(id, 0).is_err());
}

#[test]
fn reader_preview_55_pages_recover_from_absent_and_corrupt_thumbnails() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let dir = tempfile::tempdir().unwrap();
    let original = dir.path().join("original image.png");
    let small = dir.path().join("small.png");
    let bad = dir.path().join("bad.png");
    image::RgbaImage::from_pixel(360, 720, image::Rgba([245, 150, 30, 255]))
        .save(&original)
        .unwrap();
    image::RgbaImage::from_pixel(24, 32, image::Rgba([10, 50, 250, 255]))
        .save(&small)
        .unwrap();
    std::fs::write(&bad, b"broken").unwrap();
    let mut pages = vec![json!({"src":small}); 55];
    pages[0] = json!({"src": original});
    pages[1] = json!({"src": original,"thumbnailUrl":bad});
    pages[2] = json!({"src": original,"thumbnailUrl":small});
    pages[3] = json!({"src": small, "originalName":"chapter/目录.png?redacted"});
    let id = Reader::open(
        json!({"kind":"breezeComic","pluginId":"demo","comicId":"1","chapterId":"1","pages":pages}),
    );
    wait_for_book(id);
    assert_eq!(ReaderPreview::page_name(id, 1), "original image.png");
    let started = Instant::now();
    let mut first = String::new();
    for i in 0..55 {
        let uri = preview::thumbnail(id, i).unwrap();
        if i == 2 {
            assert_eq!(
                url::Url::parse(&uri).unwrap().to_file_path().unwrap(),
                small
            );
        }
        if i == 0 {
            first = uri.clone();
        }
        let image = preview_image(&uri);
        if i < 2 {
            assert_eq!(image.dimensions(), (160, 320));
            assert_eq!(image[(1, 1)][0], 245);
        } else {
            assert_eq!(image.dimensions(), (24, 32));
            assert_eq!(image[(1, 1)][2], 250);
        }
    }
    eprintln!(
        "55 preview materializations plus PNG reads: {:?}",
        started.elapsed()
    );
    core_lock()
        .lock()
        .unwrap()
        .on_viewport_order(id, (0..55).rev().collect());
    assert_eq!(ReaderPreview::page_name(id, 3), "目录.png");
    assert_eq!(preview::search(id, 5, "目录".into()), Some(1));
    assert_eq!(ReaderPreview::match_position(id, 5, 0), 51);
    assert_eq!(preview::search(id, 7, "original".into()), Some(3));
    assert_eq!(ReaderPreview::match_position(id, 7, 0), 52);
    assert_eq!(ReaderPreview::match_position(id, 6, 0), -1);
    assert_eq!(preview::search(id, 6, "small".into()), None);
    let next = Reader::open(json!({"kind":"ptilo","artworkId":"2","pages":[{"src":small}]}));
    wait_for_book(next);
    assert!(small.exists());
    assert!(preview::thumbnail(id, 0).is_err());
    assert_ne!(preview::thumbnail(next, 0).unwrap(), first);
    assert_eq!(ReaderPreview::match_position(next, 7, 0), -1);
    Reader::close();
}

#[test]
fn reader_preview_webp_on_native_worker() {
    use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
    use xxhash_rust::xxh3::xxh3_128;
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().join("Rossi 预览");
    let mut path = root.join("cache");
    for part in ["demo", "book", "chapter", "1.webp"] {
        path.push(format!("f_{}", xxh3_128(part.as_bytes())));
    }
    std::fs::create_dir_all(path.parent().unwrap()).unwrap();
    let image =
        image::RgbaImage::from_fn(213, 319, |x, y| image::Rgba([x as u8, y as u8, 175, 255]));
    image
        .save_with_format(&path, image::ImageFormat::WebP)
        .unwrap();

    // With a built Breeze library, exercise the actual plugin scheme and
    // hashed on-disk cache without installing a plugin or accessing a network.
    let src = if std::env::var_os("VENIRE_BREEZE_FFI_LIB").is_some() {
        let raw =
            venire_breeze_native::BreezeFacade::init_storage(json!({"baseDir":root}).to_string());
        let result: serde_json::Value = serde_json::from_str(&raw).unwrap();
        assert_eq!(result["ok"], true);
        let pic = json!({"p":"demo","c":"book","e":"chapter","k":"1.webp","t":"comic"});
        let url = format!(
            "venire-breeze://pic?d={}",
            URL_SAFE_NO_PAD.encode(pic.to_string())
        );
        assert_eq!(
            venire_breeze_native::resolve_picture_sync(&url).unwrap(),
            path
        );
        url
    } else {
        path.to_string_lossy().into_owned()
    };
    // Detail fast path: the same extensionless URI must be loadable by NSH.
    assert_eq!(preview_image(&format!("file://{}", path.display())), image);
    let id = Reader::open(
        json!({"kind":"breezeComic","pluginId":"demo","comicId":"book",
        "chapterId":"chapter","pages":[{"src":src},{"src":src,"thumbnailUrl":path}]}),
    );
    wait_for_book(id);
    let rt = tokio::runtime::Builder::new_current_thread()
        .build()
        .unwrap();
    for i in 0..2 {
        let uri = rt.block_on(ReaderPreview::thumbnail_uri(id, i));
        assert!(uri.starts_with("file:///"));
        assert_eq!(preview_image(&uri), image);
    }
    // Switch to the same transport enabled by the GPUI registration. The
    // plugin file is still extensionless and must survive session disposal.
    preview::trim();
    let _restore = preview::test_frames();
    let uri = rt.block_on(ReaderPreview::thumbnail_uri(id, 0));
    let pixels = preview::frame(&uri).unwrap();
    assert_eq!(pixels.dimensions(), (213, 319));
    assert_eq!(pixels[(7, 21)].0, [175, 21, 7, 255]);
    Reader::close();
    assert!(path.is_file());
}

#[test]
fn reader_preview_native_lru_keeps_visible_pages_across_overview_scroll() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let _restore = preview::test_frames();
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("page.webp");
    image::RgbaImage::from_pixel(120, 160, image::Rgba([23, 72, 222, 255]))
        .save(&file)
        .unwrap();
    let pages = vec![json!({"src":file}); 61];
    let id = Reader::open(json!({"kind":"ptilo","artworkId":"1","pages":pages}));
    wait_for_book(id);
    let start = Instant::now();
    let first = preview::thumbnail(id, 0).unwrap();
    let second = preview::thumbnail(id, 1).unwrap();
    for page in 2..60 {
        let uri = preview::thumbnail(id, page).unwrap();
        assert_eq!(preview::frame(&uri).unwrap()[(1, 1)].0, [222, 72, 23, 255]);
    }
    assert_eq!(preview::thumbnail(id, 0).unwrap(), first);
    preview::thumbnail(id, 60).unwrap();
    assert!(preview::frame(&first).is_some());
    assert!(preview::frame(&second).is_none());
    assert_eq!(preview::thumbnail(id, 1).unwrap(), second);
    assert!(preview::frame(&second).is_some());
    eprintln!(
        "61 native WebP previews + one reload: {:?}",
        start.elapsed()
    );
    Reader::close();
}

#[test]
fn reader_preview_memory_frame_is_bgra_bounded_and_session_scoped() {
    let _guard = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("original.png");
    image::RgbaImage::from_pixel(720, 360, image::Rgba([29, 90, 180, 255]))
        .save(&file)
        .unwrap();
    let id = Reader::open(json!({"kind":"ptilo","artworkId":"1","pages":[{"src":file}]}));
    wait_for_book(id);
    let _restore = preview::test_frames();
    let uri = preview::thumbnail(id, 0).unwrap();
    assert_eq!(uri, format!("venire-thumb://{id}/0"));
    let frame = preview::frame(&uri).unwrap();
    assert_eq!(frame.dimensions(), (320, 160));
    assert_eq!(frame[(0, 0)].0, [180, 90, 29, 255]);
    assert!(Arc::ptr_eq(&frame, &preview::frame(&uri).unwrap()));
    assert!(preview::frame("file:///tmp/0").is_none());
    preview::trim();
    assert!(preview::frame(&uri).is_none());
    assert_eq!(preview::thumbnail(id, 0).unwrap(), uri);
    Reader::close();
    assert!(preview::frame(&uri).is_none());
}
