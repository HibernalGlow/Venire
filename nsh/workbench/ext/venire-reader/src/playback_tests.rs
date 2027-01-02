use super::*;

#[test]
fn resume_lru_is_bounded_and_updates_recency() {
    let mut worker = Worker::default();
    for index in (0..32).chain([0, 32]) {
        worker.key = index.to_string();
        worker.state =
            json!({"ready":true, "currentTimeSec":index+1, "muted":false,"playing":false});
        worker.save();
    }
    assert_eq!(worker.resume.len(), 32);
    assert_eq!(worker.resume[1].0, "0");
    assert_eq!(worker.resume[1].1["playing"], false);
    assert!(!worker.resume.iter().any(|(k, _)| k == "1"));
    worker.key = "bad".into();
    worker.state = json!({"ready":true,"error":"Failed"});
    worker.save();
    assert_eq!(worker.resume[0].0, "32");
}

#[test]
fn apply_command_state_syncs_before_tick_and_preserves_lru_fields() {
    let mut worker = Worker::default();
    worker.key = "media:a".into();
    worker.state = json!({
        "ready": true,
        "error": null,
        "playing": true,
        "muted": true,
        "volume": 1.0,
        "rate": 1.0,
        "repeat": true,
        "currentTimeSec": 1.25
    });
    apply_command_state(&mut worker.state, &Command::Pause);
    apply_command_state(&mut worker.state, &Command::Seek { position_ms: 14_500 });
    apply_command_state(&mut worker.state, &Command::SetMuted { muted: false });
    apply_command_state(&mut worker.state, &Command::SetVolume { percent: 65 });
    apply_command_state(&mut worker.state, &Command::SetRate { rate: 1.5 });
    apply_command_state(&mut worker.state, &Command::SetLoopFile { enabled: false });
    worker.save();

    let saved = worker
        .resume
        .iter()
        .find(|(k, _)| k == "media:a")
        .map(|(_, v)| v)
        .expect("media:a saved in LRU");
    assert_eq!(saved["playing"], false);
    assert_eq!(saved["currentTimeSec"], 14.5);
    assert_eq!(saved["muted"], false);
    assert_eq!(saved["volume"], 0.65);
    assert_eq!(saved["rate"], 1.5);
    assert_eq!(saved["repeat"], false);

    // Out-of-range volume/rate clamp cleanly.
    apply_command_state(&mut worker.state, &Command::SetVolume { percent: 200 });
    apply_command_state(&mut worker.state, &Command::SetRate { rate: 9.0 });
    assert_eq!(worker.state["volume"], 1.0);
    assert_eq!(worker.state["rate"], 4.0);

    // Newly forwarded commands sync cleanly into worker state.
    apply_command_state(&mut worker.state, &Command::SeekRelative { delta_ms: -2_500 });
    assert_eq!(worker.state["currentTimeSec"], 12.0);
    apply_command_state(
        &mut worker.state,
        &Command::SetAbLoop {
            range: Some(venire_media_core::MediaAbLoop {
                a_ms: 1_000,
                b_ms: 5_000,
            }),
        },
    );
    assert_eq!(worker.state["abLoop"]["aMs"], 1_000);
    assert_eq!(worker.state["abLoop"]["bMs"], 5_000);
    apply_command_state(
        &mut worker.state,
        &Command::SetSubtitleDelay { delay_ms: 250 },
    );
    assert_eq!(worker.state["subtitleDelayMs"], 250);
    apply_command_state(
        &mut worker.state,
        &Command::SelectSubtitleTrack {
            track_id: Some("2".into()),
        },
    );
    assert_eq!(worker.state["selectedSubtitleTrackId"], "2");
    apply_command_state(
        &mut worker.state,
        &Command::SelectAudioTrack {
            track_id: Some("1".into()),
        },
    );
    assert_eq!(worker.state["selectedAudioTrackId"], "1");
    apply_command_state(
        &mut worker.state,
        &Command::SetVideoEnabled { enabled: false },
    );
    assert_eq!(worker.state["audioOnly"], true);
    apply_command_state(
        &mut worker.state,
        &Command::SetGlslShaders {
            paths: vec!["/opt/venire/shaders/CAS-scaled.glsl".into()],
        },
    );
    assert_eq!(
        worker.state["glslShaders"],
        json!(["/opt/venire/shaders/CAS-scaled.glsl"])
    );
    apply_command_state(&mut worker.state, &Command::ClearGlslShaders);
    assert_eq!(worker.state["glslShaders"], json!([]));
}

fn wait_until(mut check: impl FnMut() -> bool) {
    for _ in 0..250 {
        if check() {
            return;
        }
        std::thread::sleep(Duration::from_millis(20));
    }
    panic!("timed out waiting for native playback")
}

// VENIRE_MEDIA_TEST_FILES is a path list of changing clips, each at least 2 s.
// Run explicitly with libmpv installed. No external media or account is needed.
#[test]
#[ignore = "requires libmpv and VENIRE_MEDIA_TEST_FILES"]
fn live_decoder_roundtrip() {
    let files = std::env::var_os("VENIRE_MEDIA_TEST_FILES").expect("provide local clips");
    for path in std::env::split_paths(&files) {
        if path.extension().is_some_and(|ext| ext == "mp4") {
            buffering_handoff(&path);
        }
        let src = path.to_str().unwrap();
        let input = json!({"src":src,"mediaKey":src,"owner":"detail"});
        let detail = mount(input.clone());
        let start = Instant::now();
        wait_until(|| status(detail)["ready"] == true);
        let instance = status(detail)["instance"].clone();
        let first = frame(detail).unwrap();
        wait_until(|| frame(detail).is_some_and(|f| f.pixels != first.pixels));
        let pos = status(detail)["currentTimeSec"].as_f64().unwrap();
        reader_visible(true);
        let reader = mount(json!({"src":src,"mediaKey":src,"owner":"reader"}));
        wait_until(|| status(reader)["ready"] == true);
        assert!(frame(detail).is_none());
        assert_eq!(status(reader)["instance"], instance);
        assert!(status(reader)["currentTimeSec"].as_f64().unwrap() >= pos);
        control(detail, json!({"type":"seek","positionMs":7000}));
        control(reader, json!({"type":"pause"}));
        control(reader, json!({"type":"setRate","rate":1.5}));
        control(reader, json!({"type":"setLoopFile","enabled":false}));
        wait_until(|| {
            status(reader)["playing"] == false
                && status(reader)["rate"] == 1.5
                && status(reader)["repeat"] == false
        });
        let paused = status(reader)["currentTimeSec"].clone();
        assert!(paused.as_f64().unwrap() < start.elapsed().as_secs_f64() + 0.5);
        unmount(reader);
        reader_visible(false);
        wait_until(|| status(detail)["instance"] == instance);
        std::thread::sleep(Duration::from_millis(180));
        assert_eq!(status(detail)["currentTimeSec"], paused);
        assert_eq!(status(detail)["playing"], false);
        assert_eq!(status(detail)["rate"], 1.5);
        println!("returned to detail {}", status(detail));
        reader_visible(true);
        wait_until(|| OUTPUT.lock().unwrap().frame.is_none());
        reader_visible(false);
        wait_until(|| status(detail)["ready"] == true);
        assert_ne!(status(detail)["instance"], instance);
        assert_eq!(status(detail)["playing"], false);
        assert!(
            (status(detail)["currentTimeSec"].as_f64().unwrap() - paused.as_f64().unwrap()).abs()
                < 0.25
        );
        unmount(detail);
        wait_until(|| OUTPUT.lock().unwrap().frame.is_none());
    }
    let invalid =
        mount(json!({"src":"/nonexistent/venire-missing-video.mp4","mediaKey":"missing"}));
    wait_until(|| status(invalid)["error"].is_string());
    let id = status(invalid)["instance"].clone();
    control(invalid, json!({"type":"retry"}));
    wait_until(|| status(invalid)["instance"] != id && status(invalid)["error"].is_string());
    unmount(invalid);
}

// Hold the response until the Reader has acquired its lease. This catches
// duplicate loadfile calls even if both players display the same frame.
fn buffering_handoff(mp4: &std::path::Path) {
    use std::{
        io::{Read, Write},
        net::TcpListener,
    };
    let data = std::fs::read(mp4).unwrap();
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    listener.set_nonblocking(true).unwrap();
    let url = format!("http://{}/no-suffix", listener.local_addr().unwrap());
    let item = json!({"mediaKey":"slow","src":url,"owner":"detail","repeat":false});
    let detail = mount(item.clone());
    let mut stream = None;
    wait_until(|| {
        stream = listener.accept().ok().map(|(s, _)| s);
        stream.is_some()
    });
    let mut stream = stream.unwrap();
    stream.set_nonblocking(false).unwrap();
    stream
        .set_read_timeout(Some(Duration::from_secs(3)))
        .unwrap();
    let mut head = [0; 4096];
    assert!(stream.read(&mut head).unwrap() > 0);
    let instance = status(detail)["instance"].clone();
    assert!(instance.is_number());
    assert_eq!(status(detail)["buffering"], true);
    reader_visible(true);
    let reader = mount(json!({"mediaKey":"slow","src":url,"owner":"reader"}));
    let newer = mount(json!({"mediaKey":"slow","src":url,"owner":"reader"}));
    unmount(reader);
    wait_until(|| status(newer)["instance"] == instance);
    std::thread::sleep(Duration::from_millis(650));
    write!(stream,"HTTP/1.1 200 OK\r\nContent-Type: video/mp4\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",data.len()).unwrap();
    stream.write_all(&data).unwrap();
    drop(stream);
    wait_until(|| status(newer)["ready"] == true);
    assert_eq!(status(newer)["instance"], instance);
    assert_eq!(
        listener.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
    println!("buffering handoff one request {}", status(newer));
    unmount(detail);
    unmount(newer);
    reader_visible(false);
    wait_until(|| OUTPUT.lock().unwrap().frame.is_none());
}
