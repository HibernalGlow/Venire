//! Rust-side concurrent aggregate search across enabled Breeze QJS plugins.
//!
//! Features:
//! - Bounded concurrency via `tokio::sync::Semaphore`.
//! - Per-source timeout and isolated error capture (one failing plugin never blocks others).
//! - Simplified/Traditional Chinese keyword normalization via `breeze_core::qjs::opencc_convert`.

use std::sync::Arc;
use std::time::Duration;

use anyhow::Result;
use breeze_core::qjs;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use tokio::sync::Semaphore;
use tokio::task::JoinSet;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AggregateSearchRequest {
    pub keyword: String,
    pub plugin_ids: Vec<String>,
    #[serde(default = "default_page")]
    pub page: u32,
    #[serde(default)]
    pub masked_keywords: Vec<String>,
    #[serde(default = "default_concurrency")]
    pub max_concurrency: usize,
    #[serde(default = "default_timeout_ms")]
    pub timeout_ms: u64,
    #[serde(default = "default_fn_path")]
    pub fn_path: String,
    #[serde(default)]
    pub extra_args: Value,
}

fn default_page() -> u32 {
    1
}
fn default_concurrency() -> usize {
    4
}
fn default_timeout_ms() -> u64 {
    15_000
}
fn default_fn_path() -> String {
    "searchComic".to_string()
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceSearchOutcome {
    pub plugin_id: String,
    pub ok: bool,
    pub items: Vec<Value>,
    pub filtered_count: usize,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AggregateSearchResponse {
    pub keyword: String,
    pub page: u32,
    pub outcomes: Vec<SourceSearchOutcome>,
}

fn normalize_t2s_lower(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    let converted = qjs::opencc_convert(trimmed.to_string(), "t2s.json".to_string())
        .unwrap_or_else(|_| trimmed.to_string());
    converted.to_lowercase()
}

/// Filters comic JSON items against `masked_keywords` using Traditional->Simplified normalization.
pub fn filter_masked_items(items: Vec<Value>, masked_keywords: &[String]) -> (Vec<Value>, usize) {
    let normalized_masks: Vec<String> = masked_keywords
        .iter()
        .map(|k| normalize_t2s_lower(k))
        .filter(|k| !k.is_empty())
        .collect();
    if normalized_masks.is_empty() {
        return (items, 0);
    }
    let before = items.len();
    let kept: Vec<Value> = items
        .into_iter()
        .filter(|item| {
            let haystack = item_search_text(item);
            !normalized_masks.iter().any(|mask| haystack.contains(mask))
        })
        .collect();
    let filtered = before.saturating_sub(kept.len());
    (kept, filtered)
}

fn item_search_text(item: &Value) -> String {
    let mut parts: Vec<String> = Vec::new();
    for key in [
        "title",
        "name",
        "author",
        "creator",
        "description",
        "chineseTeam",
    ] {
        if let Some(s) = item.get(key).and_then(Value::as_str) {
            parts.push(s.to_string());
        } else if let Some(name) = item[key]["name"].as_str() {
            parts.push(name.to_owned());
        } else if let Some(arr) = item.get(key).and_then(Value::as_array) {
            for entry in arr {
                if let Some(s) = entry.as_str() {
                    parts.push(s.to_string());
                } else if let Some(name) = entry.get("name").and_then(Value::as_str) {
                    parts.push(name.to_string());
                }
            }
        }
    }
    for key in ["tags", "categories"] {
        if let Some(arr) = item.get(key).and_then(Value::as_array) {
            for entry in arr {
                if let Some(s) = entry.as_str() {
                    parts.push(s.to_string());
                }
            }
        }
    }
    normalize_t2s_lower(&parts.join(" "))
}

fn extract_items(decoded: &Value) -> Vec<Value> {
    if let Some(arr) = decoded.as_array() {
        return arr.clone();
    }
    for path in [
        &["items"][..],
        &["data", "items"][..],
        &["data", "comics"][..],
        &["data", "docs"][..],
        &["data", "list"][..],
    ] {
        let mut cursor = decoded;
        for seg in path {
            if let Some(next) = cursor.get(*seg) {
                cursor = next;
            } else {
                cursor = &Value::Null;
                break;
            }
        }
        if let Some(arr) = cursor.as_array() {
            return arr.clone();
        }
    }
    if let Some(arr) = decoded.get("data").and_then(Value::as_array) {
        return arr.clone();
    }
    Vec::new()
}

pub async fn run_aggregate_search(req: AggregateSearchRequest) -> Result<AggregateSearchResponse> {
    let concurrency = req.max_concurrency.clamp(1, 12);
    let timeout = Duration::from_millis(req.timeout_ms.clamp(1_000, 60_000));
    let semaphore = Arc::new(Semaphore::new(concurrency));
    let mut masks = req.masked_keywords;
    if let Ok(settings) = crate::storage::handle().and_then(crate::sync_ops::global_settings)
        && let Some(saved) = settings["maskedKeywords"].as_array()
    {
        masks.extend(saved.iter().filter_map(Value::as_str).map(str::to_owned));
    }
    let masks = Arc::new(masks);
    let keyword = req.keyword.trim().to_string();
    let mut set = JoinSet::new();

    let aggregate = req.plugin_ids.len() > 1;
    for (idx, raw_id) in req.plugin_ids.into_iter().enumerate() {
        let plugin_id = raw_id.trim().to_string();
        if plugin_id.is_empty() {
            continue;
        }
        let permit_sem = Arc::clone(&semaphore);
        let masks_ref = Arc::clone(&masks);
        let kw = keyword.clone();
        let fn_path = req.fn_path.clone();
        let extra = req.extra_args.clone();
        let page = req.page;
        set.spawn(async move {
            let _permit = match permit_sem.acquire_owned().await {
                Ok(p) => p,
                Err(_) => {
                    return (
                        idx,
                        SourceSearchOutcome {
                            plugin_id,
                            ok: false,
                            items: Vec::new(),
                            filtered_count: 0,
                            error: Some("search concurrency limiter closed".to_string()),
                        },
                    );
                }
            };
            let payload = json!({
                "isSearchAggregate": aggregate,
                "keyword": kw,
                "page": page,
                "extern": if extra.is_object() { extra } else { json!({}) },
            });
            let call = async {
                crate::ensure_runtime_loaded(&plugin_id).await?;
                qjs::qjs_task_call(
                    plugin_id.clone(),
                    format!("agg-search:{plugin_id}:{kw}:{page}"),
                    false,
                    None,
                    None,
                    fn_path,
                    payload.to_string(),
                )
                .await
            };
            let outcome = match tokio::time::timeout(timeout, call).await {
                Err(_) => SourceSearchOutcome {
                    plugin_id,
                    ok: false,
                    items: Vec::new(),
                    filtered_count: 0,
                    error: Some(format!("timeout after {}ms", timeout.as_millis())),
                },
                Ok(Err(err)) => SourceSearchOutcome {
                    plugin_id,
                    ok: false,
                    items: Vec::new(),
                    filtered_count: 0,
                    error: Some(err.to_string()),
                },
                Ok(Ok(bytes)) => match serde_json::from_slice::<Value>(&bytes) {
                    Err(err) => SourceSearchOutcome {
                        plugin_id,
                        ok: false,
                        items: Vec::new(),
                        filtered_count: 0,
                        error: Some(format!("invalid plugin JSON: {err}")),
                    },
                    Ok(decoded) => {
                        let raw_items = extract_items(&decoded);
                        let (items, filtered_count) = filter_masked_items(raw_items, &masks_ref);
                        SourceSearchOutcome {
                            plugin_id,
                            ok: true,
                            items,
                            filtered_count,
                            error: None,
                        }
                    }
                },
            };
            (idx, outcome)
        });
    }

    let mut indexed = Vec::new();
    while let Some(joined) = set.join_next().await {
        if let Ok(pair) = joined {
            indexed.push(pair);
        }
    }
    indexed.sort_by_key(|(idx, _)| *idx);

    Ok(AggregateSearchResponse {
        keyword,
        page: req.page,
        outcomes: indexed.into_iter().map(|(_, o)| o).collect(),
    })
}
