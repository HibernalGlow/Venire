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

#[test]
fn sidebar_resize_emits_only_changed_widths_and_one_commit() {
    use super::StateFacade as Api;
    let id = Api::detail_gesture_create();
    let send = |raw: &str| Api::detail_gesture(id, raw.into());
    let start = r#"{"op":"sidebar_resize_begin","viewport_width":1180,"width":420,"page_x":500,"side":"right"}"#;
    assert!(send(start).contains(r#""tracking":true"#));
    assert!(send(r#"{"op":"sidebar_resize_move","page_x":496}"#).is_empty());
    assert!(send(r#"{"op":"sidebar_resize_move","page_x":398}"#).contains(r#""width":522"#));
    assert!(send(r#"{"op":"sidebar_resize_end"}"#).contains(r#""resize_ended":true"#));
    assert!(send(r#"{"op":"sidebar_resize_press"}"#).contains(r#""collapse_requested":false"#));
    Api::detail_gesture_dispose(id);
    assert!(send(start).is_empty());
}
