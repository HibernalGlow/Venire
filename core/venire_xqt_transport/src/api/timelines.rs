//! Mirrors Flare's `HomeTimelineApi.kt`, `PinnableTimelineApi.kt`, `TweetApi.kt`,
//! `HomeTimelineRemoteMediator.kt`, `UserTimelineRemoteMediator.kt`, `TagTimelineRemoteMediator.kt`,
//! `DeviceFollowRemoteMediator.kt`, and `ListTimelineRemoteMediator.kt`.

use serde_json::{Value, json};
use venire_social_core::{XPage, XPinnableTab, XPost, XRequestSession, XTransportError};

use crate::features::{
    timeline_features, user_profile_timeline_features, user_timeline_field_toggles,
};
use crate::helpers::SeenTweetTracker;
use crate::parser::{parse_pinnable_tabs, parse_timeline_posts, parse_v2_tweet};
use crate::query_ids::timeline as qid;
use crate::service::XqtService;

pub async fn home_timeline(
    svc: &XqtService,
    session: &XRequestSession,
    tracker: &SeenTweetTracker,
    cursor: Option<&str>,
    limit: u16,
    enable_ranking: bool,
) -> Result<XPage<XPost>, XTransportError> {
    let seen_key = session.ct0();
    let seen_ids = tracker.snapshot(seen_key);
    let mut vars = json!({
        "count": limit,
        "includePromotedContent": false,
        "latestControlAvailable": true,
        "requestContext": if cursor.is_some() { "scroll" } else { "launch" },
        "withCommunity": true,
        "seenTweetIds": seen_ids,
    });
    if enable_ranking {
        vars["enableRanking"] = json!(true);
    }
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = json!(c);
    }
    let raw = svc
        .graphql_post(
            session,
            qid::HOME_TIMELINE,
            "HomeTimeline",
            vars,
            Some(timeline_features()),
            false,
        )
        .await?;
    let page = parse_timeline_posts(&raw);
    tracker.record(seen_key, page.items.iter().map(|p| p.id.clone()));
    Ok(page)
}

pub async fn following_timeline(
    svc: &XqtService,
    session: &XRequestSession,
    tracker: &SeenTweetTracker,
    cursor: Option<&str>,
    limit: u16,
) -> Result<XPage<XPost>, XTransportError> {
    let seen_key = session.ct0();
    let seen_ids = tracker.snapshot(seen_key);
    let mut vars = json!({
        "count": limit,
        "includePromotedContent": false,
        "latestControlAvailable": true,
        "requestContext": if cursor.is_some() { "scroll" } else { "launch" },
        "seenTweetIds": seen_ids,
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = json!(c);
    }
    let raw = svc
        .graphql_post(
            session,
            qid::HOME_LATEST_TIMELINE,
            "HomeLatestTimeline",
            vars,
            Some(timeline_features()),
            false,
        )
        .await?;
    let page = parse_timeline_posts(&raw);
    tracker.record(seen_key, page.items.iter().map(|p| p.id.clone()));
    Ok(page)
}

pub async fn bookmark_timeline(
    svc: &XqtService,
    session: &XRequestSession,
    cursor: Option<&str>,
    limit: u16,
) -> Result<XPage<XPost>, XTransportError> {
    let mut vars = json!({
        "count": limit,
        "includePromotedContent": false,
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = json!(c);
    }
    let raw = svc
        .graphql_get(
            session,
            qid::BOOKMARKS,
            "Bookmarks",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_timeline_posts(&raw))
}

pub async fn user_timeline(
    svc: &XqtService,
    session: &XRequestSession,
    user_id: &str,
    tab: &str,
    cursor: Option<&str>,
    limit: u16,
) -> Result<XPage<XPost>, XTransportError> {
    let is_profile_timeline = matches!(tab, "highlights" | "articles" | "reposts");
    let (query_id, op_name) = match tab {
        "replies" => (qid::USER_TWEETS_AND_REPLIES, "UserTweetsAndReplies"),
        "media" => (qid::USER_MEDIA, "UserMedia"),
        "likes" => (qid::LIKES, "Likes"),
        "highlights" => (qid::USER_HIGHLIGHTS, "UserHighlightsTweets"),
        "articles" => (qid::USER_ARTICLES, "UserArticlesTweets"),
        "reposts" => (qid::USER_REPOSTS, "UserRepostsTimeline"),
        _ => (qid::USER_TWEETS, "UserTweets"),
    };
    let mut vars = if is_profile_timeline {
        json!({
            "userId": user_id,
            "count": limit,
            "includePromotedContent": true,
            "withVoice": true,
        })
    } else {
        json!({
            "userId": user_id,
            "count": limit,
            "includePromotedContent": false,
            "withQuickPromoteEligibilityTweetFields": true,
            "withVoice": true,
            "withV2Timeline": true,
        })
    };
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = json!(c);
    }
    let features = if is_profile_timeline {
        user_profile_timeline_features()
    } else {
        timeline_features()
    };
    let raw = svc
        .graphql_get(
            session,
            query_id,
            op_name,
            &vars,
            Some(&features),
            Some(&user_timeline_field_toggles()),
        )
        .await?;
    Ok(parse_timeline_posts(&raw))
}

pub async fn list_timeline(
    svc: &XqtService,
    session: &XRequestSession,
    list_id: &str,
    cursor: Option<&str>,
    limit: u16,
) -> Result<XPage<XPost>, XTransportError> {
    let mut vars = json!({
        "listId": list_id,
        "count": limit,
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = json!(c);
    }
    let raw = svc
        .graphql_get(
            session,
            qid::LIST_LATEST_TWEETS,
            "ListLatestTweetsTimeline",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_timeline_posts(&raw))
}

pub async fn pinnable_tabs(
    svc: &XqtService,
    session: &XRequestSession,
) -> Result<Vec<XPinnableTab>, XTransportError> {
    let raw = svc
        .graphql_get(
            session,
            qid::PINNED_TIMELINES_MANAGEMENT_SHEET,
            "PinnedTimelinesManagementSheetQuery",
            &json!({}),
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_pinnable_tabs(&raw))
}

pub async fn tag_timeline(
    svc: &XqtService,
    session: &XRequestSession,
    tracker: &SeenTweetTracker,
    tag: &str,
    cursor: Option<&str>,
    limit: u16,
) -> Result<XPage<XPost>, XTransportError> {
    let seen_key = session.ct0();
    let seen_ids = tracker.snapshot(seen_key);
    let mut vars = json!({
        "count": limit,
        "includePromotedContent": false,
        "tag": tag,
        "seenTweetIds": seen_ids,
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = json!(c);
    }
    let raw = svc
        .graphql_post(
            session,
            qid::TAG_TIMELINE,
            "HomeTimeline",
            vars,
            Some(timeline_features()),
            false,
        )
        .await?;
    let page = parse_timeline_posts(&raw);
    tracker.record(seen_key, page.items.iter().map(|p| p.id.clone()));
    Ok(page)
}

pub async fn device_follow_timeline(
    svc: &XqtService,
    session: &XRequestSession,
    cursor: Option<&str>,
    limit: u16,
) -> Result<XPage<XPost>, XTransportError> {
    let mut query = vec![
        ("count", limit.to_string()),
        ("tweet_mode", "extended".to_owned()),
    ];
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        query.push(("cursor", c.to_owned()));
    }
    let raw = svc
        .rest_get(session, "2/notifications/device_follow.json", &query)
        .await?;
    let users = raw.pointer("/globalObjects/users").and_then(Value::as_object);
    let tweets = raw
        .pointer("/globalObjects/tweets")
        .and_then(Value::as_object);
    let mut items = Vec::new();
    if let Some(map) = tweets {
        for t in map.values() {
            if let Some(post) = parse_v2_tweet(t, users) {
                items.push(post);
            }
        }
    }
    Ok(XPage {
        items,
        next_cursor: None,
        source: "x".into(),
    })
}
