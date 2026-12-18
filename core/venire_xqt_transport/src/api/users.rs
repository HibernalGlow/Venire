//! Mirrors Flare's `UserApi.kt`, `AccountApi.kt`, `RelationApi.kt`,
//! and `DiscoverApi.kt` (user recommendations).

use serde_json::{Value, json};
use venire_social_core::{XPage, XRequestSession, XTransportError, XUser};

use crate::features::{timeline_features, user_features, user_screen_name_field_toggles};
use crate::parser::{parse_timeline_users, parse_user};
use crate::query_ids::user_and_detail::{
    FOLLOWERS, FOLLOWING, USER_BY_REST_ID, USER_BY_SCREEN_NAME, USERS_BY_REST_IDS,
};
use crate::service::XqtService;

pub async fn get_me(
    service: &XqtService,
    session: &XRequestSession,
) -> Result<XUser, XTransportError> {
    let settings = service
        .rest_get(session, "1.1/account/settings.json", &[])
        .await?;
    let screen_name = settings
        .get("screen_name")
        .and_then(Value::as_str)
        .filter(|s| !s.is_empty())
        .ok_or(XTransportError::AuthenticationRequired)?;
    get_user_by_screen_name(service, session, screen_name).await
}

pub async fn get_user_by_id(
    service: &XqtService,
    session: &XRequestSession,
    user_id: &str,
) -> Result<XUser, XTransportError> {
    let vars = json!({
        "userId": user_id,
        "withSafetyModeUserFields": true
    });
    let raw = service
        .graphql_get(
            session,
            USER_BY_REST_ID,
            "UserByRestId",
            &vars,
            Some(&user_features()),
            None,
        )
        .await?;
    let node = raw
        .pointer("/data/user")
        .or_else(|| raw.pointer("/data/user_result_by_rest_id"))
        .unwrap_or(&raw);
    parse_user(node).ok_or(XTransportError::Request)
}

pub async fn get_user_by_screen_name(
    service: &XqtService,
    session: &XRequestSession,
    screen_name: &str,
) -> Result<XUser, XTransportError> {
    let clean = screen_name.trim().trim_start_matches('@');
    let vars = json!({
        "screen_name": clean,
        "withSafetyModeUserFields": true
    });
    let raw = service
        .graphql_get(
            session,
            USER_BY_SCREEN_NAME,
            "UserByScreenName",
            &vars,
            Some(&user_features()),
            Some(&user_screen_name_field_toggles()),
        )
        .await?;
    let node = raw
        .pointer("/data/user")
        .or_else(|| raw.pointer("/data/user_result_by_screen_name"))
        .unwrap_or(&raw);
    parse_user(node).ok_or(XTransportError::Request)
}

pub async fn get_users_by_ids(
    service: &XqtService,
    session: &XRequestSession,
    user_ids: &[String],
) -> Result<Vec<XUser>, XTransportError> {
    if user_ids.is_empty() {
        return Ok(Vec::new());
    }
    let vars = json!({ "userIds": user_ids });
    let raw = service
        .graphql_get(
            session,
            USERS_BY_REST_IDS,
            "UsersByRestIds",
            &vars,
            Some(&user_features()),
            None,
        )
        .await?;
    let mut users = Vec::new();
    if let Some(arr) = raw.pointer("/data/users").and_then(Value::as_array) {
        for item in arr {
            if let Some(u) = parse_user(item) {
                users.push(u);
            }
        }
    }
    Ok(users)
}

pub async fn get_following(
    service: &XqtService,
    session: &XRequestSession,
    user_id: &str,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XUser>, XTransportError> {
    user_relation_timeline(service, session, FOLLOWING, "Following", user_id, cursor, count).await
}

pub async fn get_followers(
    service: &XqtService,
    session: &XRequestSession,
    user_id: &str,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XUser>, XTransportError> {
    user_relation_timeline(service, session, FOLLOWERS, "Followers", user_id, cursor, count).await
}

async fn user_relation_timeline(
    service: &XqtService,
    session: &XRequestSession,
    query_id: &str,
    operation: &str,
    user_id: &str,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XUser>, XTransportError> {
    let mut vars = json!({
        "userId": user_id,
        "count": count.clamp(1, 50),
        "includePromotedContent": false
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = Value::String(c.to_string());
    }
    let raw = service
        .graphql_get(
            session,
            query_id,
            operation,
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_timeline_users(&raw))
}

pub async fn get_recommended_users(
    service: &XqtService,
    session: &XRequestSession,
    user_id: Option<&str>,
    limit: u32,
) -> Result<Vec<XUser>, XTransportError> {
    let mut query = vec![
        ("include_profile_interstitial_type", "1".to_string()),
        ("include_blocking", "1".to_string()),
        ("include_followed_by", "1".to_string()),
        ("include_want_retweets", "1".to_string()),
        ("include_mute_edge", "1".to_string()),
        ("include_can_dm", "1".to_string()),
        ("skip_status", "1".to_string()),
        ("limit", limit.clamp(1, 50).to_string()),
    ];
    if let Some(uid) = user_id.filter(|s| !s.is_empty()) {
        query.push(("user_id", uid.to_string()));
    }
    let raw = service
        .rest_get(session, "1.1/users/recommendations.json", &query)
        .await?;
    let mut users = Vec::new();
    if let Some(arr) = raw.as_array() {
        for item in arr {
            let node = item.get("user").unwrap_or(item);
            if let Some(u) = parse_user(node) {
                users.push(u);
            }
        }
    }
    Ok(users)
}

pub async fn friendship(
    service: &XqtService,
    session: &XRequestSession,
    user_id: &str,
    follow: bool,
) -> Result<(), XTransportError> {
    let path = if follow {
        "1.1/friendships/create.json"
    } else {
        "1.1/friendships/destroy.json"
    };
    let form = vec![
        ("user_id", user_id.to_string()),
        ("include_profile_interstitial_type", "1".to_string()),
        ("skip_status", "true".to_string()),
    ];
    service.rest_post_form(session, path, &form, true).await?;
    Ok(())
}

pub async fn block(
    service: &XqtService,
    session: &XRequestSession,
    user_id: &str,
    is_block: bool,
) -> Result<(), XTransportError> {
    let path = if is_block {
        "1.1/blocks/create.json"
    } else {
        "1.1/blocks/destroy.json"
    };
    let form = vec![("user_id", user_id.to_string())];
    service.rest_post_form(session, path, &form, true).await?;
    Ok(())
}

pub async fn mute(
    service: &XqtService,
    session: &XRequestSession,
    user_id: &str,
    is_mute: bool,
) -> Result<(), XTransportError> {
    let path = if is_mute {
        "1.1/mutes/users/create.json"
    } else {
        "1.1/mutes/users/destroy.json"
    };
    let form = vec![("user_id", user_id.to_string())];
    service.rest_post_form(session, path, &form, true).await?;
    Ok(())
}
