//! Pure-Rust 1:1 mirror of Flare's `social/xqt` X/Twitter GraphQL + REST v1.1/v2 transport.

pub mod api;
pub mod features;
pub mod helpers;
pub mod parser;
pub mod query_ids;
pub mod service;
pub mod transaction_id;
pub mod transport;

pub use helpers::{SeenTweetTracker, x_weighted_length};
pub use service::XqtService;
pub use transport::XqtTransport;

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use venire_social_core::rpc::XService;

    #[test]
    fn weighted_length_handles_cjk_emoji_and_urls() {
        assert_eq!(x_weighted_length("hello"), 5);
        assert_eq!(x_weighted_length("你好世界"), 8);
        assert_eq!(x_weighted_length("hi https://example.com/a/very/long/path"), 3 + 23);
    }

    #[test]
    fn seen_tweet_tracker_deduplicates_and_snapshots() {
        let tracker = SeenTweetTracker::new();
        tracker.record("s1", ["1".to_string(), "2".to_string(), "1".to_string()]);
        let snap = tracker.snapshot("s1");
        assert_eq!(snap, vec!["1", "2"]);
    }

    #[test]
    fn parser_extracts_urt_timeline_tweet_and_cursor() {
        let raw = json!({
            "data": {
                "home": {
                    "home_timeline_urt": {
                        "instructions": [{
                            "type": "TimelineAddEntries",
                            "entries": [
                                {
                                    "entryId": "tweet-100",
                                    "content": {
                                        "entryType": "TimelineTimelineItem",
                                        "itemContent": {
                                            "tweet_results": {
                                                "result": {
                                                    "__typename": "Tweet",
                                                    "rest_id": "100",
                                                    "core": {
                                                        "user_results": {
                                                            "result": {
                                                                "rest_id": "42",
                                                                "legacy": {
                                                                    "screen_name": "venire_dev",
                                                                    "name": "Venire Dev",
                                                                    "followers_count": 1200,
                                                                    "friends_count": 50
                                                                }
                                                            }
                                                        }
                                                    },
                                                    "legacy": {
                                                        "id_str": "100",
                                                        "full_text": "Hello Flare XQT!",
                                                        "favorite_count": 9,
                                                        "retweet_count": 3,
                                                        "reply_count": 1,
                                                        "favorited": true
                                                    }
                                                }
                                            }
                                        }
                                    }
                                },
                                {
                                    "entryId": "cursor-bottom-1",
                                    "content": {
                                        "cursorType": "Bottom",
                                        "value": "CURSOR_NEXT_1"
                                    }
                                }
                            ]
                        }]
                    }
                }
            }
        });
        let page = parser::parse_timeline_posts(&raw);
        assert_eq!(page.items.len(), 1);
        assert_eq!(page.items[0].id, "100");
        assert_eq!(page.items[0].author_handle.as_deref(), Some("venire_dev"));
        assert_eq!(page.items[0].text, "Hello Flare XQT!");
        assert_eq!(page.items[0].favorited, Some(true));
        assert_eq!(page.next_cursor.as_deref(), Some("CURSOR_NEXT_1"));
    }

    #[test]
    fn parser_extracts_trends_and_pinnable_tabs() {
        let trends_raw = json!({
            "timeline": {
                "instructions": [{
                    "addEntries": {
                        "entries": [{
                            "content": {
                                "timelineModule": {
                                    "items": [{
                                        "item": {
                                            "content": {
                                                "trend": {
                                                    "name": "#Flutter",
                                                    "trendMetadata": {
                                                        "domainContext": "Technology",
                                                        "metaDescription": "12K posts"
                                                    }
                                                }
                                            }
                                        }
                                    }]
                                }
                            }
                        }]
                    }
                }]
            }
        });
        let trends = parser::parse_trends(&trends_raw);
        assert_eq!(trends.len(), 1);
        assert_eq!(trends[0].name, "#Flutter");

        let tabs_raw = json!({
            "data": {
                "pinned_timelines": {
                    "pinned_timelines": [{
                        "__typename": "ListPinnedTimeline",
                        "list": { "id_str": "999", "name": "Rust Devs" }
                    }]
                }
            }
        });
        let tabs = parser::parse_pinnable_tabs(&tabs_raw);
        assert_eq!(tabs.len(), 1);
        assert_eq!(tabs[0].id, "999");
        assert_eq!(tabs[0].title, "Rust Devs");
    }

    #[tokio::test]
    async fn xservice_reports_extended_capabilities_with_xqt_transport() {
        let svc = XService::new(XqtTransport::new(None).unwrap());
        let res = svc.dispatch("x.capabilities", &json!({})).await;
        assert_eq!(res["ok"], true);
        assert_eq!(res["data"]["transport"], "xqt");
        assert_eq!(res["data"]["available"], true);
        assert_eq!(res["data"]["abi"], 2);
    }
}
