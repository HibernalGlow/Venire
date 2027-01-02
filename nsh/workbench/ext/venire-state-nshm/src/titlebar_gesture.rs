//! Each mounted window owns an independent Crux titlebar gesture runtime so
//! overlapping drag areas share one deduplication scope while separate windows
//! remain completely isolated.
use crate::sessions::SessionRegistry;
use venire_state_core::domain::titlebar_gesture::{Event, Runtime};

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
fn titlebar_gesture_sessions_deduplicate_and_isolate_windows() {
    use super::StateFacade as Api;
    let a = Api::titlebar_gesture_create();
    let b = Api::titlebar_gesture_create();
    let send = |id, raw: &str| Api::titlebar_gesture(id, raw.into());

    assert!(send(a, "invalid").is_empty());
    let first = send(
        a,
        r#"{"op":"direct_press","press_id":1,"x":40,"y":12,"time_ms":0,"primary":true,"region":"title_bar","double_tap_enabled":true}"#,
    );
    assert!(first.contains(r#""action":"move""#));
    // Window B does not share window A's first tap.
    let b_first = send(
        b,
        r#"{"op":"direct_press","press_id":1,"x":40,"y":12,"time_ms":100,"primary":true,"region":"title_bar","double_tap_enabled":true}"#,
    );
    assert!(b_first.contains(r#""action":"move""#));
    // Second tap on A triggers exactly one double_click; duplicate press_id is ignored.
    let second = send(
        a,
        r#"{"op":"direct_press","press_id":2,"x":42,"y":12,"time_ms":180,"primary":true,"region":"title_bar","double_tap_enabled":true}"#,
    );
    assert!(second.contains(r#""action":"double_click""#));
    assert!(second.contains(r#""action_count":1"#));
    assert!(
        send(
            a,
            r#"{"op":"direct_press","press_id":2,"x":42,"y":12,"time_ms":180,"primary":true,"region":"title_bar","double_tap_enabled":true}"#,
        )
        .is_empty()
    );
    Api::titlebar_gesture_dispose(a);
    assert!(send(a, r#"{"op":"reset"}"#).is_empty());
    Api::titlebar_gesture_dispose(b);
}
