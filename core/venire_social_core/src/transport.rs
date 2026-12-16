#[cfg(xsh_archive)]
use crate::native;
use crate::{
    XAction, XActionResult, XCapabilities, XPage, XPost, XRequestSession, XSessionBroker,
    XSessionReference, XUser,
};
use async_trait::async_trait;
use serde::Serialize;
use serde_json::Value;
use thiserror::Error;
#[cfg(xsh_archive)]
use zeroize::Zeroizing;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum XTransportError {
    #[error("X authentication required")]
    AuthenticationRequired,
    #[error("X transport unavailable")]
    Unavailable,
    #[error("X rate limited")]
    RateLimited,
    #[error("X permission denied")]
    PermissionDenied,
    #[error("X action result unknown")]
    ResultUnknown,
    #[error("X request failed")]
    Request,
    #[error("X request cancelled")]
    Cancelled,
    #[error("Invalid X argument")]
    InvalidArgument,
    #[error("Unsupported X operation")]
    Unsupported,
    #[error("X session sync failed")]
    SyncFailed,
}
use XTransportError as Error;

#[derive(Serialize)]
pub struct Request<'a> {
    op: &'static str,
    value: &'a str,
    cursor: &'a str,
    limit: u16,
    #[serde(skip_serializing_if = "Option::is_none")]
    extra: Option<&'a Value>,
}

impl<'a> Request<'a> {
    pub fn op(&self) -> &'static str {
        self.op
    }

    pub fn value(&self) -> &'a str {
        self.value
    }

    pub fn cursor(&self) -> &'a str {
        self.cursor
    }

    pub fn limit(&self) -> u16 {
        self.limit
    }

    pub fn extra(&self) -> Option<&'a Value> {
        self.extra
    }

    pub fn is_write(&self) -> bool {
        matches!(
            self.op,
            "like"
                | "unlike"
                | "retweet"
                | "unretweet"
                | "bookmark"
                | "unbookmark"
                | "deletePost"
                | "notInterested"
                | "publishPost"
                | "uploadMedia"
                | "createPoll"
                | "follow"
                | "unfollow"
                | "block"
                | "unblock"
                | "mute"
                | "unmute"
                | "createList"
                | "updateList"
                | "deleteList"
                | "listAddMember"
                | "listRemoveMember"
                | "dmSend"
                | "dmDeleteMessage"
                | "dmLeaveRoom"
                | "dmCreateRoom"
                | "dmMarkRead"
        )
    }

    #[cfg(xsh_archive)]
    fn write(&self) -> bool {
        self.is_write()
    }
}

#[async_trait]
pub trait XTransport: Send + Sync {
    fn name(&self) -> &'static str {
        "custom"
    }
    fn available(&self) -> bool;
    /// True when the transport implements the full Flare XQT capability surface.
    fn supports_extended(&self) -> bool {
        false
    }
    async fn execute(
        &self,
        session: &XRequestSession,
        request: Request<'_>,
    ) -> Result<Value, Error>;
}

/// Preserve local session operations while no production X transport is linked.
pub struct DisabledTransport;
#[async_trait]
impl XTransport for DisabledTransport {
    fn name(&self) -> &'static str {
        "none"
    }
    fn available(&self) -> bool {
        false
    }
    async fn execute(&self, _: &XRequestSession, _: Request<'_>) -> Result<Value, Error> {
        Err(Error::Unavailable)
    }
}

#[cfg(xsh_archive)]
pub struct Xsh;
#[cfg(xsh_archive)]
#[async_trait]
impl XTransport for Xsh {
    fn name(&self) -> &'static str {
        "xsh"
    }
    fn available(&self) -> bool {
        native::available()
    }
    async fn execute(&self, session: &XRequestSession, request: Request<'_>) -> Result<Value, Error> {
        #[derive(Serialize)]
        struct Input<'a> {
            #[serde(flatten)]
            request: &'a Request<'a>,
            credentials: &'a crate::session::XCredentials,
        }
        let input = Input {
            request: &request,
            credentials: &session.credentials,
        };
        let raw = Zeroizing::new(serde_json::to_vec(&input).map_err(|_| Error::InvalidArgument)?);
        let result = native::invoke(raw).await.and_then(|buf| decode(&buf));
        match result {
            Err(Error::Request | Error::Cancelled) if request.write() => Err(Error::ResultUnknown),
            other => other,
        }
    }
}
#[cfg(xsh_archive)]
fn decode(raw: &[u8]) -> Result<Value, Error> {
    let mut v: Value = serde_json::from_slice(raw).map_err(|_| Error::Request)?;
    Err(match v["error"].as_str() {
        None if !v["data"].is_null() => return Ok(v["data"].take()),
        Some("authentication_required") => Error::AuthenticationRequired,
        Some("rate_limited") => Error::RateLimited,
        Some("permission_denied") => Error::PermissionDenied,
        Some("result_unknown") => Error::ResultUnknown,
        Some("cancelled") => Error::Cancelled,
        Some("unsupported") => Error::Unsupported,
        Some("invalid_argument") => Error::InvalidArgument,
        Some("unavailable") => Error::Unavailable,
        _ => Error::Request,
    })
}

pub struct XConnector<T> {
    broker: XSessionBroker,
    transport: T,
}
impl<T: XTransport> XConnector<T> {
    pub fn new(broker: XSessionBroker, transport: T) -> Self {
        Self { broker, transport }
    }
    pub fn broker(&self) -> &XSessionBroker {
        &self.broker
    }
    pub fn transport_available(&self) -> bool {
        self.transport.available()
    }
    pub fn transport_name(&self) -> &'static str {
        self.transport.name()
    }
    pub fn capabilities(&self, reference: Option<&XSessionReference>) -> XCapabilities {
        let authenticated = reference.is_some_and(|r| self.broker.contains(r));
        let ready = authenticated && self.transport.available();
        let ext = ready && self.transport.supports_extended();
        XCapabilities {
            platform: "x",
            authenticated,
            search_posts: ready,
            search_users: ready,
            user_timeline: ready,
            home_timeline: ready,
            following_timeline: ready,
            like: ready,
            follow: ready,
            popular_timeline: ext,
            bookmarks: ext,
            liked_timeline: ext,
            device_follow: ext,
            tag_timeline: ext,
            post_detail: ext,
            compose: ext,
            retweet: ext,
            bookmark: ext,
            delete_post: ext,
            not_interested: ext,
            block: ext,
            mute: ext,
            notifications: ext,
            lists: ext,
            direct_messages: ext,
            discover: ext,
            articles: ext,
            polls: ext,
            audio_spaces: ext,
        }
    }

    async fn run_with_extra(
        &self,
        reference: &XSessionReference,
        op: &'static str,
        value: &str,
        cursor: Option<&str>,
        limit: u16,
        extra: Option<&Value>,
    ) -> Result<Value, Error> {
        let session = self
            .broker
            .resolve(reference)
            .map_err(|_| Error::AuthenticationRequired)?;
        let value = value.trim();
        let cursor = cursor.unwrap_or_default();
        if !(1..=100).contains(&limit)
            || cursor.len() > 4096
            || cursor.chars().any(char::is_control)
            || value.len() > 2048
        {
            return Err(Error::InvalidArgument);
        }
        let allows_empty = matches!(
            op,
            "account"
                | "homeTimeline"
                | "followingTimeline"
                | "popularTimeline"
                | "bookmarkTimeline"
                | "likedTimeline"
                | "deviceFollowTimeline"
                | "pinnableTabs"
                | "discoverHashtags"
                | "discoverUsers"
                | "notifications"
                | "badgeCount"
                | "lists"
                | "dmRooms"
                | "fleets"
                | "publishPost"
                | "uploadMedia"
                | "createPoll"
                | "createList"
                | "updateList"
                | "notInterested"
                | "dmSend"
                | "dmMarkRead"
                | "listAddMember"
                | "listRemoveMember"
        );
        if !allows_empty && value.is_empty() {
            return Err(Error::InvalidArgument);
        }
        let requires_numeric_id = matches!(
            op,
            "userTimeline"
                | "userById"
                | "userProfileTabs"
                | "following"
                | "followers"
                | "postDetail"
                | "postQuotes"
                | "postRepostedBy"
                | "article"
                | "articleComments"
                | "like"
                | "unlike"
                | "retweet"
                | "unretweet"
                | "bookmark"
                | "unbookmark"
                | "deletePost"
                | "follow"
                | "unfollow"
                | "block"
                | "unblock"
                | "mute"
                | "unmute"
                | "listInfo"
                | "listTimeline"
                | "listMembers"
                | "deleteList"
                | "dmCreateRoom"
                | "dmCanSend"
                | "dmDeleteMessage"
        );
        if requires_numeric_id
            && !value
                .parse::<u64>()
                .is_ok_and(|n| n > 0 && n.to_string() == value)
        {
            return Err(Error::InvalidArgument);
        }
        if !self.transport.available() {
            return Err(Error::Unavailable);
        }
        let result = self
            .transport
            .execute(
                &session,
                Request {
                    op,
                    value,
                    cursor,
                    limit,
                    extra,
                },
            )
            .await;
        if matches!(result, Err(Error::AuthenticationRequired)) {
            self.broker.revoke(reference);
        }
        result
    }

    async fn run(
        &self,
        reference: &XSessionReference,
        op: &'static str,
        value: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<Value, Error> {
        self.run_with_extra(reference, op, value, cursor, limit, None)
            .await
    }

    pub async fn account(&self, r: &XSessionReference) -> Result<XUser, Error> {
        serde_json::from_value(self.run(r, "account", "", None, 1).await?)
            .map_err(|_| Error::Request)
    }

    pub async fn search_posts(
        &self,
        r: &XSessionReference,
        query: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XPost>, Error> {
        posts(self.run(r, "searchPosts", query, cursor, limit).await?)
    }

    pub async fn search_posts_with_extra(
        &self,
        r: &XSessionReference,
        query: &str,
        cursor: Option<&str>,
        limit: u16,
        extra: &Value,
    ) -> Result<XPage<XPost>, Error> {
        posts(
            self.run_with_extra(r, "searchPosts", query, cursor, limit, Some(extra))
                .await?,
        )
    }

    pub async fn user_timeline(
        &self,
        r: &XSessionReference,
        user_id: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XPost>, Error> {
        posts(self.run(r, "userTimeline", user_id, cursor, limit).await?)
    }

    pub async fn user_timeline_with_extra(
        &self,
        r: &XSessionReference,
        user_id: &str,
        cursor: Option<&str>,
        limit: u16,
        extra: &Value,
    ) -> Result<XPage<XPost>, Error> {
        posts(
            self.run_with_extra(r, "userTimeline", user_id, cursor, limit, Some(extra))
                .await?,
        )
    }

    pub async fn home_timeline(
        &self,
        r: &XSessionReference,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XPost>, Error> {
        posts(self.run(r, "homeTimeline", "", cursor, limit).await?)
    }

    pub async fn following_timeline(
        &self,
        r: &XSessionReference,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XPost>, Error> {
        posts(self.run(r, "followingTimeline", "", cursor, limit).await?)
    }

    pub async fn search_users(
        &self,
        r: &XSessionReference,
        query: &str,
        cursor: Option<&str>,
        limit: u16,
    ) -> Result<XPage<XUser>, Error> {
        let mut value = self.run(r, "searchUsers", query, cursor, limit).await?;
        let users = serde_json::from_value(value["users"].take()).map_err(|_| Error::Request)?;
        Ok(page(users, &value))
    }

    /// Execute any Flare-extended operation that returns structured JSON directly.
    pub async fn call_extended(
        &self,
        r: &XSessionReference,
        op: &'static str,
        value: &str,
        cursor: Option<&str>,
        limit: u16,
        extra: Option<&Value>,
    ) -> Result<Value, Error> {
        self.run_with_extra(r, op, value, cursor, limit, extra)
            .await
    }

    pub async fn action(
        &self,
        r: &XSessionReference,
        action: XAction,
        target_id: &str,
    ) -> Result<XActionResult, Error> {
        let op = match action {
            XAction::Like => "like",
            XAction::Unlike => "unlike",
            XAction::Retweet => "retweet",
            XAction::Unretweet => "unretweet",
            XAction::Bookmark => "bookmark",
            XAction::Unbookmark => "unbookmark",
            XAction::DeletePost => "deletePost",
            XAction::Follow => "follow",
            XAction::Unfollow => "unfollow",
            XAction::Block => "block",
            XAction::Unblock => "unblock",
            XAction::Mute => "mute",
            XAction::Unmute => "unmute",
        };
        let result = self.run(r, op, target_id, None, 1).await?;
        if result != true {
            return Err(Error::ResultUnknown);
        }
        Ok(XActionResult::Success {
            action,
            target_id: target_id.trim().into(),
        })
    }
}

fn page<T>(items: Vec<T>, value: &Value) -> XPage<T> {
    XPage {
        items,
        next_cursor: value["cursor_bottom"]
            .as_str()
            .filter(|s| !s.is_empty())
            .map(String::from),
        source: "x".into(),
    }
}

fn posts(mut value: Value) -> Result<XPage<XPost>, Error> {
    let posts = serde_json::from_value(value["tweets"].take()).map_err(|_| Error::Request)?;
    Ok(page(posts, &value))
}
