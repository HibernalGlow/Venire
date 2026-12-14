use serde::{Deserialize, Serialize};

/// Capabilities are computed from the current session and transport.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct XCapabilities {
    pub platform: &'static str,
    pub authenticated: bool,
    pub search_posts: bool,
    pub search_users: bool,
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
pub struct XPost {
    pub id: String,
    pub author_id: String,
    pub text: String,
    pub created_at: Option<String>,
    #[serde(default)]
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
pub struct XPage<T> {
    pub items: Vec<T>,
    pub next_cursor: Option<String>,
    pub source: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct XUserTimelineRequest {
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
