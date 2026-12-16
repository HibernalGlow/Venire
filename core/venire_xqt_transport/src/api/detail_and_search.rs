//! Mirrors Flare's `PostApi.kt` (detail/result/retweeters), `SearchApi.kt`,
//! `TrendApi.kt`, `SpaceApi.kt`, and `ArticleApi.kt`.

use serde_json::{Value, json};
use venire_social_core::{
    XArticle, XAudioSpace, XPage, XPost, XPostDetail, XRequestSession, XTransportError, XTrend,
    XUser,
};

use crate::features::{timeline_features, tweet_detail_field_toggles};
use crate::parser::{
    parse_article, parse_audio_space, parse_post_detail, parse_timeline_posts,
    parse_timeline_users, parse_trends, parse_tweet,
};
use crate::query_ids::timeline::{SEARCH_TIMELINE, TWEET_DETAIL};
use crate::query_ids::user_and_detail::{AUDIO_SPACE_BY_ID, RETWEETERS, TWEET_RESULT_BY_REST_ID};
use crate::service::XqtService;

pub async fn get_post(
    service: &XqtService,
    session: &XRequestSession,
    post_id: &str,
) -> Result<XPost, XTransportError> {
    let vars = json!({
        "tweetId": post_id,
        "withCommunity": false,
        "includePromotedContent": false,
        "withVoice": false
    });
    let raw = service
        .graphql_get(
            session,
            TWEET_RESULT_BY_REST_ID,
            "TweetResultByRestId",
            &vars,
            Some(&timeline_features()),
            Some(&tweet_detail_field_toggles()),
        )
        .await?;
    let node = raw.pointer("/data/tweetResult").unwrap_or(&raw);
    parse_tweet(node).ok_or(XTransportError::Request)
}

pub async fn get_post_detail(
    service: &XqtService,
    session: &XRequestSession,
    post_id: &str,
    cursor: Option<&str>,
    ranking_mode: Option<&str>,
) -> Result<XPostDetail, XTransportError> {
    let mut vars = json!({
        "focalTweetId": post_id,
        "with_rux_injections": false,
        "rankingMode": ranking_mode.unwrap_or("Relevance"),
        "includePromotedContent": true,
        "withCommunity": true,
        "withQuickPromoteEligibilityTweetFields": true,
        "withBirdwatchNotes": true,
        "withVoice": true,
        "referrer": "home"
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = Value::String(c.to_string());
    }
    let raw = service
        .graphql_get(
            session,
            TWEET_DETAIL,
            "TweetDetail",
            &vars,
            Some(&timeline_features()),
            Some(&tweet_detail_field_toggles()),
        )
        .await?;
    Ok(parse_post_detail(&raw, post_id))
}

pub async fn search(
    service: &XqtService,
    session: &XRequestSession,
    query: &str,
    product: &str,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XPost>, XTransportError> {
    let mut vars = json!({
        "rawQuery": query,
        "count": count.clamp(1, 50),
        "querySource": "typed_query",
        "product": product
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = Value::String(c.to_string());
    }
    let raw = service
        .graphql_get(
            session,
            SEARCH_TIMELINE,
            "SearchTimeline",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_timeline_posts(&raw))
}

pub async fn search_users(
    service: &XqtService,
    session: &XRequestSession,
    query: &str,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XUser>, XTransportError> {
    let mut vars = json!({
        "rawQuery": query,
        "count": count.clamp(1, 50),
        "querySource": "typed_query",
        "product": "People"
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = Value::String(c.to_string());
    }
    let raw = service
        .graphql_get(
            session,
            SEARCH_TIMELINE,
            "SearchTimeline",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_timeline_users(&raw))
}

pub async fn get_retweeters(
    service: &XqtService,
    session: &XRequestSession,
    post_id: &str,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XUser>, XTransportError> {
    let mut vars = json!({
        "tweetId": post_id,
        "count": count.clamp(1, 50),
        "includePromotedContent": false
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = Value::String(c.to_string());
    }
    let raw = service
        .graphql_get(
            session,
            RETWEETERS,
            "Retweeters",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_timeline_users(&raw))
}

pub async fn get_trends(
    service: &XqtService,
    session: &XRequestSession,
    count: u32,
) -> Result<Vec<XTrend>, XTransportError> {
    let query = vec![
        ("include_profile_interstitial_type", "1".to_string()),
        ("include_blocking", "1".to_string()),
        ("include_blocked_by", "1".to_string()),
        ("include_followed_by", "1".to_string()),
        ("include_want_retweets", "1".to_string()),
        ("include_mute_edge", "1".to_string()),
        ("include_can_dm", "1".to_string()),
        ("include_can_media_tag", "1".to_string()),
        ("include_ext_is_blue_verified", "1".to_string()),
        ("skip_status", "1".to_string()),
        ("cards_platform", "Web-12".to_string()),
        ("include_cards", "1".to_string()),
        ("count", count.clamp(1, 50).to_string()),
        ("ext", "mediaStats,highlightedLabel,voiceInfo".to_string()),
    ];
    let raw = service.rest_get(session, "2/guide.json", &query).await?;
    Ok(parse_trends(&raw))
}

pub async fn get_article(
    service: &XqtService,
    session: &XRequestSession,
    tweet_id: &str,
) -> Result<XArticle, XTransportError> {
    let vars = json!({
        "tweetId": tweet_id,
        "withCommunity": false,
        "includePromotedContent": false,
        "withVoice": false
    });
    let raw = service
        .graphql_get(
            session,
            TWEET_RESULT_BY_REST_ID,
            "TweetResultByRestId",
            &vars,
            Some(&timeline_features()),
            Some(&tweet_detail_field_toggles()),
        )
        .await?;
    let node = raw.pointer("/data/tweetResult").unwrap_or(&raw);
    parse_article(node, tweet_id).ok_or(XTransportError::Request)
}

pub async fn get_audio_space(
    service: &XqtService,
    session: &XRequestSession,
    space_id: &str,
) -> Result<XAudioSpace, XTransportError> {
    let vars = json!({
        "id": space_id,
        "isMetatagsQuery": false,
        "withReplays": true,
        "withListeners": true
    });
    let raw = service
        .graphql_get(
            session,
            AUDIO_SPACE_BY_ID,
            "AudioSpaceById",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    let media_key = raw
        .pointer("/data/audioSpace/metadata/media_key")
        .and_then(Value::as_str);
    let playback_url = if let Some(mk) = media_key {
        let stream_path = format!("1.1/live_video_stream/status/{mk}");
        service
            .rest_get(session, &stream_path, &[])
            .await
            .ok()
            .and_then(|s| {
                s.pointer("/source/location")
                    .and_then(Value::as_str)
                    .map(str::to_string)
            })
    } else {
        None
    };
    parse_audio_space(&raw, space_id, playback_url).ok_or(XTransportError::Request)
}
