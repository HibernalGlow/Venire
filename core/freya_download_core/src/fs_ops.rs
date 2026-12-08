use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

use freya_core::{FreyaLayout, FreyaPlatform, resolve_host_root};

use crate::DownloadStoreError;

pub fn active_freya_layout() -> Option<FreyaLayout> {
    let env = std::env::vars().collect();
    let layout = resolve_host_root(FreyaPlatform::current()?, &env, None)
        .ok()
        .map(FreyaLayout::new)?;
    if layout.maintenance_barrier_path().exists() {
        return None;
    }
    Some(layout)
}

pub fn is_published_file(path: &Path) -> bool {
    fs::metadata(path).is_ok_and(|meta| meta.is_file() && meta.len() > 0)
}

pub fn extract_extension(input: &str) -> String {
    let cleaned = input
        .split(['?', '#'])
        .next()
        .unwrap_or(input)
        .rsplit('/')
        .next()
        .unwrap_or("");
    let ext = cleaned
        .rsplit_once('.')
        .map(|(_, e)| e.trim().to_ascii_lowercase())
        .filter(|e| !e.is_empty() && e.len() <= 8 && e.chars().all(|c| c.is_ascii_alphanumeric()));
    ext.unwrap_or_else(|| "bin".to_string())
}

pub fn normalize_format(raw: &str) -> String {
    let cleaned = raw.trim().trim_start_matches('.').to_ascii_lowercase();
    if !cleaned.is_empty()
        && cleaned.len() <= 8
        && cleaned.chars().all(|c| c.is_ascii_alphanumeric())
    {
        cleaned
    } else {
        "bin".to_string()
    }
}

pub fn asset_map_key(slot: &str, variant: &str) -> String {
    let slot_clean = slot.trim();
    let variant_clean = variant.trim();
    if variant_clean.is_empty() || variant_clean.eq_ignore_ascii_case("default") {
        slot_clean.to_string()
    } else {
        format!("{slot_clean}:{variant_clean}")
    }
}

pub fn shared_fallback_asset_path(
    layout: &FreyaLayout,
    source: &str,
    work_id: &str,
    slot: &str,
    format: &str,
) -> PathBuf {
    let ext = normalize_format(format);
    let dir = layout.shared_download_source_dir(source, work_id);
    if source.eq_ignore_ascii_case("pixiv") {
        if let Some(page_num) = slot
            .strip_prefix('p')
            .filter(|s| !s.is_empty() && s.chars().all(|c| c.is_ascii_digit()))
        {
            return dir.join(format!("{work_id}_p{page_num}.{ext}"));
        }
        if slot.eq_ignore_ascii_case("ugoira") {
            return dir.join(format!("ugoira_{work_id}.{ext}"));
        }
    }
    let safe_slot: String = slot
        .trim()
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
                c
            } else {
                '_'
            }
        })
        .collect();
    let stem = if safe_slot.is_empty() {
        "asset"
    } else {
        &safe_slot
    };
    dir.join(format!("{work_id}_{stem}.{ext}"))
}

pub fn atomic_write_bytes(
    final_path: &Path,
    bytes: &[u8],
    preserve_existing: bool,
) -> Result<u64, DownloadStoreError> {
    if bytes.is_empty() {
        return Err(DownloadStoreError::InvalidArgument(
            "cannot publish empty asset".into(),
        ));
    }
    let dir = final_path.parent().ok_or_else(|| {
        DownloadStoreError::InvalidArgument("target path has no parent directory".into())
    })?;
    fs::create_dir_all(dir)?;
    if preserve_existing && is_published_file(final_path) {
        return Ok(fs::metadata(final_path)?.len());
    }
    static SEQ: AtomicU64 = AtomicU64::new(0);
    let stage = dir.join(format!(
        ".part.{}.{}",
        std::process::id(),
        SEQ.fetch_add(1, Ordering::Relaxed)
    ));
    let outcome = (|| -> Result<u64, std::io::Error> {
        fs::write(&stage, bytes)?;
        if preserve_existing && is_published_file(final_path) {
            return Ok(fs::metadata(final_path)?.len());
        }
        if let Err(err) = fs::rename(&stage, final_path) {
            if preserve_existing && is_published_file(final_path) {
                return Ok(fs::metadata(final_path)?.len());
            }
            return Err(err);
        }
        Ok(fs::metadata(final_path)?.len())
    })();
    let _ = fs::remove_file(&stage);
    outcome.map_err(DownloadStoreError::Io)
}

pub fn atomic_copy_file(
    source_path: &Path,
    final_path: &Path,
    preserve_existing: bool,
) -> Result<u64, DownloadStoreError> {
    if !is_published_file(source_path) {
        return Err(DownloadStoreError::InvalidArgument(format!(
            "source file does not exist or is empty: {}",
            source_path.display()
        )));
    }
    if source_path == final_path {
        return Ok(fs::metadata(final_path)?.len());
    }
    let dir = final_path.parent().ok_or_else(|| {
        DownloadStoreError::InvalidArgument("target path has no parent directory".into())
    })?;
    fs::create_dir_all(dir)?;
    if preserve_existing && is_published_file(final_path) {
        return Ok(fs::metadata(final_path)?.len());
    }
    static COPY_SEQ: AtomicU64 = AtomicU64::new(0);
    let stage = dir.join(format!(
        ".part.copy.{}.{}",
        std::process::id(),
        COPY_SEQ.fetch_add(1, Ordering::Relaxed)
    ));
    let outcome = (|| -> Result<u64, std::io::Error> {
        fs::copy(source_path, &stage)?;
        if preserve_existing && is_published_file(final_path) {
            return Ok(fs::metadata(final_path)?.len());
        }
        if let Err(err) = fs::rename(&stage, final_path) {
            if preserve_existing && is_published_file(final_path) {
                return Ok(fs::metadata(final_path)?.len());
            }
            return Err(err);
        }
        Ok(fs::metadata(final_path)?.len())
    })();
    let _ = fs::remove_file(&stage);
    outcome.map_err(DownloadStoreError::Io)
}
