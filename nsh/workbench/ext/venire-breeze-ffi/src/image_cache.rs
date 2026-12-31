//! Zero-copy image resolution for `venire-breeze://pic?d=<base64url>` references.
//!
//! Resolution priority:
//! 1. Local downloaded chapter file matching Breeze's canonical `paths::encode_path` layout.
//! 2. Disk image cache under `<rossi>/cache/images/`.
//! 3. `breeze_core::qjs::qjs_fetch_image` + optional JM deobfuscation (`decode::deobfuscate_image_bytes`).
//!
//! Only local filesystem paths cross back to `venire-reader`; pixels never enter JS/JSON.

use std::path::{Path, PathBuf};

use anyhow::{Context, Result, anyhow, bail};
use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use breeze_core::{decode, paths, qjs};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use xxhash_rust::xxh3::xxh3_128;

use crate::storage;

pub const BREEZE_PICTURE_SCHEME: &str = "venire-breeze://";

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
pub struct BreezePictureRef {
    #[serde(rename = "p", default)]
    pub plugin_id: String,
    #[serde(rename = "u", default)]
    pub url: String,
    #[serde(rename = "k", default)]
    pub path: String,
    #[serde(rename = "c", default)]
    pub cartoon_id: String,
    #[serde(rename = "e", default)]
    pub chapter_id: String,
    #[serde(rename = "s", default)]
    pub storage_chapter_id: String,
    #[serde(rename = "t", default = "default_picture_type")]
    pub picture_type: String,
    #[serde(rename = "x", default)]
    pub extern_data: Value,
}

fn default_picture_type() -> String {
    "cover".to_string()
}

pub fn is_breeze_picture_url(raw: &str) -> bool {
    raw.trim()
        .to_ascii_lowercase()
        .starts_with(BREEZE_PICTURE_SCHEME)
}

pub fn decode_breeze_picture_url(raw: &str) -> Result<BreezePictureRef> {
    let trimmed = raw.trim();
    if !is_breeze_picture_url(trimmed) {
        bail!("not a venire-breeze:// URL: {trimmed}");
    }
    let q_idx = trimmed
        .find('?')
        .ok_or_else(|| anyhow!("venire-breeze URL missing query string"))?;
    let rest = &trimmed[q_idx + 1..];
    let query = rest.split('#').next().unwrap_or(rest);
    let encoded = query
        .split('&')
        .find_map(|pair| pair.strip_prefix("d="))
        .ok_or_else(|| anyhow!("venire-breeze URL missing 'd' parameter"))?;
    let unpadded = encoded.trim_end_matches('=');
    let bytes = URL_SAFE_NO_PAD
        .decode(unpadded.as_bytes())
        .context("decode base64url payload")?;
    let pic: BreezePictureRef =
        serde_json::from_slice(&bytes).context("parse BreezePictureRef JSON")?;
    if pic.plugin_id.trim().is_empty() {
        bail!("BreezePictureRef missing plugin_id");
    }
    Ok(pic)
}

pub fn cache_path_for(cache_dir: &Path, pic: &BreezePictureRef) -> PathBuf {
    let key_material = format!(
        "{}|{}|{}|{}|{}|{}",
        pic.plugin_id, pic.cartoon_id, pic.chapter_id, pic.picture_type, pic.url, pic.path
    );
    let hash = xxh3_128(key_material.as_bytes());
    let ext = guess_extension(&pic.url, &pic.path);
    cache_dir.join(format!("bz_{hash:032x}.{ext}"))
}

fn guess_extension(url: &str, path: &str) -> &'static str {
    let candidate = if !path.is_empty() { path } else { url };
    let clean = candidate.split(['?', '#']).next().unwrap_or(candidate);
    let lower = clean.to_ascii_lowercase();
    if lower.ends_with(".png") {
        "png"
    } else if lower.ends_with(".webp") {
        "webp"
    } else if lower.ends_with(".gif") {
        "gif"
    } else if lower.ends_with(".avif") {
        "avif"
    } else if lower.ends_with(".jxl") {
        "jxl"
    } else {
        "jpg"
    }
}

fn try_find_downloaded_file(downloads_dir: &Path, pic: &BreezePictureRef) -> Option<PathBuf> {
    if pic.cartoon_id.is_empty() || pic.chapter_id.is_empty() {
        return None;
    }
    let file_hint = if !pic.path.is_empty() {
        &pic.path
    } else if !pic.url.is_empty() {
        &pic.url
    } else {
        return None;
    };
    let name = paths::normalize_stored_asset_path(file_hint).ok()?;
    let chapter = if !pic.storage_chapter_id.is_empty() {
        &pic.storage_chapter_id
    } else {
        &pic.chapter_id
    };
    let candidate = downloads_dir
        .join(paths::encode_path(&pic.plugin_id))
        .join(paths::encode_path(&pic.cartoon_id))
        .join(paths::encode_path(chapter))
        .join(paths::encode_path(&name));
    if !paths::is_within_root(downloads_dir, &candidate) {
        return None;
    }
    if candidate.is_file() && candidate.metadata().is_ok_and(|m| m.len() > 0) {
        return Some(candidate);
    }
    None
}

pub async fn resolve_breeze_picture_async(raw_url: &str) -> Result<PathBuf> {
    let pic = decode_breeze_picture_url(raw_url)?;
    let st = storage::current()?;
    if let Some(local) = try_find_downloaded_file(&st.downloads_dir, &pic) {
        return Ok(local);
    }
    let cache_file = cache_path_for(&st.cache_dir, &pic);
    if cache_file.is_file() && cache_file.metadata().is_ok_and(|m| m.len() > 0) {
        return Ok(cache_file);
    }
    let args = json!({
        "url": pic.url,
        "timeoutMs": 30000,
        "path": pic.path,
        "cartoonId": pic.cartoon_id,
        "chapterId": pic.chapter_id,
        "pictureType": pic.picture_type,
        "extern": pic.extern_data,
    });
    crate::ensure_runtime_loaded(&pic.plugin_id).await?;
    let raw_cbor = qjs::qjs_fetch_image(
        pic.plugin_id.clone(),
        format!("pic:{}:{}", pic.plugin_id, pic.cartoon_id),
        false,
        None,
        None,
        "fetchImageBytes".to_string(),
        args.to_string(),
    )
    .await?;
    let fetched = qjs::decode_fetch_image_result(&raw_cbor)?;
    if let Some(err) = fetched.error {
        bail!("plugin image fetch failed: {err}");
    }
    if fetched.bytes.is_empty() {
        bail!("plugin image fetch returned empty bytes");
    }
    let final_bytes = maybe_deobfuscate(&pic, fetched.bytes)?;
    // A card and its detail may be fetching the same picture concurrently.
    static NEXT: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
    let seq = NEXT.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    let tmp = cache_file.with_extension(format!("{}-{seq}.part", std::process::id()));
    tokio::fs::write(&tmp, &final_bytes)
        .await
        .with_context(|| format!("write temp image {}", tmp.display()))?;
    tokio::fs::rename(&tmp, &cache_file)
        .await
        .with_context(|| format!("commit cached image {}", cache_file.display()))?;
    Ok(cache_file)
}

fn maybe_deobfuscate(pic: &BreezePictureRef, bytes: Vec<u8>) -> Result<Vec<u8>> {
    let needs_jm_scramble = pic
        .extern_data
        .get("jmScramble")
        .and_then(Value::as_bool)
        .unwrap_or(false)
        || pic.plugin_id.to_ascii_lowercase().contains("jm");
    if needs_jm_scramble && let Ok(chapter_id) = pic.chapter_id.parse::<i32>() {
        return decode::deobfuscate_image_bytes(bytes, chapter_id, &pic.url);
    }
    Ok(bytes)
}

/// Synchronous entry point called directly from `venire-reader`'s I/O worker thread.
pub fn resolve_breeze_picture_sync(raw_url: &str) -> Result<PathBuf, String> {
    let rt = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .map_err(|e| format!("failed to build picture resolver runtime: {e}"))?;
    rt.block_on(resolve_breeze_picture_async(raw_url))
        .map_err(|e| e.to_string())
}
