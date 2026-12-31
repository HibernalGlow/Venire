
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
