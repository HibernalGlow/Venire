//! The desk and the mobile sheet may coexist. Never reuse an unmounted handle.
use crate::sessions::SessionRegistry;
use venire_state_core::domain::detail_gesture::{Event, Runtime};

static SESSIONS: SessionRegistry<Runtime> = SessionRegistry::new();

pub fn create() -> u64 {
    SESSIONS.create()
}
pub fn dispose(id: u64) {
    SESSIONS.dispose(id)
}
pub fn dispatch(id: u64, event: Event) -> String {
    SESSIONS.dispatch(id, |rt| rt.dispatch(event))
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
