use std::sync::{Mutex, OnceLock};
use venire_state_core::domain::detail_panel::Runtime;
pub fn request(raw: &str) -> String {
    static STATE: OnceLock<Mutex<Runtime>> = OnceLock::new();
    let Ok(event) = serde_json::from_str(raw) else {
        return r#"{"error":"invalid_detail_event"}"#.into();
    };
    STATE
        .get_or_init(Default::default)
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .dispatch(event)
        .to_string()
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
