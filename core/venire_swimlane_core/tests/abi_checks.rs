use serde_json::{Value, json};
use venire_swimlane_core::{
    swimlane_dwell_create, swimlane_dwell_dispatch_json, swimlane_dwell_dispose,
    swimlane_focus_offset_json, swimlane_panel_bar_op_json, swimlane_resolve_strip_json,
    swimlane_reveal_zone_op_json,
};

#[test]
fn swimlane_json_abi_stateless_and_dwell_handle_work() {
    // 1. Strip resolution
    let strip_resp: Value = serde_json::from_str(&swimlane_resolve_strip_json(
        &json!({ "viewportWidth": 1625.0 }).to_string(),
    ))
    .unwrap();
    assert_eq!(strip_resp["ok"], true);
    assert_eq!(strip_resp["data"]["needsScroll"], false);
    assert_eq!(strip_resp["data"]["contentWidth"], 1609.0);

    // 2. Focus offset
    let focus_resp: Value = serde_json::from_str(&swimlane_focus_offset_json(
        &json!({
            "op": "focus",
            "laneId": "right",
            "viewportWidth": 1000.0,
            "availableWidth": 1000.0,
            "currentOffset": 0.0
        })
        .to_string(),
    ))
    .unwrap();
    assert_eq!(focus_resp["ok"], true);
    assert_eq!(focus_resp["data"]["offset"], 260.0);

    // 3. Reveal zone op
    let reveal_resp: Value = serde_json::from_str(&swimlane_reveal_zone_op_json(
        &json!({
            "op": "draw",
            "fromX": 30.0,
            "fromY": 45.0,
            "toX": 10.0,
            "toY": 20.0
        })
        .to_string(),
    ))
    .unwrap();
    assert_eq!(reveal_resp["ok"], true);
    assert_eq!(reveal_resp["data"]["x"], 10.0);
    assert_eq!(reveal_resp["data"]["width"], 20.0);

    // 4. Panel bar op
    let bar_resp: Value = serde_json::from_str(&swimlane_panel_bar_op_json(
        &json!({
            "op": "dockCandidate",
            "bounds": { "left": 0.0, "top": 0.0, "width": 400.0, "height": 800.0 },
            "x": 15.0,
            "y": 400.0
        })
        .to_string(),
    ))
    .unwrap();
    assert_eq!(bar_resp["ok"], true);
    assert_eq!(bar_resp["data"]["dock"], "left");

    // 5. Dwell handle lifecycle
    let handle = swimlane_dwell_create();
    assert!(handle > 0);
    let enter: Value = serde_json::from_str(&swimlane_dwell_dispatch_json(
        handle,
        &json!({ "op": "enter", "id": "reader", "nowMs": 1000, "delayMs": 200 }).to_string(),
    ))
    .unwrap();
    assert_eq!(enter["ok"], true);
    assert_eq!(enter["data"]["pendingId"], "reader");
    assert_eq!(enter["data"]["remainingMs"], 260);

    let due: Value = serde_json::from_str(&swimlane_dwell_dispatch_json(
        handle,
        &json!({ "op": "takeDue", "nowMs": 1260 }).to_string(),
    ))
    .unwrap();
    assert_eq!(due["ok"], true);
    assert_eq!(due["data"]["due"], "reader");
    assert_eq!(due["data"]["isPending"], false);

    swimlane_dwell_dispose(handle);
    let after: Value = serde_json::from_str(&swimlane_dwell_dispatch_json(
        handle,
        &json!({ "op": "snapshot" }).to_string(),
    ))
    .unwrap();
    assert_eq!(after["ok"], false);
}
