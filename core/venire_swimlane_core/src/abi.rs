use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{LazyLock, Mutex};

use serde_json::{Value, json};

use crate::dwell::WorkspaceDwell;
use crate::lane_focus::{FocusOffsetParams, WorkspaceLaneFocusGeometry};
use crate::layout_config::WorkspaceLayoutConfig;
use crate::panel_bar::{
    PANEL_BAR_DOCK_THRESHOLD, PanelBarBounds, panel_bar_dock_candidate, panel_bar_floating_offset,
    panel_bar_percent_from_offset,
};
use crate::reveal_zones::{
    RevealCorner, RevealEdge, WorkspaceRevealZone, WorkspaceRevealZones, clamp_reveal_percent,
    drawn_reveal_zone, resized_reveal_zone, update_reveal_zones_with_link,
};
use crate::strip_metrics::{ResolveStripParams, WorkspaceStripMetrics};

static NEXT_DWELL_HANDLE: AtomicU64 = AtomicU64::new(1);
static DWELL_ENGINES: LazyLock<Mutex<HashMap<u64, WorkspaceDwell>>> =
    LazyLock::new(|| Mutex::new(HashMap::new()));

fn err_json(msg: &str) -> String {
    json!({ "ok": false, "error": msg }).to_string()
}

fn ok_json(payload: Value) -> String {
    let mut map = serde_json::Map::new();
    map.insert("ok".into(), Value::Bool(true));
    map.insert("data".into(), payload);
    Value::Object(map).to_string()
}

fn parse_bounds(v: &Value) -> Option<PanelBarBounds> {
    Some(PanelBarBounds::new(
        v.get("left")?.as_f64()?,
        v.get("top")?.as_f64()?,
        v.get("width")?.as_f64()?,
        v.get("height")?.as_f64()?,
    ))
}

fn parse_corner(v: Option<&Value>) -> Option<RevealCorner> {
    match v.and_then(Value::as_str)? {
        "nw" => Some(RevealCorner::Nw),
        "ne" => Some(RevealCorner::Ne),
        "sw" => Some(RevealCorner::Sw),
        "se" => Some(RevealCorner::Se),
        _ => None,
    }
}

/// Resolve horizontal swimlane strip metrics from a JSON request.
///
/// Expected fields: `viewportWidth`, `availableWidth`, optional `layout`, `resizerWidth`,
/// `elasticLaneId`, `soloLaneId`, `activeLaneId`, `showLaneNavigatorInSolo`.
pub fn swimlane_resolve_strip_json(input_json: &str) -> String {
    let Ok(v) = serde_json::from_str::<Value>(input_json) else {
        return err_json("invalid json");
    };
    let Some(viewport_width) = v.get("viewportWidth").and_then(Value::as_f64) else {
        return err_json("missing viewportWidth");
    };
    let available_width = v
        .get("availableWidth")
        .and_then(Value::as_f64)
        .unwrap_or_else(|| (viewport_width - WorkspaceStripMetrics::DEFAULT_PADDING * 2.0).max(0.0));
    let layout = match v.get("layout") {
        Some(lv) => WorkspaceLayoutConfig::from_json_value(lv, None),
        None => WorkspaceLayoutConfig::default(),
    };
    let mut params = ResolveStripParams::new(&layout, viewport_width, available_width);
    if let Some(rw) = v.get("resizerWidth").and_then(Value::as_f64) {
        params.resizer_width = rw;
    }
    params.elastic_lane_id = v.get("elasticLaneId").and_then(Value::as_str);
    params.solo_lane_id = v.get("soloLaneId").and_then(Value::as_str);
    params.active_lane_id = v.get("activeLaneId").and_then(Value::as_str);
    params.show_lane_navigator_in_solo = v
        .get("showLaneNavigatorInSolo")
        .and_then(Value::as_bool)
        .unwrap_or(false);

    let metrics = WorkspaceStripMetrics::resolve(&params);
    match serde_json::to_value(&metrics) {
        Ok(val) => ok_json(val),
        Err(e) => err_json(&e.to_string()),
    }
}

/// Compute `focusOffset` or `revealOffset` from a JSON request containing either `metrics`
/// or `layout` + `viewportWidth` / `availableWidth`.
pub fn swimlane_focus_offset_json(input_json: &str) -> String {
    let Ok(v) = serde_json::from_str::<Value>(input_json) else {
        return err_json("invalid json");
    };
    let Some(lane_id) = v.get("laneId").and_then(Value::as_str) else {
        return err_json("missing laneId");
    };
    let Some(viewport_width) = v.get("viewportWidth").and_then(Value::as_f64) else {
        return err_json("missing viewportWidth");
    };

    let metrics: WorkspaceStripMetrics = if let Some(mv) = v.get("metrics") {
        match serde_json::from_value(mv.clone()) {
            Ok(m) => m,
            Err(e) => return err_json(&format!("invalid metrics: {e}")),
        }
    } else {
        let available_width = v
            .get("availableWidth")
            .and_then(Value::as_f64)
            .unwrap_or(viewport_width);
        let layout = match v.get("layout") {
            Some(lv) => WorkspaceLayoutConfig::from_json_value(lv, None),
            None => WorkspaceLayoutConfig::default(),
        };
        let mut params = ResolveStripParams::new(&layout, viewport_width, available_width);
        params.solo_lane_id = v.get("soloLaneId").and_then(Value::as_str);
        params.active_lane_id = v.get("activeLaneId").and_then(Value::as_str);
        params.show_lane_navigator_in_solo = v
            .get("showLaneNavigatorInSolo")
            .and_then(Value::as_bool)
            .unwrap_or(false);
        WorkspaceStripMetrics::resolve(&params)
    };

    let geometry = WorkspaceLaneFocusGeometry::from_metrics(&metrics);
    let op = v.get("op").and_then(Value::as_str).unwrap_or("focus");
    let offset = match op {
        "reveal" => geometry.reveal_offset(lane_id, viewport_width),
        "focus" => {
            let current_offset = v.get("currentOffset").and_then(Value::as_f64).unwrap_or(0.0);
            let mut p = FocusOffsetParams::new(lane_id, viewport_width, current_offset);
            p.anchor_lane_id = v.get("anchorLaneId").and_then(Value::as_str);
            p.reader_lane_id = v.get("readerLaneId").and_then(Value::as_str);
            p.reader_peek_width = v.get("readerPeekWidth").and_then(Value::as_f64).unwrap_or(0.0);
            p.keep_reader_visible = v
                .get("keepReaderVisible")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            geometry.focus_offset(&p)
        }
        other => return err_json(&format!("unknown focus op: {other}")),
    };

    ok_json(json!({
        "offset": offset,
        "maxOffset": geometry.max_offset(viewport_width),
        "contentWidth": geometry.content_width,
    }))
}

/// Dispatch reveal-zone geometry operations (`clampPercent`, `draw`, `resize`, `updateWithLink`, `edgeAt`).
pub fn swimlane_reveal_zone_op_json(input_json: &str) -> String {
    let Ok(v) = serde_json::from_str::<Value>(input_json) else {
        return err_json("invalid json");
    };
    let Some(op) = v.get("op").and_then(Value::as_str) else {
        return err_json("missing op");
    };
    match op {
        "clampPercent" => {
            let val = v.get("value").and_then(Value::as_f64).unwrap_or(f64::NAN);
            ok_json(json!({ "value": clamp_reveal_percent(val) }))
        }
        "draw" => {
            let (Some(fx), Some(fy), Some(tx), Some(ty)) = (
                v.get("fromX").and_then(Value::as_f64),
                v.get("fromY").and_then(Value::as_f64),
                v.get("toX").and_then(Value::as_f64),
                v.get("toY").and_then(Value::as_f64),
            ) else {
                return err_json("missing draw coordinates");
            };
            ok_json(drawn_reveal_zone(fx, fy, tx, ty).to_json_value())
        }
        "resize" => {
            let zone = WorkspaceRevealZone::from_json_value(
                v.get("zone"),
                WorkspaceRevealZones::DEFAULTS.left,
            );
            let Some(corner) = parse_corner(v.get("corner")) else {
                return err_json("invalid corner");
            };
            let (Some(xp), Some(yp)) = (
                v.get("xPercent").and_then(Value::as_f64),
                v.get("yPercent").and_then(Value::as_f64),
            ) else {
                return err_json("missing xPercent/yPercent");
            };
            ok_json(resized_reveal_zone(zone, corner, xp, yp).to_json_value())
        }
        "updateWithLink" => {
            let zones = v
                .get("zones")
                .map(WorkspaceRevealZones::from_json_value)
                .unwrap_or(WorkspaceRevealZones::DEFAULTS);
            let Some(edge) = RevealEdge::try_parse(v.get("edge")) else {
                return err_json("invalid edge");
            };
            let zone = WorkspaceRevealZone::from_json_value(v.get("zone"), zones.get(edge));
            let h_link = v
                .get("horizontalLinked")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            let v_link = v
                .get("verticalLinked")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            let next = update_reveal_zones_with_link(zones, edge, zone, h_link, v_link);
            ok_json(next.to_json_value())
        }
        "edgeAt" => {
            let zones = v
                .get("zones")
                .map(WorkspaceRevealZones::from_json_value)
                .unwrap_or(WorkspaceRevealZones::DEFAULTS);
            let (Some(xp), Some(yp)) = (
                v.get("xPercent").and_then(Value::as_f64),
                v.get("yPercent").and_then(Value::as_f64),
            ) else {
                return err_json("missing xPercent/yPercent");
            };
            ok_json(json!({ "edge": zones.edge_at(xp, yp) }))
        }
        other => err_json(&format!("unknown reveal zone op: {other}")),
    }
}

/// Dispatch panel-bar geometry operations (`dockCandidate`, `floatingOffset`, `percentFromOffset`).
pub fn swimlane_panel_bar_op_json(input_json: &str) -> String {
    let Ok(v) = serde_json::from_str::<Value>(input_json) else {
        return err_json("invalid json");
    };
    let Some(op) = v.get("op").and_then(Value::as_str) else {
        return err_json("missing op");
    };
    let Some(bounds) = v.get("bounds").and_then(parse_bounds) else {
        return err_json("missing bounds");
    };
    match op {
        "dockCandidate" => {
            let (Some(x), Some(y)) = (
                v.get("x").and_then(Value::as_f64),
                v.get("y").and_then(Value::as_f64),
            ) else {
                return err_json("missing x/y");
            };
            let threshold = v
                .get("threshold")
                .and_then(Value::as_f64)
                .unwrap_or(PANEL_BAR_DOCK_THRESHOLD);
            ok_json(json!({ "dock": panel_bar_dock_candidate(bounds, x, y, threshold) }))
        }
        "floatingOffset" => {
            let (Some(px), Some(py), Some(bw), Some(bh)) = (
                v.get("positionX").and_then(Value::as_f64),
                v.get("positionY").and_then(Value::as_f64),
                v.get("barWidth").and_then(Value::as_f64),
                v.get("barHeight").and_then(Value::as_f64),
            ) else {
                return err_json("missing floatingOffset parameters");
            };
            let (left, top) = panel_bar_floating_offset(bounds, px, py, bw, bh);
            ok_json(json!({ "left": left, "top": top }))
        }
        "percentFromOffset" => {
            let (Some(left), Some(top), Some(bw), Some(bh)) = (
                v.get("left").and_then(Value::as_f64),
                v.get("top").and_then(Value::as_f64),
                v.get("barWidth").and_then(Value::as_f64),
                v.get("barHeight").and_then(Value::as_f64),
            ) else {
                return err_json("missing percentFromOffset parameters");
            };
            let (x, y) = panel_bar_percent_from_offset(bounds, left, top, bw, bh);
            ok_json(json!({ "x": x, "y": y }))
        }
        other => err_json(&format!("unknown panel bar op: {other}")),
    }
}

pub fn swimlane_dwell_create() -> u64 {
    let handle = NEXT_DWELL_HANDLE.fetch_add(1, Ordering::Relaxed);
    if let Ok(mut map) = DWELL_ENGINES.lock() {
        map.insert(handle, WorkspaceDwell::new());
    }
    handle
}

pub fn swimlane_dwell_dispose(handle: u64) {
    if let Ok(mut map) = DWELL_ENGINES.lock() {
        map.remove(&handle);
    }
}

/// Dispatch stateful dwell commands on a handle (`enter`, `noteMotion`, `leave`, `cancel`, `setSuppressed`, `takeDue`, `snapshot`).
pub fn swimlane_dwell_dispatch_json(handle: u64, command_json: &str) -> String {
    let Ok(v) = serde_json::from_str::<Value>(command_json) else {
        return err_json("invalid json");
    };
    let Some(op) = v.get("op").and_then(Value::as_str) else {
        return err_json("missing op");
    };
    let Ok(mut map) = DWELL_ENGINES.lock() else {
        return err_json("dwell mutex poisoned");
    };
    let Some(dwell) = map.get_mut(&handle) else {
        return err_json("invalid dwell handle");
    };

    let now_ms = v.get("nowMs").and_then(Value::as_i64).unwrap_or(0);
    let mut due: Option<String> = None;

    match op {
        "enter" => {
            let Some(id) = v.get("id").and_then(Value::as_str) else {
                return err_json("missing id");
            };
            let delay_ms = v.get("delayMs").and_then(Value::as_i64).unwrap_or(1);
            dwell.enter(id, now_ms, delay_ms);
        }
        "noteMotion" => dwell.note_motion(now_ms),
        "leave" => {
            let Some(id) = v.get("id").and_then(Value::as_str) else {
                return err_json("missing id");
            };
            dwell.leave(id);
        }
        "cancel" => dwell.cancel(),
        "setSuppressed" => {
            let val = v.get("value").and_then(Value::as_bool).unwrap_or(false);
            dwell.set_suppressed(val);
        }
        "takeDue" => {
            due = dwell.take_due(now_ms);
        }
        "snapshot" => {}
        other => return err_json(&format!("unknown dwell op: {other}")),
    }

    ok_json(json!({
        "pendingId": dwell.pending_id(),
        "isPending": dwell.is_pending(),
        "isSuppressed": dwell.is_suppressed(),
        "isArmed": dwell.is_armed(now_ms),
        "isDue": dwell.is_due(now_ms),
        "remainingMs": dwell.remaining_ms(now_ms),
        "due": due,
    }))
}
