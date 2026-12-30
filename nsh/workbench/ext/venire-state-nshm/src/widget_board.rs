use super::*;
use serde_json::{Value, json};
use venire_state_core::domain::widget_board::{BoardEvent, Edit, merge_document, read_items};

pub(super) fn request(raw: &str) -> Result<Value, String> {
    let runtime = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
    query(&runtime, raw)
}

fn query(runtime: &VenireStateRuntime, raw: &str) -> Result<Value, String> {
    let mut msg: Value = serde_json::from_str(raw).map_err(|e| e.to_string())?;
    if msg["op"] == "inspect_snapshot" {
        let boards = venire_state_core::domain::widget_board::inspect_snapshot(&msg["document"])
            .map_err(|e| e.to_string())?;
        return Ok(json!({"boards": boards}));
    }
    if msg["op"] == "settings_catalog" {
        return Ok(venire_state_core::domain::widget_settings::catalog());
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
        return venire_state_core::domain::widget_settings::wheel(
            msg["raw"].as_str().ok_or("missing config")?,
            patch,
        );
    }
    if msg["op"] == "tag_control" {
        return Ok(venire_state_core::domain::widget_settings::tag_control(
            msg["mode"].as_str(),
            msg["legacy"].as_bool().unwrap_or(false),
        ));
    }
    let key = msg["key"].as_str().ok_or("missing board key")?.to_owned();
    if msg["op"] == "open" && msg.get("defaults").is_none() {
        let defaults = venire_state_core::domain::widget_board::defaults_for(&key)
            .ok_or("missing defaults for custom board")?;
        msg["defaults"] = json!(defaults);
    }
    if msg["op"] == "merge" {
        let view = runtime.view();
        let board = view.data.widget_boards.get(&key).ok_or("unknown board")?;
        return merge_document(msg["document"].take(), &key, board).map_err(|e| e.to_string());
    }
    let document = msg.get_mut("document").map(Value::take);
    let mut event: BoardEvent = serde_json::from_value(msg).map_err(|e| e.to_string())?;
    if let Edit::Open { saved, .. } = &mut event.action {
        *saved =
            read_items(&document.ok_or("missing document")?, &key).map_err(|e| e.to_string())?;
    }
    let before = runtime.view().revision;
    let revision = runtime
        .dispatch(VenireEvent::WidgetBoard(event))
        .map_err(|e| e.to_string())?;
    let snapshot = runtime.view();
    let board = snapshot
        .data
        .widget_boards
        .get(&key)
        .ok_or("missing board projection")?;
    Ok(
        json!({"changed":revision!=before, "board":board, "narrow":board.slots(2), "wide":board.slots(4)}),
    )
}

#[test]
fn board_facade_round_trip() {
    let rt = VenireStateRuntime::buffered();
    let key = "test:board";
    let call = |op: &str| {
        query(&rt, &json!({"op":op,"key":key,"document":{"widgetBoards":{"other":{"items":[]}}},"defaults":[{"id":"a"},{"id":"b"}],"id":"a"}).to_string()).unwrap()
    };
    assert_eq!(call("open")["wide"].as_array().unwrap().len(), 2);
    assert_eq!(call("remove")["narrow"].as_array().unwrap().len(), 1);
    let doc = call("merge");
    assert_eq!(doc["widgetBoards"][key]["items"][0]["visible"], false);
    assert_eq!(doc["widgetBoards"]["other"]["items"], json!([]));
}

#[test]
fn native_board_catalog_and_tag_mode() {
    let rt = VenireStateRuntime::buffered();
    let view = query(&rt, r#"{"op":"open","key":"discover","document":{}}"#).unwrap();
    assert_eq!(view["board"]["items"].as_array().unwrap().len(), 6);
    assert!(query(&rt, r#"{"op":"open","key":"other","document":{}}"#).is_err());
    assert_eq!(
        query(&rt, r#"{"op":"tag_control","mode":"OFF"}"#).unwrap()["next"],
        "FAVORITES_ONLY"
    );
}
