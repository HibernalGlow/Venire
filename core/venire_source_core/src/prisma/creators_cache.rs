//! Pure-Rust Pawchive creators disk cache, post mapper, and credential security auditor (`NSH-47`).
//!
//! Covers the 0%-covered Dart runtime gaps:
//! - `pawchive_creators_disk_cache.dart` (atomic temp-file + rename snapshot, TTL staleness, 6-mode sorting)
//! - `pawchive_post_mapper.dart` (cached creator name fallback + attachment classification + cloud links)
//! - `pawchive_account_service.dart` (AC #3 password zero-persistence / cookie redaction audit)

use std::collections::HashMap;
use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use super::cloud_links::{
    CloudLinkExtractInput, PrismaCloudMediaLink, clean_commentary, extract_cloud_links,
};
use super::{
    PawchiveMediaKind, classify_media_type, normalize_thumbnail_path, parse_timestamp_ms,
};

static WRITE_SEQ: AtomicU64 = AtomicU64::new(1);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PawchiveCreatorSortOrder {
    PopularityDesc,
    PostsAsc,
    PostsDesc,
    RecentPosts,
    OldestPosts,
    NameAsc,
}

impl PawchiveCreatorSortOrder {
    pub fn parse(raw: &str) -> Self {
        match raw.trim() {
            "postsAsc" | "posts_asc" => Self::PostsAsc,
            "postsDesc" | "posts_desc" => Self::PostsDesc,
            "recentPosts" | "recent_posts" => Self::RecentPosts,
            "oldestPosts" | "oldest_posts" => Self::OldestPosts,
            "nameAsc" | "name_asc" => Self::NameAsc,
            _ => Self::PopularityDesc,
        }
    }
}

/// Wire-compatible with legacy `pawchive_creators_disk_cache.dart` compact JSON keys.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PawchiveCreatorRecord {
    pub id: String,
    #[serde(default)]
    pub src: String,
    #[serde(default)]
    pub svc: String,
    #[serde(default)]
    pub n: String,
    #[serde(default)]
    pub dn: String,
    #[serde(default)]
    pub u: String,
    #[serde(default)]
    pub a: String,
    #[serde(default)]
    pub b: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub up: Option<i64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pc: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PawchiveCreatorsCacheWriteResult {
    pub ok: bool,
    pub path: String,
    pub count: usize,
    pub bytes: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PawchiveCreatorsCacheReadResult {
    pub ok: bool,
    pub hit: bool,
    pub expired: bool,
    pub age_secs: Option<u64>,
    pub creators: Vec<PawchiveCreatorRecord>,
}

pub fn sort_pawchive_creators(
    mut creators: Vec<PawchiveCreatorRecord>,
    order: PawchiveCreatorSortOrder,
) -> Vec<PawchiveCreatorRecord> {
    match order {
        PawchiveCreatorSortOrder::PopularityDesc => {
            creators.sort_by(|a, b| {
                b.pc.unwrap_or(0)
                    .cmp(&a.pc.unwrap_or(0))
                    .then_with(|| b.up.unwrap_or(0).cmp(&a.up.unwrap_or(0)))
                    .then_with(|| a.n.to_ascii_lowercase().cmp(&b.n.to_ascii_lowercase()))
            });
        }
        PawchiveCreatorSortOrder::PostsAsc => {
            creators.sort_by(|a, b| {
                a.pc.unwrap_or(0)
                    .cmp(&b.pc.unwrap_or(0))
                    .then_with(|| a.n.to_ascii_lowercase().cmp(&b.n.to_ascii_lowercase()))
            });
        }
        PawchiveCreatorSortOrder::PostsDesc => {
            creators.sort_by(|a, b| {
                b.pc.unwrap_or(0)
                    .cmp(&a.pc.unwrap_or(0))
                    .then_with(|| a.n.to_ascii_lowercase().cmp(&b.n.to_ascii_lowercase()))
            });
        }
        PawchiveCreatorSortOrder::RecentPosts => {
            creators.sort_by(|a, b| {
                b.up.unwrap_or(0)
                    .cmp(&a.up.unwrap_or(0))
                    .then_with(|| a.n.to_ascii_lowercase().cmp(&b.n.to_ascii_lowercase()))
            });
        }
        PawchiveCreatorSortOrder::OldestPosts => {
            creators.sort_by(|a, b| {
                a.up.unwrap_or(i64::MAX)
                    .cmp(&b.up.unwrap_or(i64::MAX))
                    .then_with(|| a.n.to_ascii_lowercase().cmp(&b.n.to_ascii_lowercase()))
            });
        }
        PawchiveCreatorSortOrder::NameAsc => {
            creators.sort_by(|a, b| {
                let la = if a.dn.trim().is_empty() { &a.n } else { &a.dn };
                let lb = if b.dn.trim().is_empty() { &b.n } else { &b.dn };
                la.to_ascii_lowercase().cmp(&lb.to_ascii_lowercase())
            });
        }
    }
    creators
}

/// Atomically writes `creators` as compact JSON via temp file + rename.
pub fn write_creators_cache(
    cache_path: &Path,
    creators: &[PawchiveCreatorRecord],
) -> Result<PawchiveCreatorsCacheWriteResult, String> {
    if let Some(parent) = cache_path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create cache dir failed: {e}"))?;
    }
    let serialized =
        serde_json::to_string(creators).map_err(|e| format!("serialize creators failed: {e}"))?;
    let seq = WRITE_SEQ.fetch_add(1, Ordering::Relaxed);
    let pid = std::process::id();
    let tmp_path = cache_path.with_extension(format!("json.tmp.{pid}.{seq}"));

    if let Err(e) = fs::write(&tmp_path, serialized.as_bytes()) {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!("write temp cache failed: {e}"));
    }
    if let Err(e) = fs::rename(&tmp_path, cache_path) {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!("atomic rename cache failed: {e}"));
    }

    Ok(PawchiveCreatorsCacheWriteResult {
        ok: true,
        path: cache_path.to_string_lossy().into_owned(),
        count: creators.len(),
        bytes: serialized.len(),
    })
}

/// Reads creators cache and reports TTL expiration status without deleting stale data.
pub fn read_creators_cache(
    cache_path: &Path,
    max_age_secs: Option<u64>,
) -> Result<PawchiveCreatorsCacheReadResult, String> {
    if !cache_path.is_file() {
        return Ok(PawchiveCreatorsCacheReadResult {
            ok: true,
            hit: false,
            expired: false,
            age_secs: None,
            creators: Vec::new(),
        });
    }
    let age_secs = fs::metadata(cache_path)
        .ok()
        .and_then(|m| m.modified().ok())
        .and_then(|mtime| SystemTime::now().duration_since(mtime).ok())
        .map(|d| d.as_secs());
    let expired = match (age_secs, max_age_secs) {
        (Some(age), Some(max_age)) if max_age > 0 => age > max_age,
        _ => false,
    };
    let raw = fs::read_to_string(cache_path).map_err(|e| format!("read cache failed: {e}"))?;
    let creators: Vec<PawchiveCreatorRecord> =
        serde_json::from_str(&raw).map_err(|e| format!("decode cache json failed: {e}"))?;
    Ok(PawchiveCreatorsCacheReadResult {
        ok: true,
        hit: true,
        expired,
        age_secs,
        creators,
    })
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PawchivePostMappingResult {
    pub id: String,
    pub native_id: String,
    pub source_id: String,
    pub service: String,
    pub artist_id: String,
    pub artist_name: String,
    pub title: String,
    pub commentary: String,
    pub primary_file_type: String,
    pub preview_url: String,
    pub original_url: String,
    pub attachment_count: usize,
    pub cloud_links: Vec<PrismaCloudMediaLink>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub published_at_ms: Option<i64>,
}

/// Maps raw Pawchive post JSON using optional cached creator records for artist-name fallback,
/// thumbnail normalization, media classification, commentary cleaning, and cloud link extraction.
pub fn map_pawchive_post_json(
    raw: &Value,
    cached_creators: &[PawchiveCreatorRecord],
    base_url: &str,
) -> Result<PawchivePostMappingResult, String> {
    let obj = raw
        .as_object()
        .ok_or_else(|| "pawchive post payload must be a JSON object".to_string())?;

    let native_id = value_as_string(obj.get("id"));
    if native_id.is_empty() {
        return Err("pawchive post missing id".to_string());
    }
    let service = value_as_string(obj.get("service"));
    let artist_id = value_as_string(obj.get("user"));

    let mut creator_lookup: HashMap<(&str, &str), &str> = HashMap::new();
    for c in cached_creators {
        let name = if !c.dn.trim().is_empty() {
            c.dn.as_str()
        } else {
            c.n.as_str()
        };
        creator_lookup.insert((c.svc.as_str(), c.id.as_str()), name);
    }

    let artist_name = creator_lookup
        .get(&(service.as_str(), artist_id.as_str()))
        .copied()
        .filter(|s| !s.trim().is_empty())
        .map(ToOwned::to_owned)
        .or_else(|| {
            let direct = value_as_string(obj.get("authorName").or_else(|| obj.get("userName")));
            if direct.is_empty() { None } else { Some(direct) }
        })
        .unwrap_or_else(|| {
            if artist_id.is_empty() {
                "Unknown Creator".to_string()
            } else {
                format!("{service}:{artist_id}")
            }
        });

    let title = {
        let t = value_as_string(obj.get("title"));
        if t.is_empty() {
            format!("Post #{native_id}")
        } else {
            t
        }
    };

    let content = obj.get("content").and_then(Value::as_str);
    let commentary = clean_commentary(content);
    let embed = obj.get("embed").and_then(Value::as_object);
    let cloud = extract_cloud_links(&CloudLinkExtractInput {
        content: content.map(ToOwned::to_owned),
        source: obj.get("source").and_then(Value::as_str).map(ToOwned::to_owned),
        embed_url: embed
            .and_then(|e| e.get("url"))
            .and_then(Value::as_str)
            .map(ToOwned::to_owned),
        embed_title: embed
            .and_then(|e| e.get("title"))
            .and_then(Value::as_str)
            .map(ToOwned::to_owned),
    });

    let clean_base = base_url.trim().trim_end_matches('/');
    let file_obj = obj.get("file").and_then(Value::as_object);
    let file_path = file_obj
        .and_then(|f| f.get("path"))
        .and_then(Value::as_str)
        .unwrap_or("");
    let file_name = file_obj
        .and_then(|f| f.get("name"))
        .and_then(Value::as_str)
        .unwrap_or("");

    let attachments = obj
        .get("attachments")
        .and_then(Value::as_array)
        .map(Vec::as_slice)
        .unwrap_or(&[]);

    let first_att_path = attachments
        .first()
        .and_then(Value::as_object)
        .and_then(|a| a.get("path"))
        .and_then(Value::as_str)
        .unwrap_or("");
    let first_att_name = attachments
        .first()
        .and_then(Value::as_object)
        .and_then(|a| a.get("name"))
        .and_then(Value::as_str)
        .unwrap_or("");

    let primary_path = if !file_path.is_empty() {
        file_path
    } else {
        first_att_path
    };
    let primary_name = if !file_name.is_empty() {
        file_name
    } else {
        first_att_name
    };
    let media_kind = classify_media_type(primary_path, primary_name);

    let preview_url = if !primary_path.is_empty() && !clean_base.is_empty() {
        format!(
            "{clean_base}/thumbnail/data{}",
            normalize_thumbnail_path(primary_path)
        )
    } else {
        String::new()
    };
    let original_url = if !primary_path.is_empty() && !clean_base.is_empty() {
        let trimmed = if primary_path.starts_with('/') {
            primary_path.to_string()
        } else {
            format!("/{primary_path}")
        };
        format!("{clean_base}/data{trimmed}")
    } else {
        String::new()
    };

    let attachment_count = attachments.len() + usize::from(!file_path.is_empty());
    let published_at_ms = obj
        .get("published")
        .or_else(|| obj.get("added"))
        .and_then(parse_timestamp_ms);

    let primary_file_type = if media_kind == PawchiveMediaKind::Unknown && !cloud.links.is_empty() {
        "cloud".to_string()
    } else {
        media_kind.as_str().to_string()
    };

    Ok(PawchivePostMappingResult {
        id: format!("booru:pawchive:{native_id}"),
        native_id,
        source_id: "pawchive".to_string(),
        service,
        artist_id,
        artist_name,
        title,
        commentary,
        primary_file_type,
        preview_url,
        original_url,
        attachment_count,
        cloud_links: cloud.links,
        published_at_ms,
    })
}

fn value_as_string(v: Option<&Value>) -> String {
    match v {
        Some(Value::String(s)) => s.trim().to_string(),
        Some(Value::Number(n)) => n.to_string(),
        _ => String::new(),
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CredentialSecurityAudit {
    pub compliant: bool,
    pub violations: Vec<String>,
    pub redacted_preview: Value,
    pub audited_at_unix: u64,
}

/// Enforces `NSH-47` AC #3 security constraints:
/// - Passwords must NEVER be persisted in settings/cache payloads or echoed into logs.
/// - Cookies must NEVER be stored plaintext inside general settings KV (`__booru_session__:` / `settings.set`).
pub fn audit_credentials_security(payload: &Value, context: &str) -> CredentialSecurityAudit {
    let mut violations = Vec::new();
    let is_persistent_context = matches!(
        context.trim().to_ascii_lowercase().as_str(),
        "settings" | "log" | "cache" | "kv"
    );
    let redacted = redact_value(payload, is_persistent_context, "", &mut violations);
    let audited_at_unix = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    CredentialSecurityAudit {
        compliant: violations.is_empty(),
        violations,
        redacted_preview: redacted,
        audited_at_unix,
    }
}

fn redact_value(
    v: &Value,
    is_persistent_context: bool,
    path: &str,
    violations: &mut Vec<String>,
) -> Value {
    match v {
        Value::Object(map) => {
            let mut out = serde_json::Map::new();
            for (k, val) in map {
                let kl = k.to_ascii_lowercase();
                let full_path = if path.is_empty() {
                    k.clone()
                } else {
                    format!("{path}.{k}")
                };
                if kl.contains("password") || kl == "pass" || kl == "passwd" {
                    if is_persistent_context
                        && val.as_str().is_some_and(|s| !s.trim().is_empty())
                    {
                        violations.push(format!(
                            "forbidden password field in persistent/log context: {full_path}"
                        ));
                    }
                    out.insert(k.clone(), json!("[REDACTED_PASSWORD]"));
                } else if kl.contains("cookie")
                    || kl.contains("api_key")
                    || kl.contains("apikey")
                    || kl.starts_with("__booru_session__:")
                {
                    if is_persistent_context
                        && val.as_str().is_some_and(|s| !s.trim().is_empty())
                    {
                        violations.push(format!(
                            "plaintext secret/cookie in general settings/log context: {full_path}"
                        ));
                    }
                    out.insert(k.clone(), json!("[REDACTED_SECRET]"));
                } else {
                    out.insert(
                        k.clone(),
                        redact_value(val, is_persistent_context, &full_path, violations),
                    );
                }
            }
            Value::Object(out)
        }
        Value::Array(items) => Value::Array(
            items
                .iter()
                .enumerate()
                .map(|(idx, item)| {
                    redact_value(
                        item,
                        is_persistent_context,
                        &format!("{path}[{idx}]"),
                        violations,
                    )
                })
                .collect(),
        ),
        other => other.clone(),
    }
}
