use serde::{Deserialize, Serialize};

/// Capabilities are computed from the current session and transport.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XCapabilities {
    pub platform: &'static str,
    pub authenticated: bool,
    #[serde(alias = "search_posts")]
    pub search_posts: bool,
    #[serde(alias = "search_users")]
    pub search_users: bool,
    #[serde(alias = "user_timeline")]
    pub user_timeline: bool,
    #[serde(default, alias = "home_timeline")]
    pub home_timeline: bool,
    #[serde(default, alias = "following_timeline")]
    pub following_timeline: bool,
    pub like: bool,
    pub follow: bool,
    #[serde(default)]
    pub popular_timeline: bool,
    #[serde(default)]
    pub bookmarks: bool,
    #[serde(default)]
    pub liked_timeline: bool,
    #[serde(default)]
    pub device_follow: bool,
    #[serde(default)]
    pub tag_timeline: bool,
    #[serde(default)]
    pub post_detail: bool,
    #[serde(default)]
    pub compose: bool,
    #[serde(default)]
    pub retweet: bool,
    #[serde(default)]
    pub bookmark: bool,
    #[serde(default)]
    pub delete_post: bool,
    #[serde(default)]
    pub not_interested: bool,
    #[serde(default)]
    pub block: bool,
    #[serde(default)]
    pub mute: bool,
    #[serde(default)]
    pub notifications: bool,
    #[serde(default)]
    pub lists: bool,
    #[serde(default)]
    pub direct_messages: bool,
    #[serde(default)]
    pub discover: bool,
    #[serde(default)]
    pub articles: bool,
    #[serde(default)]
    pub polls: bool,
    #[serde(default)]
    pub audio_spaces: bool,
}

impl XCapabilities {
    pub const fn unauthenticated() -> Self {
        Self {
            platform: "x",
            authenticated: false,
            search_posts: false,
            search_users: false,
            user_timeline: false,
            home_timeline: false,
            following_timeline: false,
            like: false,
            follow: false,
            popular_timeline: false,
            bookmarks: false,
            liked_timeline: false,
            device_follow: false,
            tag_timeline: false,
            post_detail: false,
            compose: false,
            retweet: false,
            bookmark: false,
            delete_post: false,
            not_interested: false,
            block: false,
            mute: false,
            notifications: false,
            lists: false,
            direct_messages: false,
            discover: false,
            articles: false,
            polls: false,
            audio_spaces: false,
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XPost {
    pub id: String,
    #[serde(alias = "author_id")]
    pub author_id: String,
    #[serde(default, alias = "author_handle")]
    pub author_handle: Option<String>,
    #[serde(default, alias = "author_name")]
    pub author_name: Option<String>,
    #[serde(default, alias = "author_avatar_url")]
    pub author_avatar_url: Option<String>,
    #[serde(default, alias = "author_following")]
    pub author_following: Option<bool>,
    #[serde(default)]
    pub author_verified: Option<bool>,
    pub text: String,
    #[serde(alias = "created_at")]
    pub created_at: Option<String>,
    #[serde(default, alias = "media_urls")]
    pub media_urls: Vec<String>,
    #[serde(default)]
    pub media: Vec<XMedia>,
    #[serde(default, alias = "favorited")]
    pub favorited: Option<bool>,
    #[serde(default, alias = "favorite_count")]
    pub favorite_count: Option<i64>,
    #[serde(default, alias = "reply_count")]
    pub reply_count: Option<i64>,
    #[serde(default, alias = "retweet_count")]
    pub retweet_count: Option<i64>,
    #[serde(default)]
    pub quote_count: Option<i64>,
    #[serde(default)]
    pub bookmark_count: Option<i64>,
    #[serde(default)]
    pub view_count: Option<i64>,
    #[serde(default)]
    pub retweeted: Option<bool>,
    #[serde(default)]
    pub bookmarked: Option<bool>,
    #[serde(default)]
    pub lang: Option<String>,
    #[serde(default)]
    pub conversation_id: Option<String>,
    #[serde(default)]
    pub in_reply_to_id: Option<String>,
    #[serde(default)]
    pub in_reply_to_handle: Option<String>,
    #[serde(default)]
    pub retweeted_by: Option<String>,
    #[serde(default)]
    pub retweeted_by_handle: Option<String>,
    #[serde(default)]
    pub quoted_post: Option<Box<XPost>>,
    #[serde(default)]
    pub poll: Option<XPoll>,
    #[serde(default)]
    pub birdwatch_note: Option<XBirdwatchNote>,
    #[serde(default)]
    pub is_article: Option<bool>,
    #[serde(default)]
    pub article_title: Option<String>,
    #[serde(default)]
    pub article_preview: Option<String>,
    #[serde(default)]
    pub feedback_metadata: Option<String>,
    #[serde(default)]
    pub audio_space_id: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XPoll {
    pub id: String,
    pub choices: Vec<XPollChoice>,
    pub end_datetime_utc: Option<String>,
    pub voting_ended: bool,
    pub selected_choice: Option<u32>,
    pub total_votes: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XPollChoice {
    pub label: String,
    pub count: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XBirdwatchNote {
    pub title: String,
    pub subtitle: String,
    pub footer: Option<String>,
    pub url: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XArticle {
    pub id: String,
    pub tweet_id: String,
    pub title: String,
    pub preview_text: Option<String>,
    pub body_markdown: String,
    pub cover_image_url: Option<String>,
    pub author: Option<XUser>,
    pub created_at: Option<String>,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XMedia {
    pub kind: XMediaKind,
    pub preview_url: Option<String>,
    pub playback_url: Option<String>,
    pub width: Option<i64>,
    pub height: Option<i64>,
    pub duration_ms: Option<i64>,
    #[serde(default)]
    pub alt_text: Option<String>,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum XMediaKind {
    Photo,
    Video,
    AnimatedGif,
    #[default]
    Unknown,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XUser {
    pub id: String,
    pub handle: String,
    pub name: Option<String>,
    #[serde(alias = "bio")]
    pub description: Option<String>,
    #[serde(default, alias = "profile_image_url")]
    pub profile_image_url: Option<String>,
    #[serde(default, alias = "following")]
    pub following: Option<bool>,
    #[serde(default)]
    pub banner_url: Option<String>,
    #[serde(default)]
    pub followers_count: Option<i64>,
    #[serde(default)]
    pub following_count: Option<i64>,
    #[serde(default)]
    pub statuses_count: Option<i64>,
    #[serde(default)]
    pub verified: Option<bool>,
    #[serde(default)]
    pub protected: Option<bool>,
    #[serde(default)]
    pub location: Option<String>,
    #[serde(default)]
    pub url: Option<String>,
    #[serde(default)]
    pub created_at: Option<String>,
    #[serde(default)]
    pub followed_by: Option<bool>,
    #[serde(default)]
    pub blocking: Option<bool>,
    #[serde(default)]
    pub muting: Option<bool>,
    #[serde(default)]
    pub has_highlights_tab: Option<bool>,
    #[serde(default)]
    pub has_articles_tab: Option<bool>,
    #[serde(default)]
    pub can_dm: Option<bool>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XPage<T> {
    pub items: Vec<T>,
    #[serde(alias = "next_cursor")]
    pub next_cursor: Option<String>,
    pub source: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XPostDetail {
    pub focal_post: Option<XPost>,
    pub ancestors: Vec<XPost>,
    pub replies: Vec<XPost>,
    pub next_cursor: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XList {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default)]
    pub banner_url: Option<String>,
    #[serde(default)]
    pub member_count: Option<i64>,
    #[serde(default)]
    pub subscriber_count: Option<i64>,
    #[serde(default)]
    pub is_private: bool,
    #[serde(default)]
    pub creator_id: Option<String>,
    #[serde(default)]
    pub creator_handle: Option<String>,
    #[serde(default)]
    pub creator_name: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XNotification {
    pub id: String,
    pub kind: String,
    pub message: String,
    pub created_at: Option<String>,
    #[serde(default)]
    pub users: Vec<XUser>,
    #[serde(default)]
    pub target_post: Option<XPost>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XDmRoom {
    pub id: String,
    pub title: String,
    pub is_group: bool,
    #[serde(default)]
    pub avatar_url: Option<String>,
    #[serde(default)]
    pub participants: Vec<XUser>,
    #[serde(default)]
    pub last_message: Option<XDmMessage>,
    #[serde(default)]
    pub unread: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XDmMessage {
    pub id: String,
    pub room_id: String,
    pub sender_id: String,
    #[serde(default)]
    pub sender_handle: Option<String>,
    #[serde(default)]
    pub sender_name: Option<String>,
    pub text: String,
    pub created_at: Option<String>,
    #[serde(default)]
    pub media_urls: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XTrend {
    pub name: String,
    pub query: String,
    #[serde(default)]
    pub domain_context: Option<String>,
    #[serde(default)]
    pub tweet_volume: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XBadgeCount {
    pub notifications_unread: i64,
    pub dm_unread: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XPinnableTab {
    pub id: String,
    pub kind: String,
    pub title: String,
    #[serde(default)]
    pub tag: Option<String>,
    #[serde(default)]
    pub list_id: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XAudioSpace {
    pub id: String,
    pub title: String,
    pub state: String,
    pub ended: bool,
    #[serde(default)]
    pub playback_url: Option<String>,
    #[serde(default)]
    pub creator: Option<XUser>,
    #[serde(default)]
    pub listener_count: Option<i64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XUserTimelineRequest {
    #[serde(alias = "user_id")]
    pub user_id: String,
    pub cursor: Option<String>,
    pub limit: u16,
}

impl XUserTimelineRequest {
    pub fn validate(&self) -> Result<(), XActionResult> {
        if self.user_id.trim().is_empty() {
            return Err(XActionResult::invalid_argument("user_id is required"));
        }
        Ok(())
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum XAction {
    Like,
    Unlike,
    Retweet,
    Unretweet,
    Bookmark,
    Unbookmark,
    DeletePost,
    Follow,
    Unfollow,
    Block,
    Unblock,
    Mute,
    Unmute,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum XActionResult {
    Success { action: XAction, target_id: String },
    AuthenticationRequired { message: String },
    RateLimited { message: String },
    PermissionDenied { message: String },
    ResultUnknown { message: String },
    Unsupported { message: String },
    InvalidArgument { message: String },
}

impl XActionResult {
    pub(crate) fn invalid_argument(message: impl Into<String>) -> Self {
        Self::InvalidArgument {
            message: message.into(),
        }
    }
}
