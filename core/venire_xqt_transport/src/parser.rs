//! Mirrors Flare's `data/database/cache/mapper/XQT.kt`:
//! Parses X GraphQL URT instructions, TweetWithVisibilityResults, note_tweet,
//! retweeted/quoted tweets, polls, Birdwatch notes, Articles, Users, Lists,
//! Notifications, Direct Messages, Trends, Pinnable Tabs, and Audio Spaces.

use serde_json::Value;
use std::collections::HashMap;
use venire_social_core::{
    XArticle, XAudioSpace, XBirdwatchNote, XDmMessage, XDmRoom, XList, XMedia, XMediaKind,
    XNotification, XPage, XPinnableTab, XPoll, XPollChoice, XPost, XPostDetail, XTrend, XUser,
};

fn str_ptr<'a>(v: &'a Value, path: &str) -> Option<&'a str> {
    v.pointer(path)
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
}

fn i64_ptr(v: &Value, path: &str) -> Option<i64> {
    let val = v.pointer(path)?;
    val.as_i64()
        .or_else(|| val.as_str().and_then(|s| s.parse::<i64>().ok()))
}

fn bool_ptr(v: &Value, path: &str) -> Option<bool> {
    v.pointer(path).and_then(Value::as_bool)
}

/// Unwraps `TweetWithVisibilityResults` or `result` wrappers cleanly.
pub fn unwrap_tweet_result(raw: &Value) -> Option<&Value> {
    let node = raw.get("result").unwrap_or(raw);
    match node.get("__typename").and_then(Value::as_str) {
        Some("TweetTombstone") | Some("TweetUnavailable") => None,
        Some("TweetWithVisibilityResults") => node.get("tweet"),
        _ => {
            if let Some(inner) = node.get("tweet") {
                Some(inner)
            } else if node.get("rest_id").is_some() || node.get("legacy").is_some() {
                Some(node)
            } else {
                None
            }
        }
    }
}

pub fn parse_user(raw: &Value) -> Option<XUser> {
    let node = raw.get("result").unwrap_or(raw);
    if matches!(
        node.get("__typename").and_then(Value::as_str),
        Some("UserUnavailable")
    ) {
        return None;
    }
    let id = str_ptr(node, "/rest_id")
        .or_else(|| str_ptr(node, "/id_str"))
        .or_else(|| str_ptr(node, "/id"))?
        .to_owned();
    let handle = str_ptr(node, "/core/screen_name")
        .or_else(|| str_ptr(node, "/legacy/screen_name"))
        .or_else(|| str_ptr(node, "/screen_name"))?
        .to_owned();
    let name = str_ptr(node, "/core/name")
        .or_else(|| str_ptr(node, "/legacy/name"))
        .or_else(|| str_ptr(node, "/name"))
        .map(str::to_owned);
    let description = str_ptr(node, "/core/description")
        .or_else(|| str_ptr(node, "/legacy/description"))
        .or_else(|| str_ptr(node, "/description"))
        .map(str::to_owned);
    let profile_image_url = str_ptr(node, "/avatar/image_url")
        .or_else(|| str_ptr(node, "/legacy/profile_image_url_https"))
        .or_else(|| str_ptr(node, "/profile_image_url_https"))
        .map(|u| u.replace("_normal.", "_400x400."));
    let banner_url = str_ptr(node, "/legacy/profile_banner_url")
        .or_else(|| str_ptr(node, "/profile_banner_url"))
        .map(str::to_owned);

    Some(XUser {
        id,
        handle,
        name,
        description,
        profile_image_url,
        following: bool_ptr(node, "/relationship_perspectives/following")
            .or_else(|| bool_ptr(node, "/legacy/following"))
            .or_else(|| bool_ptr(node, "/following")),
        banner_url,
        followers_count: i64_ptr(node, "/legacy/followers_count")
            .or_else(|| i64_ptr(node, "/followers_count")),
        following_count: i64_ptr(node, "/legacy/friends_count")
            .or_else(|| i64_ptr(node, "/friends_count")),
        statuses_count: i64_ptr(node, "/legacy/statuses_count")
            .or_else(|| i64_ptr(node, "/statuses_count")),
        verified: bool_ptr(node, "/is_blue_verified")
            .or_else(|| bool_ptr(node, "/legacy/verified"))
            .or_else(|| bool_ptr(node, "/verified")),
        protected: bool_ptr(node, "/privacy/protected")
            .or_else(|| bool_ptr(node, "/legacy/protected")),
        location: str_ptr(node, "/location/location")
            .or_else(|| str_ptr(node, "/legacy/location"))
            .map(str::to_owned),
        url: str_ptr(node, "/legacy/entities/url/urls/0/expanded_url")
            .or_else(|| str_ptr(node, "/legacy/url"))
            .map(str::to_owned),
        created_at: str_ptr(node, "/core/created_at")
            .or_else(|| str_ptr(node, "/legacy/created_at"))
            .map(str::to_owned),
        followed_by: bool_ptr(node, "/relationship_perspectives/followed_by")
            .or_else(|| bool_ptr(node, "/legacy/followed_by")),
        blocking: bool_ptr(node, "/relationship_perspectives/blocking")
            .or_else(|| bool_ptr(node, "/legacy/blocking")),
        muting: bool_ptr(node, "/relationship_perspectives/muting")
            .or_else(|| bool_ptr(node, "/legacy/muting")),
        has_highlights_tab: bool_ptr(node, "/highlights_info/can_highlight_tweets")
            .or_else(|| bool_ptr(node, "/has_highlights_tab")),
        has_articles_tab: bool_ptr(node, "/has_articles_tab")
            .or_else(|| i64_ptr(node, "/creator_subscriptions_count").map(|c| c > 0)),
        can_dm: bool_ptr(node, "/dm_permissions/can_dm")
            .or_else(|| bool_ptr(node, "/legacy/can_dm")),
    })
}

fn parse_media(tweet: &Value) -> Vec<XMedia> {
    let list = tweet
        .pointer("/legacy/extended_entities/media")
        .or_else(|| tweet.pointer("/legacy/entities/media"))
        .and_then(Value::as_array);
    let Some(items) = list else {
        return Vec::new();
    };
    items
        .iter()
        .filter_map(|item| {
            let preview_url = str_ptr(item, "/media_url_https")
                .or_else(|| str_ptr(item, "/media_url"))?
                .to_owned();
            let kind = match item.get("type").and_then(Value::as_str) {
                Some("photo") => XMediaKind::Photo,
                Some("video") => XMediaKind::Video,
                Some("animated_gif") => XMediaKind::AnimatedGif,
                _ => XMediaKind::Unknown,
            };
            let playback_url = if matches!(kind, XMediaKind::Video | XMediaKind::AnimatedGif) {
                item.pointer("/video_info/variants")
                    .and_then(Value::as_array)
                    .and_then(|variants| {
                        variants
                            .iter()
                            .filter(|v| {
                                v.get("content_type")
                                    .and_then(Value::as_str)
                                    .is_some_and(|ct| ct.contains("mp4"))
                            })
                            .max_by_key(|v| v.get("bitrate").and_then(Value::as_i64).unwrap_or(0))
                            .or_else(|| variants.first())
                            .and_then(|v| v.get("url").and_then(Value::as_str))
                    })
                    .map(str::to_owned)
            } else {
                None
            };
            Some(XMedia {
                kind,
                preview_url: Some(preview_url),
                playback_url,
                width: i64_ptr(item, "/original_info/width")
                    .or_else(|| i64_ptr(item, "/sizes/large/w")),
                height: i64_ptr(item, "/original_info/height")
                    .or_else(|| i64_ptr(item, "/sizes/large/h")),
                duration_ms: i64_ptr(item, "/video_info/duration_millis"),
                alt_text: str_ptr(item, "/ext_alt_text").map(str::to_owned),
            })
        })
        .collect()
}

fn parse_poll(tweet: &Value) -> Option<XPoll> {
    let card = tweet.pointer("/card/legacy")?;
    let name = card.get("name").and_then(Value::as_str)?;
    if !name.contains("poll") {
        return None;
    }
    let bindings = card.get("binding_values")?.as_array()?;
    let mut map: HashMap<&str, &Value> = HashMap::new();
    for entry in bindings {
        if let (Some(k), Some(v)) = (entry.get("key").and_then(Value::as_str), entry.get("value")) {
            map.insert(k, v);
        }
    }
    let get_str = |k: &str| {
        map.get(k)
            .and_then(|v| v.get("string_value").and_then(Value::as_str))
    };
    let mut choices = Vec::new();
    let mut total_votes = 0i64;
    for idx in 1..=4 {
        let label_key = format!("choice{idx}_label");
        let count_key = format!("choice{idx}_count");
        if let Some(label) = get_str(&label_key) {
            let count = get_str(&count_key)
                .and_then(|s| s.parse::<i64>().ok())
                .unwrap_or(0);
            total_votes += count;
            choices.push(XPollChoice {
                label: label.to_owned(),
                count,
            });
        }
    }
    if choices.is_empty() {
        return None;
    }
    let voting_ended = map
        .get("counts_are_final")
        .and_then(|v| v.get("boolean_value").and_then(Value::as_bool))
        .unwrap_or(false);
    let selected_choice = get_str("selected_choice").and_then(|s| s.parse::<u32>().ok());
    let end_datetime_utc = get_str("end_datetime_utc").map(str::to_owned);
    let id = str_ptr(card, "/url")
        .unwrap_or("poll")
        .to_owned();
    Some(XPoll {
        id,
        choices,
        end_datetime_utc,
        voting_ended,
        selected_choice,
        total_votes,
    })
}

fn parse_birdwatch(tweet: &Value) -> Option<XBirdwatchNote> {
    let pivot = tweet.pointer("/birdwatch_pivot")?;
    let title = str_ptr(pivot, "/title")
        .unwrap_or("Community Note")
        .to_owned();
    let subtitle = str_ptr(pivot, "/subtitle/text")
        .or_else(|| str_ptr(pivot, "/shorttitle"))?
        .to_owned();
    Some(XBirdwatchNote {
        title,
        subtitle,
        footer: str_ptr(pivot, "/footer/text").map(str::to_owned),
        url: str_ptr(pivot, "/destinationUrl").map(str::to_owned),
    })
}

pub fn parse_tweet(raw: &Value) -> Option<XPost> {
    parse_tweet_inner(raw, None, 0)
}

fn parse_tweet_inner(raw: &Value, feedback_meta: Option<String>, depth: u8) -> Option<XPost> {
    if depth > 2 {
        return None;
    }
    let outer = unwrap_tweet_result(raw)?;

    // Unwrap retweeted_status_result while preserving retweeted_by attribution (matches Flare)
    if let Some(rt_inner) = outer.pointer("/legacy/retweeted_status_result")
        && let Some(mut inner_post) = parse_tweet_inner(rt_inner, feedback_meta.clone(), depth + 1)
    {
        if let Some(retweeter) = outer.pointer("/core/user_results").and_then(parse_user) {
            inner_post.retweeted_by = retweeter.name.or_else(|| Some(retweeter.handle.clone()));
            inner_post.retweeted_by_handle = Some(retweeter.handle);
        }
        return Some(inner_post);
    }

    let id = str_ptr(outer, "/rest_id")
        .or_else(|| str_ptr(outer, "/legacy/id_str"))?
        .to_owned();
    let author = outer.pointer("/core/user_results").and_then(parse_user);
    let author_id = author
        .as_ref()
        .map(|u| u.id.clone())
        .or_else(|| str_ptr(outer, "/legacy/user_id_str").map(str::to_owned))
        .unwrap_or_default();

    let text = str_ptr(
        outer,
        "/note_tweet/note_tweet_results/result/text",
    )
    .or_else(|| str_ptr(outer, "/legacy/full_text"))
    .or_else(|| str_ptr(outer, "/legacy/text"))
    .unwrap_or_default()
    .to_owned();

    let media = parse_media(outer);
    let media_urls = media
        .iter()
        .filter_map(|m| m.preview_url.clone())
        .collect();

    let quoted_post = if depth < 2 {
        outer
            .pointer("/quoted_status_result")
            .and_then(|q| parse_tweet_inner(q, None, depth + 1))
            .map(Box::new)
    } else {
        None
    };

    let article_node = outer.pointer("/article/article_results/result");
    let is_article = article_node.is_some();
    let article_title = article_node.and_then(|a| str_ptr(a, "/title").map(str::to_owned));
    let article_preview = article_node.and_then(|a| str_ptr(a, "/preview_text").map(str::to_owned));

    let audio_space_id = outer
        .pointer("/legacy/entities/urls")
        .and_then(Value::as_array)
        .and_then(|urls| {
            urls.iter().find_map(|u| {
                let expanded = u.get("expanded_url").and_then(Value::as_str)?;
                expanded
                    .split("/i/spaces/")
                    .nth(1)
                    .map(|rest| rest.split(['?', '/']).next().unwrap_or(rest).to_owned())
            })
        });

    Some(XPost {
        id,
        author_id,
        author_handle: author.as_ref().map(|u| u.handle.clone()),
        author_name: author.as_ref().and_then(|u| u.name.clone()),
        author_avatar_url: author.as_ref().and_then(|u| u.profile_image_url.clone()),
        author_following: author.as_ref().and_then(|u| u.following),
        author_verified: author.as_ref().and_then(|u| u.verified),
        text,
        created_at: str_ptr(outer, "/legacy/created_at").map(str::to_owned),
        media_urls,
        media,
        favorited: bool_ptr(outer, "/legacy/favorited"),
        favorite_count: i64_ptr(outer, "/legacy/favorite_count"),
        reply_count: i64_ptr(outer, "/legacy/reply_count"),
        retweet_count: i64_ptr(outer, "/legacy/retweet_count"),
        quote_count: i64_ptr(outer, "/legacy/quote_count"),
        bookmark_count: i64_ptr(outer, "/legacy/bookmark_count"),
        view_count: i64_ptr(outer, "/views/count"),
        retweeted: bool_ptr(outer, "/legacy/retweeted"),
        bookmarked: bool_ptr(outer, "/legacy/bookmarked"),
        lang: str_ptr(outer, "/legacy/lang").map(str::to_owned),
        conversation_id: str_ptr(outer, "/legacy/conversation_id_str").map(str::to_owned),
        in_reply_to_id: str_ptr(outer, "/legacy/in_reply_to_status_id_str").map(str::to_owned),
        in_reply_to_handle: str_ptr(outer, "/legacy/in_reply_to_screen_name").map(str::to_owned),
        retweeted_by: None,
        retweeted_by_handle: None,
        quoted_post,
        poll: parse_poll(outer),
        birdwatch_note: parse_birdwatch(outer),
        is_article: is_article.then_some(true),
        article_title,
        article_preview,
        feedback_metadata: feedback_meta,
        audio_space_id,
    })
}

/// Locates URT `instructions` array across all Flare XQT GraphQL response shapes.
pub fn find_instructions(raw: &Value) -> Option<&[Value]> {
    const PATHS: &[&str] = &[
        "/data/home/home_timeline_urt/instructions",
        "/data/bookmark_timeline_v2/timeline/instructions",
        "/data/bookmark_timeline/timeline/instructions",
        "/data/search_by_raw_query/search_timeline/timeline/instructions",
        "/data/user/result/timeline_v2/timeline/instructions",
        "/data/user/result/timeline/timeline/instructions",
        "/data/user/result/timeline/instructions",
        "/data/threaded_conversation_with_injections_v2/instructions",
        "/data/list/tweets_timeline/timeline/instructions",
        "/data/list/members_timeline/timeline/instructions",
        "/data/viewer/list_management_timeline/timeline/instructions",
        "/data/timeline/instructions",
        "/timeline/instructions",
    ];
    PATHS
        .iter()
        .find_map(|p| raw.pointer(p).and_then(Value::as_array))
        .map(Vec::as_slice)
}

fn extract_feedback_meta(entry: &Value) -> Option<String> {
    entry
        .pointer("/content/feedbackInfo/feedbackKeys/0")
        .or_else(|| entry.pointer("/content/itemContent/feedbackInfo/feedbackKeys/0"))
        .and_then(Value::as_str)
        .map(str::to_owned)
}

pub fn extract_bottom_cursor(instructions: &[Value]) -> Option<String> {
    for inst in instructions {
        if inst.get("type").and_then(Value::as_str) == Some("TimelineReplaceEntry") {
            let content = inst.pointer("/entry/content");
            if content.and_then(|c| c.get("cursorType").and_then(Value::as_str)) == Some("Bottom")
                && let Some(val) = content.and_then(|c| c.get("value").and_then(Value::as_str))
            {
                return Some(val.to_owned());
            }
        }
        let entries = inst
            .get("entries")
            .and_then(Value::as_array)
            .map(Vec::as_slice)
            .unwrap_or(&[]);
        for entry in entries {
            let content = entry.get("content");
            let cursor_type = content.and_then(|c| c.get("cursorType").and_then(Value::as_str));
            if cursor_type == Some("Bottom")
                && let Some(val) = content.and_then(|c| c.get("value").and_then(Value::as_str))
            {
                return Some(val.to_owned());
            }
        }
    }
    None
}

fn collect_entries<'a>(instructions: &'a [Value]) -> Vec<&'a Value> {
    let mut out = Vec::new();
    for inst in instructions {
        if let Some(entries) = inst.get("entries").and_then(Value::as_array) {
            out.extend(entries.iter());
        }
        if let Some(entries) = inst.pointer("/addEntries/entries").and_then(Value::as_array) {
            out.extend(entries.iter());
        }
        if let Some(items) = inst.get("moduleItems").and_then(Value::as_array) {
            out.extend(items.iter());
        }
        if let Some(entry) = inst.get("entry") {
            out.push(entry);
        }
    }
    out
}

pub fn parse_timeline_posts(raw: &Value) -> XPage<XPost> {
    let Some(instructions) = find_instructions(raw) else {
        return XPage {
            items: Vec::new(),
            next_cursor: None,
            source: "x".into(),
        };
    };
    let mut items = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for entry in collect_entries(instructions) {
        let fb = extract_feedback_meta(entry);
        if let Some(tweet_res) = entry.pointer("/content/itemContent/tweet_results")
            && let Some(post) = parse_tweet_inner(tweet_res, fb.clone(), 0)
            && seen.insert(post.id.clone())
        {
            items.push(post);
        }
        if let Some(mod_items) = entry.pointer("/content/items").and_then(Value::as_array) {
            for mi in mod_items {
                if let Some(tweet_res) = mi.pointer("/item/itemContent/tweet_results")
                    && let Some(post) = parse_tweet_inner(tweet_res, fb.clone(), 0)
                    && seen.insert(post.id.clone())
                {
                    items.push(post);
                }
            }
        }
        if let Some(tweet_res) = entry.pointer("/item/itemContent/tweet_results")
            && let Some(post) = parse_tweet_inner(tweet_res, fb, 0)
            && seen.insert(post.id.clone())
        {
            items.push(post);
        }
    }
    XPage {
        items,
        next_cursor: extract_bottom_cursor(instructions),
        source: "x".into(),
    }
}

pub fn parse_post_detail(raw: &Value, focal_id: &str) -> XPostDetail {
    let page = parse_timeline_posts(raw);
    let mut focal_post = None;
    let mut ancestors = Vec::new();
    let mut replies = Vec::new();
    for post in page.items {
        if post.id == focal_id {
            focal_post = Some(post);
        } else if focal_post.is_none() {
            ancestors.push(post);
        } else {
            replies.push(post);
        }
    }
    XPostDetail {
        focal_post,
        ancestors,
        replies,
        next_cursor: page.next_cursor,
    }
}

pub fn parse_timeline_users(raw: &Value) -> XPage<XUser> {
    let Some(instructions) = find_instructions(raw) else {
        return XPage {
            items: Vec::new(),
            next_cursor: None,
            source: "x".into(),
        };
    };
    let mut items = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for entry in collect_entries(instructions) {
        if let Some(user_res) = entry.pointer("/content/itemContent/user_results")
            && let Some(user) = parse_user(user_res)
            && seen.insert(user.id.clone())
        {
            items.push(user);
        }
    }
    XPage {
        items,
        next_cursor: extract_bottom_cursor(instructions),
        source: "x".into(),
    }
}

pub fn parse_list(raw: &Value) -> Option<XList> {
    let node = raw.get("list").unwrap_or(raw);
    let id = str_ptr(node, "/id_str")
        .or_else(|| str_ptr(node, "/id"))?
        .to_owned();
    let name = str_ptr(node, "/name")?.to_owned();
    let creator = node.pointer("/user_results").and_then(parse_user);
    Some(XList {
        id,
        name,
        description: str_ptr(node, "/description").map(str::to_owned),
        banner_url: str_ptr(node, "/custom_banner_media/media_info/original_img_url")
            .or_else(|| str_ptr(node, "/default_banner_media/media_info/original_img_url"))
            .map(str::to_owned),
        member_count: i64_ptr(node, "/member_count"),
        subscriber_count: i64_ptr(node, "/subscriber_count"),
        is_private: str_ptr(node, "/mode").is_some_and(|m| m.eq_ignore_ascii_case("Private")),
        creator_id: creator.as_ref().map(|u| u.id.clone()),
        creator_handle: creator.as_ref().map(|u| u.handle.clone()),
        creator_name: creator.as_ref().and_then(|u| u.name.clone()),
    })
}

pub fn parse_lists_timeline(raw: &Value) -> XPage<XList> {
    let Some(instructions) = find_instructions(raw) else {
        return XPage {
            items: Vec::new(),
            next_cursor: None,
            source: "x".into(),
        };
    };
    let mut items = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for entry in collect_entries(instructions) {
        if let Some(list_node) = entry.pointer("/content/itemContent/list")
            && let Some(list) = parse_list(list_node)
            && seen.insert(list.id.clone())
        {
            items.push(list);
        }
        if let Some(mod_items) = entry.pointer("/content/items").and_then(Value::as_array) {
            for mi in mod_items {
                if let Some(list_node) = mi.pointer("/item/itemContent/list")
                    && let Some(list) = parse_list(list_node)
                    && seen.insert(list.id.clone())
                {
                    items.push(list);
                }
            }
        }
    }
    XPage {
        items,
        next_cursor: extract_bottom_cursor(instructions),
        source: "x".into(),
    }
}

pub fn parse_article(raw: &Value, tweet_id: &str) -> Option<XArticle> {
    let tweet = unwrap_tweet_result(raw.pointer("/data/tweetResult").unwrap_or(raw))?;
    let article = tweet.pointer("/article/article_results/result")?;
    let id = str_ptr(article, "/rest_id")
        .or_else(|| str_ptr(article, "/id"))
        .unwrap_or(tweet_id)
        .to_owned();
    let title = str_ptr(article, "/title")
        .unwrap_or("Article")
        .to_owned();
    let preview_text = str_ptr(article, "/preview_text").map(str::to_owned);
    let body_markdown = if let Some(blocks) = article
        .pointer("/content_state/blocks")
        .and_then(Value::as_array)
    {
        blocks
            .iter()
            .filter_map(|b| {
                let txt = b.get("text").and_then(Value::as_str)?;
                let kind = b.get("type").and_then(Value::as_str).unwrap_or("unstyled");
                Some(match kind {
                    "header-one" => format!("# {txt}"),
                    "header-two" => format!("## {txt}"),
                    "header-three" => format!("### {txt}"),
                    "blockquote" => format!("> {txt}"),
                    "unordered-list-item" => format!("- {txt}"),
                    "ordered-list-item" => format!("1. {txt}"),
                    _ => txt.to_owned(),
                })
            })
            .collect::<Vec<_>>()
            .join("\n\n")
    } else {
        preview_text.clone().unwrap_or_default()
    };
    let cover_image_url =
        str_ptr(article, "/cover_media/media_info/original_img_url").map(str::to_owned);
    let author = tweet.pointer("/core/user_results").and_then(parse_user);
    Some(XArticle {
        id,
        tweet_id: tweet_id.to_owned(),
        title,
        preview_text,
        body_markdown,
        cover_image_url,
        author,
        created_at: str_ptr(tweet, "/legacy/created_at").map(str::to_owned),
    })
}

pub fn parse_notifications_v2(raw: &Value) -> XPage<XNotification> {
    let global_notifs = raw
        .pointer("/globalObjects/notifications")
        .and_then(Value::as_object);
    let global_users = raw
        .pointer("/globalObjects/users")
        .and_then(Value::as_object);
    let global_tweets = raw
        .pointer("/globalObjects/tweets")
        .and_then(Value::as_object);
    let mut items = Vec::new();
    let instructions = raw
        .pointer("/timeline/instructions")
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .unwrap_or(&[]);

    for entry in collect_entries(instructions) {
        // v2/notifications/all.json entries reference globalObjects.notifications[id]
        if let Some(notif_id) = str_ptr(entry, "/content/item/content/notification/id")
            && let Some(notif) = global_notifs.and_then(|m| m.get(notif_id))
        {
            let message = str_ptr(notif, "/message/text")
                .unwrap_or_default()
                .to_owned();
            let kind = str_ptr(notif, "/icon/id")
                .unwrap_or("notification")
                .to_owned();
            let users = notif
                .pointer("/template/aggregateUserActionsV1/fromUsers")
                .and_then(Value::as_array)
                .map(|arr| {
                    arr.iter()
                        .filter_map(|u| {
                            let uid = str_ptr(u, "/user/id")?;
                            global_users.and_then(|m| m.get(uid)).and_then(parse_user)
                        })
                        .collect()
                })
                .unwrap_or_default();
            let target_post = notif
                .pointer("/template/aggregateUserActionsV1/targetObjects/0/tweet/id")
                .and_then(Value::as_str)
                .and_then(|tid| global_tweets.and_then(|m| m.get(tid)))
                .and_then(|t| parse_v2_tweet(t, global_users));
            items.push(XNotification {
                id: notif_id.to_owned(),
                kind,
                message,
                created_at: str_ptr(notif, "/timestampMs").map(str::to_owned),
                users,
                target_post,
            });
        } else if let Some(tid) = str_ptr(entry, "/content/item/content/tweet/id")
            && let Some(t) = global_tweets.and_then(|m| m.get(tid))
            && let Some(post) = parse_v2_tweet(t, global_users)
        {
            items.push(XNotification {
                id: format!("mention-{tid}"),
                kind: "mention".into(),
                message: post.text.clone(),
                created_at: post.created_at.clone(),
                users: Vec::new(),
                target_post: Some(post),
            });
        }
    }
    XPage {
        items,
        next_cursor: extract_bottom_cursor(instructions),
        source: "x".into(),
    }
}

pub fn parse_v2_tweet(
    t: &Value,
    global_users: Option<&serde_json::Map<String, Value>>,
) -> Option<XPost> {
    let id = str_ptr(t, "/id_str")?.to_owned();
    let author_id = str_ptr(t, "/user_id_str").unwrap_or_default().to_owned();
    let author = global_users
        .and_then(|m| m.get(&author_id))
        .and_then(parse_user);
    let text = str_ptr(t, "/full_text")
        .or_else(|| str_ptr(t, "/text"))
        .unwrap_or_default()
        .to_owned();
    Some(XPost {
        id,
        author_id,
        author_handle: author.as_ref().map(|u| u.handle.clone()),
        author_name: author.as_ref().and_then(|u| u.name.clone()),
        author_avatar_url: author.as_ref().and_then(|u| u.profile_image_url.clone()),
        author_following: author.as_ref().and_then(|u| u.following),
        author_verified: author.as_ref().and_then(|u| u.verified),
        text,
        created_at: str_ptr(t, "/created_at").map(str::to_owned),
        media_urls: Vec::new(),
        media: Vec::new(),
        favorited: bool_ptr(t, "/favorited"),
        favorite_count: i64_ptr(t, "/favorite_count"),
        reply_count: i64_ptr(t, "/reply_count"),
        retweet_count: i64_ptr(t, "/retweet_count"),
        quote_count: i64_ptr(t, "/quote_count"),
        bookmark_count: i64_ptr(t, "/bookmark_count"),
        view_count: None,
        retweeted: bool_ptr(t, "/retweeted"),
        bookmarked: bool_ptr(t, "/bookmarked"),
        lang: str_ptr(t, "/lang").map(str::to_owned),
        conversation_id: str_ptr(t, "/conversation_id_str").map(str::to_owned),
        in_reply_to_id: str_ptr(t, "/in_reply_to_status_id_str").map(str::to_owned),
        in_reply_to_handle: str_ptr(t, "/in_reply_to_screen_name").map(str::to_owned),
        retweeted_by: None,
        retweeted_by_handle: None,
        quoted_post: None,
        poll: None,
        birdwatch_note: None,
        is_article: None,
        article_title: None,
        article_preview: None,
        feedback_metadata: None,
        audio_space_id: None,
    })
}

pub fn parse_trends(raw: &Value) -> Vec<XTrend> {
    let instructions = raw
        .pointer("/timeline/instructions")
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .unwrap_or(&[]);
    let mut out = Vec::new();
    for entry in collect_entries(instructions) {
        let trend_items = entry
            .pointer("/content/timelineModule/items")
            .and_then(Value::as_array)
            .map(Vec::as_slice)
            .unwrap_or(&[]);
        for item in trend_items {
            if let Some(trend) = item.pointer("/item/content/trend")
                && let Some(name) = str_ptr(trend, "/name")
            {
                let query = str_ptr(trend, "/url/url")
                    .and_then(|u| u.split("q=").nth(1))
                    .map(|q| q.split('&').next().unwrap_or(q))
                    .unwrap_or(name)
                    .to_owned();
                out.push(XTrend {
                    name: name.to_owned(),
                    query,
                    domain_context: str_ptr(trend, "/trendMetadata/domainContext").map(str::to_owned),
                    tweet_volume: str_ptr(trend, "/trendMetadata/metaDescription").map(str::to_owned),
                });
            }
        }
    }
    out
}

pub fn parse_pinnable_tabs(raw: &Value) -> Vec<XPinnableTab> {
    let mut out = Vec::new();
    let sections = raw
        .pointer("/data/viewer/pinned_timelines_management_sheet/sections")
        .or_else(|| raw.pointer("/data/viewer/pinned_timelines/pinned_timelines"))
        .or_else(|| raw.pointer("/data/pinned_timelines/pinned_timelines"))
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .unwrap_or(&[]);
    for item in sections {
        if let Some(name) = str_ptr(item, "/name")
            .or_else(|| str_ptr(item, "/title"))
            .or_else(|| str_ptr(item, "/list/name"))
        {
            let list_id = str_ptr(item, "/list/id_str").map(str::to_owned);
            let id = list_id
                .clone()
                .or_else(|| str_ptr(item, "/id").map(str::to_owned))
                .or_else(|| str_ptr(item, "/rest_id").map(str::to_owned))
                .unwrap_or_else(|| name.to_owned());
            let kind = if list_id.is_some() { "list" } else { "tag" }.to_owned();
            out.push(XPinnableTab {
                id: id.clone(),
                kind,
                title: name.to_owned(),
                tag: if list_id.is_none() { Some(id) } else { None },
                list_id,
            });
        }
    }
    out
}

pub fn parse_dm_rooms(raw: &Value) -> (Vec<XDmRoom>, Option<String>) {
    let root = raw
        .get("inbox_initial_state")
        .or_else(|| raw.get("inbox_timeline"))
        .or_else(|| raw.get("conversation_timeline"))
        .unwrap_or(raw);
    let users_map = root.get("users").and_then(Value::as_object);
    let convs_map = root.get("conversations").and_then(Value::as_object);
    let entries = root
        .get("entries")
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .unwrap_or(&[]);

    let mut latest_by_conv: HashMap<String, XDmMessage> = HashMap::new();
    for entry in entries {
        if let Some(msg) = parse_dm_message(entry, users_map) {
            latest_by_conv
                .entry(msg.room_id.clone())
                .or_insert(msg);
        }
    }

    let mut rooms = Vec::new();
    if let Some(convs) = convs_map {
        for (conv_id, conv) in convs {
            let is_group = str_ptr(conv, "/type").is_some_and(|t| t == "GROUP_DM");
            let participants: Vec<XUser> = conv
                .get("participants")
                .and_then(Value::as_array)
                .map(|arr| {
                    arr.iter()
                        .filter_map(|p| {
                            let uid = str_ptr(p, "/user_id")?;
                            users_map.and_then(|m| m.get(uid)).and_then(parse_user)
                        })
                        .collect()
                })
                .unwrap_or_default();
            let title = str_ptr(conv, "/name")
                .map(str::to_owned)
                .unwrap_or_else(|| {
                    participants
                        .iter()
                        .map(|u| u.name.clone().unwrap_or_else(|| format!("@{}", u.handle)))
                        .collect::<Vec<_>>()
                        .join(", ")
                });
            let avatar_url = str_ptr(conv, "/avatar_image_https")
                .map(str::to_owned)
                .or_else(|| participants.first().and_then(|u| u.profile_image_url.clone()));
            let last_read = str_ptr(conv, "/last_read_event_id");
            let max_entry = str_ptr(conv, "/max_entry_id");
            let unread = matches!((last_read, max_entry), (Some(lr), Some(me)) if lr != me);
            rooms.push(XDmRoom {
                id: conv_id.clone(),
                title: if title.is_empty() { conv_id.clone() } else { title },
                is_group,
                avatar_url,
                participants,
                last_message: latest_by_conv.remove(conv_id),
                unread,
            });
        }
    }

    let next_cursor = if str_ptr(root, "/inbox_timelines/trusted/status") == Some("AT_END")
        || str_ptr(root, "/status") == Some("AT_END")
    {
        None
    } else {
        str_ptr(root, "/inbox_timelines/trusted/min_entry_id")
            .or_else(|| str_ptr(root, "/min_entry_id"))
            .map(str::to_owned)
    };
    (rooms, next_cursor)
}

pub fn parse_dm_messages(raw: &Value) -> (Vec<XDmMessage>, Option<String>) {
    let root = raw.get("conversation_timeline").unwrap_or(raw);
    let users_map = root.get("users").and_then(Value::as_object);
    let entries = root
        .get("entries")
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .unwrap_or(&[]);
    let messages: Vec<XDmMessage> = entries
        .iter()
        .filter_map(|e| parse_dm_message(e, users_map))
        .collect();
    let next_cursor = if str_ptr(root, "/status") == Some("AT_END") {
        None
    } else {
        str_ptr(root, "/min_entry_id").map(str::to_owned)
    };
    (messages, next_cursor)
}

fn parse_dm_message(
    entry: &Value,
    users_map: Option<&serde_json::Map<String, Value>>,
) -> Option<XDmMessage> {
    let msg = entry.get("message")?;
    let data = msg.get("message_data")?;
    let id = str_ptr(msg, "/id")?.to_owned();
    let room_id = str_ptr(msg, "/conversation_id")?.to_owned();
    let sender_id = str_ptr(data, "/sender_id").unwrap_or_default().to_owned();
    let sender = users_map
        .and_then(|m| m.get(&sender_id))
        .and_then(parse_user);
    let text = str_ptr(data, "/text").unwrap_or_default().to_owned();
    let media_urls = data
        .pointer("/attachment/photo/media_url_https")
        .and_then(Value::as_str)
        .map(|u| vec![u.to_owned()])
        .unwrap_or_default();
    Some(XDmMessage {
        id,
        room_id,
        sender_id,
        sender_handle: sender.as_ref().map(|u| u.handle.clone()),
        sender_name: sender.as_ref().and_then(|u| u.name.clone()),
        text,
        created_at: str_ptr(msg, "/time").map(str::to_owned),
        media_urls,
    })
}

pub fn parse_audio_space(raw: &Value, space_id: &str, playback_url: Option<String>) -> Option<XAudioSpace> {
    let meta = raw.pointer("/data/audioSpace/metadata")?;
    let state = str_ptr(meta, "/state").unwrap_or("Unknown").to_owned();
    let ended = state.eq_ignore_ascii_case("Ended");
    Some(XAudioSpace {
        id: space_id.to_owned(),
        title: str_ptr(meta, "/title").unwrap_or("Space").to_owned(),
        state,
        ended,
        playback_url,
        creator: meta.pointer("/creator_results").and_then(parse_user),
        listener_count: i64_ptr(meta, "/total_live_listeners"),
    })
}
