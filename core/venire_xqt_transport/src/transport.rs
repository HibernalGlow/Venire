//! Implements `venire_social_core::XTransport` backed by Flare's XQT protocol.

use std::sync::Arc;

use async_trait::async_trait;
use base64::Engine;
use serde_json::{Value, json};
use venire_social_core::{
    XPage, XPost, XRequestSession, XTransport, XTransportError, XUser, transport::Request,
};

use crate::api::{detail_and_search, dm, lists, mutations, notifications, timelines, users};
use crate::helpers::SeenTweetTracker;
use crate::service::XqtService;

pub struct XqtTransport {
    service: XqtService,
    seen: Arc<SeenTweetTracker>,
}

impl XqtTransport {
    pub fn new(proxy: Option<&str>) -> Result<Self, XTransportError> {
        Ok(Self {
            service: XqtService::new(proxy)?,
            seen: Arc::new(SeenTweetTracker::new()),
        })
    }

    pub fn from_env() -> Self {
        let proxy = std::env::var("VENIRE_X_PROXY")
            .ok()
            .or_else(|| std::env::var("HTTPS_PROXY").ok())
            .or_else(|| std::env::var("https_proxy").ok());
        Self::new(proxy.as_deref())
            .unwrap_or_else(|_| Self::new(None).expect("default reqwest client"))
    }
}

impl Default for XqtTransport {
    fn default() -> Self {
        Self::from_env()
    }
}

fn page_posts_legacy_json(page: XPage<XPost>) -> Value {
    json!({
        "tweets": page.items,
        "cursor_bottom": page.next_cursor.unwrap_or_default(),
    })
}

fn page_users_legacy_json(page: XPage<XUser>) -> Value {
    json!({
        "users": page.items,
        "cursor_bottom": page.next_cursor.unwrap_or_default(),
    })
}

fn extra_str<'a>(extra: Option<&'a Value>, key: &str) -> Option<&'a str> {
    extra.and_then(|v| v.get(key)).and_then(Value::as_str)
}

fn extra_bool(extra: Option<&Value>, key: &str) -> bool {
    extra
        .and_then(|v| v.get(key))
        .and_then(Value::as_bool)
        .unwrap_or(false)
}

fn extra_u32(extra: Option<&Value>, key: &str) -> Option<u32> {
    extra
        .and_then(|v| v.get(key))
        .and_then(Value::as_u64)
        .and_then(|n| u32::try_from(n).ok())
}

fn extra_string_vec(extra: Option<&Value>, key: &str) -> Vec<String> {
    extra
        .and_then(|v| v.get(key))
        .and_then(Value::as_array)
        .map(|arr| {
            arr.iter()
                .filter_map(Value::as_str)
                .map(str::to_string)
                .collect()
        })
        .unwrap_or_default()
}

#[async_trait]
impl XTransport for XqtTransport {
    fn name(&self) -> &'static str {
        "xqt"
    }

    fn available(&self) -> bool {
        true
    }

    fn supports_extended(&self) -> bool {
        true
    }

    async fn execute(
        &self,
        session: &XRequestSession,
        request: Request<'_>,
    ) -> Result<Value, XTransportError> {
        let cursor = if request.cursor().is_empty() {
            None
        } else {
            Some(request.cursor())
        };
        let limit_u16 = request.limit();
        let limit = u32::from(limit_u16);
        let val = request.value();
        let extra = request.extra();
        let s = &self.service;

        match request.op() {
            // --- Core timelines (legacy XConnector shape: tweets/users + cursor_bottom) ---
            "account" => Ok(json!(users::get_me(s, session).await?)),
            "homeTimeline" => {
                let page =
                    timelines::home_timeline(s, session, &self.seen, cursor, limit_u16, false)
                        .await?;
                Ok(page_posts_legacy_json(page))
            }
            "followingTimeline" => {
                let page =
                    timelines::following_timeline(s, session, &self.seen, cursor, limit_u16)
                        .await?;
                Ok(page_posts_legacy_json(page))
            }
            "searchPosts" => {
                let product = extra_str(extra, "product").unwrap_or("Top");
                let page =
                    detail_and_search::search(s, session, val, product, cursor, limit).await?;
                Ok(page_posts_legacy_json(page))
            }
            "searchUsers" => {
                let page = detail_and_search::search_users(s, session, val, cursor, limit).await?;
                Ok(page_users_legacy_json(page))
            }
            "userTimeline" => {
                let tab = extra_str(extra, "tab").unwrap_or("tweets");
                let page =
                    timelines::user_timeline(s, session, val, tab, cursor, limit_u16).await?;
                Ok(page_posts_legacy_json(page))
            }

            // --- Extended Flare timelines (direct XPage<XPost> JSON) ---
            "popularTimeline" => {
                let page =
                    timelines::home_timeline(s, session, &self.seen, cursor, limit_u16, true)
                        .await?;
                Ok(json!(page))
            }
            "bookmarkTimeline" => {
                let page = timelines::bookmark_timeline(s, session, cursor, limit_u16).await?;
                Ok(json!(page))
            }
            "likedTimeline" => {
                let uid = if !val.is_empty() {
                    val.to_string()
                } else {
                    users::get_me(s, session).await?.id
                };
                let page =
                    timelines::user_timeline(s, session, &uid, "likes", cursor, limit_u16).await?;
                Ok(json!(page))
            }
            "deviceFollowTimeline" => {
                let page =
                    timelines::device_follow_timeline(s, session, cursor, limit_u16).await?;
                Ok(json!(page))
            }
            "pinnableTabs" => {
                let tabs = timelines::pinnable_tabs(s, session).await?;
                Ok(json!({ "tabs": tabs }))
            }
            "tagTimeline" => {
                let page =
                    timelines::tag_timeline(s, session, &self.seen, val, cursor, limit_u16).await?;
                Ok(json!(page))
            }
            "listTimeline" => {
                let page =
                    timelines::list_timeline(s, session, val, cursor, limit_u16).await?;
                Ok(json!(page))
            }

            // --- Post detail / quotes / retweeters / article / space / fleets ---
            "postDetail" => {
                let ranking = extra_str(extra, "rankingMode");
                let detail =
                    detail_and_search::get_post_detail(s, session, val, cursor, ranking).await?;
                Ok(json!(detail))
            }
            "postQuotes" => {
                let q = format!("quoted_tweet_id:{val}");
                let page = detail_and_search::search(s, session, &q, "Top", cursor, limit).await?;
                Ok(json!(page))
            }
            "postRepostedBy" => {
                let page =
                    detail_and_search::get_retweeters(s, session, val, cursor, limit).await?;
                Ok(json!(page))
            }
            "article" => {
                let article = detail_and_search::get_article(s, session, val).await?;
                Ok(json!(article))
            }
            "articleComments" => {
                let detail =
                    detail_and_search::get_post_detail(s, session, val, cursor, None).await?;
                Ok(json!(XPage {
                    items: detail.replies,
                    next_cursor: detail.next_cursor,
                    source: "x".to_string(),
                }))
            }
            "audioSpace" => {
                let space = detail_and_search::get_audio_space(s, session, val).await?;
                Ok(json!(space))
            }
            "fleets" => Ok(json!({ "items": [] })),

            // --- Users & Discover ---
            "userById" => Ok(json!(users::get_user_by_id(s, session, val).await?)),
            "userByHandle" => Ok(json!(users::get_user_by_screen_name(s, session, val).await?)),
            "userProfileTabs" => Ok(json!({
                "tabs": ["tweets", "replies", "media", "likes", "highlights", "articles", "reposts"]
            })),
            "following" => Ok(json!(users::get_following(s, session, val, cursor, limit).await?)),
            "followers" => Ok(json!(users::get_followers(s, session, val, cursor, limit).await?)),
            "discoverHashtags" => {
                let trends = detail_and_search::get_trends(s, session, limit).await?;
                Ok(json!({ "trends": trends }))
            }
            "discoverUsers" => {
                let uid = extra_str(extra, "userId");
                let list = users::get_recommended_users(s, session, uid, limit).await?;
                Ok(json!({ "users": list }))
            }

            // --- Notifications & Badges ---
            "notifications" => {
                let mentions_only = extra_str(extra, "tab") == Some("mentions")
                    || extra_bool(extra, "mentionsOnly");
                let page =
                    notifications::get_notifications(s, session, mentions_only, cursor, limit)
                        .await?;
                Ok(json!(page))
            }
            "badgeCount" => Ok(json!(notifications::get_badge_count(s, session).await?)),

            // --- Lists ---
            "lists" => Ok(json!(lists::get_lists(s, session, cursor, limit).await?)),
            "listInfo" => Ok(json!(lists::get_list(s, session, val).await?)),
            "createList" => {
                let name = extra_str(extra, "name").ok_or(XTransportError::InvalidArgument)?;
                let desc = extra_str(extra, "description").unwrap_or_default();
                let is_private = extra_bool(extra, "isPrivate");
                Ok(json!(lists::create_list(s, session, name, desc, is_private).await?))
            }
            "updateList" => {
                let list_id = extra_str(extra, "listId").ok_or(XTransportError::InvalidArgument)?;
                let name = extra_str(extra, "name").ok_or(XTransportError::InvalidArgument)?;
                let desc = extra_str(extra, "description").unwrap_or_default();
                let is_private = extra_bool(extra, "isPrivate");
                Ok(json!(
                    lists::update_list(s, session, list_id, name, desc, is_private).await?
                ))
            }
            "deleteList" => {
                lists::delete_list(s, session, val).await?;
                Ok(json!({ "deleted": true, "listId": val }))
            }
            "listMembers" => {
                Ok(json!(lists::get_list_members(s, session, val, cursor, limit).await?))
            }
            "listAddMember" => {
                let list_id = extra_str(extra, "listId").ok_or(XTransportError::InvalidArgument)?;
                let user_id = extra_str(extra, "userId").ok_or(XTransportError::InvalidArgument)?;
                lists::list_add_member(s, session, list_id, user_id).await?;
                Ok(json!({ "added": true, "listId": list_id, "userId": user_id }))
            }
            "listRemoveMember" => {
                let list_id = extra_str(extra, "listId").ok_or(XTransportError::InvalidArgument)?;
                let user_id = extra_str(extra, "userId").ok_or(XTransportError::InvalidArgument)?;
                lists::list_remove_member(s, session, list_id, user_id).await?;
                Ok(json!({ "removed": true, "listId": list_id, "userId": user_id }))
            }

            // --- Direct Messages ---
            "dmRooms" => Ok(json!(dm::get_dm_inbox(s, session, cursor).await?)),
            "dmMessages" => Ok(json!(dm::get_dm_conversation(s, session, val, cursor).await?)),
            "dmSend" => {
                let room_id = extra_str(extra, "roomId").ok_or(XTransportError::InvalidArgument)?;
                let text = extra_str(extra, "text").unwrap_or_default();
                let media_id = extra_str(extra, "mediaId");
                Ok(json!(dm::send_dm_message(s, session, room_id, text, media_id).await?))
            }
            "dmDeleteMessage" => {
                dm::delete_dm_message(s, session, val).await?;
                Ok(json!({ "deleted": true, "messageId": val }))
            }
            "dmLeaveRoom" => {
                dm::delete_dm_conversation(s, session, val).await?;
                Ok(json!({ "left": true, "roomId": val }))
            }
            "dmCreateRoom" => {
                let me = users::get_me(s, session).await?;
                let mut ids = [me.id, val.to_string()];
                ids.sort_by_key(|id| id.parse::<u64>().unwrap_or(0));
                Ok(json!({ "roomId": format!("{}-{}", ids[0], ids[1]) }))
            }
            "dmCanSend" => {
                let query = vec![
                    ("recipient_ids", val.to_string()),
                    ("dm_users", "true".to_string()),
                ];
                let raw = s.rest_get(session, "1.1/dm/permissions.json", &query).await?;
                let can_dm = raw
                    .pointer(&format!("/permissions/id_keys/{val}/can_dm"))
                    .and_then(Value::as_bool)
                    .unwrap_or(false);
                Ok(json!({ "canSend": can_dm }))
            }
            "dmMarkRead" => {
                let room_id = extra_str(extra, "roomId").ok_or(XTransportError::InvalidArgument)?;
                let last_id =
                    extra_str(extra, "lastReadEventId").ok_or(XTransportError::InvalidArgument)?;
                dm::mark_dm_read(s, session, room_id, last_id).await?;
                Ok(json!({ "markedRead": true, "roomId": room_id }))
            }

            // --- Compose / Media Upload / Poll / Feedback ---
            "publishPost" => {
                let text = extra_str(extra, "text").unwrap_or_default();
                let reply_to = extra_str(extra, "replyToId");
                let quote_url = extra_str(extra, "quoteUrl");
                let media_ids = extra_string_vec(extra, "mediaIds");
                let poll_choices = extra_string_vec(extra, "pollChoices");
                let poll_duration = extra_u32(extra, "pollDurationMinutes");
                let conv_ctrl = extra_str(extra, "conversationControl");
                let post = mutations::create_post(
                    s,
                    session,
                    text,
                    reply_to,
                    quote_url,
                    &media_ids,
                    &poll_choices,
                    poll_duration,
                    conv_ctrl,
                )
                .await?;
                Ok(json!(post))
            }
            "uploadMedia" => {
                let data_b64 = extra_str(extra, "dataBase64").ok_or(XTransportError::InvalidArgument)?;
                let bytes = base64::engine::general_purpose::STANDARD
                    .decode(data_b64)
                    .map_err(|_| XTransportError::InvalidArgument)?;
                let mime = extra_str(extra, "mimeType").unwrap_or("image/jpeg");
                let category = extra_str(extra, "mediaCategory");
                let alt = extra_str(extra, "altText");
                let media_id =
                    mutations::upload_media(s, session, &bytes, mime, category, alt).await?;
                Ok(json!({ "mediaId": media_id }))
            }
            "createPoll" => {
                if let Some(card_uri) = extra_str(extra, "cardUri") {
                    let card_name = extra_str(extra, "cardName").unwrap_or("poll2choice_text_only");
                    let tweet_id =
                        extra_str(extra, "postId").ok_or(XTransportError::InvalidArgument)?;
                    let choice = extra_u32(extra, "choice").ok_or(XTransportError::InvalidArgument)?;
                    mutations::vote_poll(s, session, card_uri, card_name, tweet_id, choice).await?;
                    Ok(json!({ "voted": true, "postId": tweet_id, "choice": choice }))
                } else {
                    let choices = extra_string_vec(extra, "choices");
                    let duration = extra_u32(extra, "durationMinutes").unwrap_or(1440);
                    let card_uri =
                        mutations::create_poll_card(s, session, &choices, duration).await?;
                    Ok(json!({ "cardUri": card_uri }))
                }
            }
            "notInterested" => {
                let fb_type = extra_str(extra, "feedbackType").unwrap_or("DontLike");
                let metadata =
                    extra_str(extra, "feedbackMetadata").ok_or(XTransportError::InvalidArgument)?;
                mutations::timeline_feedback(s, session, fb_type, metadata).await?;
                Ok(json!({ "submitted": true }))
            }

            // --- Standard Actions (return Value::Bool(true) for XConnector::action) ---
            "like" => {
                mutations::favorite(s, session, val, true).await?;
                Ok(Value::Bool(true))
            }
            "unlike" => {
                mutations::favorite(s, session, val, false).await?;
                Ok(Value::Bool(true))
            }
            "retweet" => {
                mutations::retweet(s, session, val, true).await?;
                Ok(Value::Bool(true))
            }
            "unretweet" => {
                mutations::retweet(s, session, val, false).await?;
                Ok(Value::Bool(true))
            }
            "bookmark" => {
                mutations::bookmark(s, session, val, true).await?;
                Ok(Value::Bool(true))
            }
            "unbookmark" => {
                mutations::bookmark(s, session, val, false).await?;
                Ok(Value::Bool(true))
            }
            "deletePost" => {
                mutations::delete_post(s, session, val).await?;
                Ok(Value::Bool(true))
            }
            "follow" => {
                users::friendship(s, session, val, true).await?;
                Ok(Value::Bool(true))
            }
            "unfollow" => {
                users::friendship(s, session, val, false).await?;
                Ok(Value::Bool(true))
            }
            "block" => {
                users::block(s, session, val, true).await?;
                Ok(Value::Bool(true))
            }
            "unblock" => {
                users::block(s, session, val, false).await?;
                Ok(Value::Bool(true))
            }
            "mute" => {
                users::mute(s, session, val, true).await?;
                Ok(Value::Bool(true))
            }
            "unmute" => {
                users::mute(s, session, val, false).await?;
                Ok(Value::Bool(true))
            }

            _ => Err(XTransportError::Unsupported),
        }
    }
}
