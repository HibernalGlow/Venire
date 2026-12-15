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
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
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
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XMedia {
    pub kind: XMediaKind,
    pub preview_url: Option<String>,
    pub playback_url: Option<String>,
    pub width: Option<i64>,
    pub height: Option<i64>,
    pub duration_ms: Option<i64>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum XMediaKind {
    Photo,
    Video,
    AnimatedGif,
    Unknown,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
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
    Follow,
    Unfollow,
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
