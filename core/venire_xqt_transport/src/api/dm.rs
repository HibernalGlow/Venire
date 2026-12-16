//! Mirrors Flare's `DmApi.kt` & `XQTDirectMessageLoader.kt`:
//! DM inbox/updates, conversation history, send message, mark read,
//! delete message, leave/delete conversation.

use serde_json::{Value, json};
use uuid::Uuid;
use venire_social_core::{XDmMessage, XDmRoom, XPage, XRequestSession, XTransportError};

use crate::parser::{parse_dm_messages, parse_dm_rooms};
use crate::query_ids::mutation::DM_MESSAGE_DELETE;
use crate::service::XqtService;

fn dm_common_query() -> Vec<(&'static str, String)> {
    vec![
        ("nsfw_filtering_enabled", "false".to_string()),
        ("filter_low_quality", "false".to_string()),
        ("include_quality", "all".to_string()),
        ("dm_secret_conversations_enabled", "false".to_string()),
        ("krs_registration_enabled", "true".to_string()),
        ("cards_platform", "Web-12".to_string()),
        ("include_cards", "1".to_string()),
        ("include_ext_alt_text", "true".to_string()),
        ("include_ext_limited_action_results", "true".to_string()),
        ("include_quote_count", "true".to_string()),
        ("include_reply_count", "1".to_string()),
        ("tweet_mode", "extended".to_string()),
        ("include_ext_views", "true".to_string()),
        ("dm_users", "true".to_string()),
        ("include_groups", "true".to_string()),
        ("include_inbox_timelines", "true".to_string()),
        ("include_ext_media_color", "true".to_string()),
        ("supports_reactions", "true".to_string()),
        ("ext", "mediaColor,altText,mediaStats,highlightedLabel".to_string()),
    ]
}

pub async fn get_dm_inbox(
    service: &XqtService,
    session: &XRequestSession,
    cursor: Option<&str>,
) -> Result<XPage<XDmRoom>, XTransportError> {
    let mut query = dm_common_query();
    let path = if let Some(max_id) = cursor.filter(|s| !s.is_empty()) {
        query.push(("max_id", max_id.to_string()));
        "1.1/dm/inbox_timeline/trusted.json"
    } else {
        query.push(("active_login_user_id", String::new()));
        "1.1/dm/user_updates.json"
    };
    let raw = service.rest_get(session, path, &query).await?;
    let (items, next_cursor) = parse_dm_rooms(&raw);
    Ok(XPage {
        items,
        next_cursor,
        source: "x".to_string(),
    })
}

pub async fn get_dm_conversation(
    service: &XqtService,
    session: &XRequestSession,
    conversation_id: &str,
    cursor: Option<&str>,
) -> Result<XPage<XDmMessage>, XTransportError> {
    let mut query = dm_common_query();
    if let Some(max_id) = cursor.filter(|s| !s.is_empty()) {
        query.push(("max_id", max_id.to_string()));
    }
    let path = format!("1.1/dm/conversation/{conversation_id}.json");
    let raw = service.rest_get(session, &path, &query).await?;
    let (items, next_cursor) = parse_dm_messages(&raw);
    Ok(XPage {
        items,
        next_cursor,
        source: "x".to_string(),
    })
}

pub async fn send_dm_message(
    service: &XqtService,
    session: &XRequestSession,
    conversation_id: &str,
    text: &str,
    media_id: Option<&str>,
) -> Result<XDmMessage, XTransportError> {
    let request_id = Uuid::new_v4().to_string();
    let mut body = json!({
        "conversation_id": conversation_id,
        "text": text,
        "request_id": request_id,
        "recipient_ids": false,
        "cards_platform": "Web-12",
        "include_cards": 1,
        "include_quote_count": true,
        "dm_users": false
    });
    if let Some(mid) = media_id.filter(|s| !s.is_empty()) {
        body["media_id"] = Value::String(mid.to_string());
    }
    let raw = service
        .rest_post_json(session, "1.1/dm/new2.json", body, true)
        .await?;
    let (mut msgs, _) = parse_dm_messages(&raw);
    if let Some(m) = msgs.pop() {
        return Ok(m);
    }
    Ok(XDmMessage {
        id: request_id,
        room_id: conversation_id.to_string(),
        sender_id: String::new(),
        sender_handle: None,
        sender_name: None,
        text: text.to_string(),
        created_at: None,
        media_urls: Vec::new(),
    })
}

pub async fn mark_dm_read(
    service: &XqtService,
    session: &XRequestSession,
    conversation_id: &str,
    last_read_event_id: &str,
) -> Result<(), XTransportError> {
    let path = format!("1.1/dm/conversation/{conversation_id}/mark_read.json");
    let form = vec![
        ("conversationId", conversation_id.to_string()),
        ("last_read_event_id", last_read_event_id.to_string()),
    ];
    service.rest_post_form(session, &path, &form, true).await?;
    Ok(())
}

pub async fn delete_dm_message(
    service: &XqtService,
    session: &XRequestSession,
    message_id: &str,
) -> Result<(), XTransportError> {
    service
        .graphql_post(
            session,
            DM_MESSAGE_DELETE,
            "DMMessageDeleteMutation",
            json!({ "messageId": message_id }),
            None,
            true,
        )
        .await?;
    Ok(())
}

pub async fn delete_dm_conversation(
    service: &XqtService,
    session: &XRequestSession,
    conversation_id: &str,
) -> Result<(), XTransportError> {
    let path = format!("1.1/dm/conversation/{conversation_id}/delete.json");
    let form = vec![("dm_secret_conversations_enabled", "false".to_string())];
    service.rest_post_form(session, &path, &form, true).await?;
    Ok(())
}
