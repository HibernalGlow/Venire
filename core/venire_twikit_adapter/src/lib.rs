//! Convert a single Twikit page to Venire DTOs without constructing a client.
//! Only explicit entries in `Timeline.raw` determine membership and pagination.
#![forbid(unsafe_code)]

pub use venire_social_core::{XPage, XPost, XUser};

mod timeline;
pub mod transport;

pub use transport::TwikitTransport;

use serde::Serialize;
use serde_json::Value;
use twikit::{Timeline, Tweet, User};

use ParseError::Invalid;

#[derive(Debug, PartialEq, Eq, thiserror::Error)]
pub enum ParseError {
    #[error("response contains {0} upstream error(s)")]
    Upstream(usize),
    #[error("missing, unsupported or invalid {0}")]
    Invalid(&'static str),
}

type Result<T> = std::result::Result<T, ParseError>;

/// The existing XPost has no relationship fields. Keep immediate targets here
/// for callers that need them, without changing the number of page entries.
#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct PostEntry {
    pub post: XPost,
    pub author: Option<XUser>,
    pub quoted: Option<XPost>,
    pub retweeted: Option<XPost>,
}

/// Return the outer posts, in the order of their explicit timeline slots.
pub fn parse_posts(page: &Timeline<Tweet>) -> Result<XPage<XPost>> {
    timeline::parse(&page.raw, "TimelineTweet", "tweet_results", |raw| {
        to_post(&tweet(raw)?)
    })
}

/// Include immediate relationships alongside each row, without promoting them to rows.
pub fn parse_post_entries(page: &Timeline<Tweet>) -> Result<XPage<PostEntry>> {
    timeline::parse(&page.raw, "TimelineTweet", "tweet_results", |raw| {
        let tweet = tweet(raw)?;
        Ok(PostEntry {
            post: to_post(&tweet)?,
            author: tweet
                .user
                .as_ref()
                .filter(|u| handle(u).is_some())
                .map(to_user)
                .transpose()?,
            quoted: to_related(&tweet, "/quoted_status_result", tweet.quote())?,
            retweeted: to_related(
                &tweet,
                "/legacy/retweeted_status_result",
                tweet.retweeted_tweet(),
            )?,
        })
    })
}

/// Decode the user results of a search page.
pub fn parse_users(page: &Timeline<User>) -> Result<XPage<XUser>> {
    timeline::parse(&page.raw, "TimelineUser", "user_results", |raw| {
        let user = User::from_value(raw.clone()).map_err(|_| Invalid("user result"))?;
        to_user(&user)
    })
}

fn nonblank(s: &str) -> bool {
    !s.trim().is_empty()
}

fn field<'a>(raw: &'a Value, path: &str) -> Option<&'a str> {
    raw.pointer(path)?.as_str().filter(|s| nonblank(s))
}

fn handle(user: &User) -> Option<&str> {
    // 0.1.0's typed screen_name and name only reflect legacy.
    field(&user.raw, "/core/screen_name")
        .or_else(|| user.screen_name.as_deref().filter(|s| nonblank(s)))
}

fn user_id(user: &User) -> Result<&str> {
    if !nonblank(&user.id) || !has_type(&user.raw, "User") {
        return Err(Invalid("user identity"));
    }
    Ok(&user.id)
}

pub fn to_user(user: &User) -> Result<XUser> {
    Ok(XUser {
        id: user_id(user)?.to_owned(),
        handle: handle(user).ok_or(Invalid("user screen_name"))?.to_owned(),
        name: field(&user.raw, "/core/name")
            .map(str::to_owned)
            .or_else(|| user.name.clone()),
        description: field(&user.raw, "/core/description")
            .map(str::to_owned)
            .or_else(|| user.description.clone()),
    })
}

fn has_type(raw: &Value, expected: &str) -> bool {
    raw.get("__typename").is_none_or(|v| v == expected)
}

fn check_wrapper(raw: &Value) -> Result<()> {
    // Twikit unwraps any object with a "tweet" key, losing its outer type.
    if raw.get("tweet").is_some() && !has_type(raw, "TweetWithVisibilityResults") {
        return Err(Invalid("tweet wrapper"));
    }
    Ok(())
}

fn tweet(raw: &Value) -> Result<Tweet> {
    check_wrapper(raw)?;
    Tweet::from_value(raw.clone()).map_err(|_| Invalid("tweet result"))
}

fn to_related(parent: &Tweet, path: &'static str, target: Option<&Tweet>) -> Result<Option<XPost>> {
    // The public model can silently drop an unparseable nested result.
    let Some(relation) = parent.raw.pointer(path) else {
        return Ok(None);
    };
    check_wrapper(&relation["result"])?;
    to_post(target.ok_or(Invalid(path))?).map(Some)
}

fn media_urls(raw: &Value) -> Result<Vec<String>> {
    // Twikit 0.1.0 only exposes the preview list through Tweet::media().
    for path in ["/legacy/extended_entities/media", "/legacy/entities/media"] {
        let Some(value) = raw.pointer(path) else {
            continue;
        };
        let media = value.as_array().ok_or(Invalid("tweet media"))?;
        if !media.is_empty() {
            return media
                .iter()
                .map(|item| {
                    field(item, "/media_url_https")
                        .or_else(|| field(item, "/media_url"))
                        .map(str::to_owned)
                        .ok_or(Invalid("media URL"))
                })
                .collect();
        }
    }
    Ok(Vec::new())
}

pub fn to_post(tweet: &Tweet) -> Result<XPost> {
    if !nonblank(tweet.id()) || !has_type(&tweet.raw, "Tweet") {
        return Err(Invalid("tweet identity"));
    }
    let author_id = tweet
        .user
        .as_ref()
        .map(user_id)
        .transpose()?
        .or_else(|| field(&tweet.raw, "/legacy/user_id_str"))
        .ok_or(Invalid("tweet author"))?;
    let text = tweet
        .full_text()
        .or_else(|| field(&tweet.raw, "/legacy/text"))
        .ok_or(Invalid("tweet text"))?;

    Ok(XPost {
        id: tweet.id.clone(),
        author_id: author_id.to_owned(),
        text: text.to_owned(),
        created_at: tweet.created_at.clone(),
        media_urls: media_urls(&tweet.raw)?,
    })
}
