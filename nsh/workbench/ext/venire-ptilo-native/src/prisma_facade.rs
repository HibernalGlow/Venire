//! Typed NSH Native Module (`nshm`) Facade for Prisma external-site business logic (`NSH-47` / ADR-0032).
//!
//! Exposes pure-Rust domain logic from `core/venire_source_core::prisma` (site catalog,
//! query dialect translation, structured post filtering, cloud link extraction, Pawchive
//! post mapping & atomic creators disk cache, and AC #3 credential security auditing)
//! alongside validated `ptilo-engine` external-site RPC wrappers.

use std::path::Path;

use nsh_core::prelude::*;
use serde_json::{Value, json};
use venire_source_core::prisma::{
    CloudLinkExtractInput, PawchiveCreatorRecord, PawchiveCreatorSortOrder, PrismaPostFilter,
    PrismaPostItem, PrismaQueryInput, audit_credentials_security, canonical_artwork_id,
    clean_commentary, default_site_catalog, extract_cloud_links, filter_and_sort_posts,
    map_pawchive_post_json, normalize_source_key, read_creators_cache, sort_pawchive_creators,
    translate_prisma_query, write_creators_cache,
};

use crate::facades::dispatch_facade_async;

fn ok_json(data: Value) -> String {
    json!({ "ok": true, "data": data }).to_string()
}

fn err_json(code: &str, message: impl AsRef<str>) -> String {
    json!({
        "ok": false,
        "error": {
            "code": code,
            "message": message.as_ref(),
        }
    })
    .to_string()
}

fn default_engine_for_source(canonical_source: &str) -> &'static str {
    match canonical_source {
        "danbooru" | "aibooru" => "danbooru",
        "yandere" | "konachan" | "konachan_com" => "moebooru",
        "gelbooru" | "safebooru" | "rule34" | "realbooru" | "tbib" => "gelbooru",
        "e621" | "e926" => "e621",
        "pawchive" => "pawchive",
        "kemono" | "coomer" => "creator_archive",
        "wallhaven" => "wallhaven",
        "anime_pictures" => "anime_pictures",
        "zerochan" => "zerochan",
        "sankaku" => "sankaku",
        "philomena" | "derpibooru" | "furbooru" => "philomena",
        "szurubooru" => "szurubooru",
        "hydrus" => "hydrus",
        "shimmie2" => "shimmie2",
        "eshuushuu" => "eshuushuu",
        "nozomi" => "nozomi",
        "hybooru" => "hybooru",
        "rule34us" => "rule34us",
        "paheal" => "paheal",
        "arena" => "arena",
        "fapello" => "fapello",
        _ => "danbooru",
    }
}

pub(crate) fn normalize_booru_search_params(params_json: &str) -> Result<String, String> {
    let mut val: Value = serde_json::from_str(params_json)
        .map_err(|e| format!("invalid booru_search params_json: {e}"))?;
    let obj = val
        .as_object_mut()
        .ok_or_else(|| "booru_search params must be a JSON object".to_string())?;

    let raw_source = obj
        .get("sourceId")
        .or_else(|| obj.get("source"))
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim();
    if raw_source.is_empty() {
        return Err("sourceId must not be empty".to_string());
    }
    let canonical = normalize_source_key(raw_source);
    obj.insert("sourceId".to_string(), Value::String(canonical.clone()));
    if obj
        .get("engine")
        .and_then(Value::as_str)
        .is_none_or(|s| s.trim().is_empty())
    {
        obj.insert(
            "engine".to_string(),
            Value::String(default_engine_for_source(&canonical).to_string()),
        );
    }
    if !obj.contains_key("tags") {
        let query = obj
            .get("query")
            .and_then(Value::as_str)
            .unwrap_or("")
            .trim()
            .to_string();
        obj.insert("tags".to_string(), Value::String(query));
    }
    if !obj.contains_key("page") {
        obj.insert("page".to_string(), json!(1));
    }
    if !obj.contains_key("limit") {
        obj.insert("limit".to_string(), json!(24));
    }
    serde_json::to_string(&val).map_err(|e| format!("encode booru_search params failed: {e}"))
}

pub(crate) fn normalize_booru_popular_params(params_json: &str) -> Result<String, String> {
    let mut val: Value = serde_json::from_str(params_json)
        .map_err(|e| format!("invalid booru_popular params_json: {e}"))?;
    let obj = val
        .as_object_mut()
        .ok_or_else(|| "booru_popular params must be a JSON object".to_string())?;

    let raw_source = obj
        .get("sourceId")
        .or_else(|| obj.get("source"))
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim();
    if raw_source.is_empty() {
        return Err("sourceId must not be empty".to_string());
    }
    let canonical = normalize_source_key(raw_source);
    obj.insert("sourceId".to_string(), Value::String(canonical.clone()));
    if obj
        .get("engine")
        .and_then(Value::as_str)
        .is_none_or(|s| s.trim().is_empty())
    {
        obj.insert(
            "engine".to_string(),
            Value::String(default_engine_for_source(&canonical).to_string()),
        );
    }
    if obj
        .get("range")
        .and_then(Value::as_str)
        .is_none_or(|s| s.trim().is_empty())
    {
        obj.insert("range".to_string(), Value::String("day".to_string()));
    }
    if !obj.contains_key("page") {
        obj.insert("page".to_string(), json!(1));
    }
    if !obj.contains_key("limit") {
        obj.insert("limit".to_string(), json!(24));
    }
    serde_json::to_string(&val).map_err(|e| format!("encode booru_popular params failed: {e}"))
}

pub(crate) fn normalize_booru_fanout_params(params_json: &str) -> Result<String, String> {
    let mut val: Value = serde_json::from_str(params_json)
        .map_err(|e| format!("invalid booru_fanout_search params_json: {e}"))?;
    let obj = val
        .as_object_mut()
        .ok_or_else(|| "booru_fanout_search params must be a JSON object".to_string())?;

    let raw_sources = obj
        .get("sources")
        .or_else(|| obj.get("siteIds"))
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let canonical_sources: Vec<Value> = raw_sources
        .iter()
        .filter_map(Value::as_str)
        .map(normalize_source_key)
        .filter(|s| !s.is_empty())
        .map(Value::String)
        .collect();
    if canonical_sources.is_empty() {
        return Err("sources (or siteIds) must contain at least one source".to_string());
    }
    obj.insert("sources".to_string(), Value::Array(canonical_sources));
    if !obj.contains_key("tags") {
        let q = obj
            .get("query")
            .and_then(Value::as_str)
            .unwrap_or("")
            .trim()
            .to_string();
        obj.insert("tags".to_string(), Value::String(q));
    }
    if !obj.contains_key("page") {
        obj.insert("page".to_string(), json!(1));
    }
    if !obj.contains_key("limit") {
        obj.insert("limit".to_string(), json!(24));
    }
    serde_json::to_string(&val)
        .map_err(|e| format!("encode booru_fanout_search params failed: {e}"))
}

/// Typed `nshm` facade exposing Prisma external-site domain logic (`venire_source_core::prisma`)
/// and validated `ptilo-engine` external-site RPCs (`NSH-47`).
#[module]
pub struct PtiloPrismaFacade;

#[module]
impl PtiloPrismaFacade {
    /// Normalizes a Booru/Prisma source key (e.g. `Yande.re` -> `yandere`, `booru.danbooru` -> `danbooru`).
    pub fn normalize_source_key(raw: String) -> String {
        ok_json(json!({ "sourceKey": normalize_source_key(&raw) }))
    }

    /// Formats the canonical artwork ID (`booru:<canonical_source>:<native_id>`).
    pub fn canonical_artwork_id(source: String, native_id: String) -> String {
        if source.trim().is_empty() || native_id.trim().is_empty() {
            return err_json("INVALID_ARGUMENT", "source and native_id must not be empty");
        }
        ok_json(json!({
            "sourceKey": normalize_source_key(&source),
            "canonicalId": canonical_artwork_id(&source, &native_id),
        }))
    }

    /// Returns the canonical 13-site Prisma catalog and its Rust-migration status.
    pub fn site_catalog() -> String {
        ok_json(json!({ "sites": default_site_catalog() }))
    }

    /// Translates unified search filters into site-native wire query and request preview.
    pub fn translate_query(params_json: String) -> String {
        let input: PrismaQueryInput = match serde_json::from_str(&params_json) {
            Ok(v) => v,
            Err(e) => return err_json("INVALID_ARGUMENT", format!("invalid query json: {e}")),
        };
        if input.source_id.trim().is_empty() {
            return err_json("INVALID_ARGUMENT", "sourceId must not be empty");
        }
        let translated = translate_prisma_query(&input);
        ok_json(serde_json::to_value(translated).unwrap_or(Value::Null))
    }

    /// Filters, deduplicates, canonicalizes, and sorts external site posts purely in Rust.
    pub fn filter_posts(posts_json: String, filter_json: String) -> String {
        let posts: Vec<PrismaPostItem> = match serde_json::from_str(&posts_json) {
            Ok(v) => v,
            Err(e) => return err_json("INVALID_ARGUMENT", format!("invalid posts_json: {e}")),
        };
        let filter: PrismaPostFilter = if filter_json.trim().is_empty() {
            PrismaPostFilter::default()
        } else {
            match serde_json::from_str(&filter_json) {
                Ok(v) => v,
                Err(e) => return err_json("INVALID_ARGUMENT", format!("invalid filter_json: {e}")),
            }
        };
        let filtered = filter_and_sort_posts(posts, &filter);
        ok_json(json!({
            "count": filtered.len(),
            "items": filtered,
        }))
    }

    /// Extracts cloud media links (including `bunkr.` and `<a href>` anchor titles) and password.
    pub fn extract_cloud_links(params_json: String) -> String {
        let input: CloudLinkExtractInput = match serde_json::from_str(&params_json) {
            Ok(v) => v,
            Err(e) => return err_json("INVALID_ARGUMENT", format!("invalid extract input: {e}")),
        };
        let result = extract_cloud_links(&input);
        ok_json(serde_json::to_value(result).unwrap_or(Value::Null))
    }

    /// Cleans HTML commentary into plain text preserving link labels and URLs.
    pub fn clean_commentary(raw_html: String) -> String {
        ok_json(json!({ "text": clean_commentary(Some(&raw_html)) }))
    }

    /// Maps raw Pawchive post JSON with cached creator-name lookup, media classification, and cloud links.
    pub fn map_pawchive_post(
        post_json: String,
        creators_json: String,
        base_url: String,
    ) -> String {
        let raw_post: Value = match serde_json::from_str(&post_json) {
            Ok(v) => v,
            Err(e) => return err_json("INVALID_ARGUMENT", format!("invalid post_json: {e}")),
        };
        let creators: Vec<PawchiveCreatorRecord> = if creators_json.trim().is_empty() {
            Vec::new()
        } else {
            match serde_json::from_str(&creators_json) {
                Ok(v) => v,
                Err(e) => {
                    return err_json("INVALID_ARGUMENT", format!("invalid creators_json: {e}"));
                }
            }
        };
        match map_pawchive_post_json(&raw_post, &creators, &base_url) {
            Ok(mapped) => ok_json(serde_json::to_value(mapped).unwrap_or(Value::Null)),
            Err(e) => err_json("MAPPING_ERROR", e),
        }
    }

    /// Sorts Pawchive creators by one of the 6 canonical `PawchiveCreatorSortOrder` modes.
    pub fn sort_pawchive_creators(creators_json: String, sort_order: String) -> String {
        let creators: Vec<PawchiveCreatorRecord> = match serde_json::from_str(&creators_json) {
            Ok(v) => v,
            Err(e) => return err_json("INVALID_ARGUMENT", format!("invalid creators_json: {e}")),
        };
        let order = PawchiveCreatorSortOrder::parse(&sort_order);
        let sorted = sort_pawchive_creators(creators, order);
        ok_json(json!({
            "count": sorted.len(),
            "creators": sorted,
        }))
    }

    /// Atomically writes Pawchive creators snapshot JSON to `cache_path` (temp file + rename).
    pub fn creators_cache_write(cache_path: String, creators_json: String) -> String {
        let clean_path = cache_path.trim();
        if clean_path.is_empty() {
            return err_json("INVALID_ARGUMENT", "cache_path must not be empty");
        }
        let creators: Vec<PawchiveCreatorRecord> = match serde_json::from_str(&creators_json) {
            Ok(v) => v,
            Err(e) => return err_json("INVALID_ARGUMENT", format!("invalid creators_json: {e}")),
        };
        match write_creators_cache(Path::new(clean_path), &creators) {
            Ok(res) => ok_json(serde_json::to_value(res).unwrap_or(Value::Null)),
            Err(e) => err_json("IO_ERROR", e),
        }
    }

    /// Reads Pawchive creators snapshot JSON from `cache_path` and checks TTL freshness.
    pub fn creators_cache_read(cache_path: String, max_age_secs: f64) -> String {
        let clean_path = cache_path.trim();
        if clean_path.is_empty() {
            return err_json("INVALID_ARGUMENT", "cache_path must not be empty");
        }
        let max_age = if max_age_secs.is_finite() && max_age_secs > 0.0 {
            Some(max_age_secs.trunc() as u64)
        } else {
            None
        };
        match read_creators_cache(Path::new(clean_path), max_age) {
            Ok(res) => ok_json(serde_json::to_value(res).unwrap_or(Value::Null)),
            Err(e) => err_json("IO_ERROR", e),
        }
    }

    /// Audits a credentials/settings payload against `NSH-47` AC #3 (zero password persistence/logging).
    pub fn audit_credentials(payload_json: String, context: String) -> String {
        let payload: Value = match serde_json::from_str(&payload_json) {
            Ok(v) => v,
            Err(e) => return err_json("INVALID_ARGUMENT", format!("invalid payload_json: {e}")),
        };
        let audit = audit_credentials_security(&payload, &context);
        ok_json(serde_json::to_value(audit).unwrap_or(Value::Null))
    }

    /// Queries live `ptilo-engine` external source capabilities (`source.capabilities`).
    pub async fn source_capabilities() -> String {
        dispatch_facade_async("source.capabilities", "{}".to_owned()).await
    }

    /// Dispatches a validated, canonicalized `booru.search` RPC to `ptilo-engine`.
    pub async fn booru_search(params_json: String) -> String {
        match normalize_booru_search_params(&params_json) {
            Ok(normalized) => dispatch_facade_async("booru.search", normalized).await,
            Err(e) => err_json("INVALID_ARGUMENT", e),
        }
    }

    /// Dispatches a validated `booru.popular` RPC to `ptilo-engine` (enforcing `range: "day"` default).
    pub async fn booru_popular(params_json: String) -> String {
        match normalize_booru_popular_params(&params_json) {
            Ok(normalized) => dispatch_facade_async("booru.popular", normalized).await,
            Err(e) => err_json("INVALID_ARGUMENT", e),
        }
    }

    /// Dispatches a validated `booru.fanout_search` RPC to `ptilo-engine` (aligning `siteIds` -> `sources`).
    pub async fn booru_fanout_search(params_json: String) -> String {
        match normalize_booru_fanout_params(&params_json) {
            Ok(normalized) => dispatch_facade_async("booru.fanout_search", normalized).await,
            Err(e) => err_json("INVALID_ARGUMENT", e),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_booru_rpc_params_and_fixes_range_and_sources_drift() {
        let search = normalize_booru_search_params(r#"{"sourceId":"Yande.re","query":"sky"}"#)
            .expect("search params");
        let search_v: Value = serde_json::from_str(&search).unwrap();
        assert_eq!(search_v["sourceId"], "yandere");
        assert_eq!(search_v["engine"], "moebooru");
        assert_eq!(search_v["tags"], "sky");

        let popular =
            normalize_booru_popular_params(r#"{"sourceId":"Konachan.net"}"#).expect("popular");
        let pop_v: Value = serde_json::from_str(&popular).unwrap();
        assert_eq!(pop_v["sourceId"], "konachan");
        assert_eq!(pop_v["range"], "day");

        let fanout = normalize_booru_fanout_params(
            r#"{"siteIds":["Yande.re","booru.danbooru"],"query":"owl"}"#,
        )
        .expect("fanout");
        let fan_v: Value = serde_json::from_str(&fanout).unwrap();
        assert_eq!(fan_v["sources"], json!(["yandere", "danbooru"]));
        assert_eq!(fan_v["tags"], "owl");
    }

    #[test]
    fn facade_pure_rust_methods_return_canonical_envelopes() {
        let norm: Value =
            serde_json::from_str(&PtiloPrismaFacade::normalize_source_key("Yande.re".into()))
                .unwrap();
        assert_eq!(norm["ok"], true);
        assert_eq!(norm["data"]["sourceKey"], "yandere");

        let cat: Value = serde_json::from_str(&PtiloPrismaFacade::site_catalog()).unwrap();
        assert_eq!(cat["ok"], true);
        assert_eq!(cat["data"]["sites"].as_array().unwrap().len(), 13);

        let audit: Value = serde_json::from_str(&PtiloPrismaFacade::audit_credentials(
            r#"{"password":"secret","cookie":"sid=1"}"#.into(),
            "settings".into(),
        ))
        .unwrap();
        assert_eq!(audit["ok"], true);
        assert_eq!(audit["data"]["compliant"], false);
        assert_eq!(
            audit["data"]["redactedPreview"]["password"],
            "[REDACTED_PASSWORD]"
        );
    }
}
