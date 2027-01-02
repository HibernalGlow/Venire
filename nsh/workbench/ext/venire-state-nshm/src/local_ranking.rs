use serde_json::Value;
use venire_state_core::domain::local_ranking::query;

pub(super) fn request(raw: &str) -> Result<Value, String> {
    query(raw)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn local_ranking_bridge_normalizes_config_and_preserves_legacy_extra() {
        let res = request(
            &json!({
                "op": "normalize_config",
                "config": {
                    "automatic": true,
                    "incrementalMinutes": 5,
                    "maxPages": 999,
                    "legacyFlutterFlag": "keep-me"
                }
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(res["config"]["automatic"], true);
        assert_eq!(res["config"]["incrementalMinutes"], 15);
        assert_eq!(res["config"]["maxPages"], 200);
        assert_eq!(res["rawJsonExtra"]["legacyFlutterFlag"], "keep-me");
    }

    #[test]
    fn local_ranking_bridge_computes_backoff_and_primary_cta() {
        let bo = request(
            &json!({
                "op": "backoff_ms",
                "attempts": 2,
                "retryAfterMs": 90000
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(bo["backoffMs"], 120_000);

        let cta = request(
            &json!({
                "op": "primary_cta",
                "busy": false,
                "totalCount": 0
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(cta["label"], "首次补采");
    }

    #[test]
    fn local_ranking_bridge_filters_and_ranks_with_formula() {
        let now = 100 * 86_400_000u64;
        let res = request(
            &json!({
                "op": "filter_and_rank",
                "sort": "formula",
                "nowMs": now,
                "filter": { "hideAi": true },
                "items": [
                    {
                        "id": "1",
                        "sourceId": "pixiv",
                        "title": "Old Popular",
                        "bookmarks": 1000,
                        "views": 50000,
                        "createdAtMs": now - 90 * 86_400_000,
                        "isAi": false
                    },
                    {
                        "id": "2",
                        "sourceId": "danbooru",
                        "title": "New High Rate",
                        "bookmarks": 400,
                        "views": 1000,
                        "createdAtMs": now - 86_400_000,
                        "isAi": false
                    },
                    {
                        "id": "3",
                        "sourceId": "pixiv",
                        "title": "AI Filtered",
                        "bookmarks": 9999,
                        "views": 10000,
                        "createdAtMs": now,
                        "isAi": true
                    }
                ],
                "offset": 0,
                "limit": 10
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(res["totalCount"], 2);
        assert_eq!(res["items"][0]["sourceId"], "danbooru");
        assert_eq!(res["items"][1]["sourceId"], "pixiv");
    }
}
