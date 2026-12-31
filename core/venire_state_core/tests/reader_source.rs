use serde_json::{Value, json};
use venire_state_core::{VenireEvent, VenireStateRuntime, reader_source::resolve_image};

#[test]
fn reader_facade_restores_by_key_and_rejects_stale_events() {
    let rt = VenireStateRuntime::buffered();
    let dispatch = |payload: Value| {
        let event: VenireEvent = serde_json::from_value(json!({
            "domain":"reader_progress", "payload":payload
        }))
        .unwrap();
        rt.dispatch(event)
    };
    let read = || rt.view().data.reader_progress;
    dispatch(json!({"action":"open","key":"a","requested":2,"count":6})).unwrap();
    assert_eq!(read().page, 2);
    dispatch(json!({"action":"page","key":"a","page":4})).unwrap();
    dispatch(json!({"action":"toggle_bookmark","key":"a","page":4})).unwrap();
    let revision = dispatch(json!({"action":"open","key":"b"})).unwrap();
    assert_eq!(
        dispatch(json!({"action":"page","key":"a","page":3})).unwrap(),
        revision
    );
    assert_eq!(read().page, 0);
    assert!(read().bookmarks.is_empty());
    dispatch(json!({"action":"open","key":"a"})).unwrap();
    assert_eq!(read().page, 4);
    assert_eq!(read().bookmarks, vec![4]);
    dispatch(json!({"action":"open","key":"a","count":2})).unwrap();
    assert_eq!(read().page, 1);
    assert!(read().bookmarks.is_empty());
    dispatch(json!({"action":"open","key":"a","requested":0})).unwrap();
    assert_eq!(read().page, 0);
    assert!(dispatch(json!({"action":"open","key":" "})).is_err());
    assert_eq!(read().key, "a");
}

#[test]
fn reader_open_resolves_a_detail_click_once_before_resume_and_preserves_bookmarks() {
    let rt = VenireStateRuntime::buffered();
    let send = |payload: Value| {
        let event: VenireEvent = serde_json::from_value(json!({
            "domain":"reader_progress", "payload":payload
        }))
        .unwrap();
        rt.dispatch(event).unwrap();
        rt.view().data.reader_progress
    };
    let click = |slot, chapters, covers, slots, declared| {
        send(json!({
            "action":"open", "key":"comic", "count":6, "requested":4,
            "restored":json!({"key":"comic","page":5,"bookmarks":[1,5]}).to_string(),
            "preview":{ "slot":slot,"chapters":chapters,"covers":covers,
                "slots":slots,"declared":declared }
        }))
    };
    let selected = click(3, 1, 1, 4, 6);
    assert_eq!(selected.page, 2);
    assert_eq!(selected.bookmarks, [1, 5]);
    assert_eq!(click(3, 1, 0, 6, 0).page, 3);
    assert_eq!(click(1, 1, 1, 7, 0).page, 0);
    assert_eq!(click(0, 1, 0, 6, 0).page, 0);
    assert_eq!(click(0, 1, 1, 7, 6).page, 4);
    assert_eq!(click(3, 2, 0, 6, 6).page, 4);
    assert_eq!(click(2, 1, 0, 3, 3).page, 4);
    assert_eq!(click(3, 1, 1, 3, 6).page, 4);
    assert_eq!(click(3, 1, 1, 4, 0).page, 4);
    assert_eq!(click(3, 1, 1, 7, 6).page, 2);
    send(json!({"action":"page","key":"comic","page":3}));
    let resumed = send(json!({"action":"open","key":"comic","count":6}));
    assert_eq!(resumed.page, 3);
    assert_eq!(resumed.bookmarks, [1, 5]);
}

#[test]
fn local_and_cached_paths_are_metadata_only() {
    let path = std::env::current_exe().unwrap();
    let uri = format!("file://{}", path.display());
    assert_eq!(resolve_image(&uri, "", |_, _| panic!()).unwrap(), path);
    let url = "https://i.pximg.net/example.jpg";
    assert_eq!(
        resolve_image(url, "Pixiv", |method, args| {
            assert_eq!(method, "media.fetch_image");
            assert_eq!(
                serde_json::from_str::<Value>(&args).unwrap(),
                json!({"url":url})
            );
            json!({"ok":true,"data":{"path":path}}).to_string()
        })
        .unwrap(),
        path
    );
    assert_eq!(
        resolve_image("https://example.org/1.jpg", "Booru", |method, args| {
            if method == "booru_download.list" {
                return json!({"data":{"items":[]}}).to_string();
            }
            assert_eq!(method, "media.fetch_external_image");
            assert_eq!(
                serde_json::from_str::<Value>(&args).unwrap()["sourceId"],
                "booru"
            );
            json!({"path":path}).to_string()
        })
        .unwrap(),
        path
    );
}

#[test]
fn invalid_and_failed_fetches_never_become_reader_paths() {
    for src in [
        "",
        "blob:s",
        "data:image/png;base64,123",
        "file://host/image",
    ] {
        assert!(resolve_image(src, "", |_, _| panic!()).is_err());
    }
    for reply in [
        "no json",
        r#"{"ok":false,"path":"/tmp/x"}"#,
        r#"{"ok":true,"data":{}}"#,
    ] {
        assert!(resolve_image("https://example.org/a", "", |_, _| reply.into()).is_err());
    }
}

#[test]
fn pixiv_original_matches_source_and_slot_before_media_cache() {
    let original = "https://i.pximg.net/img-original/img/2026/11/01/612_p4.jpg";
    let path = std::env::current_exe().unwrap();
    let size = path.metadata().unwrap().len();
    for (asset_url, claimed_size, cached) in [
        (original, size, false),
        (original, size + 1, true),
        ("sample.jpg", size, true),
    ] {
        let mut calls = Vec::new();
        let file = resolve_image(original, "pixiv", |method, args| {
            calls.push(method.clone());
            if method == "download.find_shared_asset" {
                assert_eq!(serde_json::from_str::<Value>(&args).unwrap(),
                    json!({"source":"pixiv","workId":"612","slot":"p4"}));
                return json!({"ok":true,"data":{"asset":{"path":path,"sizeBytes":claimed_size,"sourceUrl":asset_url}}}).to_string()
            }
            assert_eq!(method, "media.fetch_image");
            json!({"ok":true,"data":{"path":path,"cached":true}}).to_string()
        }).unwrap();
        assert_eq!(file, path);
        assert_eq!(calls.len(), if cached { 2 } else { 1 });
    }
}

#[test]
fn external_original_skips_partial_and_foreign_downloads() {
    let original = "https://site.example/612.jpg";
    let path = std::env::current_exe().unwrap();
    let file = resolve_image(original,"Booru",|method,args| {
        assert_eq!(method,"booru_download.list");
        assert_eq!(serde_json::from_str::<Value>(&args).unwrap(),json!({"sourceId":"booru","state":"COMPLETED"}));
        json!({"ok":true,"data":{"items":[
            {"sourceId":"other","state":"COMPLETED","mediaUrl":original,"destFilePath":"/other"},
            {"sourceId":"booru","state":"RUNNING","mediaUrl":original,"destFilePath":"/pending.part"},
            {"sourceId":"booru","state":"COMPLETED","mediaUrl":original,"destFilePath":path}
        ]}}).to_string()
    }).unwrap();
    assert_eq!(file, path);
}

#[test]
fn progress_snapshot_across_processes() {
    const CHILD: &str = "VENIRE_READER_SNAPSHOT_CHILD";
    let rt = VenireStateRuntime::buffered();
    let send = |payload: Value| {
        let event: VenireEvent = serde_json::from_value(json!({
            "domain":"reader_progress", "payload":payload
        }))
        .unwrap();
        rt.dispatch(event).unwrap();
    };
    if std::env::var_os(CHILD).is_some() {
        send(json!({"action":"open","key":"a","count":8}));
        send(json!({"action":"page","key":"a","page":6}));
        send(json!({"action":"toggle_bookmark","key":"a","page":5}));
        println!(
            "SNAPSHOT={}",
            serde_json::to_string(&rt.view().data.reader_progress).unwrap()
        );
        return;
    }
    let child = std::process::Command::new(std::env::current_exe().unwrap())
        .args([
            "--exact",
            "progress_snapshot_across_processes",
            "--nocapture",
        ])
        .env(CHILD, "1")
        .output()
        .unwrap();
    assert!(child.status.success());
    let stdout = String::from_utf8(child.stdout).unwrap();
    let snapshot = stdout
        .lines()
        .find_map(|s| s.strip_prefix("SNAPSHOT="))
        .unwrap();
    send(json!({"action":"open","key":"a","restored":snapshot,"count":8}));
    assert_eq!(rt.view().data.reader_progress.page, 6);
    assert_eq!(rt.view().data.reader_progress.bookmarks, vec![5]);
    send(json!({"action":"open","key":"a","restored":snapshot,"count":4,"requested":2}));
    assert_eq!(rt.view().data.reader_progress.page, 2);
    assert!(rt.view().data.reader_progress.bookmarks.is_empty());
    for invalid in [snapshot, "{"] {
        send(json!({"action":"open","key":"other","restored":invalid}));
        assert_eq!(rt.view().data.reader_progress.page, 0);
        assert!(rt.view().data.reader_progress.bookmarks.is_empty());
    }
}

#[test]
fn breeze_scheme_validation_and_zero_copy_callback_routing() {
    use venire_state_core::reader_source::{
        is_breeze_scheme, is_valid_breeze_picture_url, resolve_image_with_scheme,
        step_breeze_chapter,
    };

    let valid_uri =
        "venire-breeze://pic?d=eyJwIjoiam0iLCJ1IjoiaHR0cHM6Ly9leGFtcGxlLmNvbS8xLmpwZyJ9";
    assert!(is_breeze_scheme(valid_uri));
    assert!(is_valid_breeze_picture_url(valid_uri));
    assert!(is_valid_breeze_picture_url(
        "VENIRE-BREEZE://pic?d=abc_123-XYZ="
    ));
    assert!(!is_valid_breeze_picture_url("venire-breeze://pic"));
    assert!(!is_valid_breeze_picture_url("venire-breeze://pic?d="));
    assert!(!is_valid_breeze_picture_url(
        "venire-breeze://pic?d=bad value"
    ));
    assert!(!is_valid_breeze_picture_url("https://example.com/1.jpg"));

    let path = std::env::current_exe().unwrap();
    let resolved = resolve_image_with_scheme(
        valid_uri,
        "jm",
        |_, _| panic!("Ptilo RPC must not be called for venire-breeze://"),
        |url, source_id| {
            assert_eq!(url, valid_uri);
            assert_eq!(source_id, "jm");
            Some(Ok(path.clone()))
        },
    )
    .unwrap();
    assert_eq!(resolved, path);

    let err = resolve_image_with_scheme(
        valid_uri,
        "jm",
        |_, _| panic!("Ptilo RPC must not be called when custom scheme fails"),
        |_, _| Some(Err("breeze cache miss".into())),
    )
    .unwrap_err();
    assert_eq!(err, "breeze cache miss");

    assert!(resolve_image(valid_uri, "jm", |_, _| panic!()).is_err());

    let chapters = vec!["ch1".to_string(), "ch2".to_string(), "ch3".to_string()];
    assert_eq!(step_breeze_chapter(&chapters, "ch1", 1), Some("ch2"));
    assert_eq!(step_breeze_chapter(&chapters, "ch1", -1), None);
    assert_eq!(step_breeze_chapter(&chapters, "ch2", -1), Some("ch1"));
    assert_eq!(step_breeze_chapter(&chapters, "ch3", 1), None);
    assert_eq!(step_breeze_chapter(&chapters, "missing", 1), None);
    assert_eq!(step_breeze_chapter(&chapters, "ch2", 0), None);
}

#[test]
fn provider_thumbnail_skips_download_scan_and_keeps_only_safe_headers() {
    use venire_state_core::reader_source::resolve_page_image;
    let path = std::env::current_exe().unwrap();
    let headers = [
        ("Referer", "https://site.invalid/"),
        ("Authorization", "never"),
        ("Cookie", "never"),
        ("Origin", "invalid\r\nvalue"),
    ]
    .map(|(k, v)| (k.to_string(), v.to_string()))
    .into();
    let url = "https://cdn.invalid/preview";
    let result = resolve_page_image(
        url,
        "Danbooru",
        &headers,
        true,
        |method, raw| {
            assert_eq!(method, "media.fetch_external_image");
            assert_eq!(
                serde_json::from_str::<Value>(&raw).unwrap(),
                json!({
                    "url":url, "sourceId":"danbooru", "isThumbnail":true,
                    "headers":{"Referer":"https://site.invalid/"}
                })
            );
            json!({"path":path}).to_string()
        },
        |_, _| None,
    )
    .unwrap();
    assert_eq!(result, path);
}
