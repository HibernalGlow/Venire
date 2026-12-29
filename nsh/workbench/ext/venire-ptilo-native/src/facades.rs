//! Strongly-typed NSH Native Module (`nshm`) Facades for high-frequency Ptilo RPCs (`NSH-60` / R65).
//!
//! Replaces direct TSX calls to legacy generated `search.gen.ts` and `catalog.gen.ts`
//! with Rust-validated, auto-typed `nshm` modules while keeping `libptilo_uniffi`
//! and legacy Flutter FRB 100% compatible.

use nsh_core::prelude::*;

use crate::{dispatch_async, json_escape};

fn invalid_argument_json(message: &str) -> String {
    format!(
        "{{\"ok\":false,\"error\":{{\"code\":\"INVALID_ARGUMENT\",\"message\":{}}}}}",
        json_escape(message)
    )
}

fn validate_positive_int(field: &str, value: f64) -> Result<i64, String> {
    if !value.is_finite() || value.fract() != 0.0 || value <= 0.0 || value > 9_007_199_254_740_991.0
    {
        return Err(format!("{field} must be a positive safe integer"));
    }
    Ok(value as i64)
}

fn validate_non_negative_int(field: &str, value: f64) -> Result<i64, String> {
    if !value.is_finite() || value.fract() != 0.0 || value < 0.0 || value > 9_007_199_254_740_991.0
    {
        return Err(format!("{field} must be a non-negative safe integer"));
    }
    Ok(value as i64)
}

fn validate_non_empty_str<'a>(field: &str, value: &'a str) -> Result<&'a str, String> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err(format!("{field} must not be empty"));
    }
    Ok(trimmed)
}

fn normalize_restrict(raw: &str) -> &str {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        "public"
    } else {
        trimmed
    }
}

pub(crate) fn encode_parse_smart_route_params(input: &str) -> String {
    format!("{{\"input\":{}}}", json_escape(input))
}

pub(crate) fn encode_media_fetch_image_params(url: &str) -> Result<String, String> {
    let clean = validate_non_empty_str("url", url)?;
    Ok(format!("{{\"url\":{}}}", json_escape(clean)))
}

pub(crate) fn encode_illust_id_params(illust_id: f64) -> Result<String, String> {
    let id = validate_positive_int("illustId", illust_id)?;
    Ok(format!("{{\"illustId\":{id}}}"))
}

pub(crate) fn encode_bookmark_add_params(illust_id: f64, restrict: &str) -> Result<String, String> {
    let id = validate_positive_int("illustId", illust_id)?;
    let r = normalize_restrict(restrict);
    Ok(format!("{{\"illustId\":{id},\"restrict\":{}}}", json_escape(r)))
}

pub(crate) fn encode_keep_toggle_params(
    account_id: f64,
    source_id: &str,
    artwork_id: f64,
) -> Result<String, String> {
    let acct = validate_non_negative_int("accountId", account_id)?;
    let src = validate_non_empty_str("sourceId", source_id)?;
    let art = validate_positive_int("artworkId", artwork_id)?;
    Ok(format!(
        "{{\"artworkId\":{art},\"accountId\":{acct},\"sourceId\":{}}}",
        json_escape(src)
    ))
}

pub(crate) fn encode_user_follow_params(user_id: f64, restrict: &str) -> Result<String, String> {
    let id = validate_positive_int("userId", user_id)?;
    let r = normalize_restrict(restrict);
    Ok(format!("{{\"userId\":{id},\"restrict\":{}}}", json_escape(r)))
}

pub(crate) fn encode_user_unfollow_params(user_id: f64) -> Result<String, String> {
    let id = validate_positive_int("userId", user_id)?;
    Ok(format!("{{\"userId\":{id}}}"))
}

pub(crate) fn encode_booru_download_resume_params(canonical_key: &str) -> Result<String, String> {
    let key = validate_non_empty_str("canonicalKey", canonical_key)?;
    Ok(format!("{{\"canonicalKey\":{}}}", json_escape(key)))
}

/// Typed `nshm` facade for smart search routing (retires `search.gen.ts`).
#[module]
pub struct PtiloSearchFacade;

#[module]
impl PtiloSearchFacade {
    /// Parses a Pixiv / Booru URL or numeric ID into a smart search route (`search.parse_smart_route`).
    pub async fn parse_smart_route(input: String) -> String {
        let params = encode_parse_smart_route_params(&input);
        dispatch_async("search.parse_smart_route".to_owned(), params).await
    }
}

/// Typed `nshm` facade for high-frequency artwork, media, bookmark, keep, and follow RPCs.
#[module]
pub struct PtiloArtworkFacade;

#[module]
impl PtiloArtworkFacade {
    /// Fetches and caches a Pixiv artwork image via `media.fetch_image`.
    pub async fn media_fetch_image(url: String) -> String {
        match encode_media_fetch_image_params(&url) {
            Ok(params) => dispatch_async("media.fetch_image".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Loads full artwork metadata and page slots via `illustration.detail`.
    pub async fn illustration_detail(illust_id: f64) -> String {
        match encode_illust_id_params(illust_id) {
            Ok(params) => dispatch_async("illustration.detail".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Loads artwork comments via `illustration.comments`.
    pub async fn illustration_comments(illust_id: f64) -> String {
        match encode_illust_id_params(illust_id) {
            Ok(params) => dispatch_async("illustration.comments".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Adds a bookmark for `illust_id` via `bookmark.add`.
    pub async fn bookmark_add(illust_id: f64, restrict: String) -> String {
        match encode_bookmark_add_params(illust_id, &restrict) {
            Ok(params) => dispatch_async("bookmark.add".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Removes a bookmark for `illust_id` via `bookmark.remove`.
    pub async fn bookmark_remove(illust_id: f64) -> String {
        match encode_illust_id_params(illust_id) {
            Ok(params) => dispatch_async("bookmark.remove".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Toggles local Keep state for an artwork via `keep.toggle`.
    pub async fn keep_toggle(account_id: f64, source_id: String, artwork_id: f64) -> String {
        match encode_keep_toggle_params(account_id, &source_id, artwork_id) {
            Ok(params) => dispatch_async("keep.toggle".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Follows a creator via `user.follow`.
    pub async fn user_follow(user_id: f64, restrict: String) -> String {
        match encode_user_follow_params(user_id, &restrict) {
            Ok(params) => dispatch_async("user.follow".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Unfollows a creator via `user.unfollow`.
    pub async fn user_unfollow(user_id: f64) -> String {
        match encode_user_unfollow_params(user_id) {
            Ok(params) => dispatch_async("user.unfollow".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }
}

/// Typed `nshm` facade for Booru download queue inspection and retry RPCs.
#[module]
pub struct PtiloDownloadFacade;

#[module]
impl PtiloDownloadFacade {
    /// Lists download queue items via `booru_download.list`.
    pub async fn booru_download_list() -> String {
        dispatch_async("booru_download.list".to_owned(), "{}".to_owned()).await
    }

    /// Resumes/retries a failed or paused download task via `booru_download.resume`.
    pub async fn booru_download_resume(canonical_key: String) -> String {
        match encode_booru_download_resume_params(&canonical_key) {
            Ok(params) => dispatch_async("booru_download.resume".to_owned(), params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }
}

/// Typed `nshm` facade for system capability discovery and dictionary presets.
#[module]
pub struct PtiloSystemFacade;

#[module]
impl PtiloSystemFacade {
    /// Queries supported backend methods and engine identity via `system.capabilities`.
    pub async fn system_capabilities() -> String {
        dispatch_async("system.capabilities".to_owned(), "{}".to_owned()).await
    }

    /// Lists tag dictionary presets via `dictionary.presets`.
    pub async fn dictionary_presets() -> String {
        dispatch_async("dictionary.presets".to_owned(), "{}".to_owned()).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::dispatch_blocking;

    #[test]
    fn encodes_and_validates_facade_params_strictly() {
        assert_eq!(
            encode_parse_smart_route_params("12345678"),
            "{\"input\":\"12345678\"}"
        );
        assert_eq!(
            encode_media_fetch_image_params(" file:///tmp/sample.jpg ").unwrap(),
            "{\"url\":\"file:///tmp/sample.jpg\"}"
        );
        assert!(encode_media_fetch_image_params("   ").is_err());

        assert_eq!(encode_illust_id_params(42.0).unwrap(), "{\"illustId\":42}");
        assert!(encode_illust_id_params(0.0).is_err());
        assert!(encode_illust_id_params(-1.0).is_err());
        assert!(encode_illust_id_params(42.5).is_err());
        assert!(encode_illust_id_params(f64::NAN).is_err());

        assert_eq!(
            encode_bookmark_add_params(99.0, "").unwrap(),
            "{\"illustId\":99,\"restrict\":\"public\"}"
        );
        assert_eq!(
            encode_bookmark_add_params(99.0, "private").unwrap(),
            "{\"illustId\":99,\"restrict\":\"private\"}"
        );

        assert_eq!(
            encode_keep_toggle_params(0.0, "pixiv", 12345.0).unwrap(),
            "{\"artworkId\":12345,\"accountId\":0,\"sourceId\":\"pixiv\"}"
        );
        assert!(encode_keep_toggle_params(-1.0, "pixiv", 12345.0).is_err());
        assert!(encode_keep_toggle_params(0.0, "  ", 12345.0).is_err());
        assert!(encode_keep_toggle_params(0.0, "pixiv", 0.0).is_err());

        assert_eq!(
            encode_user_follow_params(777.0, "").unwrap(),
            "{\"userId\":777,\"restrict\":\"public\"}"
        );
        assert_eq!(
            encode_user_unfollow_params(777.0).unwrap(),
            "{\"userId\":777}"
        );
        assert!(encode_user_unfollow_params(0.0).is_err());

        assert_eq!(
            encode_booru_download_resume_params("danbooru:100").unwrap(),
            "{\"canonicalKey\":\"danbooru:100\"}"
        );
        assert!(encode_booru_download_resume_params("").is_err());
    }

    #[test]
    fn dispatches_live_search_capabilities_and_dictionary_presets() {
        let route_raw = dispatch_blocking(
            "search.parse_smart_route",
            &encode_parse_smart_route_params("12345678"),
        );
        assert!(
            route_raw.contains("\"matched\":true") && route_raw.contains("\"12345678\""),
            "unexpected parse_smart_route reply: {route_raw}"
        );

        let caps_raw = dispatch_blocking("system.capabilities", "{}");
        assert!(
            caps_raw.contains("venire-single-rust") && caps_raw.contains("system.ping"),
            "unexpected system.capabilities reply: {caps_raw}"
        );

        let presets_raw = dispatch_blocking("dictionary.presets", "{}");
        assert!(
            presets_raw.contains("\"ok\":true") && presets_raw.contains("\"items\""),
            "unexpected dictionary.presets reply: {presets_raw}"
        );
    }
}
