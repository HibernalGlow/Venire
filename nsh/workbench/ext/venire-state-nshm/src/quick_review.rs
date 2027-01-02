//! Thin NSHM session adapter for `core/venire_state_core::domain::quick_review` (`NSH-71`).
//!
//! Exposes a zero-per-frame-RPC session lifecycle (`create_session`, `snapshot`,
//! `dispatch`, `close`) backed purely by the framework-agnostic Rust Core.

use std::collections::BTreeMap;
use std::sync::{
    LazyLock, Mutex,
    atomic::{AtomicU64, Ordering},
};

use serde_json::{Value, json};
use venire_state_core::domain::quick_review::{QuickReviewState, dispatch};

static NEXT_SESSION_ID: AtomicU64 = AtomicU64::new(1);
static SESSIONS: LazyLock<Mutex<BTreeMap<u64, QuickReviewState>>> =
    LazyLock::new(|| Mutex::new(BTreeMap::new()));

pub(super) fn request(raw: &str) -> Result<Value, String> {
    let req: Value = serde_json::from_str(raw).map_err(|e| format!("invalid json: {e}"))?;
    let op = req
        .get("op")
        .and_then(Value::as_str)
        .ok_or_else(|| "missing op".to_string())?;

    match op {
        "create_session" => {
            let account_id = req.get("accountId").and_then(Value::as_i64).unwrap_or(0);
            let mut state = QuickReviewState::new(account_id);
            if let Some(use_stack) = req.get("useStackMode").and_then(Value::as_bool) {
                state.use_stack_mode = use_stack;
            }
            if let Some(auto_adv) = req.get("autoAdvance").and_then(Value::as_bool) {
                state.auto_advance = auto_adv;
            }
            if let Some(seed) = req.get("state") {
                state.restore_from_json(Some(seed), account_id)?;
            }
            let session_id = NEXT_SESSION_ID.fetch_add(1, Ordering::Relaxed);
            let mut out = state.view_summary();
            out["ok"] = Value::Bool(true);
            out["sessionId"] = json!(session_id);
            SESSIONS
                .lock()
                .map_err(|_| "session lock poisoned".to_string())?
                .insert(session_id, state);
            Ok(out)
        }
        "close" => {
            let session_id = req
                .get("sessionId")
                .and_then(Value::as_u64)
                .ok_or_else(|| "missing sessionId".to_string())?;
            let removed = SESSIONS
                .lock()
                .map_err(|_| "session lock poisoned".to_string())?
                .remove(&session_id)
                .is_some();
            Ok(json!({ "ok": true, "closed": removed, "sessionId": session_id }))
        }
        _ => {
            let session_id = req
                .get("sessionId")
                .and_then(Value::as_u64)
                .ok_or_else(|| "missing sessionId".to_string())?;
            let mut guard = SESSIONS
                .lock()
                .map_err(|_| "session lock poisoned".to_string())?;
            let state = guard
                .get_mut(&session_id)
                .ok_or_else(|| format!("unknown quick_review sessionId: {session_id}"))?;
            let mut out = dispatch(state, &req)?;
            out["sessionId"] = json!(session_id);
            Ok(out)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quick_review_nshm_session_lifecycle_round_trip() {
        let created = request(
            &json!({
                "op": "create_session",
                "accountId": 99,
                "useStackMode": true,
                "autoAdvance": false
            })
            .to_string(),
        )
        .unwrap();
        let sid = created["sessionId"].as_u64().unwrap();
        assert_eq!(created["ok"], true);
        assert_eq!(created["useStackMode"], true);

        let started = request(
            &json!({
                "op": "start_batch",
                "sessionId": sid,
                "candidates": ["10", "20"]
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(started["totalCount"], 2);
        assert_eq!(started["revision"], 1);

        let seen = request(
            &json!({
                "op": "mark_seen",
                "sessionId": sid,
                "workId": "10",
                "pageIndex": 0,
                "pageCount": 1
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(seen["reviewedCount"], 1);

        let completed = request(
            &json!({
                "op": "complete_batch",
                "sessionId": sid,
                "candidates": ["30"]
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(completed["changed"], true);
        assert_eq!(completed["reviewedCount"], 2);

        let undone = request(
            &json!({
                "op": "undo",
                "sessionId": sid
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(undone["changed"], true);
        assert_eq!(undone["reviewedCount"], 1);

        let closed = request(
            &json!({
                "op": "close",
                "sessionId": sid
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(closed["closed"], true);
        assert!(
            request(&json!({ "op": "snapshot", "sessionId": sid }).to_string()).is_err()
        );
    }
}
