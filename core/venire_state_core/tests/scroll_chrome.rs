use venire_state_core::domain::scroll_chrome::{
    ScrollChromeEvent::{self, Reset, Scroll},
    ScrollChromeRuntime, ScrollChromeView,
};

fn at(offset: f64) -> ScrollChromeEvent {
    Scroll {
        offset,
        extent: 300.0,
    }
}

#[test]
fn flutter_threshold_is_strict_per_update_and_top_always_reveals() {
    let mut rt = ScrollChromeRuntime::default();
    assert_eq!(
        rt.dispatch(Reset {
            top: true,
            dock: true
        })
        .unwrap()
        .revision,
        0
    );
    for y in [10., 20., 24.] {
        assert!(rt.dispatch(at(y)).is_none());
    }
    let hidden = rt.dispatch(at(34.1)).unwrap();
    assert_eq!(hidden.revision, 1);
    assert!(hidden.data.top_hidden && hidden.data.dock_hidden);
    for y in [54., 44., 34.] {
        assert!(rt.dispatch(at(y)).is_none());
    }
    let shown = rt.dispatch(at(23.)).unwrap();
    assert_eq!(shown.revision, 2);
    assert_eq!(shown.data, ScrollChromeView::default());
    assert!(rt.dispatch(at(0.)).is_none());
    rt.dispatch(at(12.)).unwrap();
    assert!(rt.dispatch(at(6.)).is_none());
    assert_eq!(rt.dispatch(at(-1.)).unwrap().revision, 4);
    assert!(rt.dispatch(at(0.)).is_none());
}

#[test]
fn independent_preferences_and_page_reset() {
    let mut rt = ScrollChromeRuntime::default();
    for (top, dock) in [(true, false), (false, true), (true, true), (false, false)] {
        let reset = rt.dispatch(Reset { top, dock }).unwrap();
        assert_eq!(reset.data, ScrollChromeView::default());
        let next = rt.dispatch(at(50.));
        if top || dock {
            let next = next.unwrap();
            assert_eq!(next.revision, reset.revision + 1);
            assert_eq!((next.data.top_hidden, next.data.dock_hidden), (top, dock));
        } else {
            assert!(next.is_none());
        }
    }
}

#[test]
fn resize_bounce_and_invalid_samples_are_not_swipes() {
    let mut rt = ScrollChromeRuntime::default();
    rt.dispatch(Reset {
        top: true,
        dock: true,
    });
    assert!(
        rt.dispatch(Scroll {
            offset: 100.,
            extent: 0.
        })
        .is_none()
    );
    assert!(rt.dispatch(at(330.)).unwrap().data.dock_hidden);
    assert!(rt.dispatch(at(300.)).is_none());
    assert!(
        rt.dispatch(Scroll {
            offset: 125.,
            extent: 125.
        })
        .is_none()
    );
    assert!(rt.dispatch(at(f64::NAN)).is_none());
    assert!(
        rt.dispatch(Scroll {
            offset: 0.,
            extent: -1.
        })
        .is_none()
    );
    assert_eq!(rt.dispatch(at(105.)).unwrap().revision, 2);
}

#[test]
fn continuous_scroll_only_publishes_two_transitions() {
    const STEPS: u32 = 10_000;
    let mut rt = ScrollChromeRuntime::default();
    rt.dispatch(Reset {
        top: true,
        dock: true,
    });
    let start = std::time::Instant::now();
    let mut changes = 0;
    for step in (1..=STEPS).chain((0..STEPS).rev()) {
        if let Some(snapshot) = rt.dispatch(Scroll {
            offset: f64::from(step) * 12.,
            extent: f64::from(STEPS) * 12.,
        }) {
            changes += 1;
            assert_eq!(snapshot.revision, changes);
            assert_eq!(snapshot.data.top_hidden, changes == 1);
            assert_eq!(snapshot.data.dock_hidden, changes == 1);
        }
    }
    eprintln!(
        "{} events in {:?}, {changes} renders",
        STEPS * 2,
        start.elapsed()
    );
    assert_eq!(changes, 2);
}
