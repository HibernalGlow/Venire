//! Strongly-typed NSH Native Module (`nshm`) facade for `venire_timeline_core` (`NSH-49`).
//!
//! Executes timeline bucketing, query filtering, sorting, active-artist
//! aggregation, and unified pagination cursor transitions directly in Rust
//! Core (zero IPC/JS hot-path overhead, works even when `libptilo_uniffi` is
//! offline), while forwarding persisted per-scope timeline config reads/writes
//! to `ptilo-engine` (`timeline.get_config` / `timeline.set_config`).

use nsh_core::prelude::*;
use serde::Deserialize;
use venire_timeline_core::{
    SearchTimelineEntryInput, TimelineBucketer, TimelineConfig, TimelineCursorAdvanceInput,
    TimelineItemInput, TimelinePaginationCursor, TimelineQueryEngine, TimelineQueryFilter,
    TimelineQueryItem, TimelineQuerySort, TimelineScopeCapabilities, TimelineSection,
    group_search_timeline,
};

use crate::facades::dispatch_facade_async;
use crate::json_escape;

fn error_envelope(code: &str, message: &str) -> String {
    format!(
        "{{\"ok\":false,\"error\":{{\"code\":{},\"message\":{}}}}}",
        json_escape(code),
        json_escape(message)
    )
}

fn ok_envelope<T: serde::Serialize>(data: &T) -> String {
    match serde_json::to_string(data) {
        Ok(json) => format!("{{\"ok\":true,\"data\":{json}}}"),
        Err(err) => error_envelope("SERIALIZE_ERROR", &err.to_string()),
    }
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct EvaluateQueryRequest {
    #[serde(default)]
    items: Vec<TimelineQueryItem>,
    #[serde(default)]
    filter: TimelineQueryFilter,
    #[serde(default)]
    sort: TimelineQuerySort,
    #[serde(default = "TimelineConfig::disabled")]
    config: TimelineConfig,
    #[serde(default)]
    now_ms: i64,
    #[serde(default)]
    tz_offset_seconds: i32,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MergePageRequest {
    #[serde(default)]
    existing_items: Vec<TimelineQueryItem>,
    #[serde(default)]
    new_items: Vec<TimelineQueryItem>,
    #[serde(default)]
    filter: TimelineQueryFilter,
    #[serde(default)]
    sort: TimelineQuerySort,
    #[serde(default = "TimelineConfig::disabled")]
    config: TimelineConfig,
    cursor: TimelinePaginationCursor,
    #[serde(default)]
    advance: TimelineCursorAdvanceInput,
    #[serde(default)]
    now_ms: i64,
    #[serde(default)]
    tz_offset_seconds: i32,
}

pub(crate) fn evaluate_query_impl(request_json: &str) -> String {
    let req: EvaluateQueryRequest = match serde_json::from_str(request_json) {
        Ok(parsed) => parsed,
        Err(err) => return error_envelope("INVALID_ARGUMENT", &format!("invalid request: {err}")),
    };
    let result = TimelineQueryEngine::evaluate(
        &req.items,
        &req.filter,
        req.sort,
        &req.config,
        req.now_ms,
        req.tz_offset_seconds,
    );
    ok_envelope(&result)
}

pub(crate) fn merge_page_impl(request_json: &str) -> String {
    let req: MergePageRequest = match serde_json::from_str(request_json) {
        Ok(parsed) => parsed,
        Err(err) => return error_envelope("INVALID_ARGUMENT", &format!("invalid request: {err}")),
    };
    let result = TimelineQueryEngine::merge_page(
        &req.existing_items,
        &req.new_items,
        &req.filter,
        req.sort,
        &req.config,
        &req.cursor,
        &req.advance,
        req.now_ms,
        req.tz_offset_seconds,
    );
    ok_envelope(&result)
}

pub(crate) fn advance_cursor_impl(cursor_json: &str, advance_json: &str) -> String {
    let cursor: TimelinePaginationCursor = match serde_json::from_str(cursor_json) {
        Ok(parsed) => parsed,
        Err(err) => return error_envelope("INVALID_ARGUMENT", &format!("invalid cursor: {err}")),
    };
    let advance: TimelineCursorAdvanceInput = match serde_json::from_str(advance_json) {
        Ok(parsed) => parsed,
        Err(err) => return error_envelope("INVALID_ARGUMENT", &format!("invalid advance: {err}")),
    };
    let next = cursor.advance(&advance);
    ok_envelope(&next)
}

pub(crate) fn build_sections_impl(
    items_json: &str,
    config_json: &str,
    now_ms: f64,
    tz_offset_seconds: f64,
) -> String {
    let items: Vec<TimelineItemInput> = match serde_json::from_str(items_json) {
        Ok(parsed) => parsed,
        Err(err) => return error_envelope("INVALID_ARGUMENT", &format!("invalid items: {err}")),
    };
    let config = TimelineConfig::decode_json_or_default(config_json);
    let sections = TimelineBucketer::build(
        &items,
        &config,
        now_ms.trunc() as i64,
        tz_offset_seconds.trunc() as i32,
    );
    ok_envelope(&sections)
}

pub(crate) fn append_page_sections_impl(
    existing_sections_json: &str,
    existing_items_json: &str,
    new_items_json: &str,
    config_json: &str,
    now_ms: f64,
    tz_offset_seconds: f64,
) -> String {
    let existing_sections: Vec<TimelineSection> = match serde_json::from_str(existing_sections_json)
    {
        Ok(parsed) => parsed,
        Err(err) => {
            return error_envelope(
                "INVALID_ARGUMENT",
                &format!("invalid existing_sections: {err}"),
            );
        }
    };
    let existing_items: Vec<TimelineItemInput> = match serde_json::from_str(existing_items_json) {
        Ok(parsed) => parsed,
        Err(err) => {
            return error_envelope("INVALID_ARGUMENT", &format!("invalid existing_items: {err}"));
        }
    };
    let new_items: Vec<TimelineItemInput> = match serde_json::from_str(new_items_json) {
        Ok(parsed) => parsed,
        Err(err) => {
            return error_envelope("INVALID_ARGUMENT", &format!("invalid new_items: {err}"));
        }
    };
    let config = TimelineConfig::decode_json_or_default(config_json);
    let sections = TimelineBucketer::append_page(
        &existing_sections,
        &existing_items,
        &new_items,
        &config,
        now_ms.trunc() as i64,
        tz_offset_seconds.trunc() as i32,
    );
    ok_envelope(&sections)
}

pub(crate) fn scope_capabilities_impl(scope: &str) -> String {
    let caps = TimelineScopeCapabilities::for_destination(scope.trim());
    ok_envelope(&caps)
}

pub(crate) fn normalize_config_impl(scope: &str, config_json: &str) -> String {
    let caps = TimelineScopeCapabilities::for_destination(scope.trim());
    let cfg = TimelineConfig::decode_json_or_default(config_json).normalize_for(&caps);
    ok_envelope(&cfg)
}

pub(crate) fn group_search_timeline_impl(
    items_json: &str,
    now_ms: f64,
    tz_offset_seconds: f64,
) -> String {
    let items: Vec<SearchTimelineEntryInput> = match serde_json::from_str(items_json) {
        Ok(parsed) => parsed,
        Err(err) => return error_envelope("INVALID_ARGUMENT", &format!("invalid items: {err}")),
    };
    let buckets = group_search_timeline(
        &items,
        now_ms.trunc() as i64,
        tz_offset_seconds.trunc() as i32,
    );
    ok_envelope(&buckets)
}

/// Typed `nshm` facade for `venire_timeline_core` + persisted `timeline.*` config RPCs.
#[module]
pub struct PtiloTimelineFacade;

#[module]
impl PtiloTimelineFacade {
    /// Evaluates dedupe, filters, sorting, active artists, and timeline sections in Rust Core.
    pub fn evaluate_query(request_json: String) -> String {
        evaluate_query_impl(&request_json)
    }

    /// Merges a new cursor page into existing items with ID deduplication and cursor advance.
    pub fn merge_page(request_json: String) -> String {
        merge_page_impl(&request_json)
    }

    /// Advances a unified pagination cursor (`pixiv` | `booru` | `local_ranking` | `following`).
    pub fn advance_cursor(cursor_json: String, advance_json: String) -> String {
        advance_cursor_impl(&cursor_json, &advance_json)
    }

    /// Builds timeline sections from `TimelineItemInput[]` and `TimelineConfig`.
    pub fn build_sections(
        items_json: String,
        config_json: String,
        now_ms: f64,
        tz_offset_seconds: f64,
    ) -> String {
        build_sections_impl(&items_json, &config_json, now_ms, tz_offset_seconds)
    }

    /// Incrementally appends a deduplicated page onto existing timeline sections.
    pub fn append_page_sections(
        existing_sections_json: String,
        existing_items_json: String,
        new_items_json: String,
        config_json: String,
        now_ms: f64,
        tz_offset_seconds: f64,
    ) -> String {
        append_page_sections_impl(
            &existing_sections_json,
            &existing_items_json,
            &new_items_json,
            &config_json,
            now_ms,
            tz_offset_seconds,
        )
    }

    /// Returns per-scope timeline capabilities directly from `venire_timeline_core`.
    pub fn scope_capabilities(scope: String) -> String {
        scope_capabilities_impl(&scope)
    }

    /// Normalizes a `TimelineConfig` against per-scope capabilities directly in Rust Core.
    pub fn normalize_config(scope: String, config_json: String) -> String {
        normalize_config_impl(&scope, &config_json)
    }

    /// Groups search history / preset items into rolling 7-day buckets (`today`,
    /// `yesterday`, `last_7_days`, `this_month`, `earlier`, `unknown`) in Rust Core.
    pub fn group_search_timeline(
        items_json: String,
        now_ms: f64,
        tz_offset_seconds: f64,
    ) -> String {
        group_search_timeline_impl(&items_json, now_ms, tz_offset_seconds)
    }

    /// Reads persisted per-scope timeline configuration from `ptilo-engine` (`timeline.get_config`).
    pub async fn get_config(scope: String) -> String {
        let params = format!("{{\"scope\":{}}}", json_escape(scope.trim()));
        dispatch_facade_async("timeline.get_config", params).await
    }

    /// Persists per-scope timeline configuration to `ptilo-engine` (`timeline.set_config`).
    pub async fn set_config(scope: String, config_json: String) -> String {
        let clean_scope = scope.trim();
        let cfg = TimelineConfig::decode_json_or_default(&config_json);
        let params = format!(
            "{{\"scope\":{},\"config\":{}}}",
            json_escape(clean_scope),
            cfg.encode_json()
        );
        dispatch_facade_async("timeline.set_config", params).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn evaluate_query_and_merge_page_round_trip_through_json_envelope() {
        let req = r#"{
            "items": [
                {"id": "1", "publishedAtMs": 1798632000000, "artistKey": "a1", "artistLabel": "Alice", "popularity": 500, "title": "Sky", "tags": ["scenery"], "isAi": false, "isNovel": false},
                {"id": "2", "publishedAtMs": 1798545600000, "artistKey": "a2", "artistLabel": "Bob", "popularity": 100, "title": "AI Art", "tags": ["ai"], "isAi": true, "isNovel": false}
            ],
            "filter": {"hideAi": true, "minPopularity": 200},
            "sort": "popularityDesc",
            "config": {"enabled": true, "granularity": "smartRelative"},
            "nowMs": 1798635600000,
            "tzOffsetSeconds": 0
        }"#;
        let out = evaluate_query_impl(req);
        assert!(out.contains("\"ok\":true"), "unexpected output: {out}");
        assert!(out.contains("\"matchedIds\":[\"1\"]"), "unexpected matchedIds: {out}");
        assert!(out.contains("\"rel:today\""), "expected smart relative bucket: {out}");

        let merge_req = r#"{
            "existingItems": [
                {"id": "1", "publishedAtMs": 1798632000000, "artistKey": "a1", "artistLabel": "Alice", "popularity": 500}
            ],
            "newItems": [
                {"id": "1", "publishedAtMs": 1798632000000, "artistKey": "a1", "artistLabel": "Alice", "popularity": 500},
                {"id": "3", "publishedAtMs": 1798545600000, "artistKey": "a3", "artistLabel": "Carol", "popularity": 800}
            ],
            "filter": {},
            "sort": "preserveOrder",
            "config": {"enabled": true, "granularity": "day"},
            "cursor": {"sourceKind": "pixiv", "offset": 0, "hasMore": true, "loadedCount": 1, "generation": 1},
            "advance": {"rawCount": 2, "nextOffset": 30, "nextCursor": "cursor:30", "hasMore": true, "pageSize": 30},
            "nowMs": 1798635600000,
            "tzOffsetSeconds": 0
        }"#;
        let merged = merge_page_impl(merge_req);
        assert!(merged.contains("\"ok\":true"), "unexpected merge output: {merged}");
        assert!(merged.contains("\"addedIds\":[\"3\"]"), "expected deduped addedIds: {merged}");
        assert!(merged.contains("\"duplicateCount\":1"), "expected duplicateCount=1: {merged}");
        assert!(merged.contains("\"offset\":30"), "expected advanced offset=30: {merged}");
    }

    #[test]
    fn scope_capabilities_and_invalid_json_are_handled_safely() {
        let caps = scope_capabilities_impl("following");
        assert!(caps.contains("\"ok\":true") && caps.contains("\"allowedSubGroups\""));

        let norm = normalize_config_impl("artist", r#"{"enabled":true,"subGroup":"artist"}"#);
        assert!(norm.contains("\"ok\":true") && norm.contains("\"subGroup\":\"none\""));

        let bad = evaluate_query_impl("{not valid json");
        assert!(bad.contains("\"ok\":false") && bad.contains("INVALID_ARGUMENT"));
    }

    #[test]
    fn group_search_timeline_round_trips_rolling_buckets() {
        let items = r#"[
            {"id": "t1", "timestampMs": 1797768000000},
            {"id": "y1", "timestampMs": 1797681600000},
            {"id": "w1", "timestampMs": 1797336000000},
            {"id": "m1", "timestampMs": 1796472000000},
            {"id": "e1", "timestampMs": 1795996800000},
            {"id": "u1", "timestampMs": 0}
        ]"#;
        // 2026-12-20T15:00:00Z = 1797778800000
        let out = group_search_timeline_impl(items, 1797778800000.0, 0.0);
        assert!(out.contains("\"ok\":true"), "unexpected output: {out}");
        assert!(out.contains("\"key\":\"today\""), "missing today: {out}");
        assert!(out.contains("\"key\":\"yesterday\""), "missing yesterday: {out}");
        assert!(out.contains("\"key\":\"last_7_days\""), "missing last_7_days: {out}");
        assert!(out.contains("\"key\":\"this_month\""), "missing this_month: {out}");
        assert!(out.contains("\"key\":\"earlier\""), "missing earlier: {out}");
        assert!(out.contains("\"key\":\"unknown\""), "missing unknown: {out}");
    }
}
