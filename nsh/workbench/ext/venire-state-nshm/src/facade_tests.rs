use super::StateFacade;
#[test]
fn image_detail_facade_round_trip() {
    let call = |raw: &str| -> serde_json::Value {
        serde_json::from_str(&StateFacade::image_detail(raw.to_string())).unwrap()
    };
    assert_eq!(call(r#"{"op":"open","id":"pixiv:7","count":3}"#)["count"], 3);
    assert_eq!(call(r#"{"op":"select","index":5}"#)["page"], 2);
    assert!(call(r#"{"op":"select"}"#)["error"].is_string());
    assert_eq!(call(r#"{"op":"close"}"#)["id"], "");
    call(r#"{"op":"open","id":"breeze:demo:7","count":1}"#);
    let start = call(r#"{"op":"preview_start","limit":200}"#);
    assert_eq!(start["preview"]["request"], 1);
    let first = call(r#"{"op":"preview_batch","request":1,"page":1,"pages":2,"ended":false,"keys":["a","b","a"]}"#);
    assert_eq!(first["preview"]["added"], serde_json::json!([0, 1]));
    assert_eq!(first["count"], 3);
    assert_eq!(call(r#"{"op":"select","index":2}"#)["preview"]["request"], 2);
    assert!(call(r#"{"op":"close"}"#).get("preview").is_none());
}

#[test]
fn system_material_facade_round_trip() {
    let call = |raw: &str| -> serde_json::Value {
        serde_json::from_str(&StateFacade::system_material(raw.into())).unwrap()
    };
    assert!(call("{}")["error"].is_string());
    let reply = call(r#"{"saved":"bad","legacyEnabled":false,"legacyOpacity":15,"edit":{"op":"opacity","zone":"canvas","opacity":88}}"#);
    assert_eq!(reply["effective"]["canvas"], 88);
    assert_eq!(reply["profile"]["preset"], "custom");
}

#[test]
fn sidebar_groups_facade_round_trip() {
    use serde_json::{Value, json};
    let call = |request: Value| -> Value {
        serde_json::from_str(&StateFacade::sidebar_groups(request.to_string())).unwrap()
    };
    assert!(call(json!({}))["error"].is_string());
    let defaults = json!({"settings":"工具","downloads":"工具"});
    let added = call(json!({"defaults":defaults,"saved":"","edit":{"op":"create","name":"本地"}}));
    let moved = call(json!({"defaults":defaults,"saved":added["saved"],
        "edit":{"op":"assign","entry":"downloads","group":added["created"]}}));
    let restored = call(json!({"defaults":defaults,"saved":moved["saved"]}));
    assert!(added["created"].is_string());
    assert_eq!(restored["members"]["downloads"], added["created"]);
    assert_ne!(restored["members"]["settings"], added["created"]);
}
