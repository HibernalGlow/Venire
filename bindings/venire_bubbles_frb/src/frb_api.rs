use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{LazyLock, Mutex};

use bubbles_core::engine::BubbleEngine;
use bubbles_core::ffi::{
    create_engine_from_json, dispatch_engine_json, estimate_bytes_json, resolve_placement_json,
    snapshot_engine_json,
};

static NEXT_HANDLE: AtomicU64 = AtomicU64::new(1);
static ENGINES: LazyLock<Mutex<HashMap<u64, BubbleEngine>>> =
    LazyLock::new(|| Mutex::new(HashMap::new()));

#[flutter_rust_bridge::frb(init)]
pub fn init_venire_bubbles_frb() {
    flutter_rust_bridge::setup_default_user_utils();
}

#[flutter_rust_bridge::frb(sync)]
pub fn bubbles_engine_create(init_json: String) -> u64 {
    let engine = create_engine_from_json(&init_json);
    let handle = NEXT_HANDLE.fetch_add(1, Ordering::Relaxed);
    if let Ok(mut map) = ENGINES.lock() {
        map.insert(handle, engine);
    }
    handle
}

#[flutter_rust_bridge::frb(sync)]
pub fn bubbles_engine_dispose(handle: u64) {
    if let Ok(mut map) = ENGINES.lock() {
        map.remove(&handle);
    }
}

#[flutter_rust_bridge::frb(sync)]
pub fn bubbles_engine_dispatch(handle: u64, command_json: String) -> String {
    let Ok(mut map) = ENGINES.lock() else {
        return "{\"ok\":false,\"error\":\"engine mutex poisoned\"}".to_string();
    };
    let Some(engine) = map.get_mut(&handle) else {
        return "{\"ok\":false,\"error\":\"invalid engine handle\"}".to_string();
    };
    dispatch_engine_json(engine, &command_json)
}

#[flutter_rust_bridge::frb(sync)]
pub fn bubbles_engine_snapshot(handle: u64) -> String {
    let Ok(map) = ENGINES.lock() else {
        return "{}".to_string();
    };
    let Some(engine) = map.get(&handle) else {
        return "{}".to_string();
    };
    snapshot_engine_json(engine)
}

#[flutter_rust_bridge::frb(sync)]
pub fn bubbles_resolve_placement(input_json: String) -> String {
    resolve_placement_json(&input_json)
}

#[flutter_rust_bridge::frb(sync)]
pub fn bubbles_estimate_bytes(input_json: String) -> i64 {
    estimate_bytes_json(&input_json)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn frb_api_handle_lifecycle_and_dispatch_work() {
        let handle = bubbles_engine_create("{}".to_string());
        assert!(handle > 0);
        let resp = bubbles_engine_dispatch(
            handle,
            r#"{"op":"openArtist","artistId":"101","artistName":"FRB画师"}"#.to_string(),
        );
        assert!(resp.contains("\"ok\":true"));
        assert!(resp.contains("FRB画师"));
        let snap = bubbles_engine_snapshot(handle);
        assert!(snap.contains("FRB画师"));
        bubbles_engine_dispose(handle);
        let after = bubbles_engine_snapshot(handle);
        assert_eq!(after, "{}");
    }
}
