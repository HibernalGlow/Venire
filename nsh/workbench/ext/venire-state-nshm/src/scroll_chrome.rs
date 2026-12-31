//! Each mounted compact shell owns an independent Crux runtime. A delayed
//! scroll event for a disposed shell must never affect its successor.
use std::{
    collections::HashMap,
    sync::{
        Mutex, OnceLock,
        atomic::{AtomicU64, Ordering},
    },
};
use venire_state_core::domain::scroll_chrome::{ScrollChromeEvent, ScrollChromeRuntime};

fn sessions() -> &'static Mutex<HashMap<u64, ScrollChromeRuntime>> {
    static SESSIONS: OnceLock<Mutex<HashMap<u64, ScrollChromeRuntime>>> = OnceLock::new();
    SESSIONS.get_or_init(Default::default)
}

pub fn create() -> u64 {
    static NEXT: AtomicU64 = AtomicU64::new(1);
    let id = NEXT.fetch_add(1, Ordering::Relaxed);
    sessions()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .insert(id, ScrollChromeRuntime::default());
    id
}

pub fn dispose(id: u64) {
    sessions()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .remove(&id);
}

pub fn dispatch(id: u64, event: ScrollChromeEvent) -> String {
    let snapshot = sessions()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .get_mut(&id)
        .and_then(|rt| rt.dispatch(event));
    snapshot
        .and_then(|view| serde_json::to_string(&view).ok())
        .unwrap_or_default()
}

#[test]
fn scroll_chrome_facade_isolates_shells_and_only_publishes_visible_changes() {
    use super::StateFacade as Api;
    let a = Api::scroll_chrome_create();
    let b = Api::scroll_chrome_create();
    assert_ne!(a, b);
    let reset = Api::scroll_chrome_reset(a, false, true);
    assert!(reset.contains(r#""dock_hidden":false"#));
    Api::scroll_chrome_reset(b, true, false);
    assert!(Api::scroll_chrome(a, 5., 100.).is_empty());
    assert!(Api::scroll_chrome(a, f64::NAN, 100.).is_empty());
    let changed = Api::scroll_chrome(a, 16., 100.);
    assert_eq!(
        serde_json::from_str::<serde_json::Value>(&changed).unwrap(),
        serde_json::json!({
            "revision": 1,
            "data": {"dock_hidden": true, "top_hidden": false}
        })
    );
    assert!(Api::scroll_chrome(a, 30., 100.).is_empty());
    Api::scroll_chrome_dispose(a);
    assert!(Api::scroll_chrome(a, 0., 100.).is_empty());
    assert!(Api::scroll_chrome_reset(a, true, true).is_empty());
    let other = Api::scroll_chrome(b, 16., 100.);
    assert_eq!(
        serde_json::from_str::<serde_json::Value>(&other).unwrap(),
        serde_json::json!({
            "revision": 1,
            "data": {"dock_hidden": false, "top_hidden": true}
        })
    );
    Api::scroll_chrome_dispose(b);
}
