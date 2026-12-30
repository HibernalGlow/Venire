use super::*;
use serde_json::Value;
#[cfg(test)]
use serde_json::json;
use venire_state_core::widget_protocol::query;

pub(super) fn request(raw: &str) -> Result<Value, String> {
    let runtime = runtime_lock().lock().unwrap_or_else(|e| e.into_inner());
    query(&runtime, raw)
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
