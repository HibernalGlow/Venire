//! Thin NSH Native Module (`nshm`) facade for `NSH-43` / `NSH-45` backed directly
//! by pure `core/venire_bubbles_core` (`default-features = false`, zero FRB).
//!
//! Architecture & compatibility guarantees:
//! - Links `core/venire_bubbles_core` with `default-features = false` (zero `flutter_rust_bridge`).
//! - Legacy Flutter keeps using `core/venire_bubbles_core` with default `frb` feature untouched.
//! - Reuses the exact 5 `pub` JSON contract helpers in `venire_bubbles_core::ffi`
//!   so FRB, C-ABI, and NSH share a single state-machine truth source.

use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{LazyLock, Mutex};

use nsh_core::prelude::*;
use venire_bubbles_core::BubbleEngine;
use venire_bubbles_core::ffi::{
    create_engine_from_json, dispatch_engine_json, estimate_bytes_json, resolve_placement_json,
    snapshot_engine_json,
};

static NEXT_HANDLE: AtomicU64 = AtomicU64::new(1);
static ENGINES: LazyLock<Mutex<HashMap<u64, BubbleEngine>>> =
    LazyLock::new(|| Mutex::new(HashMap::new()));

#[native_module("venire-bubbles-nshm")]
fn native(registry: &mut Registry) {
    registry.module::<BubblesFacade>();
}

/// Stable UI-facing facade for the Venire workspace bubbles engine,
/// backed directly by pure `core/venire_bubbles_core` with zero FRB dependency.
#[module]
pub struct BubblesFacade;

#[module]
impl BubblesFacade {
    /// Creates a new `BubbleEngine` instance from JSON init config and returns its handle.
    pub fn engine_create(init_json: String) -> u64 {
        let engine = create_engine_from_json(&init_json);
        let handle = NEXT_HANDLE.fetch_add(1, Ordering::Relaxed);
        let mut map = ENGINES.lock().unwrap_or_else(|e| e.into_inner());
        map.insert(handle, engine);
        handle
    }

    /// Disposes a previously created `BubbleEngine` handle.
    pub fn engine_dispose(handle: u64) {
        let mut map = ENGINES.lock().unwrap_or_else(|e| e.into_inner());
        map.remove(&handle);
    }

    /// Dispatches a JSON command to the target `BubbleEngine` handle and returns the response + snapshot JSON.
    pub fn engine_dispatch(handle: u64, command_json: String) -> String {
        let mut map = ENGINES.lock().unwrap_or_else(|e| e.into_inner());
        let Some(engine) = map.get_mut(&handle) else {
            return "{\"ok\":false,\"error\":\"invalid engine handle\"}".to_string();
        };
        dispatch_engine_json(engine, &command_json)
    }

    /// Returns the current `BubbleEngineSnapshot` JSON for the target handle, or `{}` if disposed.
    pub fn engine_snapshot(handle: u64) -> String {
        let map = ENGINES.lock().unwrap_or_else(|e| e.into_inner());
        let Some(engine) = map.get(&handle) else {
            return "{}".to_string();
        };
        snapshot_engine_json(engine)
    }

    /// Pure placement decision for mobile/tablet/desktop bubble bar positioning.
    pub fn resolve_placement(input_json: String) -> String {
        resolve_placement_json(&input_json)
    }

    /// Pure workspace cache byte estimator for artist, novel, and special-panel workspaces.
    pub fn estimate_bytes(input_json: String) -> i64 {
        estimate_bytes_json(&input_json)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::Value;

    #[test]
    fn nshm_handle_lifecycle_dispatch_and_snapshot_match_pure_core_contract() {
        let handle = BubblesFacade::engine_create("{}".to_string());
        assert!(handle > 0);

        let resp_raw = BubblesFacade::engine_dispatch(
            handle,
            r#"{"op":"openArtist","artistId":"101","artistName":"NSHM画师"}"#.to_string(),
        );
        let resp: Value = serde_json::from_str(&resp_raw).expect("valid dispatch json");
        assert_eq!(resp["ok"], Value::Bool(true));
        assert_eq!(resp["snapshot"]["workspaces"][0]["displayTitle"], "NSHM画师");

        let snap_raw = BubblesFacade::engine_snapshot(handle);
        let snap: Value = serde_json::from_str(&snap_raw).expect("valid snapshot json");
        assert_eq!(snap["workspaces"][0]["artistId"], "101");

        BubblesFacade::engine_dispose(handle);
        assert_eq!(BubblesFacade::engine_snapshot(handle), "{}");

        let after_dispose: Value = serde_json::from_str(&BubblesFacade::engine_dispatch(
            handle,
            r#"{"op":"collapseToFeed"}"#.to_string(),
        ))
        .expect("valid error json");
        assert_eq!(after_dispose["ok"], Value::Bool(false));
        assert_eq!(after_dispose["error"], "invalid engine handle");
    }

    #[test]
    fn nshm_placement_and_byte_estimation_contracts_match_core() {
        let placement_raw = BubblesFacade::resolve_placement(
            r#"{"isPhone":true,"hasWorkspaces":true,"placement":"inTopBar","barState":"collapsed","topBarCollapsed":false,"workspaceBubblesInBottomDock":false,"isWorkspaceFocused":false}"#.to_string(),
        );
        let decision: Value = serde_json::from_str(&placement_raw).expect("valid placement json");
        let active_slots = [
            decision["showInTopBar"].as_bool().unwrap_or(false),
            decision["showInBottomDock"].as_bool().unwrap_or(false),
            decision["showFloatingCapsule"].as_bool().unwrap_or(false),
        ]
        .into_iter()
        .filter(|&v| v)
        .count();
        assert_eq!(active_slots, 1);

        let artist_bytes = BubblesFacade::estimate_bytes(
            r#"{"kind":"artist","worksCount":20,"bookmarksCount":5,"artworkTabsCount":2}"#
                .to_string(),
        );
        assert!(artist_bytes > 0);

        let fallback_bytes = BubblesFacade::estimate_bytes("invalid-json".to_string());
        assert_eq!(
            fallback_bytes,
            venire_bubbles_core::DEFAULT_WORKSPACE_BASE_BYTES
        );
    }
}
