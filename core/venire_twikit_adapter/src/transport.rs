use async_trait::async_trait;
use serde_json::{Value, json};
use twikit::error::ApiErrorKind;
use twikit::{Client, Error as TwikitError, TweetSearchProduct, TweetType};
use venire_social_core::{
    XPage, XPost, XRequestSession, XTransport, XTransportError, XUser, transport::Request,
};

use crate::{parse_posts, parse_users, to_user};

/// Pure-Rust production X transport backed by `twikit-rs` (zero Go dependency).
#[derive(Debug, Default, Clone)]
pub struct TwikitTransport {
    proxy: Option<String>,
}

impl TwikitTransport {
    pub fn new() -> Self {
        let proxy = [
            "HTTPS_PROXY",
            "https_proxy",
            "ALL_PROXY",
            "all_proxy",
            "HTTP_PROXY",
            "http_proxy",
        ]
        .into_iter()
        .find_map(|key| std::env::var(key).ok())
        .map(|value| value.trim().to_owned())
        .filter(|value| !value.is_empty());
        Self { proxy }
    }

    pub fn with_proxy(proxy: Option<String>) -> Self {
        Self {
            proxy: proxy
                .map(|value| value.trim().to_owned())
                .filter(|value| !value.is_empty()),
        }
    }

    fn build_client(&self, session: &XRequestSession) -> Result<Client, XTransportError> {
        let mut builder = Client::builder().language(Some("en-US".to_owned()));
        if let Some(proxy) = self.proxy.as_deref() {
            builder = builder.proxy(proxy);
        }
        let client = builder.build().map_err(|_| XTransportError::Request)?;
        let cookies = json!({
            "cookies": [
                {
                    "name": "auth_token",
                    "value": session.auth_token(),
                    "domain": ".x.com",
                    "path": "/"
                },
                {
                    "name": "ct0",
                    "value": session.ct0(),
                    "domain": ".x.com",
                    "path": "/"
                }
            ]
        });
        client
            .set_browser_cookies(cookies)
            .map_err(|_| XTransportError::AuthenticationRequired)?;
        Ok(client)
    }
}

pub(crate) fn map_twikit_error(err: TwikitError, is_write: bool) -> XTransportError {
    match err {
        TwikitError::Api { kind, status, .. } => match kind {
            ApiErrorKind::Unauthorized => XTransportError::AuthenticationRequired,
            ApiErrorKind::TooManyRequests => XTransportError::RateLimited,
            ApiErrorKind::Forbidden
            | ApiErrorKind::AccountSuspended
            | ApiErrorKind::AccountLocked => XTransportError::PermissionDenied,
            ApiErrorKind::BadRequest | ApiErrorKind::InvalidMedia => {
                XTransportError::InvalidArgument
            }
            ApiErrorKind::RequestTimeout | ApiErrorKind::ServerError if is_write => {
                XTransportError::ResultUnknown
            }
            _ if status == 401 => XTransportError::AuthenticationRequired,
            _ if status == 403 => XTransportError::PermissionDenied,
            _ if status == 429 => XTransportError::RateLimited,
            _ if is_write && status >= 500 => XTransportError::ResultUnknown,
            _ => XTransportError::Request,
        },
        TwikitError::Request(_) if is_write => XTransportError::ResultUnknown,
        TwikitError::Cookie(_) => XTransportError::AuthenticationRequired,
        TwikitError::Unsupported(_) => XTransportError::Unsupported,
        _ => XTransportError::Request,
    }
}

fn encode_posts_page(page: XPage<XPost>) -> Result<Value, XTransportError> {
    let tweets: Vec<Value> = page
        .items
        .into_iter()
        .map(|post| {
            let mut value = serde_json::to_value(post).map_err(|_| XTransportError::Request)?;
            if let Some(media) = value["media"].as_array_mut() {
                for item in media {
                    if let Some(url) = item.get("previewUrl").cloned() {
                        item["url"] = url;
                    }
                }
            }
            Ok(value)
        })
        .collect::<Result<_, XTransportError>>()?;
    Ok(json!({
        "tweets": tweets,
        "cursor_bottom": page.next_cursor.unwrap_or_default(),
    }))
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum TimelineFeed {
    Home,
    Following,
}

fn timeline_feed(op: &str) -> Option<TimelineFeed> {
    match op {
        "homeTimeline" => Some(TimelineFeed::Home),
        "followingTimeline" => Some(TimelineFeed::Following),
        _ => None,
    }
}

fn encode_users_page(page: XPage<XUser>) -> Value {
    json!({
        "users": page.items,
        "cursor_bottom": page.next_cursor.unwrap_or_default(),
    })
}

#[async_trait]
impl XTransport for TwikitTransport {
    fn name(&self) -> &'static str {
        "twikit"
    }

    fn available(&self) -> bool {
        true
    }

    async fn execute(
        &self,
        session: &XRequestSession,
        request: Request<'_>,
    ) -> Result<Value, XTransportError> {
        let client = self.build_client(session)?;
        let is_write = request.is_write();
        let cursor = (!request.cursor().is_empty()).then(|| request.cursor().to_owned());
        let limit = i64::from(request.limit());

        if let Some(feed) = timeline_feed(request.op()) {
            let page = match feed {
                TimelineFeed::Home => client.get_timeline(limit, Vec::new(), cursor).await,
                TimelineFeed::Following => {
                    client.get_latest_timeline(limit, Vec::new(), cursor).await
                }
            }
            .map_err(|e| map_twikit_error(e, false))?;
            let parsed = parse_posts(&page).map_err(|_| XTransportError::Request)?;
            return encode_posts_page(parsed);
        }

        match request.op() {
            "account" => {
                let user = client
                    .user()
                    .await
                    .map_err(|e| map_twikit_error(e, false))?;
                let dto = to_user(&user).map_err(|_| XTransportError::Request)?;
                Ok(json!(dto))
            }
            "searchPosts" => {
                let page = client
                    .search_tweet(request.value(), TweetSearchProduct::Latest, limit, cursor)
                    .await
                    .map_err(|e| map_twikit_error(e, false))?;
                let parsed = parse_posts(&page).map_err(|_| XTransportError::Request)?;
                encode_posts_page(parsed)
            }
            "userTimeline" => {
                let page = client
                    .get_user_tweets(request.value(), TweetType::Tweets, limit, cursor)
                    .await
                    .map_err(|e| map_twikit_error(e, false))?;
                let parsed = parse_posts(&page).map_err(|_| XTransportError::Request)?;
                encode_posts_page(parsed)
            }
            "searchUsers" => {
                let page = client
                    .search_user(request.value(), limit, cursor)
                    .await
                    .map_err(|e| map_twikit_error(e, false))?;
                let parsed = parse_users(&page).map_err(|_| XTransportError::Request)?;
                Ok(encode_users_page(parsed))
            }
            "like" => {
                client
                    .favorite_tweet(request.value())
                    .await
                    .map_err(|e| map_twikit_error(e, is_write))?;
                Ok(json!(true))
            }
            "unlike" => {
                client
                    .unfavorite_tweet(request.value())
                    .await
                    .map_err(|e| map_twikit_error(e, is_write))?;
                Ok(json!(true))
            }
            "follow" => {
                client
                    .follow_user(request.value())
                    .await
                    .map_err(|e| map_twikit_error(e, is_write))?;
                Ok(json!(true))
            }
            "unfollow" => {
                client
                    .unfollow_user(request.value())
                    .await
                    .map_err(|e| map_twikit_error(e, is_write))?;
                Ok(json!(true))
            }
            _ => Err(XTransportError::Unsupported),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use twikit::Error;
    use venire_social_core::{XConnector, XSessionBroker};

    #[test]
    fn transport_reports_twikit_available() {
        let transport = TwikitTransport::new();
        assert_eq!(transport.name(), "twikit");
        assert!(transport.available());
        let connector = XConnector::new(XSessionBroker::new(), transport);
        let caps = connector.capabilities(None);
        assert!(!caps.authenticated);
        assert!(!caps.search_posts);
    }

    #[test]
    fn home_and_following_are_distinct_transport_operations() {
        assert_eq!(timeline_feed("homeTimeline"), Some(TimelineFeed::Home));
        assert_eq!(
            timeline_feed("followingTimeline"),
            Some(TimelineFeed::Following)
        );
        assert_eq!(timeline_feed("userTimeline"), None);
    }

    #[test]
    fn maps_api_errors_and_write_timeouts_safely() {
        let make_api = |kind: ApiErrorKind, status: u16| Error::Api {
            kind,
            status,
            headers: Box::default(),
            body: String::new(),
            json: None,
        };
        assert_eq!(
            map_twikit_error(make_api(ApiErrorKind::Unauthorized, 401), false),
            XTransportError::AuthenticationRequired
        );
        assert_eq!(
            map_twikit_error(make_api(ApiErrorKind::TooManyRequests, 429), false),
            XTransportError::RateLimited
        );
        assert_eq!(
            map_twikit_error(make_api(ApiErrorKind::Forbidden, 403), true),
            XTransportError::PermissionDenied
        );
        assert_eq!(
            map_twikit_error(make_api(ApiErrorKind::RequestTimeout, 408), true),
            XTransportError::ResultUnknown
        );
        assert_eq!(
            map_twikit_error(make_api(ApiErrorKind::ServerError, 502), true),
            XTransportError::ResultUnknown
        );
        assert_eq!(
            map_twikit_error(make_api(ApiErrorKind::ServerError, 502), false),
            XTransportError::Request
        );
    }
}
