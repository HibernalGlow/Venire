use super::*;
use Event::*;
fn ctx(zone: Zone) -> Context {
    Context {
        zone,
        width: 390.,
        height: 820.,
        side: false,
        multi: true,
        wheel_pages: true,
        swipe_works: true,
        reader: true,
        at_top: true,
        mouse: false,
    }
}
fn drag(m: &mut Model, ctx: Context, dx: f64, dy: f64) -> View {
    m.apply(Begin { ctx, time: 0. });
    m.apply(End { dx, dy, time: 200. });
    m.view
}
fn wheel(ctx: Context, x: f64, y: f64, time: u64) -> Event {
    Wheel {
        ctx,
        x,
        y,
        time,
        lines: false,
    }
}

#[test]
fn canvas_and_bottom_actions_do_not_overlap() {
    let mut m = Model::default();
    let canvas = ctx(Zone::Canvas);
    let strip = ctx(Zone::Strip);
    assert_eq!(drag(&mut m, canvas, -280., 0.), View::default());
    assert_eq!(
        drag(
            &mut m,
            Context {
                mouse: true,
                ..canvas
            },
            -280.,
            0.
        ),
        View::default()
    );
    assert_eq!(
        drag(
            &mut m,
            Context {
                multi: false,
                ..canvas
            },
            92.,
            0.
        )
        .action,
        Some(Action::Work(-1))
    );
    assert_eq!(
        drag(
            &mut m,
            Context {
                multi: false,
                swipe_works: false,
                ..canvas
            },
            92.,
            0.
        )
        .action,
        None
    );
    assert_eq!(drag(&mut m, strip, 160., 0.).x, 1.);
    assert_eq!(drag(&mut m, strip, -160., 0.), View::default());
    assert_eq!(drag(&mut m, strip, -55., 0.).action, None);
    assert_eq!(drag(&mut m, strip, -57., 0.).action, Some(Action::Reader));
    assert_eq!(drag(&mut m, strip, -160., 160.).action, None);
    assert_eq!(
        drag(
            &mut m,
            Context {
                reader: false,
                ..strip
            },
            -160.,
            0.
        )
        .action,
        None
    );
}
#[test]
fn compact_fold_detail_and_scroll_handoff() {
    let mut m = Model::default();
    let canvas = ctx(Zone::Canvas);
    let content = ctx(Zone::Content);
    assert_eq!(drag(&mut m, canvas, 0., 140.).flip, 1.);
    assert_eq!(
        drag(
            &mut m,
            Context {
                at_top: false,
                ..content
            },
            0.,
            120.
        )
        .flip,
        1.
    );
    assert_eq!(drag(&mut m, content, 0., 120.), View::default());
    assert_eq!(drag(&mut m, ctx(Zone::Strip), 0., -140.).y, 1.);
    assert_eq!(drag(&mut m, canvas, 0., 140.), View::default());
    assert_eq!(
        drag(
            &mut m,
            Context {
                side: true,
                ..canvas
            },
            0.,
            140.
        ),
        View::default()
    );
    assert_eq!(drag(&mut m, canvas, 1., 6.), View::default());
}
#[test]
fn desktop_stops_velocity_and_direction_lock() {
    let mut m = Model::default();
    let wide = Context {
        width: 930.,
        height: 780.,
        ..ctx(Zone::Strip)
    };
    assert_eq!(drag(&mut m, wide, 0., -140.).y, 0.34);
    assert_eq!(drag(&mut m, wide, 0., -140.).y, 0.68);
    m.apply(Begin {
        ctx: wide,
        time: 0.,
    });
    m.apply(Move {
        dx: 1.,
        dy: -600.,
        time: 200.,
    });
    m.apply(Move {
        dx: -700.,
        dy: -560.,
        time: 400.,
    });
    assert!(m.view.y < 1. && m.view.y > 0.89);
    assert_eq!(m.view.cue, 0.);
    m.apply(Cancel);
    assert_eq!(m.view.y, 0.68);
    m.apply(Collapse);
    m.apply(Begin {
        ctx: wide,
        time: 0.,
    });
    m.apply(End {
        dx: -24.,
        dy: 0.,
        time: 24.,
    });
    assert_eq!(m.view.action, Some(Action::Reader));
}
#[test]
fn wheel_preferences_momentum_and_reverse() {
    let mut rt = Runtime::default();
    let canvas = Context {
        width: 930.,
        height: 780.,
        ..ctx(Zone::Canvas)
    };
    let strip = Context {
        zone: Zone::Strip,
        ..canvas
    };
    let mut send = |e| rt.dispatch(e).map(|s| s.data);
    assert_eq!(
        send(wheel(canvas, 0., 200., 0)).unwrap().action,
        Some(Action::Page(1))
    );
    assert_eq!(send(wheel(canvas, 0., 100., 40)), None);
    assert_eq!(
        send(wheel(canvas, 0., -120., 200)).unwrap().action,
        Some(Action::Page(-1))
    );
    let no_paging = Context {
        wheel_pages: false,
        ..canvas
    };
    assert!(send(wheel(no_paging, 0., 120., 400)).unwrap().y > 0.);
    assert_eq!(send(wheel(strip, 0., -120., 450)).unwrap(), View::default());
    assert!(send(wheel(strip, -220., 0., 480)).unwrap().x > 0.);
    assert_eq!(send(wheel(strip, 220., 0., 520)).unwrap(), View::default());
    assert_eq!(send(Fold).unwrap().flip, 1.);
    assert_eq!(send(Unfold).unwrap(), View::default());
}
#[test]
fn nested_scroll_coordinates_collapse_and_artist_close_preserves_detail() {
    let mut rt = Runtime::default();
    let content = ctx(Zone::Content);
    let scrolled = Context {
        at_top: false,
        ..content
    };
    let mut send = |event| rt.dispatch(event).map(|s| s.data);
    // Downward wheel over content collapses image first and updates dock_alpha/media_alpha.
    let mid = send(wheel(content, 0., 100., 0)).unwrap();
    assert!(mid.y > 0. && mid.y < 1.);
    let full = send(wheel(content, 0., 300., 10)).unwrap();
    assert_eq!(full.y, 1.);
    assert_eq!(full.dock_alpha, 1.);
    assert_eq!(full.media_alpha, 0.);
    assert!(full.show_restore);
    // Once collapsed, downward wheel yields to native scroll (no redundant snapshot).
    assert_eq!(send(wheel(scrolled, 0., 120., 15)), None);
    // Upward wheel while not at top yields to native scroll.
    assert_eq!(send(wheel(scrolled, 0., -120., 20)), None);
    assert_eq!(send(ToggleArtist { compact: true }).unwrap().x, 1.);
    let closed = send(CloseArtist).unwrap();
    assert_eq!((closed.x, closed.y), (0., 1.));
    // Upward wheel at top restores the full image and clears dock_alpha.
    assert_eq!(
        send(wheel(content, 0., -300., 30)).unwrap(),
        View::default()
    );
    // ContentScroll >= 56px auto-snaps to collapsed dock on compact viewports.
    let snapped = send(ContentScroll {
        offset: 60.,
        max_offset: 400.,
        compact: true,
        side: false,
    })
    .unwrap();
    assert_eq!(snapped.y, 1.);
    assert_eq!(snapped.dock_alpha, 1.);
    // ToggleExpand restores back to resting.
    assert_eq!(
        send(ToggleExpand { compact: true }).unwrap(),
        View::default()
    );
}

#[test]
fn sidebar_resize_threshold_clamping_and_tap_vs_drag() {
    let mut rt = Runtime::default();
    // Sub-threshold tap triggers collapse without changing width
    let start = rt
        .dispatch(SidebarResizeBegin {
            side: SidebarResizeSide::Right,
            page_x: 500.,
            width: 420.,
            viewport_width: 1180.,
        })
        .unwrap();
    // The 4pt sample does not change the projection, so no revision is emitted.
    assert!(rt.dispatch(SidebarResizeMove { page_x: 496. }).is_none());
    let sr = start.data.sidebar_resize.unwrap();
    assert!(sr.tracking);
    assert!(!sr.dragging);
    assert_eq!(sr.width, 420.);
    rt.dispatch(SidebarResizeEnd);
    let pressed = rt.dispatch(SidebarResizePress).unwrap().data;
    assert!(pressed.sidebar_resize.unwrap().collapse_requested);

    // Drag past 6px on right-docked handle widens when moving left (-dx) and clamps to 820
    rt.dispatch(SidebarResizeBegin {
        side: SidebarResizeSide::Right,
        page_x: 800.,
        width: 420.,
        viewport_width: 1180.,
    });
    let widened = rt
        .dispatch(SidebarResizeMove { page_x: 700. })
        .unwrap()
        .data;
    let sr = widened.sidebar_resize.unwrap();
    assert!(sr.dragging);
    assert_eq!(sr.width, 520.);
    let clamped_max = rt
        .dispatch(SidebarResizeMove { page_x: 100. })
        .unwrap()
        .data;
    assert_eq!(clamped_max.sidebar_resize.unwrap().width, 820.);
    let ended = rt.dispatch(SidebarResizeEnd).unwrap().data;
    assert!(ended.sidebar_resize.unwrap().resize_ended);
    let suppressed = rt.dispatch(SidebarResizePress).unwrap().data;
    assert!(!suppressed.sidebar_resize.unwrap().collapse_requested);

    // Left-docked handle shrinks when moving left (+dx) and clamps to 280
    rt.dispatch(SidebarResizeBegin {
        side: SidebarResizeSide::Left,
        page_x: 300.,
        width: 320.,
        viewport_width: 1180.,
    });
    let shrunk = rt
        .dispatch(SidebarResizeMove { page_x: 100. })
        .unwrap()
        .data;
    assert_eq!(shrunk.sidebar_resize.unwrap().width, 280.);
    rt.dispatch(SidebarResizeCancel);
    let tap_after_cancel = rt.dispatch(SidebarResizePress).unwrap().data;
    assert!(tap_after_cancel.sidebar_resize.unwrap().collapse_requested);
}

#[test]
fn bounded_ticks_and_cancel_do_not_publish_redundant_snapshots() {
    let mut rt = Runtime::default();
    assert!(
        rt.dispatch(Begin {
            ctx: ctx(Zone::Canvas),
            time: 0.
        })
        .is_none()
    );
    assert_eq!(
        rt.dispatch(Move {
            dx: 0.,
            dy: -999.,
            time: 100.
        })
        .unwrap()
        .revision,
        1
    );
    for t in 101..10_101 {
        assert!(
            rt.dispatch(Move {
                dx: 0.,
                dy: -999. - t as f64,
                time: t as f64
            })
            .is_none()
        );
    }
    let snap = rt.dispatch(Cancel).unwrap();
    assert_eq!(snap.revision, 2);
    assert_eq!(snap.data, View::default());
    assert!(
        rt.dispatch(End {
            dx: 0.,
            dy: -999.,
            time: 11000.
        })
        .is_none()
    );
}
