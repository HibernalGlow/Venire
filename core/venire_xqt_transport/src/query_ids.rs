//! Centralized GraphQL Query IDs mirroring Flare's `social/xqt` 1:1.
//!
//! Upstream reference: `ref/Flare` commit `f420542`
//! - `XQTTimelineQueryIds.kt`
//! - `XQTMutationQueryIds.kt`
//! - `api/{TweetApi,PostApi,UserApi,UsersApi,UserListApi,ListsApi,DefaultApi,OtherApi,DmApi,PinnableTimelineApi}.kt`
//!
//! When Flare updates any GraphQL queryId upstream, update only this file.

pub const BEARER_TOKEN: &str = "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA";

pub const XQT_HOST: &str = concat!("x", ".", "com");

pub fn api_url(path: &str) -> String {
    format!("https://api.{XQT_HOST}/{path}")
}

pub fn upload_url(path: &str) -> String {
    format!("https://upload.{XQT_HOST}/i/{path}")
}

pub fn caps_url(path: &str) -> String {
    format!("https://caps.{XQT_HOST}/{path}")
}

pub fn status_url(handle: &str, post_id: &str) -> String {
    format!("https://{XQT_HOST}/{handle}/status/{post_id}")
}

/// Mirrors `XQTTimelineQueryIds.kt`
pub mod timeline {
    pub const HOME_TIMELINE: &str = "7zlnp2TxC044W4C1ZUJMHw";
    pub const HOME_LATEST_TIMELINE: &str = "0dateTVgvXjpkf7kyBZy0g";
    pub const PINNED_TIMELINES_MANAGEMENT_SHEET: &str = "9GXlcvTyuEyONW2ua63Zfw";
    pub const TAG_TIMELINE: &str = "wp06oo3fRGU4P1sK8rECqQ";
    pub const USER_HIGHLIGHTS: &str = "ryXhzHPlD6YJE137gSf7mQ";
    pub const USER_ARTICLES: &str = "ZmMjUyrTpwYfTGAdylEyMw";
    pub const USER_REPOSTS: &str = "bV_DHAIvQ945LAA1-eIIow";
    pub const BOOKMARKS: &str = "XD0ViOeSOW4YoeNTGjVaYw";
    pub const LIKES: &str = "rk2aeVVvKsyUdG3jf5uiLw";
    pub const LIST_LATEST_TWEETS: &str = "FVWmROVvhgjRPC-4jAUh8A";
    pub const NOTIFICATIONS_TIMELINE: &str = "gzC0OYBCnfdYS4M4Gue7BA";
    pub const SEARCH_TIMELINE: &str = "Yw6L66Pw54NHKuq4Dp7b4Q";
    pub const TWEET_DETAIL: &str = "oCon7R-cgWRFy6EfZjaKfg";
    pub const USER_MEDIA: &str = "9EovraBTXJYGSEQXZqlLmQ";
    pub const USER_TWEETS: &str = "36rb3Xj3iJ64Q-9wKDjCcQ";
    pub const USER_TWEETS_AND_REPLIES: &str = "D5eKzDa5ZoJuC1TCeAXbWA";
    pub const COMMUNITY_ABOUT: &str = "2k_fZ9eubu6wh1mk-zcHYg";
    pub const COMMUNITY_MEDIA: &str = "ZniZ7AAK_VVu1xtSx1V-gQ";
    pub const COMMUNITY_TWEETS: &str = "PUinTHtCGWmECLX57lhRHA";
}

/// Mirrors `XQTMutationQueryIds.kt` & `api/PostApi.kt`
pub mod mutation {
    pub const CREATE_TWEET: &str = "5CdvsV_zjv4L64XFifAglw";
    pub const DELETE_TWEET: &str = "VaenaVgh5q5ih7kvyVjgtg";
    pub const CREATE_RETWEET: &str = "mbRO74GrOvSfRcJnlMapnQ";
    pub const DELETE_RETWEET: &str = "ZyZigVsNiFO6v1dEks1eWg";
    pub const FAVORITE_TWEET: &str = "lI07N6Otwv1PhnEgXILM7A";
    pub const UNFAVORITE_TWEET: &str = "ZYKSe-w7KEslx3JhSIk5LA";
    pub const CREATE_BOOKMARK: &str = "aoDbu3RHznuiSkQ9aNM67Q";
    pub const DELETE_BOOKMARK: &str = "Wlmlj2-xzyS1GN3a6cj-mQ";
    pub const DM_MESSAGE_DELETE: &str = "BJ6DtxA2llfjnRoRjaiIiw";
    pub const DM_ADD_PARTICIPANTS: &str = "oBwyQ0_xVbAQ8FAyG0pCRA";
}

/// Mirrors `api/UserApi.kt`, `api/UsersApi.kt`, `api/UserListApi.kt`, `api/DefaultApi.kt`, `api/OtherApi.kt`
pub mod user_and_detail {
    pub const USER_BY_REST_ID: &str = "XIpMDIi_YoVzXeoON-cfAQ";
    pub const USER_BY_SCREEN_NAME: &str = "IGgvgiOx4QZndDHuD3x9TQ";
    pub const USERS_BY_REST_IDS: &str = "_8egOzcbgeLIhP0TbTStGw";
    pub const PROFILE_SPOTLIGHTS: &str = "mzoqrVGwk-YTSGME1dRfXQ";
    pub const TWEET_RESULT_BY_REST_ID: &str = "tCVRZ3WCvoj0BVO7BKnL-Q";
    pub const FOLLOWING: &str = "F42cDX8PDFxkbjjq6JrM2w";
    pub const FOLLOWERS: &str = "_orfRBQae57vylFPH0Huhg";
    pub const BLUE_VERIFIED_FOLLOWERS: &str = "crKOXrAHR3W3aPuKEJG8GA";
    pub const FOLLOWERS_YOU_KNOW: &str = "XHuroE2oWOl32tc_rjQytw";
    pub const FAVORITERS: &str = "SPOr3rvo2j1E8bFd-qGczQ";
    pub const RETWEETERS: &str = "TZsWuSj7vGmncVnq7KWDUQ";
    pub const AUDIO_SPACE_BY_ID: &str = "6EKIIUVBY_o9xdZqboKTZg";
}

/// Mirrors `api/ListsApi.kt`
pub mod lists {
    pub const MANAGEMENT_PAGE_TIMELINE: &str = "Ly8-jWQCO-MDBeYZM1Tigg";
    pub const CREATE_LIST: &str = "vr7nuEH4eh7I_-In17FZCg";
    pub const UPDATE_LIST: &str = "hC86V8CK9BF4EkA5Wcq9hQ";
    pub const DELETE_LIST: &str = "UnN9Th1BDbeLjpgjGSpL3Q";
    pub const LIST_BY_REST_ID: &str = "oygmAig8kjn0pKsx_bUadQ";
    pub const LIST_MEMBERS: &str = "tWmAZLQ9yIIX1bg4wfv8Hg";
    pub const LIST_ADD_MEMBER: &str = "cfIJQu0q_i0WMDzQLa4dRA";
    pub const LIST_REMOVE_MEMBER: &str = "mm-P7pnWIiSXqbhWy4lUqQ";
    pub const LIST_OWNERSHIPS: &str = "qVUHFKgADgW-BrulG9OyqA";
}

/// Mirrors `api/DmApi.kt`
pub mod dm {
    pub const PINNED_INBOX: &str = "_gBQBgClVuMQb8efxWkbbQ";
    pub const ALL_SEARCH_SLICE: &str = "hNFpW5uN1FOZBE8u1HJicw";
    pub const MESSAGE_SEARCH_TAB: &str = "QUobOGFxSYwNxfh2zCpVGA";
    pub const CONVERSATION_SEARCH_PEOPLE: &str = "qno3lU4_eSHtSFoWQUhEag";
    pub const CONVERSATION_SEARCH_GROUPS: &str = "8D8KoSq5q9d5Su3emu2dwg";
}
