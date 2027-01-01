//! Zero-copy image resolution for `venire-breeze://pic?d=<base64url>` references.
//!
//! Resolution priority:
//! 1. Local downloaded chapter file matching Breeze's canonical `paths::encode_path` layout.
//! 2. Rossi's DownloadAssetStore layout under `<rossi>/cache/`.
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
    if !pic.path.trim().is_empty()
        && !pic.cartoon_id.is_empty()
        && let Ok(path) = paths::download_asset_path(
            cache_dir,
            &pic.plugin_id,
            &pic.cartoon_id,
            chapter_key(pic),
            &pic.path,
        )
    {
        return path;
    }
    // Some plugins return only URLs. They have no upstream asset key.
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

fn chapter_key(pic: &BreezePictureRef) -> &str {
    if pic.storage_chapter_id.is_empty() {
        &pic.chapter_id
    } else {
        &pic.storage_chapter_id
    }
}

fn find_shared_file(root: &Path, pic: &BreezePictureRef) -> Option<PathBuf> {
    if pic.cartoon_id.is_empty() || pic.path.is_empty() {
        return None;
    }
    if let Some(shared) =
        crate::rossi::shared_page(root, &pic.plugin_id, &pic.cartoon_id, chapter_key(pic), &pic.path)
    {
        return Some(shared);
    }
    let canonical = root.canonicalize().ok()?;
    for chapter in [chapter_key(pic), &pic.chapter_id] {
        let candidate =
            paths::download_asset_path(root, &pic.plugin_id, &pic.cartoon_id, chapter, &pic.path)
                .ok()?;
        if crate::rossi::valid_file(&canonical, &candidate) {
            return Some(candidate);
        }
        if chapter == pic.chapter_id {
            break;
        }
    }
    None
}

pub async fn resolve_breeze_picture_async(raw_url: &str) -> Result<PathBuf> {
    let pic = decode_breeze_picture_url(raw_url)?;
    let st = storage::current()?;
    if let Some(local) =
        find_shared_file(&st.downloads_dir, &pic).or_else(|| find_shared_file(&st.cache_dir, &pic))
    {
        return Ok(local);
    }
    let cache_file = cache_path_for(&st.cache_dir, &pic);
    if crate::rossi::valid_file(&st.cache_dir.canonicalize()?, &cache_file) {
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
    let parent = cache_file.parent().context("missing cache directory")?;
    let mut target = st.cache_dir.clone();
    for part in parent.strip_prefix(&st.cache_dir)?.components() {
        target.push(part);
        std::fs::create_dir_all(&target)?;
        anyhow::ensure!(
            target.symlink_metadata()?.is_dir(),
            "invalid Rossi cache directory"
        );
    }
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
