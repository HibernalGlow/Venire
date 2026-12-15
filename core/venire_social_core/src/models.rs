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
    pub text: String,
    #[serde(alias = "created_at")]
    pub created_at: Option<String>,
    #[serde(default, alias = "media_urls")]
    pub media_urls: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct XUser {
    pub id: String,
    pub handle: String,
    pub name: Option<String>,
    #[serde(alias = "bio")]
    pub description: Option<String>,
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
