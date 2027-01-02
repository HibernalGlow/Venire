//! Persistent L1 (in-memory LRU) + L2 (isolated disk JSON) RPC cache for NSH.
//!
//! Physically isolated under `<freya_home>/projects/ptilo/cache/nsh_rpc_cache/`
//! so feed/discover/artist/detail caches survive app restarts without polluting
//! `ptilo_settings_kv` (which is exported for cloud sync).

use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::Value;

const MAX_L1_ENTRIES: usize = 256;
const MAX_DISK_ENTRIES: usize = 512;
const MAX_DISK_BYTES: u64 = 64 * 1024 * 1024; // 64 MiB
const PRUNE_EVERY_N_WRITES: u64 = 32;

const MIN_MS: u64 = 60_000;
const HOUR_MS: u64 = 60 * MIN_MS;
const DAY_MS: u64 = 24 * HOUR_MS;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct CachePolicy {
    pub scope: &'static str,
    pub ttl_ms: u64,
    pub stale_ttl_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub(crate) struct CacheRecord {
    pub version: u8,
    pub scope: String,
    pub key: String,
    #[serde(rename = "savedAtMs")]
    pub saved_at_ms: u64,
    #[serde(rename = "ttlMs")]
    pub ttl_ms: u64,
    #[serde(rename = "staleTtlMs")]
    pub stale_ttl_ms: u64,
    pub payload: String,
}

#[derive(Debug, Clone)]
struct L1Entry {
    record: CacheRecord,
    last_access_ms: u64,
}

#[derive(Debug, Clone)]
pub(crate) enum CacheLookup {
    Fresh(CacheRecord),
    Stale(CacheRecord),
    Miss,
}

#[derive(Default)]
struct CacheState {
    l1: HashMap<String, L1Entry>,
    inflight_swr: HashSet<String>,
    hits_l1: u64,
    hits_l2: u64,
    stale_hits: u64,
    misses: u64,
    writes: u64,
}

static CACHE_STATE: OnceLock<Mutex<CacheState>> = OnceLock::new();
static TMP_SEQ: AtomicU64 = AtomicU64::new(1);

fn state() -> &'static Mutex<CacheState> {
    CACHE_STATE.get_or_init(|| Mutex::new(CacheState::default()))
}

pub(crate) fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Resolves the physically isolated disk cache root directory.
pub(crate) fn resolve_cache_dir() -> PathBuf {
    if let Ok(explicit) = std::env::var("NSH_RPC_CACHE_DIR") {
        let trimmed = explicit.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed);
        }
    }
    if let Some(plan_home) = crate::active_freya_home() {
        let trimmed = plan_home.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed)
                .join("projects")
                .join("ptilo")
                .join("cache")
                .join("nsh_rpc_cache");
        }
    }
    if let Ok(freya_home) = std::env::var("FREYA_HOME") {
        let trimmed = freya_home.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed)
                .join("projects")
                .join("ptilo")
                .join("cache")
                .join("nsh_rpc_cache");
        }
    }
    if let Ok(home) = std::env::var("HOME") {
        let trimmed = home.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed)
                .join(".freya")
                .join("projects")
                .join("ptilo")
                .join("cache")
                .join("nsh_rpc_cache");
        }
    }
    std::env::temp_dir().join("venire_nsh_rpc_cache")
}

/// Returns the automatic caching policy for read-only `ptilo-engine` RPC methods.
pub(crate) fn policy_for_method(method: &str) -> Option<CachePolicy> {
    match method {
        // Primary feeds
        "feed.home" | "feed.new_illusts" | "feed.walkthrough" => Some(CachePolicy {
            scope: "feed",
            ttl_ms: 15 * MIN_MS,
            stale_ttl_ms: 7 * DAY_MS,
        }),
        "feed.following" | "novel.following" => Some(CachePolicy {
            scope: "following",
            ttl_ms: 10 * MIN_MS,
            stale_ttl_ms: 7 * DAY_MS,
        }),
        "ranking.feed" => Some(CachePolicy {
            scope: "ranking",
            ttl_ms: 30 * MIN_MS,
            stale_ttl_ms: 7 * DAY_MS,
        }),
        "bookmark.list" => Some(CachePolicy {
            scope: "bookmark",
            ttl_ms: 10 * MIN_MS,
            stale_ttl_ms: 7 * DAY_MS,
        }),
        "recommendation_history.feed" => Some(CachePolicy {
            scope: "recommend",
            ttl_ms: 10 * MIN_MS,
            stale_ttl_ms: 7 * DAY_MS,
        }),
        // Discover & Shaft
        "search.trending_tags" => Some(CachePolicy {
            scope: "discover.tags",
            ttl_ms: 60 * MIN_MS,
            stale_ttl_ms: 14 * DAY_MS,
        }),
        "spotlight.articles" => Some(CachePolicy {
            scope: "discover.spotlight",
            ttl_ms: 60 * MIN_MS,
            stale_ttl_ms: 14 * DAY_MS,
        }),
        "shaft_discover.artists"
        | "shaft_discover.trending_artists"
        | "shaft_discover.works"
        | "shaft_discover.series" => Some(CachePolicy {
            scope: "discover.shaft",
            ttl_ms: 60 * MIN_MS,
            stale_ttl_ms: 14 * DAY_MS,
        }),
        "shaft_discover.years" | "shaft_discover.tags" => Some(CachePolicy {
            scope: "discover.shaft_facets",
            ttl_ms: 6 * HOUR_MS,
            stale_ttl_ms: 30 * DAY_MS,
        }),
        // Detail, comments, related, series, artist
        "illustration.detail" | "illustration.related" | "illust.series" => Some(CachePolicy {
            scope: "detail",
            ttl_ms: 30 * MIN_MS,
            stale_ttl_ms: 14 * DAY_MS,
        }),
        "illustration.comments" => Some(CachePolicy {
            scope: "comments",
            ttl_ms: 10 * MIN_MS,
            stale_ttl_ms: 7 * DAY_MS,
        }),
        "user.workspace_bundle"
        | "user.illustrations"
        | "user.manga"
        | "user.bookmarks"
        | "user.novels"
        | "user.related" => Some(CachePolicy {
            scope: "artist",
            ttl_ms: 15 * MIN_MS,
            stale_ttl_ms: 7 * DAY_MS,
        }),
        // Search, Booru, tags, dictionaries
        "search.illustrations" | "booru.search" | "booru.popular" | "booru.post_detail" => {
            Some(CachePolicy {
                scope: "search",
                ttl_ms: 15 * MIN_MS,
                stale_ttl_ms: 7 * DAY_MS,
            })
        }
        "tags.favorites.list" => Some(CachePolicy {
            scope: "tags.favorites",
            ttl_ms: 30 * MIN_MS,
            stale_ttl_ms: 14 * DAY_MS,
        }),
        "mute.list" => Some(CachePolicy {
            scope: "mute",
            ttl_ms: 30 * MIN_MS,
            stale_ttl_ms: 14 * DAY_MS,
        }),
        "tags.lookup" | "dictionary.presets" => Some(CachePolicy {
            scope: "dictionary",
            ttl_ms: 6 * HOUR_MS,
            stale_ttl_ms: 30 * DAY_MS,
        }),
        _ => None,
    }
}

/// Returns cache scope prefixes to invalidate after a successful mutation RPC.
/// An empty string `""` clears the entire cache (e.g. account switch / logout).
pub(crate) fn invalidation_prefixes_for_method(method: &str) -> &'static [&'static str] {
    match method {
        "bookmark.add" | "bookmark.remove" => &["bookmark", "detail", "artist"],
        "novel.bookmarks.add" | "novel.bookmarks.remove" => &["bookmark", "following"],
        "user.follow" | "user.unfollow" => &["following", "artist", "recommend"],
        "mute.tag.add" | "mute.tag.remove" | "mute.user.add" | "mute.user.remove" => {
            &["mute", "feed", "following", "ranking", "recommend", "search"]
        }
        "illustration.comment.add" => &["comments"],
        "tags.favorites.toggle" => &["tags.favorites"],
        "dictionary.sync"
        | "dictionary.import"
        | "dictionary.rollback"
        | "dictionary.override.set"
        | "dictionary.override.delete"
        | "dictionary.alias.add"
        | "dictionary.alias.delete"
        | "dictionary.crosslink.build" => &["dictionary"],
        "keep.toggle" => &["detail"],
        "auth.switch"
        | "auth.logout"
        | "auth.save_session"
        | "auth.remove_account"
        | "auth.clear" => &[""],
        _ => &[],
    }
}

fn sort_json_value(value: Value) -> Value {
    match value {
        Value::Object(map) => {
            let sorted: BTreeMap<String, Value> = map
                .into_iter()
                .map(|(k, v)| (k, sort_json_value(v)))
                .collect();
            let mut out = serde_json::Map::new();
            for (k, v) in sorted {
                out.insert(k, v);
            }
            Value::Object(out)
        }
        Value::Array(arr) => Value::Array(arr.into_iter().map(sort_json_value).collect()),
        other => other,
    }
}

pub(crate) struct PreparedRpcParams {
    pub forward_params_json: String,
    pub cache_key: String,
    pub force_refresh: bool,
}

/// Normalizes incoming RPC params:
/// - extracts `forceRefresh` / `cacheBypass` / `refresh: true`
/// - strips internal cache-control flags (`forceRefresh`, `cacheBypass`) from the payload sent to `ptilo-engine`
/// - produces a deterministic key-sorted cache key so equivalent requests always share one cache entry
pub(crate) fn prepare_rpc_params(method: &str, params_json: &str) -> PreparedRpcParams {
    let trimmed = params_json.trim();
    let parsed = if trimmed.is_empty() {
        Value::Object(serde_json::Map::new())
    } else {
        serde_json::from_str::<Value>(trimmed).unwrap_or_else(|_| Value::String(trimmed.to_owned()))
    };

    let mut force_refresh = false;
    let mut forward_val = parsed.clone();
    let mut key_val = parsed;

    if let Some(obj) = forward_val.as_object_mut() {
        if obj.get("forceRefresh").and_then(Value::as_bool) == Some(true)
            || obj.get("cacheBypass").and_then(Value::as_bool) == Some(true)
            || obj.get("refresh").and_then(Value::as_bool) == Some(true)
        {
            force_refresh = true;
        }
        obj.remove("forceRefresh");
        obj.remove("cacheBypass");
    }

    if let Some(obj) = key_val.as_object_mut() {
        obj.remove("forceRefresh");
        obj.remove("cacheBypass");
        obj.remove("refresh");
        if method == "recommendation_history.feed" {
            obj.remove("onEnter");
            obj.remove("restore");
        }
    }

    let forward_params_json = serde_json::to_string(&forward_val).unwrap_or_else(|_| "{}".to_owned());
    let canonical_params =
        serde_json::to_string(&sort_json_value(key_val)).unwrap_or_else(|_| "{}".to_owned());
    let cache_key = if method == "user.related" {
        format!("{method}:v2:{canonical_params}")
    } else {
        format!("{method}:{canonical_params}")
    };

    PreparedRpcParams {
        forward_params_json,
        cache_key,
        force_refresh,
    }
}

/// Returns `true` only when `raw` is a valid, non-error JSON response suitable for caching.
pub(crate) fn is_cacheable_response(raw: &str) -> bool {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return false;
    }
    let Ok(val) = serde_json::from_str::<Value>(trimmed) else {
        return false;
    };
    if let Some(obj) = val.as_object() {
        if obj.get("ok").and_then(Value::as_bool) == Some(false) {
            return false;
        }
        if let Some(err) = obj.get("error")
            && !err.is_null()
            && err.as_str().map(|s| !s.trim().is_empty()).unwrap_or(true)
        {
            return false;
        }
        if let Some(data_obj) = obj.get("data").and_then(Value::as_object)
            && let Some(err) = data_obj.get("error")
            && !err.is_null()
            && err.as_str().map(|s| !s.trim().is_empty()).unwrap_or(true)
        {
            return false;
        }
    }
    true
}

/// Stable 128-bit FNV-1a hash formatted as 32 lowercase hex chars.
fn hash_key_hex(full_key: &str) -> String {
    const OFFSET_BASIS: u128 = 0x6c62272e07bb014262b821756295c58d;
    const PRIME: u128 = 0x0000000001000000000000000000013b;
    let mut hash = OFFSET_BASIS;
    for byte in full_key.as_bytes() {
        hash ^= *byte as u128;
        hash = hash.wrapping_mul(PRIME);
    }
    format!("{hash:032x}")
}

fn entry_file_path(dir: &Path, full_key: &str) -> PathBuf {
    dir.join(format!("{}.json", hash_key_hex(full_key)))
}

fn compose_full_key(scope: &str, key: &str) -> String {
    format!("{scope}::{key}")
}

fn insert_l1(state: &mut CacheState, full_key: String, record: CacheRecord, now: u64) {
    state.l1.insert(
        full_key,
        L1Entry {
            record,
            last_access_ms: now,
        },
    );
    while state.l1.len() > MAX_L1_ENTRIES {
        if let Some(oldest_key) = state
            .l1
            .iter()
            .min_by_key(|(_, entry)| entry.last_access_ms)
            .map(|(k, _)| k.clone())
        {
            state.l1.remove(&oldest_key);
        } else {
            break;
        }
    }
}

pub(crate) fn lookup_in_dir(
    dir: &Path,
    scope: &str,
    key: &str,
    now: u64,
    max_age_override_ms: Option<u64>,
) -> CacheLookup {
    let full_key = compose_full_key(scope, key);
    if let Ok(mut guard) = state().lock() {
        if let Some(entry) = guard.l1.get_mut(&full_key) {
            entry.last_access_ms = now;
            let rec = entry.record.clone();
            let age = now.saturating_sub(rec.saved_at_ms);
            let max_stale = max_age_override_ms.unwrap_or(rec.stale_ttl_ms);
            if age <= rec.ttl_ms && age <= max_stale {
                guard.hits_l1 += 1;
                return CacheLookup::Fresh(rec);
            }
            if age <= max_stale {
                guard.hits_l1 += 1;
                guard.stale_hits += 1;
                return CacheLookup::Stale(rec);
            }
            guard.l1.remove(&full_key);
        }
    }

    let path = entry_file_path(dir, &full_key);
    let Ok(bytes) = fs::read(&path) else {
        if let Ok(mut guard) = state().lock() {
            guard.misses += 1;
        }
        return CacheLookup::Miss;
    };
    let Ok(rec) = serde_json::from_slice::<CacheRecord>(&bytes) else {
        let _ = fs::remove_file(&path);
        if let Ok(mut guard) = state().lock() {
            guard.misses += 1;
        }
        return CacheLookup::Miss;
    };
    if rec.scope != scope || rec.key != key {
        if let Ok(mut guard) = state().lock() {
            guard.misses += 1;
        }
        return CacheLookup::Miss;
    }

    let age = now.saturating_sub(rec.saved_at_ms);
    let max_stale = max_age_override_ms.unwrap_or(rec.stale_ttl_ms);
    if age > max_stale {
        let _ = fs::remove_file(&path);
        if let Ok(mut guard) = state().lock() {
            guard.misses += 1;
        }
        return CacheLookup::Miss;
    }

    if let Ok(mut guard) = state().lock() {
        insert_l1(&mut guard, full_key, rec.clone(), now);
        guard.hits_l2 += 1;
        if age <= rec.ttl_ms {
            return CacheLookup::Fresh(rec);
        }
        guard.stale_hits += 1;
        return CacheLookup::Stale(rec);
    }

    if age <= rec.ttl_ms {
        CacheLookup::Fresh(rec)
    } else {
        CacheLookup::Stale(rec)
    }
}

pub(crate) fn store_in_dir(
    dir: &Path,
    scope: &str,
    key: &str,
    payload: String,
    ttl_ms: u64,
    stale_ttl_ms: u64,
    now: u64,
) -> Result<(), String> {
    let effective_stale = stale_ttl_ms.max(ttl_ms);
    let record = CacheRecord {
        version: 1,
        scope: scope.to_owned(),
        key: key.to_owned(),
        saved_at_ms: now,
        ttl_ms,
        stale_ttl_ms: effective_stale,
        payload,
    };
    let full_key = compose_full_key(scope, key);
    let encoded = serde_json::to_vec(&record).map_err(|e| e.to_string())?;

    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let target = entry_file_path(dir, &full_key);
    let seq = TMP_SEQ.fetch_add(1, Ordering::Relaxed);
    let tmp = dir.join(format!(
        ".{}.{}.{}.tmp",
        hash_key_hex(&full_key),
        std::process::id(),
        seq
    ));
    fs::write(&tmp, &encoded).map_err(|e| e.to_string())?;
    if let Err(err) = fs::rename(&tmp, &target) {
        let _ = fs::remove_file(&tmp);
        return Err(err.to_string());
    }

    let should_prune = if let Ok(mut guard) = state().lock() {
        insert_l1(&mut guard, full_key, record, now);
        guard.writes += 1;
        guard.writes % PRUNE_EVERY_N_WRITES == 0
    } else {
        false
    };

    if should_prune {
        prune_disk_dir(dir);
    }
    Ok(())
}

fn prune_disk_dir(dir: &Path) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    let mut files: Vec<(PathBuf, u64, SystemTime)> = Vec::new();
    let mut total_bytes: u64 = 0;

    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) != Some("json") {
            continue;
        }
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if !meta.is_file() {
            continue;
        }
        let len = meta.len();
        let mtime = meta.modified().unwrap_or(UNIX_EPOCH);
        total_bytes = total_bytes.saturating_add(len);
        files.push((path, len, mtime));
    }

    if files.len() <= MAX_DISK_ENTRIES && total_bytes <= MAX_DISK_BYTES {
        return;
    }

    // Evict oldest files first until both count and byte budgets are satisfied.
    files.sort_by_key(|(_, _, mtime)| *mtime);
    let mut remaining_count = files.len();
    for (path, len, _) in files {
        if remaining_count <= MAX_DISK_ENTRIES && total_bytes <= MAX_DISK_BYTES {
            break;
        }
        if fs::remove_file(&path).is_ok() {
            remaining_count = remaining_count.saturating_sub(1);
            total_bytes = total_bytes.saturating_sub(len);
        }
    }
}

pub(crate) fn invalidate_in_dir(dir: &Path, scope_prefix: &str) -> u64 {
    let prefix = scope_prefix.trim();
    let mut removed: u64 = 0;

    if let Ok(mut guard) = state().lock() {
        if prefix.is_empty() {
            guard.l1.clear();
        } else {
            guard.l1.retain(|_, entry| !entry.record.scope.starts_with(prefix));
        }
    }

    let Ok(entries) = fs::read_dir(dir) else {
        return removed;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) != Some("json") {
            continue;
        }
        if prefix.is_empty() {
            if fs::remove_file(&path).is_ok() {
                removed += 1;
            }
            continue;
        }
        let Ok(bytes) = fs::read(&path) else {
            continue;
        };
        let Ok(rec) = serde_json::from_slice::<CacheRecord>(&bytes) else {
            let _ = fs::remove_file(&path);
            removed += 1;
            continue;
        };
        if rec.scope.starts_with(prefix) && fs::remove_file(&path).is_ok() {
            removed += 1;
        }
    }
    removed
}

pub(crate) fn invalidate_for_mutation(method: &str) {
    let prefixes = invalidation_prefixes_for_method(method);
    if prefixes.is_empty() {
        return;
    }
    let dir = resolve_cache_dir();
    for prefix in prefixes {
        let _ = invalidate_in_dir(&dir, prefix);
    }
}

pub(crate) fn try_begin_swr(full_key: &str) -> bool {
    if let Ok(mut guard) = state().lock() {
        guard.inflight_swr.insert(full_key.to_owned())
    } else {
        false
    }
}

pub(crate) fn end_swr(full_key: &str) {
    if let Ok(mut guard) = state().lock() {
        guard.inflight_swr.remove(full_key);
    }
}

pub(crate) fn cache_get_json(scope: &str, key: &str, max_age_ms: f64) -> String {
    let dir = resolve_cache_dir();
    let max_age = if max_age_ms.is_finite() && max_age_ms > 0.0 {
        Some(max_age_ms as u64)
    } else {
        None
    };
    match lookup_in_dir(&dir, scope, key, now_ms(), max_age) {
        CacheLookup::Fresh(rec) => serde_json::json!({
            "ok": true,
            "hit": true,
            "stale": false,
            "savedAtMs": rec.saved_at_ms,
            "ttlMs": rec.ttl_ms,
            "payload": rec.payload,
        })
        .to_string(),
        CacheLookup::Stale(rec) => serde_json::json!({
            "ok": true,
            "hit": true,
            "stale": true,
            "savedAtMs": rec.saved_at_ms,
            "ttlMs": rec.ttl_ms,
            "payload": rec.payload,
        })
        .to_string(),
        CacheLookup::Miss => "{\"ok\":true,\"hit\":false}".to_owned(),
    }
}

pub(crate) fn cache_put_json(
    scope: &str,
    key: &str,
    payload_json: String,
    ttl_ms: f64,
    stale_ttl_ms: f64,
) -> String {
    if scope.trim().is_empty() || key.trim().is_empty() {
        return "{\"ok\":false,\"error\":\"scope and key must not be empty\"}".to_owned();
    }
    let ttl = if ttl_ms.is_finite() && ttl_ms > 0.0 {
        ttl_ms as u64
    } else {
        15 * MIN_MS
    };
    let stale = if stale_ttl_ms.is_finite() && stale_ttl_ms >= ttl as f64 {
        stale_ttl_ms as u64
    } else {
        7 * DAY_MS
    };
    let dir = resolve_cache_dir();
    match store_in_dir(&dir, scope, key, payload_json, ttl, stale, now_ms()) {
        Ok(()) => "{\"ok\":true}".to_owned(),
        Err(err) => serde_json::json!({ "ok": false, "error": err }).to_string(),
    }
}

pub(crate) fn cache_invalidate_json(scope_prefix: &str) -> String {
    let dir = resolve_cache_dir();
    let removed = invalidate_in_dir(&dir, scope_prefix);
    serde_json::json!({ "ok": true, "removed": removed }).to_string()
}

pub(crate) fn cache_stats_json() -> String {
    let dir = resolve_cache_dir();
    let mut disk_entries: u64 = 0;
    let mut disk_bytes: u64 = 0;
    if let Ok(entries) = fs::read_dir(&dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) == Some("json")
                && let Ok(meta) = entry.metadata()
                && meta.is_file()
            {
                disk_entries += 1;
                disk_bytes = disk_bytes.saturating_add(meta.len());
            }
        }
    }
    let (l1_entries, hits_l1, hits_l2, stale_hits, misses, writes) =
        if let Ok(guard) = state().lock() {
            (
                guard.l1.len() as u64,
                guard.hits_l1,
                guard.hits_l2,
                guard.stale_hits,
                guard.misses,
                guard.writes,
            )
        } else {
            (0, 0, 0, 0, 0, 0)
        };
    serde_json::json!({
        "ok": true,
        "cacheDir": dir.to_string_lossy(),
        "l1Entries": l1_entries,
        "diskEntries": disk_entries,
        "diskBytes": disk_bytes,
        "hitsL1": hits_l1,
        "hitsL2": hits_l2,
        "staleHits": stale_hits,
        "misses": misses,
        "writes": writes,
    })
    .to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dictionary_mutations_expire_tag_lookups_but_reads_do_not() {
        for method in [
            "dictionary.sync",
            "dictionary.override.set",
            "dictionary.alias.delete",
            "dictionary.rollback",
        ] {
            assert_eq!(invalidation_prefixes_for_method(method), &["dictionary"]);
        }
        assert!(invalidation_prefixes_for_method("dictionary.status").is_empty());
        assert_eq!(invalidation_prefixes_for_method("illustration.comment.add"), &["comments"]);
    }

    fn temp_cache_dir(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "venire_nsh_rpc_cache_test_{}_{}_{}",
            label,
            std::process::id(),
            TMP_SEQ.fetch_add(1, Ordering::Relaxed)
        ));
        let _ = fs::remove_dir_all(&dir);
        dir
    }

    #[test]
    fn canonicalizes_params_and_strips_cache_control_flags() {
        let a = prepare_rpc_params("ranking.feed", r#"{"limit":24,"mode":"day"}"#);
        let b = prepare_rpc_params(
            "ranking.feed",
            r#"{"mode":"day","forceRefresh":true,"limit":24}"#,
        );
        assert!(!a.force_refresh);
        assert!(b.force_refresh);
        assert_eq!(a.cache_key, b.cache_key);
        assert!(!b.forward_params_json.contains("forceRefresh"));

        let rec_a = prepare_rpc_params(
            "recommendation_history.feed",
            r#"{"accountId":42,"onEnter":true,"restore":true,"refresh":false}"#,
        );
        let rec_b = prepare_rpc_params(
            "recommendation_history.feed",
            r#"{"accountId":42,"refresh":true}"#,
        );
        assert!(!rec_a.force_refresh);
        assert!(rec_b.force_refresh);
        assert_eq!(rec_a.cache_key, rec_b.cache_key);

        let rel_a = prepare_rpc_params("user.related", r#"{"userId":42}"#);
        let rel_b = prepare_rpc_params("user.related", r#"{"forceRefresh":true,"userId":42}"#);
        assert!(rel_a.cache_key.starts_with("user.related:v2:"));
        assert_eq!(rel_a.cache_key, rel_b.cache_key);
        assert!(!rel_a.force_refresh);
        assert!(rel_b.force_refresh);
    }

    #[test]
    fn persists_to_disk_and_survives_l1_eviction_simulated_restart() {
        let dir = temp_cache_dir("restart");
        let t0 = 1_700_000_000_000u64;
        store_in_dir(
            &dir,
            "ranking",
            "ranking.feed:{\"mode\":\"day\"}",
            r#"{"ok":true,"data":{"items":[{"id":1}]}}"#.to_owned(),
            60_000,
            600_000,
            t0,
        )
        .expect("store should succeed");

        // Simulate app restart by clearing L1 memory map only.
        if let Ok(mut guard) = state().lock() {
            guard.l1.clear();
        }

        match lookup_in_dir(&dir, "ranking", "ranking.feed:{\"mode\":\"day\"}", t0 + 10_000, None) {
            CacheLookup::Fresh(rec) => assert!(rec.payload.contains("\"id\":1")),
            other => panic!("expected Fresh hit from L2 disk, got {other:?}"),
        }

        match lookup_in_dir(&dir, "ranking", "ranking.feed:{\"mode\":\"day\"}", t0 + 120_000, None) {
            CacheLookup::Stale(rec) => assert!(rec.payload.contains("\"id\":1")),
            other => panic!("expected Stale hit past TTL, got {other:?}"),
        }

        match lookup_in_dir(&dir, "ranking", "ranking.feed:{\"mode\":\"day\"}", t0 + 700_000, None) {
            CacheLookup::Miss => {}
            other => panic!("expected Miss past stale TTL, got {other:?}"),
        }

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn invalidates_by_scope_prefix_without_affecting_other_scopes() {
        let dir = temp_cache_dir("invalidate");
        let t0 = 1_700_000_000_000u64;
        store_in_dir(&dir, "following", "k1", "{\"ok\":true}".to_owned(), 60_000, 600_000, t0)
            .unwrap();
        store_in_dir(&dir, "ranking", "k2", "{\"ok\":true}".to_owned(), 60_000, 600_000, t0)
            .unwrap();

        let removed = invalidate_in_dir(&dir, "following");
        assert_eq!(removed, 1);
        assert!(matches!(
            lookup_in_dir(&dir, "following", "k1", t0 + 1000, None),
            CacheLookup::Miss
        ));
        assert!(matches!(
            lookup_in_dir(&dir, "ranking", "k2", t0 + 1000, None),
            CacheLookup::Fresh(_)
        ));

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_error_payloads_from_caching() {
        assert!(!is_cacheable_response(""));
        assert!(!is_cacheable_response("not json"));
        assert!(!is_cacheable_response(r#"{"ok":false,"error":{"code":"ERR"}}"#));
        assert!(!is_cacheable_response(r#"{"ok":true,"data":{"error":"rate limited"}}"#));
        assert!(is_cacheable_response(r#"{"ok":true,"data":{"items":[]}}"#));
        assert!(is_cacheable_response(r#"{"items":[{"id":1}]}"#));
    }
}
