use std::sync::{Mutex, OnceLock};
use venire_state_core::domain::detail_panel::Runtime;
pub fn request(raw: &str) -> String {
    static STATE: OnceLock<Mutex<Runtime>> = OnceLock::new();
    let Ok(event) = serde_json::from_str(raw) else {
        return r#"{"error":"invalid_detail_event"}"#.into();
    };
    // Geometry is stateless and may run repeatedly while resizing a panel.
    if let venire_state_core::domain::detail_panel::Event::TagLayout { input } = event {
        return serde_json::json!({"output":input.plan().map(|bands|serde_json::json!({"bands":bands}))}).to_string();
    }
    let reply = STATE
        .get_or_init(Default::default)
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .dispatch(event);
    reply.to_string()
}
#[test]
fn detail_panel_bridge() {
    use super::StateFacade;
    let send = |s: &str| -> serde_json::Value {
        serde_json::from_str(&StateFacade::detail_panel(s.into())).unwrap()
    };
    assert!(send("{}")["error"].is_string());
    assert_eq!(
        send(r#"{"op":"context","nav":"keep"}"#)["output"]["context"],
        "library"
    );
}

#[test]
fn detail_panel_linked_tabs_and_layout() {
    let send = |request: serde_json::Value| -> serde_json::Value {
        serde_json::from_str(&super::StateFacade::detail_panel(request.to_string())).unwrap()
    };
    for (kind, id, size) in [
        ("open", "a", 1),
        ("open", "b", 1),
        ("linked", "c", 2),
        ("clear", "", 0),
    ] {
        let reply = send(
            serde_json::json!({"op":"tabs","scope":"test/following","change":{"kind":kind,"id":id,"page":0}}),
        );
        assert_eq!(reply["output"]["ids"].as_array().unwrap().len(), size);
    }
    let reply = send(
        serde_json::json!({"op":"tag_layout","input":{"width":330,"selectable":false,
        "items":[{"header":54,"chips":[195,190,188,185]},{"header":50,"chips":[72]},{"header":54,"chips":[76]}]}}),
    );
    assert_eq!(
        reply["output"]["bands"][0][1]["indices"],
        serde_json::json!([1, 2])
    );
}
