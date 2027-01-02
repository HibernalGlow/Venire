//! Image Reader source resolution runs on the host's I/O worker. Only metadata
//! crosses the Ptilo RPC boundary. Pixels stay in the reader engine.
mod matched;
pub use matched::filter_matched_indices;

use crate::StateError;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::path::PathBuf;

fn published(raw: &str, expected_size: Option<u64>) -> Option<PathBuf> {
    let path = PathBuf::from(raw.strip_prefix("file://").unwrap_or(raw));
    if !path.is_absolute() || raw.ends_with(".part") {
        return None;
    }
    let meta = path.metadata().ok()?;
    (meta.is_file() && meta.len() > 0 && expected_size.is_none_or(|n| n == meta.len()))
        .then_some(path)
}

fn downloaded_original(
    src: &str,
    source: &str,
    dispatch: &mut impl FnMut(String, String) -> String,
) -> Option<PathBuf> {
    let pixiv = source.is_empty() || source == "pixiv";
    let (method, args) = if pixiv {
        let path = src.split(['?', '#']).next()?;
        if !path.contains("/img-original/") {
            return None;
        }
        let (id, suffix) = path.rsplit('/').next()?.split_once("_p")?;
        let page = suffix.split_once('.')?.0.parse::<u32>().ok()?;
        let work = id.parse::<u64>().ok()?;
        (
            "download.find_shared_asset",
            json!({
                "source":"pixiv", "workId":work.to_string(), "slot":format!("p{page}")
            }),
        )
    } else {
        (
            "booru_download.list",
            json!({"sourceId":source,"state":"COMPLETED"}),
        )
    };
    let raw = dispatch(method.into(), args.to_string());
    let reply: Value = serde_json::from_str(&raw).ok()?;
    if reply["ok"] == false {
        return None;
    }
    let data = reply.get("data").unwrap_or(&reply);
    if pixiv {
        let asset = &data["asset"];
        if asset["sourceUrl"].as_str()? != src {
            return None;
        }
        published(asset["path"].as_str()?, asset["sizeBytes"].as_u64())
    } else {
        data["items"].as_array()?.iter().find_map(|row| {
            if row["state"] != "COMPLETED" || row["sourceId"] != source || row["mediaUrl"] != src {
                return None;
            }
            published(
                row["destFilePath"].as_str()?,
                row["totalBytes"].as_u64().filter(|n| *n > 0),
            )
        })
    }
}

pub const BREEZE_SCHEME: &str = "venire-breeze://";

/// Returns true when `src` uses the custom `venire-breeze://` scheme.
pub fn is_breeze_scheme(src: &str) -> bool {
    src.trim()
        .get(..BREEZE_SCHEME.len())
        .is_some_and(|prefix| prefix.eq_ignore_ascii_case(BREEZE_SCHEME))
}

/// Validates a `venire-breeze://pic?d=<base64url>` reference without depending on
/// `breeze-core` or a base64 crate. Rejects whitespace, control chars, or missing `d=`.
pub fn is_valid_breeze_picture_url(src: &str) -> bool {
    let trimmed = src.trim();
    if !is_breeze_scheme(trimmed) || trimmed.chars().any(|c| c.is_whitespace() || c.is_control()) {
        return false;
    }
    let Some((_, rest)) = trimmed.split_once('?') else {
        return false;
    };
    let query = rest.split('#').next().unwrap_or(rest);
    let Some(encoded) = query.split('&').find_map(|pair| pair.strip_prefix("d=")) else {
        return false;
    };
    !encoded.is_empty()
        && encoded
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'='))
}

/// Framework-agnostic chapter stepping helper for ordered comic chapter queues.
/// Returns the neighbor chapter ID at `index + delta`, or `None` when out of bounds
/// or `current_chapter_id` is absent.
pub fn step_breeze_chapter<'a>(
    chapter_ids: &'a [String],
    current_chapter_id: &str,
    delta: i32,
) -> Option<&'a str> {
    if delta == 0 || chapter_ids.is_empty() {
        return None;
    }
    let pos = chapter_ids.iter().position(|id| id == current_chapter_id)?;
    let target = pos as isize + delta as isize;
    if target < 0 || target >= chapter_ids.len() as isize {
        return None;
    }
    Some(chapter_ids[target as usize].as_str())
}

pub fn resolve_image(
    src: &str,
    source_id: &str,
    dispatch: impl FnMut(String, String) -> String,
) -> Result<PathBuf, String> {
    resolve_image_with_scheme(src, source_id, dispatch, |_, _| None)
}

/// Resolves an image source to a local file path, allowing the host to intercept
/// custom schemes (such as `venire-breeze://`) without adding heavy crate deps here.
pub fn resolve_image_with_scheme(
    src: &str,
    source_id: &str,
    dispatch: impl FnMut(String, String) -> String,
    custom_scheme: impl FnMut(&str, &str) -> Option<Result<PathBuf, String>>,
) -> Result<PathBuf, String> {
    resolve_page_image(
        src,
        source_id,
        &BTreeMap::new(),
        false,
        dispatch,
        custom_scheme,
    )
}

pub fn resolve_page_image(
    src: &str,
    source_id: &str,
    headers: &BTreeMap<String, String>,
    thumbnail: bool,
    mut dispatch: impl FnMut(String, String) -> String,
    mut custom_scheme: impl FnMut(&str, &str) -> Option<Result<PathBuf, String>>,
) -> Result<PathBuf, String> {
    fn local(raw: &str) -> Result<PathBuf, String> {
        published(raw, None).ok_or_else(|| "Reader image file unavailable".into())
    }
    if let Some(result) = custom_scheme(src, source_id) {
        return result;
    }
    if src.starts_with("file://") || std::path::Path::new(src).is_absolute() {
        return local(src);
    }
    if !src.starts_with("https://") && !src.starts_with("http://") {
        return Err("Unsupported Reader image source".into());
    }
    let source = source_id.trim().to_ascii_lowercase();
    if !thumbnail && let Some(file) = downloaded_original(src, &source, &mut dispatch) {
        return Ok(file);
    }
    let (method, args) = if source.is_empty() || source == "pixiv" {
        ("media.fetch_image", json!({"url":src}))
    } else {
        let mut params = json!({"url":src,"sourceId":source});
        // Credentials stay in Ptilo. Never forward auth/cookie fields from a descriptor.
        let safe = headers
            .iter()
            .filter(|(k, v)| {
                matches!(
                    k.to_ascii_lowercase().as_str(),
                    "referer" | "origin" | "user-agent" | "accept"
                ) && !v.contains(['\r', '\n'])
            })
            .collect::<BTreeMap<_, _>>();
        if !safe.is_empty() {
            params["headers"] = json!(safe);
        }
        if thumbnail {
            params["isThumbnail"] = json!(true);
        }
        ("media.fetch_external_image", params)
    };
    let response: Value = serde_json::from_str(&dispatch(method.into(), args.to_string()))
        .map_err(|_| "Invalid Ptilo media response")?;
    if response["ok"] == false {
        return Err(format!("{method} failed"));
    }
    let data = response.get("data").unwrap_or(&response);
    local(data["path"].as_str().ok_or("Missing Ptilo cache path")?)
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "action", rename_all = "snake_case")]
pub enum ReaderProgressEvent {
    Open {
        key: String,
        requested: Option<u32>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        preview: Option<crate::reader_preview::DetailPreviewSelection>,
        count: Option<u32>,
        #[serde(default)]
        restored: Option<String>,
    },
    Page {
        key: String,
        page: u32,
    },
    ToggleBookmark {
        key: String,
        page: u32,
    },
}

impl ReaderProgressEvent {
    pub fn validate(&self) -> Result<(), StateError> {
        let key = match self {
            Self::Open { key, .. } | Self::Page { key, .. } | Self::ToggleBookmark { key, .. } => {
                key
            }
        };
        if key.trim().is_empty() {
            return Err(StateError::EmptyIdentifier {
                field: "reader_key".into(),
            });
        }
        Ok(())
    }
}

#[derive(Default, Debug, Clone)]
pub struct ReaderProgress {
    books: BTreeMap<String, ReaderProgressView>,
    active: String,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Default, Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReaderProgressView {
    pub key: String,
    pub page: u32,
    pub count: Option<u32>,
    pub bookmarks: Vec<u32>,
}

impl ReaderProgress {
    pub fn view(&self) -> ReaderProgressView {
        self.books.get(&self.active).cloned().unwrap_or_default()
    }

    pub fn apply(&mut self, event: ReaderProgressEvent) -> bool {
        if event.validate().is_err() {
            return false;
        }
        let before = self.view();
        match event {
            ReaderProgressEvent::Open {
                key,
                requested,
                preview,
                count,
                restored,
            } => {
                self.active.clone_from(&key);
                if let Some(raw) = restored
                    && let Ok(mut saved) = serde_json::from_str::<ReaderProgressView>(&raw)
                    && saved.key == key
                {
                    saved.bookmarks.sort_unstable();
                    saved.bookmarks.dedup();
                    self.books.insert(key.clone(), saved);
                }
                let book = self
                    .books
                    .entry(key.clone())
                    .or_insert_with(|| ReaderProgressView {
                        key,
                        ..Default::default()
                    });
                book.count = count;
                // A mapped preview wins even at page zero. Covers, samples
                // and multi-chapter feeds keep the normal resume target.
                book.page = preview
                    .and_then(|selection| selection.source_page(count?))
                    .or(requested)
                    .unwrap_or(book.page);
                if let Some(n) = count {
                    book.page = book.page.min(n.saturating_sub(1));
                    book.bookmarks.retain(|p| *p < n);
                }
            }
            ReaderProgressEvent::Page { key, page } if key == self.active => {
                if let Some(book) = self.books.get_mut(&key) {
                    book.page = book.count.map_or(page, |n| page.min(n.saturating_sub(1)));
                }
            }
            ReaderProgressEvent::ToggleBookmark { key, page } if key == self.active => {
                if let Some(book) = self.books.get_mut(&key)
                    && book.count.is_none_or(|n| page < n)
                {
                    match book.bookmarks.binary_search(&page) {
                        Ok(i) => {
                            book.bookmarks.remove(i);
                        }
                        Err(i) => book.bookmarks.insert(i, page),
                    }
                }
            }
            _ => return false,
        }
        before != self.view()
    }
}
