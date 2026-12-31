//! Pure CPU benchmark. No NSH runtime, window or graphics device.
//! Use the same image features and optimisation profile as the GPUI host.
#[cfg(not(feature = "with-reader"))]
fn main() {}
#[cfg(feature = "with-reader")]
fn main() {
    use app_venire_reader::{Reader, local_viewport as local};
    use std::time::Instant;
    let path = std::env::var("READER_DATASET_A").unwrap();
    // Absent = old generic Image CPU path, 0 = cold bursts, N = reading dwell in ms.
    let dwell = std::env::var("READER_DWELL_MS")
        .ok()
        .map(|s| s.parse::<u64>().unwrap());
    if dwell.is_some() {
        local::enable_frames();
    }
    let start = Instant::now();
    let id = Reader::open(serde_json::json!({"kind":"local","path":path}));
    assert!(local::prepare(id));
    let fit = std::env::var("READER_FIT").unwrap_or_else(|_| "contain".into());
    Reader::set_fit(fit.clone());
    println!("fit={fit}");
    println!("index_us={}", start.elapsed().as_micros());
    let end = std::env::var("READER_PAGES").map_or(11, |s| s.parse::<usize>().unwrap());
    assert!(end > 0);
    if std::env::var_os("READER_THUMBS").is_some() {
        use app_venire_reader::preview;
        preview::enable_frames();
        let mut times = Vec::new();
        for page in 0..end {
            let t = Instant::now();
            let uri = preview::thumbnail(id, page).unwrap();
            let pixels = preview::frame(&uri).unwrap();
            assert!(pixels.width().max(pixels.height()) <= 320);
            times.push(t.elapsed().as_micros());
        }
        let t = Instant::now();
        for page in 0..end {
            assert!(preview::frame(&preview::thumbnail(id, page).unwrap()).is_some());
        }
        let cached = t.elapsed();
        times.sort();
        println!(
            "thumbnails={end} median_us={} p95_us={} all_cached_us={}",
            times[(end - 1) / 2],
            times[(end * 95).div_ceil(100) - 1],
            cached.as_micros()
        );
        Reader::close();
        return;
    }
    // Stress the strip alongside the viewport. Each worker owns one mounted cell.
    let mut strip = vec![];
    if std::env::var_os("READER_STRIP").is_some() {
        use app_venire_reader::preview;
        preview::enable_frames();
        for lane in 0..3 {
            strip.push(std::thread::spawn(move || {
                for page in (lane..end).step_by(3) {
                    let uri = preview::thumbnail(id, page).unwrap();
                    assert!(preview::frame(&uri).is_some());
                }
            }));
        }
    }
    let mut prev = 0;
    for page in (0..end).chain(
        (end.saturating_sub(4)..end - 1)
            .rev()
            .filter(|_| dwell.is_some()),
    ) {
        if page != 0
            && let Some(ms) = dwell
        {
            std::thread::sleep(std::time::Duration::from_millis(ms));
        }
        let t = Instant::now();
        match page.cmp(&prev) {
            std::cmp::Ordering::Greater => Reader::next(),
            std::cmp::Ordering::Less => Reader::prev(),
            _ => {}
        }
        prev = page;
        let model: serde_json::Value = serde_json::from_str(&Reader::get_view_model()).unwrap();
        assert_eq!(model["data"]["sourcePage"], page);
        let uri = local::uri(id, page);
        if dwell.is_some() {
            assert_eq!(uri, format!("venire-page://{id}/{page}"));
            let (send, recv) = std::sync::mpsc::channel();
            assert!(local::request_frame(id, page, 2560, 1600, 1., move |f| {
                send.send(f).unwrap();
            }));
            let frame = recv
                .recv_timeout(std::time::Duration::from_secs(15))
                .unwrap()
                .unwrap();
            let size = frame.size;
            let tiles: Vec<_> = frame
                .tiles
                .into_iter()
                .map(|tile| {
                    nsh_platform_gpui::gpui::RenderImage::new(vec![image::Frame::new(tile.bgra)])
                })
                .collect();
            assert_eq!(
                tiles
                    .iter()
                    .map(|img| img.as_bytes(0).unwrap().len())
                    .sum::<usize>(),
                size.0 as usize * size.1 as usize * 4
            );
            let elapsed = t.elapsed();
            println!(
                "page={page} size={:?} ahead={} decode_us={} total_us={}",
                size,
                frame.prefetched,
                frame.decode_us,
                elapsed.as_micros()
            );
            continue;
        }
        let bytes = std::fs::read(uri.strip_prefix("file://").unwrap()).unwrap();
        let read = t.elapsed();
        // Corresponds to nsh-platform-gpui::image::decode_still for static AVIF.
        use image::ImageDecoder;
        let mut decoder = image::ImageReader::new(std::io::Cursor::new(bytes))
            .with_guessed_format()
            .unwrap()
            .into_decoder()
            .unwrap();
        let orientation = decoder.orientation().ok();
        let mut im = image::DynamicImage::from_decoder(decoder).unwrap();
        if let Some(o) = orientation {
            im.apply_orientation(o);
        }
        let decoded = t.elapsed();
        let mut pixels = im.thumbnail(2560, 1600).into_rgba8();
        for p in pixels.pixels_mut() {
            p.0.swap(0, 2);
        }
        println!(
            "page={page} source={}x{} size={:?} file_us={} decode_us={} total_us={}",
            im.width(),
            im.height(),
            std::hint::black_box(&pixels).dimensions(),
            read.as_micros(),
            (decoded - read).as_micros(),
            t.elapsed().as_micros()
        );
    }
    for worker in strip {
        worker.join().unwrap();
    }
    Reader::close();
}
