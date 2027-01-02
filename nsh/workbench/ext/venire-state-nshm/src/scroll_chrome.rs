//! Each mounted compact shell owns an independent Crux runtime. A delayed
//! scroll event for a disposed shell must never affect its successor.
use crate::sessions::SessionRegistry;
use venire_state_core::domain::scroll_chrome::{ScrollChromeEvent, ScrollChromeRuntime};

static SESSIONS: SessionRegistry<ScrollChromeRuntime> = SessionRegistry::new();

pub fn create() -> u64 {
    SESSIONS.create()
}
pub fn dispose(id: u64) {
    SESSIONS.dispose(id)
}
pub fn dispatch(id: u64, event: ScrollChromeEvent) -> String {
    SESSIONS.dispatch(id, |rt| rt.dispatch(event))
}

pub fn detail(id: u64, previous: f64, offset: f64, extent: f64, expansion: bool) -> String {
    let event = if expansion {
        ScrollChromeEvent::DetailExpansion {
            previous,
            current: offset,
        }
    } else {
        ScrollChromeEvent::DetailScroll {
            previous,
            offset,
            extent,
        }
    };
    dispatch(id, event)
}

#[test]
fn detail_columns_and_gesture_pose_have_independent_coordinates() {
    use super::StateFacade as Api;
    let id = Api::scroll_chrome_create();
    Api::scroll_chrome_reset(id, true, false);
    let sample = |from, to, extent, pose| Api::scroll_chrome_detail(id, from, to, extent, pose);
    assert!(sample(0., 10., 200., false).is_empty());
    let hidden = sample(10., 21., 200., false);
    assert!(hidden.contains(r#""top_hidden":true,"dock_hidden":false"#));
    assert!(sample(0., 2., 200., false).is_empty());
    assert!(sample(21., 16., 16., false).is_empty());
    assert!(sample(2., 0., 200., false).contains(r#""top_hidden":false"#));
    assert!(sample(0., 0.3, 1., true).contains(r#""top_hidden":true"#));
    assert!(sample(0., 0., 200., false).is_empty());
    assert!(sample(0.3, 0.3, 1., true).is_empty());
    assert!(sample(0.3, 0., 1., true).contains(r#""top_hidden":false"#));
    Api::scroll_chrome_dispose(id);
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
