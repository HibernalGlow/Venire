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

pub(crate) fn encode_delivery_mode_params(mode: &str) -> Result<String, String> {
    let clean = validate_non_empty_str("mode", mode)?;
    match clean {
        "direct_visible" | "private_with_one_way_publish" => {
            Ok(format!("{{\"mode\":{}}}", json_escape(clean)))
        }
        _ => Err(format!(
            "mode must be direct_visible or private_with_one_way_publish, got: {clean}"
        )),
    }
}

pub(crate) fn encode_android_unified_params(unified: bool) -> String {
    format!("{{\"unified\":{unified}}}")
}

pub(crate) fn encode_root_id_params(root_id: &str) -> Result<String, String> {
    let clean = validate_non_empty_str("rootId", root_id)?;
    Ok(format!("{{\"rootId\":{}}}", json_escape(clean)))
}

pub(crate) fn encode_root_register_params(
    root_id: &str,
    location: &str,
    kind: &str,
    permission_ok: bool,
    set_active: bool,
) -> Result<String, String> {
    let id = validate_non_empty_str("rootId", root_id)?;
    let loc = validate_non_empty_str("location", location)?;
    let k = validate_non_empty_str("kind", kind)?;
    match k {
        "fsPath" | "androidMediaStore" | "androidSafTree" => Ok(format!(
            "{{\"rootId\":{},\"location\":{},\"kind\":{},\"permissionOk\":{permission_ok},\"setActive\":{set_active}}}",
            json_escape(id),
            json_escape(loc),
            json_escape(k)
        )),
        _ => Err(format!(
            "kind must be fsPath, androidMediaStore, or androidSafTree, got: {k}"
        )),
    }
}

pub(crate) fn encode_root_health_params(
    root_id: &str,
    permission_ok: bool,
) -> Result<String, String> {
    let id = validate_non_empty_str("rootId", root_id)?;
    Ok(format!(
        "{{\"rootId\":{},\"permissionOk\":{permission_ok}}}",
        json_escape(id)
    ))
}

pub(crate) fn encode_nomedia_set_params(
    path: &str,
    hidden: bool,
    force: bool,
) -> Result<String, String> {
    let clean = validate_non_empty_str("path", path)?;
    Ok(format!(
        "{{\"path\":{},\"hidden\":{hidden},\"force\":{force}}}",
        json_escape(clean)
    ))
}

pub(crate) fn encode_migration_params(
    target_root_id: &str,
    delete_source_after_verify: bool,
    resume_from_checkpoint: bool,
) -> Result<String, String> {
    let id = validate_non_empty_str("targetRootId", target_root_id)?;
    Ok(format!(
        "{{\"targetRootId\":{},\"deleteSourceAfterVerify\":{delete_source_after_verify},\"resumeFromCheckpoint\":{resume_from_checkpoint}}}",
        json_escape(id)
    ))
}

pub(crate) fn normalize_json_object_params(params_json: &str) -> Result<String, String> {
    let trimmed = params_json.trim();
    if trimmed.is_empty() {
        return Ok("{}".to_owned());
    }
    if !trimmed.starts_with('{') || !trimmed.ends_with('}') {
        return Err("params_json must be a JSON object".to_owned());
    }
    Ok(trimmed.to_owned())
}

pub(crate) fn encode_sync_import_zip_params(source_path: &str) -> Result<String, String> {
    let clean = validate_non_empty_str("sourcePath", source_path)?;
    Ok(format!("{{\"sourcePath\":{}}}", json_escape(clean)))
}

/// Returns `true` when `trimmed` is a JSON object containing a top-level `"ok"` key.
/// Scans raw UTF-8 bytes without external JSON dependencies; ASCII structural bytes
/// (`{`, `}`, `[`, `]`, `"`, `\`, `:`) cannot appear inside multi-byte UTF-8 sequences.
pub(crate) fn has_top_level_ok_key(trimmed: &str) -> bool {
    let bytes = trimmed.as_bytes();
    if bytes.first() != Some(&b'{') {
        return false;
    }
    let mut i = 0usize;
    let mut depth = 0usize;
    let mut in_string = false;
    let mut escape = false;
    let mut string_start = 0usize;

    while i < bytes.len() {
        let b = bytes[i];
        if in_string {
            if escape {
                escape = false;
            } else if b == b'\\' {
                escape = true;
            } else if b == b'"' {
                in_string = false;
                if depth == 1 && &bytes[string_start..i] == b"ok" {
                    let mut j = i + 1;
                    while j < bytes.len() && bytes[j].is_ascii_whitespace() {
                        j += 1;
                    }
                    if bytes.get(j) == Some(&b':') {
                        return true;
                    }
                }
            }
            i += 1;
            continue;
        }

        match b {
            b'"' => {
                in_string = true;
                string_start = i + 1;
            }
            b'{' | b'[' => depth += 1,
            b'}' | b']' => {
                depth = depth.saturating_sub(1);
            }
            _ => {}
        }
        i += 1;
    }
    false
}

/// Normalizes any `ptilo-engine` JSON reply into the canonical `nshm` facade envelope
/// (`{"ok":true,"data":...}` or `{"ok":false,"error":...}`).
///
/// Legacy local RPCs such as `system.capabilities` return bare JSON objects without
/// an `ok`/`data` wrapper; wrapping them here keeps all `Ptilo*Facade` contracts
/// consistent without modifying `vendor/ptilo` or raw `PtiloBackend::dispatch_json`.
pub(crate) fn normalize_rpc_envelope(raw: String) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return "{\"ok\":false,\"error\":{\"code\":\"EMPTY_RESPONSE\",\"message\":\"ptilo-engine returned empty response\"}}".to_owned();
    }
    if has_top_level_ok_key(trimmed) {
        return raw;
    }
    format!("{{\"ok\":true,\"data\":{trimmed}}}")
}

pub(crate) async fn dispatch_facade_async(method: &str, params_json: String) -> String {
    normalize_rpc_envelope(dispatch_async(method.to_owned(), params_json).await)
}

/// Typed `nshm` facade for smart search routing (retires `search.gen.ts`).
#[module]
pub struct PtiloSearchFacade;

#[module]
impl PtiloSearchFacade {
    /// Parses a Pixiv / Booru URL or numeric ID into a smart search route (`search.parse_smart_route`).
    pub async fn parse_smart_route(input: String) -> String {
        let params = encode_parse_smart_route_params(&input);
        dispatch_facade_async("search.parse_smart_route", params).await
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
            Ok(params) => dispatch_facade_async("media.fetch_image", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Loads full artwork metadata and page slots via `illustration.detail`.
    pub async fn illustration_detail(illust_id: f64) -> String {
        match encode_illust_id_params(illust_id) {
            Ok(params) => dispatch_facade_async("illustration.detail", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Loads artwork comments via `illustration.comments`.
    pub async fn illustration_comments(illust_id: f64) -> String {
        match encode_illust_id_params(illust_id) {
            Ok(params) => dispatch_facade_async("illustration.comments", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Adds a bookmark for `illust_id` via `bookmark.add`.
    pub async fn bookmark_add(illust_id: f64, restrict: String) -> String {
        match encode_bookmark_add_params(illust_id, &restrict) {
            Ok(params) => dispatch_facade_async("bookmark.add", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Removes a bookmark for `illust_id` via `bookmark.remove`.
    pub async fn bookmark_remove(illust_id: f64) -> String {
        match encode_illust_id_params(illust_id) {
            Ok(params) => dispatch_facade_async("bookmark.remove", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Toggles local Keep state for an artwork via `keep.toggle`.
    pub async fn keep_toggle(account_id: f64, source_id: String, artwork_id: f64) -> String {
        match encode_keep_toggle_params(account_id, &source_id, artwork_id) {
            Ok(params) => dispatch_facade_async("keep.toggle", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Follows a creator via `user.follow`.
    pub async fn user_follow(user_id: f64, restrict: String) -> String {
        match encode_user_follow_params(user_id, &restrict) {
            Ok(params) => dispatch_facade_async("user.follow", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Unfollows a creator via `user.unfollow`.
    pub async fn user_unfollow(user_id: f64) -> String {
        match encode_user_unfollow_params(user_id) {
            Ok(params) => dispatch_facade_async("user.unfollow", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }
}

/// Typed `nshm` facade for download queue, Freya download storage roots, `.nomedia`, and migration RPCs (`NSH-48`).
#[module]
pub struct PtiloDownloadFacade;

#[module]
impl PtiloDownloadFacade {
    pub async fn center_request(request_json: String) -> String {
        crate::download_center::request(request_json).await
    }

    /// Lists download queue items via `booru_download.list`.
    pub async fn booru_download_list() -> String {
        dispatch_facade_async("booru_download.list", "{}".to_owned()).await
    }

    /// Resumes/retries a failed or paused download task via `booru_download.resume`.
    pub async fn booru_download_resume(canonical_key: String) -> String {
        match encode_booru_download_resume_params(&canonical_key) {
            Ok(params) => dispatch_facade_async("booru_download.resume", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Pauses an active download task via `booru_download.pause`.
    pub async fn booru_download_pause(canonical_key: String) -> String {
        match encode_booru_download_resume_params(&canonical_key) {
            Ok(params) => dispatch_facade_async("booru_download.pause", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Cancels a download task via `booru_download.cancel`.
    pub async fn booru_download_cancel(canonical_key: String) -> String {
        match encode_booru_download_resume_params(&canonical_key) {
            Ok(params) => dispatch_facade_async("booru_download.cancel", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Clears completed download tasks via `booru_download.clear_completed`.
    pub async fn booru_download_clear_completed() -> String {
        dispatch_facade_async("booru_download.clear_completed", "{}".to_owned()).await
    }

    /// Returns the Rust-resolved default download directory via `download.default_dir`.
    pub async fn download_default_dir() -> String {
        dispatch_facade_async("download.default_dir", "{}".to_owned()).await
    }

    /// Returns the Freya download roots snapshot via `download.roots.get`.
    pub async fn download_roots_get() -> String {
        dispatch_facade_async("download.roots.get", "{}".to_owned()).await
    }

    /// Updates delivery mode (`direct_visible` | `private_with_one_way_publish`) via `download.roots.set_delivery_mode`.
    pub async fn download_roots_set_delivery_mode(mode: String) -> String {
        match encode_delivery_mode_params(&mode) {
            Ok(params) => dispatch_facade_async("download.roots.set_delivery_mode", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Updates Android MediaStore unified downloads flag via `download.roots.set_android_unified`.
    pub async fn download_roots_set_android_unified(unified: bool) -> String {
        let params = encode_android_unified_params(unified);
        dispatch_facade_async("download.roots.set_android_unified", params).await
    }

    /// Switches the active Freya download root via `download.roots.set_active`.
    pub async fn download_roots_set_active(root_id: String) -> String {
        match encode_root_id_params(&root_id) {
            Ok(params) => dispatch_facade_async("download.roots.set_active", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Registers a desktop or Android SAF download root via `download.roots.register`.
    pub async fn download_roots_register(
        root_id: String,
        location: String,
        kind: String,
        permission_ok: bool,
        set_active: bool,
    ) -> String {
        match encode_root_register_params(&root_id, &location, &kind, permission_ok, set_active) {
            Ok(params) => dispatch_facade_async("download.roots.register", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Updates SAF/root permission health via `download.roots.update_health`.
    pub async fn download_roots_update_health(root_id: String, permission_ok: bool) -> String {
        match encode_root_health_params(&root_id, permission_ok) {
            Ok(params) => dispatch_facade_async("download.roots.update_health", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Lists `.nomedia` visibility entries across Freya directories via `download.nomedia.list`.
    pub async fn download_nomedia_list() -> String {
        dispatch_facade_async("download.nomedia.list", "{}".to_owned()).await
    }

    /// Toggles `.nomedia` visibility for a non-locked directory via `download.nomedia.set`.
    pub async fn download_nomedia_set(path: String, hidden: bool, force: bool) -> String {
        match encode_nomedia_set_params(&path, hidden, force) {
            Ok(params) => dispatch_facade_async("download.nomedia.set", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Plans a download directory migration via `download.migration.plan`.
    pub async fn download_migration_plan(
        target_root_id: String,
        delete_source_after_verify: bool,
        resume_from_checkpoint: bool,
    ) -> String {
        match encode_migration_params(
            &target_root_id,
            delete_source_after_verify,
            resume_from_checkpoint,
        ) {
            Ok(params) => {
                let raw = dispatch_facade_async("download.migration.plan", params).await;
                // The migration worker owns the file manifest. The dialog needs totals only.
                let Ok(mut reply) = serde_json::from_str::<serde_json::Value>(&raw) else {
                    return invalid_argument_json("Invalid migration response");
                };
                if let Some(plan) = reply["data"]["plan"].as_object_mut() {
                    plan.remove("items");
                }
                reply.to_string()
            }
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Executes a planned download directory migration via `download.migration.execute`.
    pub async fn download_migration_execute(
        target_root_id: String,
        delete_source_after_verify: bool,
        resume_from_checkpoint: bool,
    ) -> String {
        match encode_migration_params(
            &target_root_id,
            delete_source_after_verify,
            resume_from_checkpoint,
        ) {
            Ok(params) => dispatch_facade_async("download.migration.execute", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }
}

/// Typed `nshm` facade for `venire_sync_core` / WebDAV & backup sync RPCs (`NSH-48`).
#[module]
pub struct PtiloSyncFacade;

#[module]
impl PtiloSyncFacade {
    /// Queries current sync provider, schedule, and last sync status via `sync.status`.
    pub async fn sync_status() -> String {
        dispatch_facade_async("sync.status", "{}".to_owned()).await
    }

    /// Tests connectivity to the configured sync backend via `sync.test`.
    pub async fn sync_test(params_json: String) -> String {
        match normalize_json_object_params(&params_json) {
            Ok(params) => dispatch_facade_async("sync.test", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Triggers an immediate sync cycle via `sync.now`.
    pub async fn sync_now(params_json: String) -> String {
        match normalize_json_object_params(&params_json) {
            Ok(params) => dispatch_facade_async("sync.now", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Persists sync configuration into the unified Rust backend via `sync.config.save`.
    pub async fn sync_config_save(params_json: String) -> String {
        match normalize_json_object_params(&params_json) {
            Ok(params) => dispatch_facade_async("sync.config.save", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Exports a backup archive via `sync.export_zip`.
    pub async fn sync_export_zip(params_json: String) -> String {
        match normalize_json_object_params(&params_json) {
            Ok(params) => dispatch_facade_async("sync.export_zip", params).await,
            Err(err) => invalid_argument_json(&err),
        }
    }

    /// Imports a backup archive via `sync.import_zip`.
    pub async fn sync_import_zip(source_path: String) -> String {
        match encode_sync_import_zip_params(&source_path) {
            Ok(params) => dispatch_facade_async("sync.import_zip", params).await,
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
        dispatch_facade_async("system.capabilities", "{}".to_owned()).await
    }

    /// Lists tag dictionary presets via `dictionary.presets`.
    pub async fn dictionary_presets() -> String {
        dispatch_facade_async("dictionary.presets", "{}".to_owned()).await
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
    fn normalizes_bare_and_enveloped_rpc_payloads_accurately() {
        assert!(!has_top_level_ok_key(
            "{\"protocolVersion\":\"1.1\",\"backendEngine\":\"venire-single-rust\",\"supportedMethods\":[\"system.ping\"]}"
        ));
        assert!(has_top_level_ok_key("{\"ok\":true,\"data\":{}}"));
        assert!(has_top_level_ok_key("{\"a\":1, \"ok\" : false}"));
        assert!(!has_top_level_ok_key("{\"nested\":{\"ok\":true},\"status\":\"ok\"}"));
        assert!(!has_top_level_ok_key("{\"escaped\":\"\\\"ok\\\":true\"}"));
        assert!(!has_top_level_ok_key("[{\"ok\":true}]"));

        let bare_caps = "{\"protocolVersion\":\"1.1\",\"backendEngine\":\"venire-single-rust\",\"supportedMethods\":[\"system.ping\"]}".to_owned();
        let wrapped = normalize_rpc_envelope(bare_caps.clone());
        assert_eq!(wrapped, format!("{{\"ok\":true,\"data\":{bare_caps}}}"));

        let already_ok = "{\"ok\":true,\"data\":{\"count\":1,\"items\":[]}}".to_owned();
        assert_eq!(normalize_rpc_envelope(already_ok.clone()), already_ok);

        let already_err = "{\"ok\":false,\"error\":{\"code\":\"INVALID_ARGUMENT\",\"message\":\"bad\"}}".to_owned();
        assert_eq!(normalize_rpc_envelope(already_err.clone()), already_err);

        let bare_array = "[1,2,3]".to_owned();
        assert_eq!(normalize_rpc_envelope(bare_array), "{\"ok\":true,\"data\":[1,2,3]}");

        // R74: cover upstream bare media.fetch_image / media.fetch_external_image objects
        let bare_media = "{\"url\":\"file:///tmp/sample.jpg\",\"path\":\"/tmp/sample.jpg\",\"sizeBytes\":123,\"cached\":true}".to_owned();
        assert_eq!(
            normalize_rpc_envelope(bare_media.clone()),
            format!("{{\"ok\":true,\"data\":{bare_media}}}")
        );

        // R74: cover OK_ONLY payloads (e.g. mute.tag.add / mute.tag.remove) and JSON primitives
        let ok_only = "{\"ok\":true}".to_owned();
        assert_eq!(normalize_rpc_envelope(ok_only.clone()), ok_only);
        assert_eq!(normalize_rpc_envelope("null".to_owned()), "{\"ok\":true,\"data\":null}");
        assert_eq!(normalize_rpc_envelope("true".to_owned()), "{\"ok\":true,\"data\":true}");
        assert_eq!(normalize_rpc_envelope("123".to_owned()), "{\"ok\":true,\"data\":123}");

        // R74: whitespace around colon and nested array before top-level ok key
        assert!(has_top_level_ok_key("{\"items\":[{\"x\":1}],\"ok\"\n:\ttrue}"));

        let empty = normalize_rpc_envelope("   ".to_owned());
        assert!(empty.contains("\"ok\":false") && empty.contains("EMPTY_RESPONSE"));
    }

    #[test]
    fn dispatches_live_search_capabilities_and_dictionary_presets() {
        let route_raw = normalize_rpc_envelope(dispatch_blocking(
            "search.parse_smart_route",
            &encode_parse_smart_route_params("12345678"),
        ));
        assert!(
            route_raw.contains("\"ok\":true")
                && route_raw.contains("\"matched\":true")
                && route_raw.contains("\"12345678\""),
            "unexpected parse_smart_route reply: {route_raw}"
        );

        let caps_raw = normalize_rpc_envelope(dispatch_blocking("system.capabilities", "{}"));
        assert!(
            caps_raw.starts_with("{\"ok\":true,\"data\":{")
                && caps_raw.contains("venire-single-rust")
                && caps_raw.contains("\"system.ping\"")
                && caps_raw.contains("\"system.capabilities\"")
                && caps_raw.contains("\"booru_download.list\""),
            "unexpected system.capabilities reply: {caps_raw}"
        );

        let presets_raw = normalize_rpc_envelope(dispatch_blocking("dictionary.presets", "{}"));
        assert!(
            presets_raw.contains("\"ok\":true") && presets_raw.contains("\"items\""),
            "unexpected dictionary.presets reply: {presets_raw}"
        );
    }

    #[test]
    fn normalizes_live_bare_and_enveloped_dispatch_endpoints() {
        // Bare object upstream: system.ping
        let ping_raw = dispatch_blocking("system.ping", "{}");
        assert!(!has_top_level_ok_key(ping_raw.trim()));
        let ping_env = normalize_rpc_envelope(ping_raw);
        assert!(
            ping_env.starts_with("{\"ok\":true,\"data\":{")
                && ping_env.contains("venire-single-rust"),
            "unexpected normalized system.ping: {ping_env}"
        );

        // Bare array upstream: gesture.templates
        let templates_raw = dispatch_blocking("gesture.templates", "{}");
        assert!(templates_raw.trim_start().starts_with('['));
        let templates_env = normalize_rpc_envelope(templates_raw);
        assert!(
            templates_env.starts_with("{\"ok\":true,\"data\":["),
            "unexpected normalized gesture.templates: {templates_env}"
        );

        // Already enveloped upstream: booru_download.list
        let dl_raw = dispatch_blocking("booru_download.list", "{}");
        assert!(has_top_level_ok_key(dl_raw.trim()));
        assert_eq!(normalize_rpc_envelope(dl_raw.clone()), dl_raw);
    }

    #[test]
    fn encodes_and_validates_nsh48_download_storage_and_sync_params() {
        assert_eq!(
            encode_delivery_mode_params("direct_visible").unwrap(),
            "{\"mode\":\"direct_visible\"}"
        );
        assert_eq!(
            encode_delivery_mode_params("private_with_one_way_publish").unwrap(),
            "{\"mode\":\"private_with_one_way_publish\"}"
        );
        assert!(encode_delivery_mode_params("two_way_sync").is_err());
        assert!(encode_delivery_mode_params("   ").is_err());

        assert_eq!(encode_android_unified_params(true), "{\"unified\":true}");
        assert_eq!(encode_android_unified_params(false), "{\"unified\":false}");

        assert_eq!(
            encode_root_id_params("root-main").unwrap(),
            "{\"rootId\":\"root-main\"}"
        );
        assert!(encode_root_id_params("  ").is_err());

        assert_eq!(
            encode_root_register_params(
                "root-custom",
                "/Users/demo/Downloads/Freya",
                "fsPath",
                true,
                true,
            )
            .unwrap(),
            "{\"rootId\":\"root-custom\",\"location\":\"/Users/demo/Downloads/Freya\",\"kind\":\"fsPath\",\"permissionOk\":true,\"setActive\":true}"
        );
        assert!(encode_root_register_params("", "/tmp", "fsPath", true, false).is_err());
        assert!(encode_root_register_params("r1", "", "fsPath", true, false).is_err());
        assert!(encode_root_register_params("r1", "/tmp", "invalidKind", true, false).is_err());

        assert_eq!(
            encode_root_health_params("root-saf", false).unwrap(),
            "{\"rootId\":\"root-saf\",\"permissionOk\":false}"
        );
        assert!(encode_root_health_params("", true).is_err());

        assert_eq!(
            encode_nomedia_set_params("/tmp/downloads", true, false).unwrap(),
            "{\"path\":\"/tmp/downloads\",\"hidden\":true,\"force\":false}"
        );
        assert!(encode_nomedia_set_params("  ", true, false).is_err());

        assert_eq!(
            encode_migration_params("root-2", false, true).unwrap(),
            "{\"targetRootId\":\"root-2\",\"deleteSourceAfterVerify\":false,\"resumeFromCheckpoint\":true}"
        );
        assert!(encode_migration_params("", false, true).is_err());

        assert_eq!(normalize_json_object_params("").unwrap(), "{}");
        assert_eq!(
            normalize_json_object_params(" {\"provider\":\"webdav\"} ").unwrap(),
            "{\"provider\":\"webdav\"}"
        );
        assert!(normalize_json_object_params("[1,2]").is_err());
        assert!(normalize_json_object_params("not-json").is_err());

        assert_eq!(
            encode_sync_import_zip_params("/tmp/backup.zip").unwrap(),
            "{\"sourcePath\":\"/tmp/backup.zip\"}"
        );
        assert!(encode_sync_import_zip_params("").is_err());
    }

    #[test]
    fn dispatches_live_nsh48_download_storage_and_sync_status() {
        let roots_raw = normalize_rpc_envelope(dispatch_blocking("download.roots.get", "{}"));
        assert!(
            roots_raw.contains("\"ok\":true") && roots_raw.contains("roots"),
            "unexpected download.roots.get reply: {roots_raw}"
        );

        let nomedia_raw = normalize_rpc_envelope(dispatch_blocking("download.nomedia.list", "{}"));
        assert!(
            nomedia_raw.contains("\"ok\":true"),
            "unexpected download.nomedia.list reply: {nomedia_raw}"
        );

        let sync_raw = normalize_rpc_envelope(dispatch_blocking("sync.status", "{}"));
        assert!(
            sync_raw.contains("\"ok\":true"),
            "unexpected sync.status reply: {sync_raw}"
        );
    }
}
