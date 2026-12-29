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
