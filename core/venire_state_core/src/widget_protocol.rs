//! Shared JSON boundary for hosts which cannot pass Crux events directly.
//! The host owns IO and serializes calls to its runtime. Only the selected
//! board is projected. Read-only catalog and validation calls never dispatch.
use crate::domain::widget_board::{BoardEvent, Edit, merge_document, read_items};
use crate::{VenireEvent, VenireStateRuntime};
use serde_json::{Value, json};

pub fn query(runtime: &VenireStateRuntime, raw: &str) -> Result<Value, String> {
    let mut msg: Value = serde_json::from_str(raw).map_err(|e| e.to_string())?;
    if msg["op"] == "discover_feed" {
        let feed: crate::domain::widget_feed::Feed =
            serde_json::from_value(msg).map_err(|e| e.to_string())?;
        return Ok(json!({"indices":feed.indices()}));
    }
    if msg["op"] == "inspect_snapshot" {
        let boards = crate::domain::widget_board::inspect_snapshot(&msg["document"])
            .map_err(|e| e.to_string())?;
        return Ok(json!({"boards": boards}));
    }
    if msg["op"] == "settings_catalog" {
        return Ok(crate::domain::widget_settings::catalog());
    }
    if let Some(op) = msg["op"].as_str().filter(|s| s.starts_with("bento_")) {
        return crate::domain::widget_bento::handle_protocol_op(op, &msg);
    }
    if msg["op"] == "wheel" {
        let patch = if let Some(name) = msg.get("option") {
            Some((
                name.as_str().ok_or("missing wheel option")?,
                msg["enabled"].as_bool().ok_or("missing enabled")?,
            ))
        } else {
            None
        };
        return crate::domain::widget_settings::wheel(
            msg["raw"].as_str().ok_or("missing config")?,
            patch,
        );
    }
    if msg["op"] == "tag_control" {
        return Ok(crate::domain::widget_settings::tag_control(
            msg["mode"].as_str(),
            msg["legacy"].as_bool().unwrap_or(false),
        ));
    }
    let key = msg["key"].as_str().ok_or("missing board key")?.to_owned();
    if msg["op"] == "open" && msg.get("defaults").is_none() {
        let defaults = crate::domain::widget_board::defaults_for(&key)
            .ok_or("missing defaults for custom board")?;
        msg["defaults"] = json!(defaults);
    }
    if msg["op"] == "merge" {
        let view = runtime.view_domain("widget_boards");
        let board = view
            .data
            .widget_boards
            .as_ref()
            .and_then(|boards| boards.get(&key))
            .ok_or("unknown board")?;
        return merge_document(msg["document"].take(), &key, board).map_err(|e| e.to_string());
    }
    let document = msg.get_mut("document").map(Value::take);
    let mut event: BoardEvent = serde_json::from_value(msg).map_err(|e| e.to_string())?;
    if let Edit::Open { saved, .. } = &mut event.action {
        *saved =
            read_items(&document.ok_or("missing document")?, &key).map_err(|e| e.to_string())?;
    }
    let before = runtime.revision();
    let revision = runtime
        .dispatch(VenireEvent::WidgetBoard(event))
        .map_err(|e| e.to_string())?;
    let snapshot = runtime.view_domain("widget_boards");
    let board = snapshot
        .data
        .widget_boards
        .as_ref()
        .and_then(|boards| boards.get(&key))
        .ok_or("missing board projection")?;
    Ok(
        json!({"changed":revision!=before, "board":board, "narrow":board.slots(2), "wide":board.slots(4)}),
    )
}

#[test]
fn replay_across_hosts_and_refuse_damaged_siblings() {
    let first = VenireStateRuntime::buffered();
    let second = VenireStateRuntime::buffered();
    let open = |rt: &VenireStateRuntime, doc: Value| {
        query(
            rt,
            &json!({"op":"open","key":"me","document":doc}).to_string(),
        )
        .unwrap()
    };
    let initial = open(&first, json!({}));
    let id = &initial["board"]["items"][0]["id"];
    let updated = query(
        &first,
        &json!({"op":"remove","key":"me","id":id}).to_string(),
    )
    .unwrap();
    let merge = |doc: Value| {
        query(
            &first,
            &json!({"op":"merge","key":"me","document":doc}).to_string(),
        )
    };
    assert!(merge(json!({"widgetBoards":{"search":{"items":null}}})).is_err());
    let round_trip = open(&second, merge(json!({})).unwrap());
    assert_eq!(updated["board"]["items"], round_trip["board"]["items"]);
    assert_eq!(updated["wide"], round_trip["wide"]);
    assert_eq!(round_trip["board"]["undo"], 0);
    let revision = second.view().revision;
    assert!(
        query(
            &second,
            r#"{"op":"inspect_snapshot","document":{"widgetBoards":{}}}"#
        )
        .is_ok()
    );
    assert_eq!(revision, second.view().revision);
}
