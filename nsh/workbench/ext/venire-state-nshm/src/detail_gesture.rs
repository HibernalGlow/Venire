//! The desk and the mobile sheet may coexist. Never reuse an unmounted handle.
use std::collections::HashMap;
use std::sync::{
    Mutex, OnceLock,
    atomic::{AtomicU64, Ordering},
};
use venire_state_core::domain::detail_gesture::{Event, Runtime};

fn sessions() -> &'static Mutex<HashMap<u64, Runtime>> {
    static MAP: OnceLock<Mutex<HashMap<u64, Runtime>>> = OnceLock::new();
    MAP.get_or_init(Default::default)
}

pub fn create() -> u64 {
    static NEXT: AtomicU64 = AtomicU64::new(1);
    let id = NEXT.fetch_add(1, Ordering::Relaxed);
    sessions()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .insert(id, Runtime::default());
    id
}
pub fn dispose(id: u64) {
    sessions()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .remove(&id);
}
pub fn dispatch(id: u64, event: Event) -> String {
    let snapshot = sessions()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .get_mut(&id)
        .and_then(|rt| rt.dispatch(event));
    snapshot
        .and_then(|v| serde_json::to_string(&v).ok())
        .unwrap_or_default()
}

#[test]
fn detail_gesture_sessions_and_release_are_isolated() {
    use super::StateFacade as Api;
    let a = Api::detail_gesture_create();
    let b = Api::detail_gesture_create();
    let send = |id, raw: &str| Api::detail_gesture(id, raw.into());
    assert!(send(a, "bad input").is_empty());
    assert!(send(a,r#"{"op":"begin","time":0,"ctx":{"zone":"strip","width":390,"height":800,"multi":true,"side":false,"reader":true,"mouse":false,"at_top":true,"swipe_works":true,"wheel_pages":true}}"#).is_empty());
    assert!(Api::detail_gesture_sample(a, -60., 0., 100., false).contains(r#""claimed":true"#));
    assert!(Api::detail_gesture_sample(b, -60., 0., 120., true).is_empty());
    let end = Api::detail_gesture_sample(a, -60., 0., 120., true);
    assert!(end.contains(r#""action":"reader""#));
    assert!(Api::detail_gesture_sample(a, -60., 0., 120., true).is_empty());
    Api::detail_gesture_dispose(a);
    assert!(send(a, r#"{"op":"fold"}"#).is_empty());
    assert!(send(b, r#"{"op":"fold"}"#).contains(r#""flip":1.0"#));
    Api::detail_gesture_dispose(b);
}
