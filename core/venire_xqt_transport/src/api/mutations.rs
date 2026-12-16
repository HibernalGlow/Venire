//! Mirrors Flare's `PostApi.kt` (mutations), `UploadApi.kt`, `PollApi.kt`,
//! and `XQTAction` (like, retweet, bookmark, create/delete tweet, poll vote,
//! media chunk upload + alt text, timeline feedback).

use base64::Engine;
use serde_json::{Value, json};
use venire_social_core::{XPost, XRequestSession, XTransportError};

use crate::features::timeline_features;
use crate::parser::parse_tweet;
use crate::query_ids::mutation::{
    CREATE_BOOKMARK, CREATE_RETWEET, CREATE_TWEET, DELETE_BOOKMARK, DELETE_RETWEET, DELETE_TWEET,
    FAVORITE_TWEET, UNFAVORITE_TWEET,
};
use crate::service::XqtService;

const UPLOAD_CHUNK_BYTES: usize = 512 * 1024;

pub async fn favorite(
    service: &XqtService,
    session: &XRequestSession,
    post_id: &str,
    is_like: bool,
) -> Result<(), XTransportError> {
    let (qid, op) = if is_like {
        (FAVORITE_TWEET, "FavoriteTweet")
    } else {
        (UNFAVORITE_TWEET, "UnfavoriteTweet")
    };
    service
        .graphql_post(session, qid, op, json!({ "tweet_id": post_id }), None, true)
        .await?;
    Ok(())
}

pub async fn retweet(
    service: &XqtService,
    session: &XRequestSession,
    post_id: &str,
    is_retweet: bool,
) -> Result<(), XTransportError> {
    let (qid, op, vars) = if is_retweet {
        (
            CREATE_RETWEET,
            "CreateRetweet",
            json!({ "tweet_id": post_id, "dark_request": false }),
        )
    } else {
        (
            DELETE_RETWEET,
            "DeleteRetweet",
            json!({ "source_tweet_id": post_id, "dark_request": false }),
        )
    };
    service
        .graphql_post(session, qid, op, vars, None, true)
        .await?;
    Ok(())
}

pub async fn bookmark(
    service: &XqtService,
    session: &XRequestSession,
    post_id: &str,
    is_bookmark: bool,
) -> Result<(), XTransportError> {
    let (qid, op) = if is_bookmark {
        (CREATE_BOOKMARK, "CreateBookmark")
    } else {
        (DELETE_BOOKMARK, "DeleteBookmark")
    };
    service
        .graphql_post(session, qid, op, json!({ "tweet_id": post_id }), None, true)
        .await?;
    Ok(())
}

pub async fn delete_post(
    service: &XqtService,
    session: &XRequestSession,
    post_id: &str,
) -> Result<(), XTransportError> {
    service
        .graphql_post(
            session,
            DELETE_TWEET,
            "DeleteTweet",
            json!({ "tweet_id": post_id, "dark_request": false }),
            None,
            true,
        )
        .await?;
    Ok(())
}

pub async fn create_poll_card(
    service: &XqtService,
    session: &XRequestSession,
    choices: &[String],
    duration_minutes: u32,
) -> Result<String, XTransportError> {
    let n = choices.len().clamp(2, 4);
    let mut card_data = serde_json::Map::new();
    card_data.insert(
        "twitter:card".to_string(),
        Value::String(format!("poll{n}choice_text_only")),
    );
    card_data.insert(
        "twitter:api:api:endpoint".to_string(),
        Value::String("1".to_string()),
    );
    card_data.insert(
        "twitter:long:duration_minutes".to_string(),
        Value::Number(duration_minutes.clamp(5, 10080).into()),
    );
    for (idx, label) in choices.iter().take(4).enumerate() {
        card_data.insert(
            format!("twitter:string:choice{}_label", idx + 1),
            Value::String(label.clone()),
        );
    }
    let form = vec![("card_data", Value::Object(card_data).to_string())];
    let raw = service
        .caps_post_form(session, "v2/cards/create.json", &form)
        .await?;
    raw.get("card_uri")
        .and_then(Value::as_str)
        .map(str::to_string)
        .ok_or(XTransportError::Request)
}

#[allow(clippy::too_many_arguments)]
pub async fn create_post(
    service: &XqtService,
    session: &XRequestSession,
    text: &str,
    reply_to_id: Option<&str>,
    quote_url: Option<&str>,
    media_ids: &[String],
    poll_choices: &[String],
    poll_duration_minutes: Option<u32>,
    conversation_control: Option<&str>,
) -> Result<XPost, XTransportError> {
    let card_uri = if poll_choices.len() >= 2 {
        Some(
            create_poll_card(
                service,
                session,
                poll_choices,
                poll_duration_minutes.unwrap_or(1440),
            )
            .await?,
        )
    } else {
        None
    };

    let media_entities: Vec<Value> = media_ids
        .iter()
        .map(|id| json!({ "media_id": id, "tagged_users": [] }))
        .collect();

    let mut vars = json!({
        "tweet_text": text,
        "dark_request": false,
        "media": {
            "media_entities": media_entities,
            "possibly_sensitive": false
        },
        "semantic_annotation_ids": []
    });
    if let Some(reply_id) = reply_to_id.filter(|s| !s.is_empty()) {
        vars["reply"] = json!({
            "in_reply_to_tweet_id": reply_id,
            "exclude_reply_user_ids": []
        });
    }
    if let Some(qurl) = quote_url.filter(|s| !s.is_empty()) {
        vars["attachment_url"] = Value::String(qurl.to_string());
    }
    if let Some(uri) = card_uri {
        vars["card_uri"] = Value::String(uri);
    }
    if let Some(mode) = conversation_control.filter(|s| !s.is_empty() && *s != "all") {
        vars["conversation_control"] = json!({ "mode": mode });
    }

    let raw = service
        .graphql_post(
            session,
            CREATE_TWEET,
            "CreateTweet",
            vars,
            Some(timeline_features()),
            true,
        )
        .await?;
    let node = raw
        .pointer("/data/create_tweet/tweet_results")
        .unwrap_or(&raw);
    parse_tweet(node).ok_or(XTransportError::ResultUnknown)
}

pub async fn vote_poll(
    service: &XqtService,
    session: &XRequestSession,
    card_uri: &str,
    card_name: &str,
    tweet_id: &str,
    choice: u32,
) -> Result<(), XTransportError> {
    let form = vec![
        ("twitter:string:card_uri", card_uri.to_string()),
        ("twitter:long:original_tweet_id", tweet_id.to_string()),
        ("twitter:string:response_card_name", card_name.to_string()),
        ("twitter:string:cards_platform", "Web-12".to_string()),
        ("twitter:string:selected_choice", choice.to_string()),
    ];
    service
        .caps_post_form(session, "v2/capi/passthrough/1", &form)
        .await?;
    Ok(())
}

pub async fn upload_media(
    service: &XqtService,
    session: &XRequestSession,
    bytes: &[u8],
    mime_type: &str,
    media_category: Option<&str>,
    alt_text: Option<&str>,
) -> Result<String, XTransportError> {
    let category = media_category.unwrap_or_else(|| {
        if mime_type.starts_with("video/") {
            "tweet_video"
        } else if mime_type == "image/gif" {
            "tweet_gif"
        } else {
            "tweet_image"
        }
    });

    let init_form = vec![
        ("command", "INIT".to_string()),
        ("total_bytes", bytes.len().to_string()),
        ("media_type", mime_type.to_string()),
        ("media_category", category.to_string()),
    ];
    let init_res = service
        .upload_post_form(session, "media/upload.json", &init_form)
        .await?;
    let media_id = init_res
        .get("media_id_string")
        .and_then(Value::as_str)
        .map(str::to_string)
        .or_else(|| init_res.get("media_id").and_then(Value::as_u64).map(|v| v.to_string()))
        .ok_or(XTransportError::Request)?;

    for (idx, chunk) in bytes.chunks(UPLOAD_CHUNK_BYTES).enumerate() {
        let b64 = base64::engine::general_purpose::STANDARD.encode(chunk);
        let append_form = vec![
            ("command", "APPEND".to_string()),
            ("media_id", media_id.clone()),
            ("segment_index", idx.to_string()),
            ("media_data", b64),
        ];
        service
            .upload_post_form(session, "media/upload.json", &append_form)
            .await?;
    }

    let finalize_form = vec![
        ("command", "FINALIZE".to_string()),
        ("media_id", media_id.clone()),
    ];
    let mut fin = service
        .upload_post_form(session, "media/upload.json", &finalize_form)
        .await?;

    for _ in 0..20 {
        let Some(info) = fin.get("processing_info") else {
            break;
        };
        let state = info.get("state").and_then(Value::as_str).unwrap_or("");
        if state == "succeeded" {
            break;
        }
        if state == "failed" {
            return Err(XTransportError::Request);
        }
        let wait_secs = info
            .get("check_after_secs")
            .and_then(Value::as_u64)
            .unwrap_or(2)
            .min(10);
        tokio::time::sleep(std::time::Duration::from_secs(wait_secs)).await;
        let query = vec![
            ("command", "STATUS".to_string()),
            ("media_id", media_id.clone()),
        ];
        fin = service
            .upload_get(session, "media/upload.json", &query)
            .await?;
    }

    if let Some(alt) = alt_text.map(str::trim).filter(|s| !s.is_empty()) {
        let body = json!({
            "media_id": media_id,
            "alt_text": { "text": alt }
        });
        let _ = service
            .rest_post_json(session, "1.1/media/metadata/create.json", body, true)
            .await;
    }

    Ok(media_id)
}

pub async fn timeline_feedback(
    service: &XqtService,
    session: &XRequestSession,
    feedback_type: &str,
    feedback_metadata: &str,
) -> Result<(), XTransportError> {
    let form = vec![
        ("feedback_type", feedback_type.to_string()),
        ("feedback_metadata", feedback_metadata.to_string()),
    ];
    service
        .rest_post_form(session, "2/timeline/feedback.json", &form, true)
        .await?;
    Ok(())
}
