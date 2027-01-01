use super::*;

// A fresh process per run. Time includes opening the book and resolving
// the requested member, unlike the steady-state page turn benchmark.
#[test]
#[ignore = "set READER_OPEN_BOOK to a local archive"]
fn first_visible_page_latency() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    local_viewport::enable_frames();
    let path = std::env::var("READER_OPEN_BOOK").unwrap();
    let page = std::env::var("READER_OPEN_INDEX")
        .unwrap()
        .parse::<usize>()
        .unwrap();
    let member = std::env::var("READER_OPEN_MEMBER").ok();
    let input = json!({"kind":"local","path":path,"page":if member.is_some() {0} else {page},"initialPageName":member});
    let start = Instant::now();
    let id = Reader::open(input);
    Reader::set_mode("paged".into());
    Reader::set_fit("original".into());
    assert!(local_viewport::prepare(id));
    let indexed = start.elapsed();
    let view = core_lock().lock().unwrap().view().data;
    assert_eq!(view.image_pages, [page]);
    let uri = pollster::block_on(Reader::local_page_uri(id, page as u32));
    assert_eq!(uri, format!("venire-page://{id}/{page}"));
    let frame = request(id, page);
    let first = start.elapsed();
    let pixel = frame.tiles[0].bgra[(0, 0)].0;
    eprintln!(
        "count={} page={page} index={indexed:?} first={first:?} pixel={pixel:?}",
        view.page_count
    );
    if std::env::var_os("READER_OPEN_FIXTURE").is_some() {
        assert_eq!(view.page_count, 30_000);
        assert_eq!(frame.size, (8, 6));
        assert_eq!(pixel, [page as u8, (page >> 8) as u8, 0, 255]);
    }
    if let Ok(direction) = std::env::var("READER_OPEN_TURN") {
        let next = match direction.as_str() {
            "next" => page + 1,
            "prev" => page - 1,
            _ => panic!("expected next or prev"),
        };
        let wait = Instant::now();
        while !local_viewport::is_warm(id, next) {
            assert!(wait.elapsed() < Duration::from_secs(10));
            std::thread::sleep(Duration::from_millis(1));
        }
        let turn = Instant::now();
        if next > page {
            Reader::next()
        } else {
            Reader::prev()
        }
        let neighbor = request(id, next);
        assert!(neighbor.prefetched);
        eprintln!(
            "neighbor={next} preloaded_after={:?} handoff={:?}",
            turn - wait,
            turn.elapsed()
        );
        if std::env::var_os("READER_OPEN_FIXTURE").is_some() {
            assert_eq!(
                neighbor.tiles[0].bgra[(0, 0)].0,
                [next as u8, (next >> 8) as u8, 0, 255]
            );
        }
    }
    Reader::close();
}

#[test]
fn restored_first_frame_and_both_neighbors_follow_source_identity() {
    let _lock = FACADE.lock().unwrap_or_else(|e| e.into_inner());
    local_viewport::enable_frames();
    let dir = tempfile::tempdir().unwrap();
    for i in 0..5 {
        image::RgbaImage::from_pixel(40, 24, image::Rgba([i, 10, 90, 255]))
            .save(dir.path().join(format!("{i}.png")))
            .unwrap();
    }
    let input = |page, member: &str| json!({"kind":"local","path":dir.path(),"page":page,"initialPageName":member});
    let old = Reader::open(input(0, ""));
    for (requested, name, source, sort, neighbor) in [
        (0, "2.png", 2, "original", 1),
        (2, "missing.png", 2, "original", 3),
        (99, "", 4, "original", 3),
        (0, "", 0, "original", 1),
        (1, "", 1, "reverse", 0),
        (1, "", 1, "name_desc", 2),
    ] {
        let id = Reader::open(input(requested, name));
        Reader::set_mode("paged".into());
        Reader::set_fit("original".into());
        Reader::set_sort(sort.into());
        assert!(!local_viewport::prepare(old));
        assert!(local_viewport::prepare(id));
        let m = core_lock().lock().unwrap().view().data;
        assert_eq!(m.source_page, source);
        assert_eq!(m.image_pages, [source]);
        assert_eq!(
            m.page,
            if sort == "original" {
                source
            } else {
                4 - source
            }
        );
        if source != 0 {
            assert!(!local_viewport::request_frame(
                id,
                0,
                1280,
                800,
                1.,
                |_| panic!("wrong cover")
            ));
        }
        let start = Instant::now();
        while !local_viewport::is_warm(id, source) {
            assert!(
                start.elapsed() < Duration::from_secs(5),
                "target did not start before mount"
            );
            std::thread::sleep(Duration::from_millis(2));
        }
        let first = request(id, source);
        assert_eq!(first.tiles[0].bgra[(0, 0)].0, [90, 10, source as u8, 255]);
        let start = Instant::now();
        for page in [source.checked_sub(1), (source < 4).then_some(source + 1)]
            .into_iter()
            .flatten()
        {
            while !local_viewport::is_warm(id, page) {
                assert!(
                    start.elapsed() < Duration::from_secs(5),
                    "missing {page} after {source} in {sort}"
                );
                std::thread::sleep(Duration::from_millis(2));
            }
        }
        if (neighbor > source) == (sort == "original") {
            Reader::next();
        } else {
            Reader::prev();
        }
        let hit = request(id, neighbor);
        assert!(hit.prefetched);
        assert_eq!(hit.tiles[0].bgra[(0, 0)].0, [90, 10, neighbor as u8, 255]);
        Reader::set_sort("original".into());
        assert_eq!(core_lock().lock().unwrap().projection().page, neighbor);
        Reader::close();
        assert!(local_viewport::uri(id, source).is_empty());
    }
}
