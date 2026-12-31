use super::*;
use std::{
    sync::{
        Barrier,
        atomic::{AtomicUsize, Ordering},
        mpsc,
    },
    time::Duration,
};

#[test]
fn online_requests_share_io_retry_failures_and_refresh_evicted_files() {
    let files = Files::new(Arc::new(vec![]), "pixiv".into());
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("original");
    let count = AtomicUsize::new(0);
    assert!(
        files
            .lookup((2, false), || Asset::new(path.clone()))
            .is_err()
    );
    let load = || {
        count.fetch_add(1, Ordering::SeqCst);
        std::fs::write(&path, b"cached")?;
        Asset::new(path.clone())
    };
    let barrier = Barrier::new(6);
    std::thread::scope(|scope| {
        for _ in 0..6 {
            scope.spawn(|| {
                barrier.wait();
                files.lookup((2, false), load).unwrap();
            });
        }
    });
    assert_eq!(count.load(Ordering::SeqCst), 1);
    std::fs::remove_file(&path).unwrap();
    files.lookup((2, false), load).unwrap();
    assert_eq!(count.load(Ordering::SeqCst), 2);
    for p in 0..48 {
        files
            .lookup((p, true), || Asset::new(path.clone()))
            .unwrap();
    }
    assert_eq!(files.entries.lock().unwrap().len(), 24);
    files.trim();
    assert!(files.entries.lock().unwrap().is_empty());
}

#[test]
fn online_jump_replaces_waiting_downloads() {
    let files = Files::new(Arc::new(vec![]), "pixiv".into());
    let (start, started) = mpsc::channel();
    let (release, wait) = mpsc::channel();
    let (tx, rx) = mpsc::channel();
    files.schedule(move || {
        start.send(()).unwrap();
        wait.recv().unwrap();
    });
    started.recv_timeout(Duration::from_secs(5)).unwrap();
    for page in [2, 3, 19] {
        let sender = tx.clone();
        files.schedule(move || sender.send(page).unwrap());
    }
    release.send(()).unwrap();
    drop(tx);
    assert_eq!(rx.recv_timeout(Duration::from_secs(5)).unwrap(), 19);
    assert!(rx.recv_timeout(Duration::from_secs(5)).is_err());
}

#[test]
fn online_cached_webp_without_extension_reaches_book_handle() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("f_123");
    let pixels = image::RgbaImage::from_pixel(13, 9, image::Rgba([33, 44, 55, 255]));
    pixels
        .save_with_format(&path, image::ImageFormat::WebP)
        .unwrap();
    let asset = Asset::new(path.clone()).unwrap();
    assert!(asset.still);
    let opened = asset.open().unwrap();
    let result = opened
        .book
        .render(rossi_reader_engine::ViewState::new(0, 13, 9))
        .unwrap();
    assert_eq!(&result.base.rgba, pixels.as_raw());
    drop(opened);
    assert!(path.exists());
    std::fs::write(&path, b"GIF89a").unwrap();
    assert!(!Asset::new(path).unwrap().still);
}
