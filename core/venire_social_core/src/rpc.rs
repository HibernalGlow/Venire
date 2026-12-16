//! Shared by the generated Ptilo bindings. All errors are fixed codes and are non-retryable.
use crate::{
    XAction, XConnector, XSessionBroker, XSessionReference, XTransport, XTransportError as Error,
    transport::DisabledTransport,
};
use serde_json::{Value, json};
use std::time::Duration;
use std::{collections::HashMap, sync::Mutex};
use tokio::sync::oneshot;

#[cfg(test)]
const READ_TIMEOUT: Duration = Duration::from_millis(30);
#[cfg(not(test))]
const READ_TIMEOUT: Duration = Duration::from_secs(20);
#[cfg(test)]
const WRITE_TIMEOUT: Duration = Duration::from_millis(30);
#[cfg(not(test))]
const WRITE_TIMEOUT: Duration = Duration::from_secs(15);

pub struct XService<T = DisabledTransport> {
    connector: XConnector<T>,
    pending: Pending,
}

impl Default for XService {
    fn default() -> Self {
        Self::new(DisabledTransport)
    }
}

impl<T: XTransport> XService<T> {
    pub fn new(transport: T) -> Self {
        Self {
            connector: XConnector::new(XSessionBroker::new(), transport),
            pending: Mutex::default(),
        }
    }

    pub async fn dispatch(&self, method: &str, p: &Value) -> Value {
        match self.handle(method, p).await {
            Ok(data) => json!({"ok":true,"data":data}),
            Err(err) => error_payload(err),
        }
    }

    async fn handle(&self, method: &str, p: &Value) -> Result<Value, Error> {
        let session = p["sessionRef"]
            .as_str()
            .and_then(|s| s.parse::<XSessionReference>().ok());
        let broker = self.connector.broker();
        let key = || p["key"].as_str().ok_or(Error::SyncFailed);
        match method {
            "x.capabilities" => {
                let mut v = json!(self.connector.capabilities(session.as_ref()));
                v["os"] = json!(std::env::consts::OS);
                v["transport"] = json!(self.connector.transport_name());
                v["available"] = json!(self.connector.transport_available());
                v["abi"] = json!(2);
                return Ok(v);
            }
            "x.session.importBrowserJson" => {
                let key = key()?;
                let raw = p["browserJson"].as_str().ok_or(Error::InvalidArgument)?;
                let reference = broker
                    .import_cookie_editor_json(raw)
                    .map_err(|_| Error::InvalidArgument)?;
                match broker.seal(&reference, key) {
                    Ok(envelope) => {
                        return Ok(json!({"sessionRef":reference.to_string(),"envelope":envelope}));
                    }
                    Err(_) => {
                        broker.revoke(&reference);
                        return Err(Error::SyncFailed);
                    }
                }
            }
            "x.session.sync" => {
                let envelope =
                    serde_json::from_value(p["envelope"].clone()).map_err(|_| Error::SyncFailed)?;
                let reference = broker
                    .restore(envelope, key()?)
                    .map_err(|_| Error::SyncFailed)?;
                return Ok(json!({"sessionRef":reference.to_string()}));
            }
            "x.session.revoke" => {
                let r = session.ok_or(Error::InvalidArgument)?;
                return Ok(json!({"revoked":broker.revoke(&r)}));
            }
            "x.cancel" => {
                let id = request_id(p)?;
                let cancelled = self
                    .pending
                    .lock()
                    .unwrap()
                    .get_mut(id)
                    .and_then(Option::take)
                    .is_some_and(|tx| tx.send(()).is_ok());
                return Ok(json!({"cancelled":cancelled}));
            }
            m if is_supported_query_method(m) => {}
            _ => return Err(Error::Unsupported),
        }
        let session = session.ok_or(Error::AuthenticationRequired)?;
        let is_write = is_write_method(method);
        let timeout = if is_write {
            WRITE_TIMEOUT
        } else {
            READ_TIMEOUT
        };
        let task = self.query(method, p, &session);
        if p.get("requestId").is_none() {
            return match tokio::time::timeout(timeout, task).await {
                Ok(result) => result,
                Err(_) => Err(timeout_error(is_write)),
            };
        }
        let id = request_id(p)?;
        let (tx, rx) = oneshot::channel();
        {
            let mut pending = self.pending.lock().unwrap();
            if pending.contains_key(id) {
                return Err(Error::InvalidArgument);
            }
            pending.insert(id.into(), Some(tx));
        }
        let _cleanup = Cleanup(&self.pending, id);
        tokio::select! {
            biased;
            result = task => result,
            _ = rx => Err(if is_write { Error::ResultUnknown } else { Error::Cancelled }),
            _ = tokio::time::sleep(timeout) => Err(timeout_error(is_write)),
        }
    }

    async fn query(&self, method: &str, p: &Value, r: &XSessionReference) -> Result<Value, Error> {
        let c = &self.connector;
        let query = p["query"].as_str().unwrap_or_default();
        let cursor = match &p["cursor"] {
            Value::Null => None,
            Value::String(v) => Some(v.as_str()),
            _ => return Err(Error::InvalidArgument),
        };
        let limit = match p.get("limit") {
            None => 20,
            Some(v) => v
                .as_u64()
                .and_then(|n| u16::try_from(n).ok())
                .ok_or(Error::InvalidArgument)?,
        };
        Ok(match method {
            "x.account" => json!(c.account(r).await?),
            "x.searchPosts" => {
                if p.get("product").is_some() {
                    json!(c.search_posts_with_extra(r, query, cursor, limit, p).await?)
                } else {
                    json!(c.search_posts(r, query, cursor, limit).await?)
                }
            }
            "x.searchUsers" => json!(c.search_users(r, query, cursor, limit).await?),
            "x.userTimeline" => {
                let uid = p["userId"].as_str().unwrap_or_default();
                if p.get("tab").is_some() {
                    json!(c.user_timeline_with_extra(r, uid, cursor, limit, p).await?)
                } else {
                    json!(c.user_timeline(r, uid, cursor, limit).await?)
                }
            }
            "x.homeTimeline" => json!(c.home_timeline(r, cursor, limit).await?),
            "x.followingTimeline" => json!(c.following_timeline(r, cursor, limit).await?),
            "x.popularTimeline" => c.call_extended(r, "popularTimeline", "", cursor, limit, Some(p)).await?,
            "x.bookmarkTimeline" => c.call_extended(r, "bookmarkTimeline", "", cursor, limit, Some(p)).await?,
            "x.likedTimeline" => {
                let uid = p["userId"].as_str().unwrap_or_default();
                c.call_extended(r, "likedTimeline", uid, cursor, limit, Some(p)).await?
            }
            "x.deviceFollowTimeline" => c.call_extended(r, "deviceFollowTimeline", "", cursor, limit, Some(p)).await?,
            "x.pinnableTabs" => c.call_extended(r, "pinnableTabs", "", None, limit, Some(p)).await?,
            "x.tagTimeline" => {
                let tag = p["tag"].as_str().unwrap_or_default();
                c.call_extended(r, "tagTimeline", tag, cursor, limit, Some(p)).await?
            }
            "x.listTimeline" => {
                let list_id = p["listId"].as_str().unwrap_or_default();
                c.call_extended(r, "listTimeline", list_id, cursor, limit, Some(p)).await?
            }
            "x.postDetail" => {
                let post_id = p["postId"].as_str().unwrap_or_default();
                c.call_extended(r, "postDetail", post_id, cursor, limit, Some(p)).await?
            }
            "x.postQuotes" => {
                let post_id = p["postId"].as_str().unwrap_or_default();
                c.call_extended(r, "postQuotes", post_id, cursor, limit, Some(p)).await?
            }
            "x.postRepostedBy" => {
                let post_id = p["postId"].as_str().unwrap_or_default();
                c.call_extended(r, "postRepostedBy", post_id, cursor, limit, Some(p)).await?
            }
            "x.article" => {
                let post_id = p["postId"].as_str().unwrap_or_default();
                c.call_extended(r, "article", post_id, None, 1, Some(p)).await?
            }
            "x.articleComments" => {
                let post_id = p["postId"].as_str().unwrap_or_default();
                c.call_extended(r, "articleComments", post_id, cursor, limit, Some(p)).await?
            }
            "x.audioSpace" => {
                let space_id = p["spaceId"].as_str().unwrap_or_default();
                c.call_extended(r, "audioSpace", space_id, None, 1, Some(p)).await?
            }
            "x.fleets" => c.call_extended(r, "fleets", "", None, limit, Some(p)).await?,
            "x.userById" => {
                let uid = p["userId"].as_str().unwrap_or_default();
                c.call_extended(r, "userById", uid, None, 1, Some(p)).await?
            }
            "x.userByHandle" => {
                let handle = p["handle"].as_str().unwrap_or_default();
                c.call_extended(r, "userByHandle", handle, None, 1, Some(p)).await?
            }
            "x.userProfileTabs" => {
                let uid = p["userId"].as_str().unwrap_or_default();
                c.call_extended(r, "userProfileTabs", uid, None, 1, Some(p)).await?
            }
            "x.following" => {
                let uid = p["userId"].as_str().unwrap_or_default();
                c.call_extended(r, "following", uid, cursor, limit, Some(p)).await?
            }
            "x.followers" => {
                let uid = p["userId"].as_str().unwrap_or_default();
                c.call_extended(r, "followers", uid, cursor, limit, Some(p)).await?
            }
            "x.discoverHashtags" => c.call_extended(r, "discoverHashtags", "", None, limit, Some(p)).await?,
            "x.discoverUsers" => c.call_extended(r, "discoverUsers", "", None, limit, Some(p)).await?,
            "x.notifications" => c.call_extended(r, "notifications", "", cursor, limit, Some(p)).await?,
            "x.badgeCount" => c.call_extended(r, "badgeCount", "", None, 1, Some(p)).await?,
            "x.lists" => c.call_extended(r, "lists", "", cursor, limit, Some(p)).await?,
            "x.listInfo" => {
                let list_id = p["listId"].as_str().unwrap_or_default();
                c.call_extended(r, "listInfo", list_id, None, 1, Some(p)).await?
            }
            "x.createList" => c.call_extended(r, "createList", "", None, 1, Some(p)).await?,
            "x.updateList" => c.call_extended(r, "updateList", "", None, 1, Some(p)).await?,
            "x.deleteList" => {
                let list_id = p["listId"].as_str().unwrap_or_default();
                c.call_extended(r, "deleteList", list_id, None, 1, Some(p)).await?
            }
            "x.listMembers" => {
                let list_id = p["listId"].as_str().unwrap_or_default();
                c.call_extended(r, "listMembers", list_id, cursor, limit, Some(p)).await?
            }
            "x.listAddMember" => c.call_extended(r, "listAddMember", "", None, 1, Some(p)).await?,
            "x.listRemoveMember" => c.call_extended(r, "listRemoveMember", "", None, 1, Some(p)).await?,
            "x.dmRooms" => c.call_extended(r, "dmRooms", "", cursor, limit, Some(p)).await?,
            "x.dmMessages" => {
                let room_id = p["roomId"].as_str().unwrap_or_default();
                c.call_extended(r, "dmMessages", room_id, cursor, limit, Some(p)).await?
            }
            "x.dmSend" => c.call_extended(r, "dmSend", "", None, 1, Some(p)).await?,
            "x.dmDeleteMessage" => {
                let msg_id = p["messageId"].as_str().unwrap_or_default();
                c.call_extended(r, "dmDeleteMessage", msg_id, None, 1, Some(p)).await?
            }
            "x.dmLeaveRoom" => {
                let room_id = p["roomId"].as_str().unwrap_or_default();
                c.call_extended(r, "dmLeaveRoom", room_id, None, 1, Some(p)).await?
            }
            "x.dmCreateRoom" => {
                let uid = p["userId"].as_str().unwrap_or_default();
                c.call_extended(r, "dmCreateRoom", uid, None, 1, Some(p)).await?
            }
            "x.dmCanSend" => {
                let uid = p["userId"].as_str().unwrap_or_default();
                c.call_extended(r, "dmCanSend", uid, None, 1, Some(p)).await?
            }
            "x.dmMarkRead" => c.call_extended(r, "dmMarkRead", "", None, 1, Some(p)).await?,
            "x.publishPost" => c.call_extended(r, "publishPost", "", None, 1, Some(p)).await?,
            "x.uploadMedia" => c.call_extended(r, "uploadMedia", "", None, 1, Some(p)).await?,
            "x.createPoll" => c.call_extended(r, "createPoll", "", None, 1, Some(p)).await?,
            "x.notInterested" => c.call_extended(r, "notInterested", "", None, 1, Some(p)).await?,
            _ => {
                let action = match method {
                    "x.like" => XAction::Like,
                    "x.unlike" => XAction::Unlike,
                    "x.retweet" => XAction::Retweet,
                    "x.unretweet" => XAction::Unretweet,
                    "x.bookmark" => XAction::Bookmark,
                    "x.unbookmark" => XAction::Unbookmark,
                    "x.deletePost" => XAction::DeletePost,
                    "x.follow" => XAction::Follow,
                    "x.unfollow" => XAction::Unfollow,
                    "x.block" => XAction::Block,
                    "x.unblock" => XAction::Unblock,
                    "x.mute" => XAction::Mute,
                    "x.unmute" => XAction::Unmute,
                    _ => return Err(Error::Unsupported),
                };
                let target = p["targetId"].as_str().ok_or(Error::InvalidArgument)?;
                let mut value = json!(c.action(r, action, target).await?);
                value["platform"] = json!("x");
                value
            }
        })
    }
}

fn is_supported_query_method(method: &str) -> bool {
    matches!(
        method,
        "x.account"
            | "x.searchPosts"
            | "x.searchUsers"
            | "x.userTimeline"
            | "x.homeTimeline"
            | "x.followingTimeline"
            | "x.popularTimeline"
            | "x.bookmarkTimeline"
            | "x.likedTimeline"
            | "x.deviceFollowTimeline"
            | "x.pinnableTabs"
            | "x.tagTimeline"
            | "x.listTimeline"
            | "x.postDetail"
            | "x.postQuotes"
            | "x.postRepostedBy"
            | "x.article"
            | "x.articleComments"
            | "x.audioSpace"
            | "x.fleets"
            | "x.userById"
            | "x.userByHandle"
            | "x.userProfileTabs"
            | "x.following"
            | "x.followers"
            | "x.discoverHashtags"
            | "x.discoverUsers"
            | "x.notifications"
            | "x.badgeCount"
            | "x.lists"
            | "x.listInfo"
            | "x.createList"
            | "x.updateList"
            | "x.deleteList"
            | "x.listMembers"
            | "x.listAddMember"
            | "x.listRemoveMember"
            | "x.dmRooms"
            | "x.dmMessages"
            | "x.dmSend"
            | "x.dmDeleteMessage"
            | "x.dmLeaveRoom"
            | "x.dmCreateRoom"
            | "x.dmCanSend"
            | "x.dmMarkRead"
            | "x.publishPost"
            | "x.uploadMedia"
            | "x.createPoll"
            | "x.notInterested"
            | "x.like"
            | "x.unlike"
            | "x.retweet"
            | "x.unretweet"
            | "x.bookmark"
            | "x.unbookmark"
            | "x.deletePost"
            | "x.follow"
            | "x.unfollow"
            | "x.block"
            | "x.unblock"
            | "x.mute"
            | "x.unmute"
    )
}

fn is_write_method(method: &str) -> bool {
    matches!(
        method,
        "x.like"
            | "x.unlike"
            | "x.retweet"
            | "x.unretweet"
            | "x.bookmark"
            | "x.unbookmark"
            | "x.deletePost"
            | "x.notInterested"
            | "x.publishPost"
            | "x.uploadMedia"
            | "x.createPoll"
            | "x.follow"
            | "x.unfollow"
            | "x.block"
            | "x.unblock"
            | "x.mute"
            | "x.unmute"
            | "x.createList"
            | "x.updateList"
            | "x.deleteList"
            | "x.listAddMember"
            | "x.listRemoveMember"
            | "x.dmSend"
            | "x.dmDeleteMessage"
            | "x.dmLeaveRoom"
            | "x.dmCreateRoom"
            | "x.dmMarkRead"
    )
}

fn timeout_error(is_write: bool) -> Error {
    if is_write {
        Error::ResultUnknown
    } else {
        Error::Request
    }
}

type Pending = Mutex<HashMap<String, Option<oneshot::Sender<()>>>>;
struct Cleanup<'a>(&'a Pending, &'a str);
impl Drop for Cleanup<'_> {
    fn drop(&mut self) {
        self.0.lock().unwrap().remove(self.1);
    }
}

fn request_id(p: &Value) -> Result<&str, Error> {
    p["requestId"]
        .as_str()
        .filter(|s| !s.trim().is_empty() && s.len() <= 128)
        .ok_or(Error::InvalidArgument)
}

pub fn error_payload(err: Error) -> Value {
    let code = match err {
        Error::AuthenticationRequired => "X_AUTHENTICATION_REQUIRED",
        Error::Unavailable => "X_UNAVAILABLE",
        Error::RateLimited => "X_RATE_LIMITED",
        Error::PermissionDenied => "X_PERMISSION_DENIED",
        Error::ResultUnknown => "X_RESULT_UNKNOWN",
        Error::Request => "X_REQUEST_FAILED",
        Error::Cancelled => "X_CANCELLED",
        Error::InvalidArgument => "X_INVALID_ARGUMENT",
        Error::Unsupported => "X_UNSUPPORTED",
        Error::SyncFailed => "X_SYNC_FAILED",
    };
    json!({"ok":false,"error":{"code":code,"message":err.to_string(),"retryable":false}})
}
