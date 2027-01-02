use serde_json::{Value, json};
use venire_state_core::{VenireEvent, VenireStateRuntime, domain::widget_board::merge_document};
fn send(rt: &VenireStateRuntime, mut ev: Value) -> Result<u64, venire_state_core::StateError> {
    ev["key"] = json!("discover");
    rt.dispatch(VenireEvent::WidgetBoard(
        serde_json::from_value(ev).unwrap(),
    ))
}
#[test]
fn edits_are_atomic_stack_aware_and_reversible() {
    let rt = VenireStateRuntime::buffered();
    send(&rt,json!({"op":"open","defaults":[{"id":"a"},{"id":"b"},{"id":"c"}],"saved":[{"id":"b","rows":9,"plugin":{"x":true}},{"id":"b"},{"id":"a"}]})).unwrap();
    let board = || rt.view().data.widget_boards["discover"].clone();
    assert_eq!(board().items.len(), 3);
    assert_eq!(board().items[0].rows, 6);
    let rev = rt.view().revision;
    assert!(send(&rt, json!({"op":"remove","id":"unknown"})).is_err());
    assert_eq!(
        rev,
        send(&rt, json!({"op":"move","id":"b","delta":-1})).unwrap()
    );
    send(&rt, json!({"op":"stack","id":"a","target":"b"})).unwrap();
    send(
        &rt,
        json!({"op":"update","item":{"id":"a","cols":4,"customHeightDp":810}}),
    )
    .unwrap();
    assert_eq!(board().items[0].custom_height_dp, Some(720.));
    send(&rt, json!({"op":"move","id":"a","delta":1})).unwrap();
    assert_eq!(board().items[0].id, "c");
    send(&rt, json!({"op":"remove","id":"a"})).unwrap();
    assert!(board().items[1].group_id.is_none());
    send(&rt, json!({"op":"undo"})).unwrap();
    assert!(board().items[1].group_id.is_some());
    send(&rt, json!({"op":"redo"})).unwrap();
    assert!(!board().items[2].visible);
    send(&rt, json!({"op":"restore","id":"a"})).unwrap();
    send(&rt, json!({"op":"add","item":{"id":"setting:test"}})).unwrap();
    send(&rt, json!({"op":"remove","id":"setting:test"})).unwrap();
    assert_eq!(board().items.len(), 3);
    for i in 0..60 {
        send(&rt, json!({"op":"update","item":{"id":"c","cols":i%2+1}})).unwrap();
    }
    assert_eq!(board().undo, 40);
}
#[test]
fn flutter_import_limit_and_unrelated_fields_survive_round_trip() {
    let rt = VenireStateRuntime::buffered();
    let src = json!({"discover":{"plugin":1,"items":[{"id":"__venire_preview_stage__","rows":6,"extra":42}]},"me":{"items":[{"id":"me_library"}]}});
    send(
        &rt,
        json!({"op":"open","defaults":[],"saved":src["discover"]["items"]}),
    )
    .unwrap();
    let board = rt.view().data.widget_boards["discover"].clone();
    let saved = merge_document(src.clone(), "discover", &board).unwrap();
    assert_eq!(saved["widgetBoards"]["me"], src["me"]);
    assert_eq!(saved["widgetBoards"]["discover"]["plugin"], 1);
    let items = &saved["widgetBoards"]["discover"]["items"];
    assert_eq!(items[0]["rows"], 3);
    send(&rt, json!({"op":"open","defaults":[],"saved":items})).unwrap();
    assert_eq!(board, rt.view().data.widget_boards["discover"]);
    assert!(send(&rt, json!({"op":"remove","id":"__venire_preview_stage__"})).is_err());
    assert!(merge_document(json!({"widgetBoards":[]}), "discover", &board).is_err());
}

#[test]
fn slot_projection_is_monotonic_collision_free_and_hides_inactive_items() {
    let rt = VenireStateRuntime::buffered();
    let defaults: Vec<_> = (0..50)
        .map(|i| json!({"id":i.to_string(),"cols":i%4+1,"rows":i%6+1,"visible":i%7!=0}))
        .collect();
    send(&rt, json!({"op":"open","defaults":defaults})).unwrap();
    send(&rt, json!({"op":"stack","id":"1","target":"2"})).unwrap();
    let board = rt.view().data.widget_boards["discover"].clone();
    for columns in [2, 4] {
        let slots = board.slots(columns);
        assert_eq!(slots.len(), 41);
        assert_eq!(slots[0].members.len(), 2);
        let mut occupied = std::collections::BTreeSet::new();
        for slot in slots {
            assert!(slot.col + slot.col_span <= columns);
            for y in slot.row..slot.row + slot.row_span {
                for x in slot.col..slot.col + slot.col_span {
                    assert!(occupied.insert((x, y)));
                }
            }
        }
    }
}

#[test]
fn pointer_commits_only_valid_moves_and_preserves_desktop_width() {
    let rt = VenireStateRuntime::buffered();
    send(
        &rt,
        json!({"op":"open","defaults":[{"id":"a","cols":4},{"id":"b"}]}),
    )
    .unwrap();
    let board = || rt.view().data.widget_boards["discover"].clone();
    let gesture = |dx, dy, resize| {
        send(&rt,json!({"op":"gesture","gesture":{
        "id":"a","dx":dx,"dy":dy,"resize":resize,"columns":2,"pitch":105,
        "frames":[{"id":"a","left":0,"top":0,"width":200,"height":140,"contentHeight":140},
                  {"id":"b","left":0,"top":150,"width":200,"height":140,"contentHeight":140}]
    }})).unwrap()
    };
    let start = rt.view().revision;
    assert_eq!(gesture(2, 2, false), start);
    assert_eq!(gesture(0, 600, false), start);
    gesture(0, 150, false);
    assert_eq!(board().items[0].id, "b");
    send(&rt, json!({"op":"undo"})).unwrap();
    gesture(0, 50, true);
    assert_eq!(board().items[0].cols, 4);
    assert_eq!(board().items[0].custom_height_dp, Some(190.));
    gesture(-105, 0, true);
    assert_eq!(board().items[0].cols, 1);
    assert_eq!(board().items[0].custom_height_dp, Some(190.));
    assert_eq!(board().undo, 2);
}

#[test]
fn cycle_uses_the_live_stack_size_and_respects_viewport_and_undo() {
    let rt = VenireStateRuntime::buffered();
    send(&rt, json!({"op":"open","defaults":[{"id":"a","customHeightDp":212,"rows":2,"plugin":1},{"id":"b"}]})).unwrap();
    send(&rt, json!({"op":"stack","id":"b","target":"a"})).unwrap();
    let board = || rt.view().data.widget_boards["discover"].clone();
    let stacked = board().items;
    send(&rt, json!({"op":"cycle","id":"b","columns":2})).unwrap();
    assert!(
        board()
            .items
            .iter()
            .all(|p| (p.cols, p.rows, p.custom_height_dp) == (1, 1, None))
    );
    assert_eq!(board().items[0].extra["plugin"], 1);
    send(&rt, json!({"op":"undo"})).unwrap();
    assert_eq!(board().items, stacked);
    send(&rt, json!({"op":"cycle","id":"b","columns":4})).unwrap();
    assert!(board().items.iter().all(|p| (p.cols, p.rows) == (4, 1)));
    send(
        &rt,
        json!({"op":"cycle","id":"b","columns":2,"spans":[[4,3]]}),
    )
    .unwrap();
    assert!(board().items.iter().all(|p| (p.cols, p.rows) == (2, 3)));
    let rev = rt.view().revision;
    assert!(send(&rt, json!({"op":"cycle","id":"b","columns":1})).is_err());
    assert_eq!(
        send(&rt, json!({"op":"cycle","id":"b","columns":4,"spans":[]})).unwrap(),
        rev
    );
}

#[test]
fn bento_engine_metrics_partition_pack_and_sync_match_flutter() {
    use venire_state_core::widget_protocol::query;
    let rt = VenireStateRuntime::buffered();
    let before = rt.view().revision;
    let items = json!([
        {"id": "compact_a", "label": "角标", "importance": 3, "placement": "callout", "hasToggle": true, "hasEditor": false},
        {"id": "compact_b", "label": "标题", "importance": 3, "placement": "callout", "hasToggle": true, "hasEditor": false},
        {"id": "compact_c", "label": "作者", "importance": 2, "placement": "callout", "hasToggle": true, "hasEditor": false},
        {"id": "compact_d", "label": "下载", "importance": 1, "placement": "callout", "hasToggle": true, "hasEditor": false},
        {"id": "rich_slider", "label": "卡片圆角与描边宽度设定", "description": "精细调节", "importance": 2, "hasToggle": false}
    ]);

    let m_res = query(&rt, &json!({"op":"bento_metrics","items":items,"shuffleSeed":0}).to_string()).unwrap();
    assert_eq!(m_res["metrics"]["compact_a"]["isCompactPill"], true);
    assert_eq!(m_res["metrics"]["compact_a"]["weight"], 0.85);
    assert_eq!(m_res["metrics"]["rich_slider"]["isCompactPill"], false);
    assert_eq!(m_res["metrics"]["rich_slider"]["weight"], 2.6);

    let p_res = query(&rt, &json!({
        "op": "bento_partition",
        "items": items,
        "tier": "dualCallout",
        "knownTargets": ["compact_a", "compact_b", "rich_slider"],
        "leftSideHint": {"compact_a": true, "compact_b": false}
    }).to_string()).unwrap();
    assert_eq!(p_res["partition"]["leftWing"][0], "compact_a");
    assert_eq!(p_res["partition"]["rightWing"][0], "compact_b");

    let n_res = query(&rt, &json!({
        "op": "bento_partition",
        "items": items,
        "tier": "narrow",
        "knownTargets": ["compact_a"]
    }).to_string()).unwrap();
    assert_eq!(n_res["partition"]["leftWing"].as_array().unwrap().len(), 0);
    assert_eq!(n_res["partition"]["rightWing"].as_array().unwrap().len(), 0);
    assert_eq!(n_res["partition"]["bottomItems"].as_array().unwrap().len(), 5);

    // Anti-orphan borrowing: 3 compact items (0.85 each) + 1 more compact (0.85) into target=2.2
    let pack_items = json!([
        {"id": "a", "label": "甲", "placement": "callout", "hasToggle": true},
        {"id": "b", "label": "乙", "placement": "callout", "hasToggle": true},
        {"id": "c", "label": "丙", "placement": "callout", "hasToggle": true},
        {"id": "d", "label": "丁", "placement": "callout", "hasToggle": true}
    ]);
    let k_res = query(&rt, &json!({"op":"bento_pack","items":pack_items,"targetRowWeight":2.2}).to_string()).unwrap();
    let rows = k_res["rows"].as_array().unwrap();
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0].as_array().unwrap().len(), 2);
    assert_eq!(rows[1].as_array().unwrap().len(), 2);

    // Sync keeps customized placement, adds stage/spacer, and appends newly introduced items.
    let s_res = query(&rt, &json!({
        "op": "bento_sync",
        "items": items,
        "includeStage": true,
        "stageCols": 2,
        "stageRows": 6,
        "stageSpacerCells": 1,
        "existing": [{"id": "compact_b", "cols": 2, "rows": 3, "visible": false}]
    }).to_string()).unwrap();
    let pls = s_res["placements"].as_array().unwrap();
    assert_eq!(pls[0]["id"], "__venire_preview_stage__");
    assert_eq!(pls[0]["rows"], 6);
    assert_eq!(pls[1]["id"], "__venire_preview_spacer__");
    assert_eq!(pls[2]["id"], "compact_b");
    assert_eq!(pls[2]["visible"], false);
    assert_eq!(pls.len(), 7);
    assert_eq!(rt.view().revision, before);
}
