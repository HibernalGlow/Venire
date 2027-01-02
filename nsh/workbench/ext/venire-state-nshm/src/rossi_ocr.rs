//! Thin NSHM session adapter for `core/venire_state_core::domain::rossi_ocr` (`NSH-98`).
//!
//! Exposes a zero-per-frame-RPC session lifecycle (`create_session`, `snapshot`,
//! `close`, plus all `RossiOcrEvent` variants) backed by `SessionRegistry<RossiOcrState>`
//! and the framework-agnostic Rust Core.
//!
//! Hard boundaries:
//! - Lock is released before JSON serialization (`wire::encode`).
//! - Disposed session handles are never rebound; late events are ignored.
//! - API keys are never stored or echoed.

use crate::sessions::SessionRegistry;
use serde_json::{Value, json};
use venire_state_core::domain::rossi_ocr::{OcrLanguageConfig, RossiOcrEvent, RossiOcrState, RossiOcrView};

static SESSIONS: SessionRegistry<RossiOcrState> = SessionRegistry::new();

pub(super) fn request(raw: &str) -> Result<Value, String> {
    let req: Value = serde_json::from_str(raw).map_err(|e| format!("invalid json: {e}"))?;
    let op = req
        .get("op")
        .and_then(Value::as_str)
        .ok_or_else(|| "missing op".to_string())?;

    match op {
        "create_session" => {
            let mut state = RossiOcrState::default();
            if let Some(cfg_val) = req.get("config") {
                let cfg: OcrLanguageConfig = serde_json::from_value(cfg_val.clone())
                    .map_err(|e| format!("invalid ocr config: {e}"))?;
                state.validate(&RossiOcrEvent::SetConfig { config: cfg.clone() })
                    .map_err(|e| e.to_string())?;
                state.config = cfg;
            }
            let view = state.view();
            let session_id = SESSIONS.insert(state);
            Ok(json!({
                "ok": true,
                "changed": false,
                "sessionId": session_id,
                "view": view,
            }))
        }
        "close" => {
            let session_id = req
                .get("sessionId")
                .and_then(Value::as_u64)
                .ok_or_else(|| "missing sessionId".to_string())?;
            let closed = SESSIONS.dispose_checked(session_id);
            Ok(json!({ "ok": true, "closed": closed, "sessionId": session_id }))
        }
        "snapshot" => {
            let session_id = req
                .get("sessionId")
                .and_then(Value::as_u64)
                .ok_or_else(|| "missing sessionId".to_string())?;
            let view: RossiOcrView = SESSIONS
                .with_session(session_id, |state| state.view())
                .ok_or_else(|| format!("unknown rossi_ocr sessionId: {session_id}"))?;
            Ok(json!({
                "ok": true,
                "changed": false,
                "sessionId": session_id,
                "view": view,
            }))
        }
        _ => {
            let session_id = req
                .get("sessionId")
                .and_then(Value::as_u64)
                .ok_or_else(|| "missing sessionId".to_string())?;
            let event: RossiOcrEvent = serde_json::from_value(req)
                .map_err(|e| format!("invalid rossi_ocr event: {e}"))?;
            let (changed, view) = SESSIONS
                .with_session(session_id, |state| {
                    state.validate(&event).map_err(|e| e.to_string())?;
                    let changed = state.apply(event);
                    Ok::<(bool, RossiOcrView), String>((changed, state.view()))
                })
                .ok_or_else(|| format!("unknown rossi_ocr sessionId: {session_id}"))??;
            Ok(json!({
                "ok": true,
                "changed": changed,
                "sessionId": session_id,
                "view": view,
            }))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_block(id: u32) -> Value {
        json!({
            "id": id,
            "x": 0.1,
            "y": 0.12,
            "width": 0.25,
            "height": 0.14,
            "sourceText": "待て！",
            "translatedText": "等等！",
            "vertical": true,
        })
    }

    #[test]
    fn rossi_ocr_session_cache_epoch_and_fallback_round_trip() {
        let created = request(&json!({ "op": "create_session" }).to_string()).unwrap();
        let sid = created["sessionId"].as_u64().unwrap();
        assert_eq!(created["ok"], true);

        let opened = request(
            &json!({
                "op": "open_book",
                "sessionId": sid,
                "book_key": "bika:42",
                "chapter_id": "ch1",
                "page_index": 0,
                "total_pages": 4
            })
            .to_string(),
        )
        .unwrap();
        let ep1 = opened["view"]["session_epoch"].as_u64().unwrap();

        request(
            &json!({
                "op": "set_page_enabled",
                "sessionId": sid,
                "enabled": true
            })
            .to_string(),
        )
        .unwrap();

        let completed = request(
            &json!({
                "op": "complete_page",
                "sessionId": sid,
                "epoch": ep1,
                "page_index": 0,
                "blocks": [sample_block(0)],
                "skipped_inpaint": false,
                "updated_at_ms": 1000
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(completed["view"]["overlay_visible"], true);

        // Turn away and back -> cache hit without refetch.
        request(&json!({ "op": "turn_page", "sessionId": sid, "page_index": 1 }).to_string())
            .unwrap();
        let back = request(
            &json!({ "op": "turn_page", "sessionId": sid, "page_index": 0 }).to_string(),
        )
        .unwrap();
        assert_eq!(back["view"]["cache_hit"], true);
        assert_eq!(back["view"]["blocks"].as_array().unwrap().len(), 1);

        // Original preview pauses overlay and restores when turned off.
        let paused = request(
            &json!({ "op": "set_original_preview", "sessionId": sid, "enabled": true }).to_string(),
        )
        .unwrap();
        assert_eq!(paused["view"]["blocked_by_original_preview"], true);
        assert_eq!(paused["view"]["overlay_visible"], false);

        // Switch book -> epoch bumps and stale completion is ignored.
        let switched = request(
            &json!({
                "op": "open_book",
                "sessionId": sid,
                "book_key": "bika:99",
                "chapter_id": "ch1",
                "page_index": 0,
                "total_pages": 2
            })
            .to_string(),
        )
        .unwrap();
        let ep2 = switched["view"]["session_epoch"].as_u64().unwrap();
        assert!(ep2 > ep1);

        let stale = request(
            &json!({
                "op": "complete_page",
                "sessionId": sid,
                "epoch": ep1,
                "page_index": 0,
                "blocks": [sample_block(9)],
                "skipped_inpaint": false,
                "updated_at_ms": 2000
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(stale["changed"], false);
        assert_eq!(stale["view"]["blocks"].as_array().unwrap().len(), 0);

        // Offline fallback keeps page readable.
        let fb = request(
            &json!({
                "op": "fallback_page",
                "sessionId": sid,
                "epoch": ep2,
                "page_index": 0,
                "reason": "offline",
                "error": "offline"
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(fb["view"]["page_status"], "fallback_original");
        assert_eq!(fb["view"]["fallback_reason"], "offline");

        // Close ignores late events.
        let closed = request(&json!({ "op": "close", "sessionId": sid }).to_string()).unwrap();
        assert_eq!(closed["closed"], true);
        assert!(
            request(&json!({ "op": "snapshot", "sessionId": sid }).to_string()).is_err()
        );
    }
}
