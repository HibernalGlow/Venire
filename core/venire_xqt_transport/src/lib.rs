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

    #[test]
    fn user_features_and_field_toggles_match_flare() {
        let uf = features::user_features();
        assert_eq!(uf["responsive_web_profile_redirect_enabled"], false);
        assert_eq!(uf["payments_enabled"], false);
        assert_eq!(uf["subscriptions_feature_can_gift_premium"], true);
        assert!(uf.get("subscriptions_feature_can_gift_payments").is_none());

        let sn_toggles = features::user_screen_name_field_toggles();
        assert_eq!(sn_toggles["withPayments"], false);
        assert_eq!(sn_toggles["withAuxiliaryUserLabels"], true);

        let tl_toggles = features::user_timeline_field_toggles();
        assert_eq!(tl_toggles["withArticlePlainText"], false);
    }

    #[test]
    fn parse_user_handles_both_core_and_legacy_shapes() {
        let core_shape = json!({
            "result": {
                "__typename": "User",
                "rest_id": "44196397",
                "is_blue_verified": true,
                "avatar": {
                    "image_url": "https://pbs.twimg.com/profile_images/1/avatar_normal.jpg"
                },
                "core": {
                    "screen_name": "elonmusk",
                    "name": "Elon Musk",
                    "description": "Bio from core",
                    "created_at": "Tue Jun 02 20:12:29 +0000 2009"
                },
                "relationship_perspectives": {
                    "following": true
                },
                "legacy": {
                    "followers_count": 200,
                    "friends_count": 10,
                    "statuses_count": 50,
                    "profile_banner_url": "https://pbs.twimg.com/profile_banners/1/banner"
                }
            }
        });
        let parsed_core = parser::parse_user(&core_shape).expect("core user");
        assert_eq!(parsed_core.id, "44196397");
        assert_eq!(parsed_core.handle, "elonmusk");
        assert_eq!(parsed_core.name.as_deref(), Some("Elon Musk"));
        assert_eq!(parsed_core.description.as_deref(), Some("Bio from core"));
        assert_eq!(
            parsed_core.profile_image_url.as_deref(),
            Some("https://pbs.twimg.com/profile_images/1/avatar_400x400.jpg")
        );
        assert_eq!(parsed_core.following, Some(true));
        assert_eq!(parsed_core.verified, Some(true));

        let legacy_shape = json!({
            "result": {
                "__typename": "User",
                "rest_id": "99",
                "legacy": {
                    "screen_name": "legacy_user",
                    "name": "Legacy Name",
                    "description": "Legacy bio",
                    "profile_image_url_https": "https://pbs.twimg.com/profile_images/2/p_normal.png",
                    "following": false,
                    "followers_count": 5,
                    "friends_count": 2,
                    "statuses_count": 1
                }
            }
        });
        let parsed_legacy = parser::parse_user(&legacy_shape).expect("legacy user");
        assert_eq!(parsed_legacy.id, "99");
        assert_eq!(parsed_legacy.handle, "legacy_user");
        assert_eq!(parsed_legacy.name.as_deref(), Some("Legacy Name"));
        assert_eq!(parsed_legacy.description.as_deref(), Some("Legacy bio"));
        assert_eq!(
            parsed_legacy.profile_image_url.as_deref(),
            Some("https://pbs.twimg.com/profile_images/2/p_400x400.png")
        );
        assert_eq!(parsed_legacy.following, Some(false));
    }
}
