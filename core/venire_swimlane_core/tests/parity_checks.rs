use std::collections::BTreeMap;

use serde_json::json;
use venire_swimlane_core::{
    FocusOffsetParams, LaneConfig, LaneId, PANEL_BAR_DOCK_THRESHOLD, PanelBarBounds, PanelBarDock,
    PanelBarLayout, PanelBarMode, ResolveStripParams, RevealCorner, RevealEdge, WorkspaceDwell,
    WorkspaceLaneFocusGeometry, WorkspaceLaneInteraction, WorkspaceLayoutConfig,
    WorkspaceRevealZone, WorkspaceRevealZones, WorkspaceStripMetrics, clamp_reveal_percent,
    drawn_reveal_zone, panel_bar_dock_candidate, panel_bar_floating_offset,
    panel_bar_percent_from_offset, resized_reveal_zone, update_reveal_zones_with_link,
};

const EPS: f64 = 1e-9;

fn available(viewport_width: f64) -> f64 {
    (viewport_width - WorkspaceStripMetrics::DEFAULT_PADDING * 2.0).max(0.0)
}

fn resolve_default(viewport_width: f64) -> WorkspaceStripMetrics {
    let layout = WorkspaceLayoutConfig::default();
    let params = ResolveStripParams::new(&layout, viewport_width, available(viewport_width));
    WorkspaceStripMetrics::resolve(&params)
}

fn assert_invariants(label: &str, m: &WorkspaceStripMetrics, avail: f64) {
    let sum: f64 = m.slots.iter().map(|s| s.width).sum();
    assert!(
        (sum - m.content_width).abs() < EPS,
        "{label}: slot sum {sum} != content_width {}",
        m.content_width
    );
    if !m.needs_scroll {
        assert!(
            m.content_width <= avail + EPS,
            "{label}: content {} > available {avail}",
            m.content_width
        );
    }
}

fn with_lane_collapsed(lane_id: &str, collapsed: bool) -> WorkspaceLayoutConfig {
    let mut layout = WorkspaceLayoutConfig::default();
    layout.lanes.get_mut(lane_id).unwrap().collapsed = collapsed;
    layout
}

// =========================================================================
// 1. strip_metrics_check.dart (16 checks)
// =========================================================================

#[test]
fn strip_wide_window_gives_spare_to_reader() {
    let vw = 1625.0;
    let m = resolve_default(vw);
    let avail = available(vw);
    assert!(!m.needs_scroll);
    assert!((m.content_width - avail).abs() < EPS);
    assert_eq!(m.lane_width(LaneId::LEFT), Some(380.0));
    assert_eq!(m.lane_width(LaneId::RIGHT), Some(360.0));
    assert_eq!(m.lane_width(LaneId::READER), Some(839.0));
    assert_invariants("wide", &m, avail);
}

#[test]
fn strip_custom_elastic_lane_absorbs_spare_and_json_roundtrip() {
    let mut lanes = BTreeMap::new();
    lanes.insert(
        "feed".into(),
        LaneConfig {
            width: 420.0,
            width_ratio: None,
            min_width: 300.0,
            max_width: 640.0,
            collapsed: false,
            title: "Feed".into(),
            panel_bar: PanelBarLayout::default(),
        },
    );
    lanes.insert(
        "detail".into(),
        LaneConfig {
            width: 700.0,
            width_ratio: Some(0.55),
            min_width: 420.0,
            max_width: 2000.0,
            collapsed: false,
            title: "Bento Detail".into(),
            panel_bar: PanelBarLayout::default(),
        },
    );
    let ptilo_layout = WorkspaceLayoutConfig {
        lane_order: vec!["feed".into(), "detail".into()],
        lanes,
        elastic_lane_id: Some("detail".into()),
        ..WorkspaceLayoutConfig::default()
    };

    let vw = 1600.0;
    let avail = available(vw); // 1584
    let params = ResolveStripParams::new(&ptilo_layout, vw, avail);
    let m = WorkspaceStripMetrics::resolve(&params);
    assert!(!m.needs_scroll);
    assert_eq!(m.lane_width("feed"), Some(420.0));
    assert_eq!(m.lane_width("detail"), Some(1144.0));
    assert_invariants("custom_elastic", &m, avail);

    let rt = WorkspaceLayoutConfig::from_json_value(&ptilo_layout.to_json_value(), Some(&ptilo_layout));
    assert_eq!(rt.elastic_lane_id.as_deref(), Some("detail"));
}

#[test]
fn strip_panel_lanes_are_absolute() {
    let narrow = resolve_default(1200.0);
    let wide = resolve_default(2400.0);
    assert_eq!(narrow.lane_width(LaneId::LEFT), Some(380.0));
    assert_eq!(wide.lane_width(LaneId::LEFT), Some(380.0));
    assert_eq!(narrow.lane_width(LaneId::RIGHT), Some(360.0));
    assert_eq!(wide.lane_width(LaneId::RIGHT), Some(360.0));
    assert_eq!(wide.lane_width(LaneId::READER), Some(1614.0));
    assert_invariants("1200", &narrow, available(1200.0));
    assert_invariants("2400", &wide, available(2400.0));
}

#[test]
fn strip_narrow_window_scrolls_without_squashing_lanes() {
    let vw = 900.0;
    let m = resolve_default(vw);
    assert!(m.needs_scroll);
    assert_eq!(m.lane_width(LaneId::LEFT), Some(380.0));
    assert_eq!(m.lane_width(LaneId::RIGHT), Some(360.0));
    assert_eq!(m.lane_width(LaneId::READER), Some(450.0));
    assert_eq!(m.content_width, 1220.0);
    assert_invariants("narrow", &m, available(vw));
}

#[test]
fn strip_no_lane_wider_than_viewport() {
    let vw = 369.0;
    let m = resolve_default(vw);
    let cap = vw * WorkspaceStripMetrics::MAX_LANE_VIEWPORT_FACTOR;
    for lane_id in LaneId::DEFAULT_ORDER {
        let w = m.lane_width(lane_id).unwrap();
        assert!(w <= vw + EPS);
        assert!((w - cap).abs() < EPS);
    }
    assert_invariants("narrow_cap", &m, available(vw));

    let layout = WorkspaceLayoutConfig::default();
    let mut params = ResolveStripParams::new(&layout, vw, available(vw));
    params.solo_lane_id = Some(LaneId::READER);
    let solo = WorkspaceStripMetrics::resolve(&params);
    assert_eq!(solo.lane_width(LaneId::READER), Some(available(vw)));
}

#[test]
fn strip_sub_pixel_deficit_absorbed() {
    let vw = 1571.4;
    let m = resolve_default(vw);
    let avail = available(vw);
    assert!(!m.needs_scroll);
    assert!((m.content_width - avail).abs() < EPS);
    assert_invariants("subpixel", &m, avail);

    let borderline = resolve_default(1570.0);
    assert!(borderline.needs_scroll);
    assert_invariants("1px", &borderline, available(1570.0));
}

#[test]
fn strip_collapsed_middle_and_edge_lanes() {
    let mid_layout = with_lane_collapsed(LaneId::READER, true);
    let mid = WorkspaceStripMetrics::resolve(&ResolveStripParams::new(
        &mid_layout,
        1625.0,
        available(1625.0),
    ));
    assert_eq!(mid.lane_width(LaneId::READER), Some(44.0));
    assert_eq!(mid.slots.iter().filter(|s| s.is_resizer()).count(), 1);
    assert_eq!(mid.content_width, 794.0);
    assert_invariants("collapsed_mid", &mid, available(1625.0));

    let left_layout = with_lane_collapsed(LaneId::LEFT, true);
    let left = WorkspaceStripMetrics::resolve(&ResolveStripParams::new(
        &left_layout,
        1625.0,
        available(1625.0),
    ));
    assert_eq!(left.lane_width(LaneId::LEFT), Some(44.0));
    assert_eq!(left.slots.iter().filter(|s| s.is_resizer()).count(), 2);
    assert_eq!(left.lane_width(LaneId::READER), Some(1185.0));
    assert_invariants("collapsed_left", &left, available(1625.0));
}

#[test]
fn strip_resizer_slots_and_missing_reader() {
    let m = resolve_default(1625.0);
    let shape: Vec<&str> = m
        .slots
        .iter()
        .map(|s| s.lane_id.as_deref().unwrap_or("|"))
        .collect();
    assert_eq!(shape.join(","), "left,|,reader,|,right,|");
    assert!(m.slots.last().unwrap().is_edge_resizer());
    assert_eq!(m.slots.last().unwrap().before_lane_id.as_deref(), Some(LaneId::RIGHT));

    let mut no_reader = WorkspaceLayoutConfig::default();
    no_reader.lanes.remove(LaneId::READER);
    let m2 = WorkspaceStripMetrics::resolve(&ResolveStripParams::new(
        &no_reader,
        1625.0,
        available(1625.0),
    ));
    assert!(!m2.needs_scroll);
    assert_eq!(m2.content_width, 760.0);
    assert_invariants("no_reader", &m2, available(1625.0));
}

#[test]
fn strip_solo_navigator_rail_and_activation_invariance() {
    let rail = WorkspaceLayoutConfig::COLLAPSED_LANE_WIDTH;
    let avail = available(1625.0);
    let layout = WorkspaceLayoutConfig::default();

    let mut p = ResolveStripParams::new(&layout, 1625.0, avail);
    p.solo_lane_id = Some(LaneId::READER);
    p.show_lane_navigator_in_solo = true;
    let m = WorkspaceStripMetrics::resolve(&p);
    assert_eq!(m.lane_width(LaneId::LEFT), Some(rail));
    assert_eq!(m.lane_width(LaneId::RIGHT), Some(rail));
    assert_eq!(m.lane_width(LaneId::READER), Some(avail - rail * 2.0));
    assert!(!m.needs_scroll);
    assert!(m.slots.iter().all(|s| !s.is_resizer()));
    assert_invariants("solo_rail", &m, avail);

    // Without navigator rail
    let mut p2 = ResolveStripParams::new(&layout, 1625.0, avail);
    p2.solo_lane_id = Some(LaneId::READER);
    let m2 = WorkspaceStripMetrics::resolve(&p2);
    assert_eq!(m2.lane_width(LaneId::LEFT), Some(380.0));
    assert!(m2.needs_scroll);
    assert_invariants("solo_no_rail", &m2, avail);

    // Collapsed solo lane does not rail others
    let collapsed_solo = with_lane_collapsed(LaneId::READER, true);
    let mut p3 = ResolveStripParams::new(&collapsed_solo, 1625.0, avail);
    p3.solo_lane_id = Some(LaneId::READER);
    p3.show_lane_navigator_in_solo = true;
    let m3 = WorkspaceStripMetrics::resolve(&p3);
    assert_eq!(m3.lane_width(LaneId::LEFT), Some(380.0));
    assert_eq!(m3.lane_width(LaneId::RIGHT), Some(360.0));
    assert_invariants("collapsed_solo", &m3, avail);

    // Active lane is never a rail
    let mut p4 = ResolveStripParams::new(&layout, 1625.0, avail);
    p4.solo_lane_id = Some(LaneId::READER);
    p4.active_lane_id = Some(LaneId::LEFT);
    p4.show_lane_navigator_in_solo = true;
    let m4 = WorkspaceStripMetrics::resolve(&p4);
    assert!(m4.lane_width(LaneId::LEFT).unwrap() > rail);
    assert_eq!(m4.lane_width(LaneId::RIGHT), Some(rail));
    assert_eq!(m4.lane_width(LaneId::READER), Some(avail - rail));
    assert_invariants("active_not_rail", &m4, avail);

    // Activation without rails never changes widths
    for solo_opt in [None, Some(LaneId::READER)] {
        let mut base_p = ResolveStripParams::new(&layout, 1625.0, avail);
        base_p.solo_lane_id = solo_opt;
        let baseline = WorkspaceStripMetrics::resolve(&base_p);
        for active in [None, Some(LaneId::LEFT), Some(LaneId::READER), Some(LaneId::RIGHT)] {
            let mut act_p = ResolveStripParams::new(&layout, 1625.0, avail);
            act_p.solo_lane_id = solo_opt;
            act_p.active_lane_id = active;
            let cur = WorkspaceStripMetrics::resolve(&act_p);
            for id in LaneId::DEFAULT_ORDER {
                assert!((cur.lane_width(id).unwrap() - baseline.lane_width(id).unwrap()).abs() < EPS);
            }
        }
    }
}

// =========================================================================
// 2. reveal_zones_check.dart (10 checks)
// =========================================================================

#[test]
fn reveal_zones_full_parity() {
    assert_eq!(clamp_reveal_percent(-12.0), 0.0);
    assert_eq!(clamp_reveal_percent(140.0), 99.0);
    assert_eq!(clamp_reveal_percent(10.74), 10.7);
    assert_eq!(clamp_reveal_percent(f64::NAN), 0.0);
    assert_eq!(clamp_reveal_percent(f64::INFINITY), 99.0);

    let wide = WorkspaceRevealZone::new(90.0, 0.0, 50.0, 50.0);
    assert_eq!(wide.clamped().width, 10.0);
    let tiny = WorkspaceRevealZone::new(5.0, 5.0, 0.0, 0.0).clamped();
    assert_eq!((tiny.width, tiny.height), (1.0, 1.0));

    let z = WorkspaceRevealZone::new(4.0, 10.0, 2.0, 80.0);
    assert_eq!(z.mirrored(true).x, 94.0);
    let low = WorkspaceRevealZone::new(30.0, 5.0, 40.0, 10.0);
    assert_eq!(low.mirrored(false).y, 85.0);

    let linked = update_reveal_zones_with_link(
        WorkspaceRevealZones::DEFAULTS,
        RevealEdge::Left,
        WorkspaceRevealZone::new(0.0, 20.0, 3.0, 60.0),
        true,
        true,
    );
    assert_eq!((linked.right.x, linked.right.height), (97.0, 60.0));

    let fwd = drawn_reveal_zone(10.0, 20.0, 30.0, 45.0);
    let bwd = drawn_reveal_zone(30.0, 45.0, 10.0, 20.0);
    assert_eq!(fwd, bwd);

    let base = WorkspaceRevealZone::new(10.0, 20.0, 30.0, 40.0);
    let nw = resized_reveal_zone(base, RevealCorner::Nw, 25.0, 35.0);
    assert_eq!((nw.right(), nw.bottom()), (40.0, 60.0));
    let past = resized_reveal_zone(base, RevealCorner::Nw, 90.0, 90.0);
    assert_eq!((past.width, past.height), (1.0, 1.0));

    let overlapping = WorkspaceRevealZones {
        left: WorkspaceRevealZone::new(0.0, 0.0, 20.0, 100.0),
        right: WorkspaceRevealZone::new(80.0, 0.0, 20.0, 100.0),
        top: WorkspaceRevealZone::new(0.0, 0.0, 100.0, 20.0),
        bottom: WorkspaceRevealZone::new(0.0, 80.0, 100.0, 20.0),
    };
    assert_eq!(overlapping.edge_at(50.0, 50.0), None);
    assert_eq!(overlapping.edge_at(5.0, 5.0), Some(RevealEdge::Left));

    for edge in RevealEdge::ALL {
        assert!(!WorkspaceRevealZones::DEFAULTS.is_authored(edge));
    }
    let drawn = WorkspaceRevealZones::DEFAULTS
        .with_zone(RevealEdge::Bottom, WorkspaceRevealZone::new(10.0, 90.0, 80.0, 10.0));
    assert!(drawn.is_authored(RevealEdge::Bottom));

    let custom = WorkspaceRevealZones {
        left: WorkspaceRevealZone::new(0.0, 12.5, 3.0, 70.0),
        right: WorkspaceRevealZone::new(97.0, 12.5, 3.0, 70.0),
        top: WorkspaceRevealZone::new(20.0, 0.0, 60.0, 2.5),
        bottom: WorkspaceRevealZone::new(20.0, 97.5, 60.0, 2.5),
    };
    assert_eq!(WorkspaceRevealZones::from_json_value(&custom.to_json_value()), custom);

    let mut bad = WorkspaceRevealZones::DEFAULTS.to_json_value();
    bad["top"] = json!({"x": "bad", "y": 5, "width": 90, "height": 4});
    bad["bottom"] = json!("bad");
    let restored = WorkspaceRevealZones::from_json_value(&bad);
    assert_eq!(restored.top.x, WorkspaceRevealZones::DEFAULTS.top.x);
    assert_eq!(restored.top.y, 5.0);
    assert_eq!(restored.bottom, WorkspaceRevealZones::DEFAULTS.bottom);
}

// =========================================================================
// 3. dwell_check.dart (9 checks)
// =========================================================================

#[test]
fn dwell_full_parity() {
    let settle = WorkspaceDwell::SETTLE_MS;

    // Fires only after settle + delay
    let mut dwell = WorkspaceDwell::new();
    dwell.enter("reader", 1000, 420);
    assert!(!dwell.is_due(1000));
    assert!(!dwell.is_due(1000 + settle));
    assert!(!dwell.is_due(1000 + settle + 419));
    assert!(dwell.is_due(1000 + settle + 420));
    assert_eq!(dwell.remaining_ms(1000), Some(settle + 420));

    // Fires exactly once
    let mut once = WorkspaceDwell::new();
    once.enter("reader", 0, 300);
    assert_eq!(once.take_due(settle + 300).as_deref(), Some("reader"));
    assert_eq!(once.take_due(300), None);
    assert!(!once.is_pending());

    // Leave only cancels itself
    let mut leave = WorkspaceDwell::new();
    leave.enter("left", 0, 200);
    leave.enter("right", 50, 200);
    leave.leave("left");
    assert_eq!(leave.pending_id(), Some("right"));
    assert_eq!(leave.take_due(50 + settle + 200).as_deref(), Some("right"));

    // Switching target restarts the clock
    let mut sw = WorkspaceDwell::new();
    sw.enter("left", 0, 400);
    sw.enter("right", 390, 400);
    assert_eq!(sw.remaining_ms(390), Some(settle + 400));
    assert_eq!(sw.take_due(390 + settle + 400).as_deref(), Some("right"));

    // Suppression cancels and blocks, then releases
    let mut sup = WorkspaceDwell::new();
    sup.enter("reader", 0, 100);
    sup.set_suppressed(true);
    assert!(!sup.is_pending());
    assert_eq!(sup.take_due(5000), None);

    let mut blocked = WorkspaceDwell::new();
    blocked.set_suppressed(true);
    blocked.enter("reader", 0, 100);
    assert_eq!(blocked.take_due(5000), None);
    blocked.set_suppressed(false);
    assert_eq!(blocked.take_due(5001).as_deref(), Some("reader"));

    // Motion pushes deadline back & sweep never fires
    let mut mot = WorkspaceDwell::new();
    mot.enter("left", 0, 150);
    mot.note_motion(100);
    assert!(!mot.is_due(settle + 150));
    assert!(mot.is_due(100 + settle + 150));

    let mut sweep = WorkspaceDwell::new();
    sweep.enter("left", 0, 150);
    for t in [40, 80, 120] {
        sweep.note_motion(t);
        assert!(!sweep.is_due(t) && !sweep.is_armed(t));
    }
    sweep.leave("left");
    assert!(!sweep.is_pending());

    // Armed boundary
    let mut armed = WorkspaceDwell::new();
    armed.enter("right", 1000, 150);
    assert!(!armed.is_armed(1000 + settle - 1));
    assert!(armed.is_armed(1000 + settle));
    assert!(!armed.is_due(1000 + settle));

    // Non-positive delay becomes 1ms
    for delay in [0, -1, -1000] {
        let mut d = WorkspaceDwell::new();
        d.enter("reader", 0, delay);
        assert!(!d.is_due(settle));
        assert!(d.is_due(settle + 1));
    }
}

// =========================================================================
// 4. lane_focus_check.dart (7 checks) + panel_bar & lane_interaction
// =========================================================================

fn geometry(viewport_width: f64, solo_lane_id: Option<&str>) -> WorkspaceLaneFocusGeometry {
    let layout = WorkspaceLayoutConfig::default();
    let mut p = ResolveStripParams::new(&layout, viewport_width, viewport_width);
    p.solo_lane_id = solo_lane_id;
    let m = WorkspaceStripMetrics::resolve(&p);
    WorkspaceLaneFocusGeometry::from_metrics(&m)
}

#[test]
fn lane_focus_full_parity() {
    let g = geometry(1000.0, None);
    assert!(g.max_offset(1000.0) > 0.0);
    for lane in [LaneId::LEFT, LaneId::READER] {
        assert_eq!(g.focus_offset(&FocusOffsetParams::new(lane, 1000.0, 0.0)), 0.0);
    }

    let offset = g.focus_offset(&FocusOffsetParams::new(LaneId::RIGHT, 1000.0, 0.0));
    assert_eq!(offset, 260.0);
    let back = g.focus_offset(&FocusOffsetParams::new(LaneId::LEFT, 1000.0, 260.0));
    assert_eq!(back, 0.0);

    let limit = g.max_offset(1000.0);
    for lane in LaneId::DEFAULT_ORDER {
        for current in [-500.0, 0.0, 130.0, 9999.0] {
            let off = g.focus_offset(&FocusOffsetParams::new(lane, 1000.0, current));
            assert!((0.0..=limit).contains(&off));
        }
    }

    let wide = geometry(4000.0, None);
    assert_eq!(wide.max_offset(4000.0), 0.0);
    assert_eq!(wide.reveal_offset(LaneId::RIGHT, 4000.0), 0.0);

    let solo = geometry(600.0, Some(LaneId::READER));
    assert_eq!(solo.width.get(LaneId::READER), Some(&600.0));
    assert_eq!(
        solo.focus_offset(&FocusOffsetParams::new(LaneId::READER, 600.0, 0.0)),
        solo.start[LaneId::READER]
    );
    assert_eq!(solo.reveal_offset(LaneId::RIGHT, 600.0), 760.0);
    assert_eq!(solo.reveal_offset(LaneId::LEFT, 600.0), 0.0);

    assert_eq!(g.focus_offset(&FocusOffsetParams::new("nope", 1000.0, 120.0)), 120.0);
    assert_eq!(g.reveal_offset("nope", 1000.0), 0.0);
}

#[test]
fn panel_bar_and_interaction_roundtrip() {
    let bounds = PanelBarBounds::new(0.0, 0.0, 400.0, 800.0);
    assert_eq!(
        panel_bar_dock_candidate(bounds, 20.0, 400.0, PANEL_BAR_DOCK_THRESHOLD),
        Some(PanelBarDock::Left)
    );
    assert_eq!(
        panel_bar_dock_candidate(bounds, 200.0, 400.0, PANEL_BAR_DOCK_THRESHOLD),
        None
    );

    let (left, top) = panel_bar_floating_offset(bounds, 50.0, 50.0, 100.0, 40.0);
    assert_eq!((left, top), (150.0, 380.0));
    let (px, py) = panel_bar_percent_from_offset(bounds, left, top, 100.0, 40.0);
    assert_eq!((px, py), (50.0, 50.0));

    let bar = PanelBarLayout {
        mode: PanelBarMode::Floating,
        dock: PanelBarDock::Right,
        position_x: 75.0,
        position_y: 25.0,
        constrained: false,
    };
    let bar_rt = PanelBarLayout::from_json_map(bar.to_json_value().as_object().unwrap());
    assert_eq!(bar_rt, bar);

    let inter = WorkspaceLaneInteraction::new(false, true, Some(240));
    let inter_rt = WorkspaceLaneInteraction::from_json_map(
        inter.to_json_value().as_object().unwrap(),
        true,
    );
    assert_eq!(inter_rt, inter);
}
