//! Mirrors Flare's `NotificationApi.kt` & `BadgeCountApi.kt`:
//! all notifications, mentions, and unread badge counts.

use serde_json::Value;
use venire_social_core::{
    XBadgeCount, XNotification, XPage, XRequestSession, XTransportError,
};

use crate::parser::parse_notifications_v2;
use crate::service::XqtService;

fn notification_query(cursor: Option<&str>, count: u32) -> Vec<(&'static str, String)> {
    let mut query = vec![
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
        ("include_ext_alt_text", "true".to_string()),
        ("include_quote_count", "true".to_string()),
        ("include_reply_count", "1".to_string()),
        ("tweet_mode", "extended".to_string()),
        ("include_ext_views", "true".to_string()),
        ("count", count.clamp(1, 50).to_string()),
        ("ext", "mediaStats,highlightedLabel,voiceInfo".to_string()),
    ];
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        query.push(("cursor", c.to_string()));
    }
    query
}

pub async fn get_notifications(
    service: &XqtService,
    session: &XRequestSession,
    mentions_only: bool,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XNotification>, XTransportError> {
    let path = if mentions_only {
        "2/notifications/mentions.json"
    } else {
        "2/notifications/all.json"
    };
    let query = notification_query(cursor, count);
    let raw = service.rest_get(session, path, &query).await?;
    Ok(parse_notifications_v2(&raw))
}

pub async fn get_badge_count(
    service: &XqtService,
    session: &XRequestSession,
) -> Result<XBadgeCount, XTransportError> {
    let query = vec![("supports_ntab_urt", "1".to_string())];
    let raw = service
        .rest_get(session, "2/badge_count/badge_count.json", &query)
        .await?;
    Ok(XBadgeCount {
        notifications_unread: raw
            .get("ntab_unread_count")
            .and_then(Value::as_i64)
            .unwrap_or(0),
        dm_unread: raw
            .get("dm_unread_count")
            .and_then(Value::as_i64)
            .unwrap_or(0),
    })
}
