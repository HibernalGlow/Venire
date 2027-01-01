//! Thin NSHM facade over `wulfperl::operation_binding` + `operation_binding_core`.
//!
//! Zero duplicated binding logic: every conflict check, 9-grid geometry mapping,
//! reading-direction page-turn resolution, bundle migration, and radial geometry
//! delegates directly to Rossi's existing Rust core.

use nsh_core::prelude::*;
use std::{
    sync::{Mutex, OnceLock},
    time::Instant,
};
use venire_state_core::domain::reader_bindings::{
    ActionCatalogItem, BACK, BindingConflictItem, ReaderBindingsEvent, ReaderBindingsState,
    reader_defaults,
};
use venire_state_core::domain::reader_wheel::WheelPaging;
use serde_json::{Value, json};
use wulfperl::operation_binding::{
    self, InputBinding, InputDescriptor, RadialConfig,
    factory, migration, preset::{TapPreset, tap_preset_bindings},
    radial, resolve,
    vocabulary::{InputContext, ReadingDirection},
};

fn editor_lock() -> &'static Mutex<ReaderBindingsState> {
    static STATE: OnceLock<Mutex<ReaderBindingsState>> = OnceLock::new();
    STATE.get_or_init(|| Mutex::new(ReaderBindingsState::default()))
}

fn compute_conflicts_for_values(rows: &[Value]) -> Vec<BindingConflictItem> {
    let parsed: Vec<InputBinding> = rows
        .iter()
        .filter_map(|v| serde_json::from_value::<InputBinding>(v.clone()).ok())
        .collect();
    resolve::conflicts(&parsed)
        .into_iter()
        .map(|c| {
            let v = serde_json::to_value(c).unwrap_or_default();
            BindingConflictItem {
                context: v["context"].as_str().unwrap_or_default().to_string(),
                input_key: v["inputKey"]
                    .as_str()
                    .or_else(|| v["key"].as_str())
                    .unwrap_or_default()
                    .to_string(),
                binding_ids: v["bindingIds"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(Value::as_str)
                    .map(str::to_string)
                    .collect(),
            }
        })
        .collect()
}

fn ok(data: Value) -> String {
    json!({ "ok": true, "data": data }).to_string()
}

fn err(msg: impl ToString) -> String {
    json!({ "ok": false, "error": msg.to_string() }).to_string()
}

/// Operation bindings, 3×3 nine-grid tap zones, presets, radial menu geometry,
/// and neoview/Rossi-compatible JSON bundle migration (`NSH-94`).
#[module]
pub struct OperationBinding;

#[module]
impl OperationBinding {
    /// Returns the canonical action catalog (`id`, `label`, `category`, `implemented`, etc.).
    pub fn action_catalog() -> String {
        let mut entries = operation_binding::action_catalog_entries();
        entries.push(operation_binding::vocabulary::ActionCatalogEntry {
            id: BACK, label: "返回浏览", category: "navigation", category_label: "导航", implemented: true,
        });
        match serde_json::to_value(entries) {
            Ok(v) => ok(v),
            Err(e) => err(e),
        }
    }

    /// Returns Neo default bindings (9-grid + touch + wheel + keyboard + mouse + radial slots)
    /// alongside the default radial menu geometry config.
    pub fn default_config() -> String {
        let mut bindings = json!(factory::bindings());
        reader_defaults(&mut bindings);
        let radial_cfg = radial::default_config();
        ok(json!({
            "format": migration::FORMAT,
            "version": migration::CURRENT_VERSION,
            "bindings": bindings,
            "radialConfig": radial_cfg,
            "wheelPaging": {
                "defaults": WheelPaging::default(),
                "min": WheelPaging::MIN,
                "max": WheelPaging::MAX,
            },
        }))
    }

    /// Filter a resolved wheel page turn. Positive delta advances in reading order.
    pub fn accept_wheel_page(
        session: u32,
        delta: f64,
        lines: bool,
        threshold: u32,
        interval_ms: u32,
        reverse_ms: u32,
    ) -> bool {
        static START: OnceLock<Instant> = OnceLock::new();
        let mut core = crate::core_lock().lock().unwrap_or_else(|e| e.into_inner());
        if session == 0 || core.session() != session {
            return false;
        }
        let now = START.get_or_init(Instant::now).elapsed().as_millis() as u64;
        let config = WheelPaging { threshold, interval_ms, reverse_ms };
        core.wheel.accept(now, delta, lines, config)
    }

    /// Returns preset bindings for `"neo_default"`, `"right_hand"`, or `"left_hand"`.
    pub fn preset_bindings(preset_id: String) -> String {
        let list: Vec<InputBinding> = match preset_id.trim() {
            "neo_default" | "neo-default" | "factory" => factory::bindings(),
            "right_hand" | "right-hand" => tap_preset_bindings(TapPreset::RightHand),
            "left_hand" | "left-hand" => tap_preset_bindings(TapPreset::LeftHand),
            other => return err(format!("unknown preset: {other}")),
        };
        match serde_json::to_value(list) {
            Ok(mut v) => { reader_defaults(&mut v); ok(v) },
            Err(e) => err(e),
        }
    }

    /// Maps a normalized `[0..1, 0..1]` viewport tap coordinate to the canonical 3×3 nine-grid cell ID.
    pub fn resolve_nine_grid_cell(norm_x: f64, norm_y: f64) -> String {
        // A gesture ending outside the viewport must not turn the page.
        if !(0.0..=1.0).contains(&norm_x) || !(0.0..=1.0).contains(&norm_y) {
            return ok(json!({ "area": Value::Null }));
        }
        match resolve::reader_view_area_at_point(norm_x, norm_y, 1.0, 1.0) {
            Some(area) => ok(json!({ "area": area.as_str() })),
            None => ok(json!({ "area": Value::Null })),
        }
    }

    /// Resolves an input descriptor against bindings, active contexts, and reading direction (`ltr` | `rtl`).
    pub fn resolve_input(
        bindings_json: String,
        input_json: String,
        contexts_json: String,
        reading_direction: String,
    ) -> String {
        let bindings: Vec<InputBinding> = match serde_json::from_str(&bindings_json) {
            Ok(b) => b,
            Err(e) => return err(format!("invalid bindings JSON: {e}")),
        };
        let input: InputDescriptor = match serde_json::from_str(&input_json) {
            Ok(i) => i,
            Err(e) => return err(format!("invalid input descriptor JSON: {e}")),
        };
        let ctx_names: Vec<String> = serde_json::from_str(&contexts_json).unwrap_or_else(|_| vec!["reader".into()]);
        let contexts: Vec<InputContext> = ctx_names
            .iter()
            .filter_map(|name| InputContext::parse(name))
            .collect();
        let direction = parse_reading_direction(&reading_direction);

        let Some(matched) = resolve::resolve(&bindings, &input, &contexts) else {
            return ok(json!({ "matched": false, "action": Value::Null, "pageTurn": Value::Null }));
        };
        let page_turn = resolve::resolve_page_turn(&matched.action, direction).map(|pt| match pt {
            resolve::PageTurn::Next => "next",
            resolve::PageTurn::Previous => "previous",
        });
        ok(json!({
            "matched": true,
            "bindingId": matched.id,
            "context": matched.context,
            "action": matched.action,
            "followUpActions": matched.follow_up_actions,
            "pageTurn": page_turn,
        }))
    }

    /// Detects same-context input conflicts (conflicts block saving).
    pub fn check_conflicts(bindings_json: String) -> String {
        let bindings: Vec<InputBinding> = match serde_json::from_str(&bindings_json) {
            Ok(b) => b,
            Err(e) => return err(format!("invalid bindings JSON: {e}")),
        };
        let found = resolve::conflicts(&bindings);
        match serde_json::to_value(found) {
            Ok(v) => ok(json!({ "conflicts": v, "valid": v.as_array().is_some_and(|a| a.is_empty()) })),
            Err(e) => err(e),
        }
    }

    /// Validates and migrates an imported JSON binding bundle (neoview / Rossi compatible).
    pub fn validate_and_migrate_bundle(bundle_json: String) -> String {
        let raw: Value = match serde_json::from_str(&bundle_json) {
            Ok(v) => v,
            Err(e) => return err(format!("invalid bundle JSON: {e}")),
        };
        match migration::migrate_with_report(raw) {
            Ok(mut res) => {
                reader_defaults(&mut res.document["bindings"]);
                let conflicts = res
                    .document
                    .get("bindings")
                    .and_then(|v| serde_json::from_value::<Vec<InputBinding>>(v.clone()).ok())
                    .map(|b| resolve::conflicts(&b))
                    .unwrap_or_default();
                ok(json!({
                    "document": res.document,
                    "report": res.report,
                    "conflicts": conflicts,
                }))
            }
            Err(e) => err(e),
        }
    }

    /// Computes radial menu slot layout geometry (shared source of truth with hit testing).
    pub fn radial_layout(config_json: String) -> String {
        let cfg: RadialConfig = match parse_radial_config(&config_json) {
            Ok(c) => c,
            Err(e) => return err(e),
        };
        let Some(menu) = cfg.active_menu() else {
            return ok(json!({ "slots": [] }));
        };
        let slots = radial::slot_layout(&cfg, menu);
        ok(json!({ "menuId": menu.id, "slots": slots }))
    }

    /// Hit-tests pointer offset `(dx, dy)` relative to radial menu center.
    pub fn radial_hit_test(config_json: String, dx: f64, dy: f64) -> String {
        let cfg: RadialConfig = match parse_radial_config(&config_json) {
            Ok(c) => c,
            Err(e) => return err(e),
        };
        let Some(menu) = cfg.active_menu() else {
            return ok(json!({ "hit": Value::Null }));
        };
        let hit = radial::slot_at(&cfg, menu, dx as f32, dy as f32);
        ok(json!({ "hit": hit }))
    }

    /// Dispatches a `ReaderBindingsEvent` into the Rust Crux `ReaderBindingsState`
    /// and automatically recomputes `wulfperl::operation_binding::resolve::conflicts`.
    pub fn editor_dispatch(event_json: String) -> String {
        let event: ReaderBindingsEvent = match serde_json::from_str(&event_json) {
            Ok(ev) => ev,
            Err(e) => return err(format!("invalid editor event JSON: {e}")),
        };
        let mut state = editor_lock().lock().unwrap_or_else(|e| e.into_inner());
        let is_save = matches!(event, ReaderBindingsEvent::MarkSaved);
        if is_save {
            state.conflicts = compute_conflicts_for_values(&state.bindings);
        }
        let effects = match state.apply(event) {
            Ok(eff) => eff,
            Err(e) => return err(e.to_string()),
        };
        if !is_save {
            state.conflicts = compute_conflicts_for_values(&state.bindings);
        }
        let view = state.view();
        ok(json!({
            "view": view,
            "effects": effects,
        }))
    }

    /// Returns the current immutable `Revisioned<ReaderBindingsView>` snapshot.
    pub fn editor_view_model() -> String {
        let mut state = editor_lock().lock().unwrap_or_else(|e| e.into_inner());
        if state.catalog.is_empty() {
            let mut default_bindings = json!(factory::bindings());
            reader_defaults(&mut default_bindings);
            let bindings = default_bindings.as_array().cloned().unwrap_or_default();
            let radial_cfg = serde_json::to_value(radial::default_config()).unwrap_or_default();
            let mut catalog_entries = operation_binding::action_catalog_entries();
            catalog_entries.push(operation_binding::vocabulary::ActionCatalogEntry {
                id: BACK,
                label: "返回浏览",
                category: "navigation",
                category_label: "导航",
                implemented: true,
            });
            let catalog: Vec<ActionCatalogItem> = catalog_entries
                .into_iter()
                .map(|e| ActionCatalogItem {
                    id: e.id.to_string(),
                    label: e.label.to_string(),
                    category: e.category.to_string(),
                    category_label: e.category_label.to_string(),
                    implemented: e.implemented,
                })
                .collect();
            let conflicts = compute_conflicts_for_values(&bindings);
            let _ = state.apply(ReaderBindingsEvent::Hydrate {
                bindings,
                radial_config: radial_cfg,
                catalog,
                bindings_runtime: true,
                invert_wheel_direction: false,
                wheel_paging: WheelPaging::default(),
                conflicts,
            });
        }
        ok(json!(state.view()))
    }

    /// Exports the current working bundle (bindings + radialConfig + wheelPaging) as JSON.
    pub fn editor_export_bundle() -> String {
        let state = editor_lock().lock().unwrap_or_else(|e| e.into_inner());
        let doc = json!({
            "format": migration::FORMAT,
            "version": migration::CURRENT_VERSION,
            "bindings": state.bindings,
            "radialConfig": state.radial_config,
            "wheelPaging": state.wheel_paging,
            "bindingsRuntime": state.bindings_runtime,
            "invertWheelDirection": state.invert_wheel_direction,
        });
        let pretty = serde_json::to_string_pretty(&doc).unwrap_or_else(|_| doc.to_string());
        ok(json!({
            "json": pretty,
            "bindings": state.bindings,
            "radialConfig": state.radial_config,
            "wheelPaging": state.wheel_paging,
            "bindingsRuntime": state.bindings_runtime,
            "invertWheelDirection": state.invert_wheel_direction,
        }))
    }
}

fn parse_reading_direction(raw: &str) -> ReadingDirection {
    match raw.trim().to_ascii_lowercase().as_str() {
        "rtl" | "right-to-left" | "right_to_left" => ReadingDirection::RightToLeft,
        "ltr" | "left-to-right" | "left_to_right" => ReadingDirection::LeftToRight,
        other => ReadingDirection::parse(other).unwrap_or(ReadingDirection::LeftToRight),
    }
}

fn parse_radial_config(config_json: &str) -> Result<RadialConfig, String> {
    if config_json.trim().is_empty() {
        return Ok(radial::default_config());
    }
    serde_json::from_str(config_json).map_err(|e| format!("invalid radial config JSON: {e}"))
}

#[cfg(test)]
mod tests {
    use super::OperationBinding;
    use serde_json::{Value, json};

    fn data_of(raw: String) -> Value {
        let v: Value = serde_json::from_str(&raw).unwrap();
        assert_eq!(v["ok"], true, "unexpected error: {v}");
        v["data"].clone()
    }

    #[test]
    fn reader_secondary_returns_and_can_be_rebound() {
        let defaults = data_of(OperationBinding::default_config());
        let resolve = |rows: &Value| data_of(OperationBinding::resolve_input(
            rows.to_string(),r#"{"device":"mouse","button":2,"action":"press"}"#.into(),
            r#"["reader","global"]"#.into(),"ltr".into()
        ));
        assert_eq!(resolve(&defaults["bindings"])["action"], "reader.back");
        let mut rows = defaults["bindings"].clone();
        let row = rows.as_array_mut().unwrap().iter_mut().find(|r| r["action"] == "reader.back").unwrap();
        row["action"] = json!("radial.open-default");
        super::reader_defaults(&mut rows);
        assert_eq!(resolve(&rows)["action"], "radial.open-default");
        assert!(data_of(OperationBinding::action_catalog()).as_array().unwrap().iter().any(|entry| entry["id"] == "reader.back"));
    }

    #[test]
    fn nine_grid_maps_all_nine_cells_accurately() {
        let cases = [
            (0.1, 0.1, "top-left"),
            (0.5, 0.1, "top-center"),
            (0.9, 0.1, "top-right"),
            (0.1, 0.5, "middle-left"),
            (0.5, 0.5, "middle-center"),
            (0.9, 0.5, "middle-right"),
            (0.1, 0.9, "bottom-left"),
            (0.5, 0.9, "bottom-center"),
            (0.9, 0.9, "bottom-right"),
        ];
        for (x, y, expected) in cases {
            let d = data_of(OperationBinding::resolve_nine_grid_cell(x, y));
            assert_eq!(d["area"], expected, "coord ({x}, {y})");
        }
        // Out-of-bounds and non-finite coordinates must return null.
        for (x, y) in [(-0.05, 0.5), (1.05, 0.5), (0.5, -0.1), (0.5, 1.2), (f64::NAN, 0.5)] {
            let d = data_of(OperationBinding::resolve_nine_grid_cell(x, y));
            assert!(d["area"].is_null(), "expected null for ({x}, {y}), got {d}");
        }
    }

    #[test]
    fn direction_flips_spatial_page_turn_semantics() {
        let bindings = data_of(OperationBinding::preset_bindings("right_hand".into())).to_string();
        let right_tap = json!({
            "device": "mouse",
            "area": "middle-right",
            "button": 0,
            "action": "click"
        })
        .to_string();
        for dir in ["ltr", "left-to-right"] {
            let ltr = data_of(OperationBinding::resolve_input(
                bindings.clone(),
                right_tap.clone(),
                json!(["reader"]).to_string(),
                dir.into(),
            ));
            assert_eq!(ltr["matched"], true);
            assert_eq!(ltr["pageTurn"], "next", "dir={dir}");
        }

        for dir in ["rtl", "right-to-left"] {
            let rtl = data_of(OperationBinding::resolve_input(
                bindings.clone(),
                right_tap.clone(),
                json!(["reader"]).to_string(),
                dir.into(),
            ));
            assert_eq!(rtl["matched"], true);
            assert_eq!(rtl["pageTurn"], "previous", "dir={dir}");
        }
    }

    #[test]
    fn check_conflicts_detects_same_context_and_allows_cross_context() {
        let dup = json!([
            {
                "id": "a",
                "action": "reader.next-page",
                "context": "reader",
                "enabled": true,
                "input": { "device": "keyboard", "code": "KeyJ" }
            },
            {
                "id": "b",
                "action": "reader.previous-page",
                "context": "reader",
                "enabled": true,
                "input": { "device": "keyboard", "code": "KeyJ" }
            }
        ])
        .to_string();
        let res = data_of(OperationBinding::check_conflicts(dup));
        assert_eq!(res["valid"], false);
        assert!(!res["conflicts"].as_array().unwrap().is_empty());

        let cross_ctx = json!([
            {
                "id": "a",
                "action": "reader.next-page",
                "context": "reader",
                "enabled": true,
                "input": { "device": "keyboard", "code": "KeyJ" }
            },
            {
                "id": "b",
                "action": "reader.toggle-controls",
                "context": "modal",
                "enabled": true,
                "input": { "device": "keyboard", "code": "KeyJ" }
            }
        ])
        .to_string();
        let cross_res = data_of(OperationBinding::check_conflicts(cross_ctx));
        assert_eq!(cross_res["valid"], true);
        assert!(cross_res["conflicts"].as_array().unwrap().is_empty());
    }

    #[test]
    fn bundle_migration_roundtrips_default_config_and_rejects_invalid_json() {
        let defaults = data_of(OperationBinding::default_config());
        let bundle = json!({
            "format": defaults["format"],
            "version": defaults["version"],
            "bindings": defaults["bindings"],
        })
        .to_string();
        let migrated = data_of(OperationBinding::validate_and_migrate_bundle(bundle));
        assert!(migrated["document"]["bindings"].as_array().unwrap().len() >= 10);
        assert_eq!(migrated["conflicts"].as_array().unwrap().len(), 0);

        let bad: Value = serde_json::from_str(&OperationBinding::validate_and_migrate_bundle(
            "{not-json".into(),
        ))
        .unwrap();
        assert_eq!(bad["ok"], false);
    }

    #[test]
    fn radial_layout_and_hit_test_share_geometry() {
        let layout = data_of(OperationBinding::radial_layout(String::new()));
        let slots = layout["slots"].as_array().unwrap();
        assert!(!slots.is_empty());
        // Center hole must miss.
        let miss = data_of(OperationBinding::radial_hit_test(String::new(), 0.0, 0.0));
        assert!(miss["hit"].is_null());
        // Outside outer radius must miss.
        let far = data_of(OperationBinding::radial_hit_test(String::new(), 0.0, -500.0));
        assert!(far["hit"].is_null());
        // Top-right of ring 1 (startAngle=-90, inner=40, radius=120, slot 0 spans [-90, -45)):
        // mid angle = -67.5 deg, r = 80 -> dx ≈ 30.6, dy ≈ -73.9.
        let hit = data_of(OperationBinding::radial_hit_test(String::new(), 30.6, -73.9));
        assert!(!hit["hit"].is_null(), "expected ring-1 hit, got {hit}");
        assert_eq!(hit["hit"]["level"], 1);
        assert_eq!(hit["hit"]["index"], 0);
    }

    #[test]
    fn action_catalog_exposes_canonical_reader_and_radial_actions() {
        let catalog = data_of(OperationBinding::action_catalog());
        let arr = catalog.as_array().unwrap();
        assert!(arr.iter().any(|e| e["id"] == "reader.page-left"));
        assert!(arr.iter().any(|e| e["id"] == "reader.toggle-controls"));
        assert!(arr.iter().any(|e| e["id"] == "radial.open-default"));
    }

    #[test]
    fn crux_editor_facade_computes_live_conflicts_and_blocks_save() {
        let vm = data_of(OperationBinding::editor_view_model());
        assert!(vm["revision"].as_u64().unwrap_or(0) >= 1);
        assert!(vm["data"]["visibleActions"].as_array().unwrap().len() >= 10);

        let add_a = json!({
            "op": "update_binding",
            "binding": {
                "id": "test-conflict-a",
                "action": "reader.next-page",
                "context": "reader",
                "enabled": true,
                "input": { "device": "keyboard", "code": "F19" }
            }
        });
        let _ = data_of(OperationBinding::editor_dispatch(add_a.to_string()));

        let add_b = json!({
            "op": "update_binding",
            "binding": {
                "id": "test-conflict-b",
                "action": "reader.previous-page",
                "context": "reader",
                "enabled": true,
                "input": { "device": "keyboard", "code": "F19" }
            }
        });
        let after = data_of(OperationBinding::editor_dispatch(add_b.to_string()));
        assert_eq!(after["view"]["data"]["canSave"], false);
        assert!(after["view"]["data"]["conflictCount"].as_u64().unwrap() >= 1);

        let blocked: Value = serde_json::from_str(&OperationBinding::editor_dispatch(
            json!({ "op": "mark_saved" }).to_string(),
        ))
        .unwrap();
        assert_eq!(blocked["ok"], false);

        let _ = data_of(OperationBinding::editor_dispatch(
            json!({ "op": "remove_binding", "binding_id": "test-conflict-a" }).to_string(),
        ));
        let _ = data_of(OperationBinding::editor_dispatch(
            json!({ "op": "remove_binding", "binding_id": "test-conflict-b" }).to_string(),
        ));
        let exported = data_of(OperationBinding::editor_export_bundle());
        assert!(exported["json"].as_str().unwrap().contains("bindings"));
    }
}
