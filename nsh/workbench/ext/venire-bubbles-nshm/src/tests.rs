use super::*;
use serde_json::Value;

#[test]
fn nshm_handle_lifecycle_dispatch_and_snapshot_match_pure_core_contract() {
    let handle = BubblesFacade::engine_create("{}".to_string());
    assert!(handle > 0);

    let resp_raw = BubblesFacade::engine_dispatch(
        handle,
        r#"{"op":"openArtist","artistId":"101","artistName":"NSHM画师"}"#.to_string(),
    );
    let resp: Value = serde_json::from_str(&resp_raw).expect("valid dispatch json");
    assert_eq!(resp["ok"], Value::Bool(true));
    assert_eq!(
        resp["snapshot"]["workspaces"][0]["displayTitle"],
        "NSHM画师"
    );

    let snap_raw = BubblesFacade::engine_snapshot(handle);
    let snap: Value = serde_json::from_str(&snap_raw).expect("valid snapshot json");
    assert_eq!(snap["workspaces"][0]["artistId"], "101");

    BubblesFacade::engine_dispose(handle);
    assert_eq!(BubblesFacade::engine_snapshot(handle), "{}");

    let after_dispose: Value = serde_json::from_str(&BubblesFacade::engine_dispatch(
        handle,
        r#"{"op":"collapseToFeed"}"#.to_string(),
    ))
    .expect("valid error json");
    assert_eq!(after_dispose["ok"], Value::Bool(false));
    assert_eq!(after_dispose["error"], "invalid engine handle");
}

#[test]
fn nshm_placement_and_byte_estimation_contracts_match_core() {
    let placement_raw = BubblesFacade::resolve_placement(
            r#"{"isPhone":true,"hasWorkspaces":true,"placement":"inTopBar","barState":"collapsed","topBarCollapsed":false,"workspaceBubblesInBottomDock":false,"isWorkspaceFocused":false}"#.to_string(),
        );
    let decision: Value = serde_json::from_str(&placement_raw).expect("valid placement json");
    let active_slots = [
        decision["showInTopBar"].as_bool().unwrap_or(false),
        decision["showInBottomDock"].as_bool().unwrap_or(false),
        decision["showFloatingCapsule"].as_bool().unwrap_or(false),
    ]
    .into_iter()
    .filter(|&v| v)
    .count();
    assert_eq!(active_slots, 1);

    let artist_bytes = BubblesFacade::estimate_bytes(
        r#"{"kind":"artist","worksCount":20,"bookmarksCount":5,"artworkTabsCount":2}"#.to_string(),
    );
    assert!(artist_bytes > 0);

    let fallback_bytes = BubblesFacade::estimate_bytes("invalid-json".to_string());
    assert_eq!(
        fallback_bytes,
        venire_bubbles_core::DEFAULT_WORKSPACE_BASE_BYTES
    );
}

fn wait_for_writes() {
    let (tx, rx) = std::sync::mpsc::channel();
    storage::enqueue(move || tx.send(()).unwrap()).unwrap();
    rx.recv_timeout(std::time::Duration::from_secs(5)).unwrap();
}

#[test]
fn buffered_retry_serializes_clear_and_superseding_saves() {
    static RESULTS: Mutex<Vec<(i64, bool)>> = Mutex::new(Vec::new());
    let mut s = Session::create(Config {
        pending_load: true,
        ..Default::default()
    })
    .unwrap();
    s.writer = storage::Writer::mock(|account, state| {
        let mut calls = RESULTS.lock().unwrap();
        calls.push((account, state.is_some()));
        if matches!(calls.len(), 1 | 3 | 5) {
            Err("storage failed".into())
        } else {
            Ok(())
        }
    });
    let open = || {
        serde_json::from_value::<BubbleEvent>(
            json!({"op":"openArtist","artistId":"9","artistName":"A"}),
        )
        .unwrap()
    };
    assert!(!s.dispatch(open()).unwrap());
    assert!(RESULTS.lock().unwrap().is_empty());
    s.attach(42, Value::Null).unwrap();
    wait_for_writes();
    assert_eq!(s.snapshot()["error"], "storage failed");
    s.retry().unwrap();
    wait_for_writes();
    assert!(s.snapshot()["error"].is_null());
    s.dispatch(BubbleEvent::Clear).unwrap();
    s.retry().unwrap();
    wait_for_writes();
    assert!(s.snapshot()["error"].is_null());
    s.dispatch(open()).unwrap();
    s.dispatch(BubbleEvent::Clear).unwrap();
    s.retry().unwrap();
    wait_for_writes();
    assert_eq!(
        *RESULTS.lock().unwrap(),
        [
            (42, true),
            (42, true),
            (42, false),
            (42, false),
            (42, true),
            (42, false)
        ]
    );
    assert!(s.snapshot()["error"].is_null());
}

#[test]
fn invalid_restore_never_attaches_or_loses_pending_events() {
    let mut s = Session::create(Config {
        pending_load: true,
        ..Default::default()
    })
    .unwrap();
    s.dispatch(BubbleEvent::SelectWorkspace {
        workspace_id: "missing".into(),
    })
    .unwrap();
    let before = s.snapshot();
    assert!(s.attach(2, json!({"bad":"state"})).is_err());
    assert!(s.attach(2, Value::Null).is_err());
    assert_eq!(s.snapshot(), before);
    assert_eq!(s.pending.unwrap().len(), 1);
    assert!(s.account.is_none());
    for invalid in [
        "null",
        "[]",
        "garbage",
        r#"{"ok":true}"#,
        r#"{"ok":false,"error":{"message":"bad"}}"#,
    ] {
        assert!(storage::decode("bubbles.save", invalid).is_err());
    }
}

#[test]
fn local_inspectors_and_accounts_are_isolated() {
    let a = BubblesFacade::engine_create("{}".into());
    let b = BubblesFacade::engine_create("{}".into());
    let send = |handle, event: Value| {
        serde_json::from_str::<Value>(&BubblesFacade::image_detail(handle, event.to_string()))
            .unwrap()
    };
    for handle in [a, b] {
        send(handle, json!({"op":"open","id":"x","count":8}));
    }
    assert_eq!(send(a, json!({"op":"select","index":4}))["page"], 4);
    assert_eq!(send(b, json!({"op":"toggle_tag","tag":"xx"}))["page"], 0);
    for handle in [a, b] {
        BubblesFacade::engine_dispose(handle);
    }
}

#[test]
fn disabled_restore_keeps_pending_creations_local_without_replacing_the_saved_account() {
    use std::sync::atomic::AtomicUsize;
    static WRITES: AtomicUsize = AtomicUsize::new(0);
    let mut s = Session::create(Config {
        pending_load: true,
        ..Default::default()
    })
    .unwrap();
    s.writer = storage::Writer::mock(|_, _| {
        WRITES.fetch_add(1, Ordering::Relaxed);
        Ok(())
    });
    s.dispatch(BubbleEvent::OpenTagSearch { tag: "cats".into() })
        .unwrap();
    s.attach_with_preferences(
        7,
        Value::Null,
        BubbleEvent::Configure {
            restore_on_startup: false,
            single_bubble_window_mode: "FULLSCREEN".into(),
        },
    )
    .unwrap();
    s.dispatch(BubbleEvent::Clear).unwrap();
    wait_for_writes();
    assert_eq!(WRITES.load(Ordering::Relaxed), 0);
    assert!(s.runtime.view().data.bubbles.workspaces.is_empty());
}
