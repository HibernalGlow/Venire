//! Isolated NSH Native Module (`nshm`) session adapter for `mobile_adapt` (NSH-42).
//!
//! Delegates all tab filtering, legacy `wulfperl` fallback, Android Freya path
//! validation, 8-level Predictive Back state machine, and Safe Area/IME math to
//! the framework-agnostic `core/venire_state_core::domain::mobile_adapt` slice.

use crate::sessions::SessionRegistry;
use serde::{Deserialize, Serialize};
use venire_state_core::domain::mobile_adapt::{
    MobileAdaptEvent, MobileAdaptState, TabFilterInput, filter_nav_tabs, normalize_nav_tab_id,
    resolve_startup_tab,
};

static SESSIONS: SessionRegistry<MobileAdaptState> = SessionRegistry::new();

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct NormalizeTabRequest {
    raw: Option<String>,
    include_wulfperl: bool,
    #[serde(default)]
    allowed_tabs: Vec<String>,
    #[serde(default)]
    fallback: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ResolveStartupTabRequest {
    session_tab: Option<String>,
    home_tab: Option<String>,
    archetype_home: Option<String>,
    #[serde(default)]
    visible_tabs: Vec<String>,
    include_wulfperl: bool,
    #[serde(default)]
    allowed_tabs: Vec<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DispatchEnvelope<T> {
    ok: bool,
    revision: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    result: Option<T>,
    view: venire_state_core::domain::mobile_adapt::MobileAdaptView,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

pub fn create() -> u64 {
    SESSIONS.create()
}

pub fn dispose(id: u64) {
    SESSIONS.dispose(id)
}

pub fn dispatch(id: u64, request_json: &str) -> String {
    let event: MobileAdaptEvent = match serde_json::from_str(request_json) {
        Ok(ev) => ev,
        Err(err) => {
            return serde_json::json!({
                "ok": false,
                "error": format!("invalid mobile_adapt event: {err}")
            })
            .to_string();
        }
    };
    SESSIONS
        .dispatch(id, |state| match state.apply(event) {
            Ok(step) => {
                let env = DispatchEnvelope {
                    ok: true,
                    revision: state.revision,
                    result: step,
                    view: state.view(),
                    error: None,
                };
                Some(serde_json::to_string(&env).unwrap_or_default())
            }
            Err(err) => {
                let env = DispatchEnvelope::<serde_json::Value> {
                    ok: false,
                    revision: state.revision,
                    result: None,
                    view: state.view(),
                    error: Some(err),
                };
                Some(serde_json::to_string(&env).unwrap_or_default())
            }
        })
        .unwrap_or_default()
}

pub fn view(id: u64) -> String {
    SESSIONS
        .dispatch(id, |state| {
            Some(serde_json::to_string(&state.view()).unwrap_or_default())
        })
        .unwrap_or_default()
}

pub fn filter_tabs(request_json: &str) -> String {
    match serde_json::from_str::<TabFilterInput>(request_json) {
        Ok(input) => serde_json::json!({
            "ok": true,
            "tabs": filter_nav_tabs(&input)
        })
        .to_string(),
        Err(err) => serde_json::json!({
            "ok": false,
            "error": format!("invalid filter_tabs request: {err}")
        })
        .to_string(),
    }
}

pub fn normalize_tab(request_json: &str) -> String {
    match serde_json::from_str::<NormalizeTabRequest>(request_json) {
        Ok(req) => serde_json::json!({
            "ok": true,
            "tab": normalize_nav_tab_id(
                req.raw.as_deref(),
                req.include_wulfperl,
                &req.allowed_tabs,
                &req.fallback
            )
        })
        .to_string(),
        Err(err) => serde_json::json!({
            "ok": false,
            "error": format!("invalid normalize_tab request: {err}")
        })
        .to_string(),
    }
}

pub fn resolve_startup_tab_json(request_json: &str) -> String {
    match serde_json::from_str::<ResolveStartupTabRequest>(request_json) {
        Ok(req) => serde_json::json!({
            "ok": true,
            "tab": resolve_startup_tab(
                req.session_tab.as_deref(),
                req.home_tab.as_deref(),
                req.archetype_home.as_deref(),
                &req.visible_tabs,
                req.include_wulfperl,
                &req.allowed_tabs
            )
        })
        .to_string(),
        Err(err) => serde_json::json!({
            "ok": false,
            "error": format!("invalid resolve_startup_tab request: {err}")
        })
        .to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mobile_adapt_facade_isolates_sessions_and_tracks_revision() {
        let a = create();
        let b = create();
        assert_ne!(a, b);

        let sa = dispatch(
            a,
            r#"{"type":"updateSafeArea","top":28,"right":0,"bottom":24,"left":0}"#,
        );
        assert!(sa.contains(r#""ok":true"#));
        assert!(sa.contains(r#""revision":1"#));
        assert!(sa.contains(r#""dockBottomOffset":32"#));
        assert!(sa.contains(r#""contentBottomPadding":108"#));

        let bad = dispatch(
            a,
            r#"{"type":"initAndroidPaths","files_dir":"relative","shared_root":"","has_storage_permission":false}"#,
        );
        assert!(bad.contains(r#""ok":false"#));
        assert!(bad.contains(r#""revision":1"#));

        let view_b = view(b);
        assert!(view_b.contains(r#""revision":0"#));
        assert!(view_b.contains(r#""dockBottomOffset":14"#));

        let tabs = filter_tabs(
            r#"{"rawOrder":["recommend","wulfperl","discover","me"],"rawHidden":[],"allowedTabs":[],"defaultOrder":["recommend","me"],"includeWulfperl":false,"maxSlots":5}"#,
        );
        assert_eq!(tabs, r#"{"ok":true,"tabs":["recommend","discover","me"]}"#);

        let norm = normalize_tab(
            r#"{"raw":"wulfperl","includeWulfperl":false,"allowedTabs":["recommend","wulfperl"],"fallback":"recommend"}"#,
        );
        assert_eq!(norm, r#"{"ok":true,"tab":"recommend"}"#);

        dispose(a);
        assert!(dispatch(a, r#"{"type":"updateKeyboardHeight","height":120}"#).is_empty());
        dispose(b);
    }
}
