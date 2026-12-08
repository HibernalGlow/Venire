use std::collections::BTreeMap;
use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use freya_core::FreyaLayout;

use crate::fs_ops::{
    asset_map_key, atomic_write_bytes, extract_extension, is_published_file, normalize_format,
    shared_fallback_asset_path,
};
use crate::{
    DownloadStoreError, SHARED_DOWNLOAD_INDEX_VERSION, SharedAssetEntry, SharedMediaKind,
    SharedWorkDownloadIndex,
};

#[derive(Debug, Clone)]
pub struct RegisterAssetRequest<'a> {
    pub source: &'a str,
    pub work_id: &'a str,
    pub slot: &'a str,
    pub variant: &'a str,
    pub kind: SharedMediaKind,
    pub format: &'a str,
    pub path: &'a Path,
    pub source_url: Option<&'a str>,
}

pub fn read_work_index(
    layout: &FreyaLayout,
    source: &str,
    work_id: &str,
) -> Option<SharedWorkDownloadIndex> {
    let path = layout.shared_download_index_path(source, work_id);
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str::<SharedWorkDownloadIndex>(&raw).ok()
}

pub fn register_asset(
    layout: &FreyaLayout,
    req: RegisterAssetRequest<'_>,
) -> Result<Option<SharedAssetEntry>, DownloadStoreError> {
    let source = req.source.trim().to_ascii_lowercase();
    let work_id = req.work_id.trim();
    let slot = req.slot.trim();
    if source.is_empty() || work_id.is_empty() || slot.is_empty() {
        return Err(DownloadStoreError::InvalidArgument(
            "source, work_id, and slot must be non-empty".into(),
        ));
    }
    if !is_published_file(req.path) {
        return Ok(None);
    }
    let size_bytes = fs::metadata(req.path)?.len();
    let format = normalize_format(req.format);
    let variant = if req.variant.trim().is_empty() {
        format.as_str()
    } else {
        req.variant.trim()
    };
    let entry = SharedAssetEntry {
        slot: slot.to_string(),
        variant: variant.to_string(),
        kind: req.kind,
        format: format.clone(),
        path: req.path.to_string_lossy().into_owned(),
        size_bytes,
        updated_at_ms: now_unix_ms(),
        source_url: req
            .source_url
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty()),
    };

    let index_path = layout.shared_download_index_path(&source, work_id);
    let mut index = read_work_index(layout, &source, work_id).unwrap_or(SharedWorkDownloadIndex {
        version: SHARED_DOWNLOAD_INDEX_VERSION,
        source: source.clone(),
        work_id: work_id.to_string(),
        assets: BTreeMap::new(),
    });
    index.version = SHARED_DOWNLOAD_INDEX_VERSION;
    index
        .assets
        .insert(asset_map_key(slot, variant), entry.clone());
    let payload = serde_json::to_vec(&index)?;
    atomic_write_bytes(&index_path, &payload, false)?;

    if source == "pixiv"
        && let Ok(illust_id) = work_id.parse::<u64>()
        && let Some(page_num) = slot.strip_prefix('p').and_then(|s| s.parse::<usize>().ok())
    {
        let _ = mirror_legacy_pixiv_page_index(layout, illust_id, page_num, req.path);
    }

    Ok(Some(entry))
}

fn mirror_legacy_pixiv_page_index(
    layout: &FreyaLayout,
    illust_id: u64,
    page_index: usize,
    file_path: &Path,
) -> Result<(), DownloadStoreError> {
    let legacy_path = layout.shared_pixiv_index_path(illust_id);
    let mut pages = BTreeMap::<String, serde_json::Value>::new();
    if let Ok(raw) = fs::read_to_string(&legacy_path)
        && let Ok(json) = serde_json::from_str::<serde_json::Value>(&raw)
        && let Some(obj) = json.get("pages").and_then(serde_json::Value::as_object)
    {
        for (k, v) in obj {
            pages.insert(k.clone(), v.clone());
        }
    }
    pages.insert(
        page_index.to_string(),
        serde_json::Value::String(file_path.to_string_lossy().into_owned()),
    );
    let payload = serde_json::to_vec(&serde_json::json!({
        "illustId": illust_id,
        "pages": pages,
    }))?;
    let _ = atomic_write_bytes(&legacy_path, &payload, false)?;
    Ok(())
}

pub fn find_asset(
    layout: &FreyaLayout,
    source: &str,
    work_id: &str,
    slot: &str,
    preferred_formats: &[&str],
) -> Option<SharedAssetEntry> {
    let source_clean = source.trim().to_ascii_lowercase();
    let work_clean = work_id.trim();
    let slot_clean = slot.trim();
    if source_clean.is_empty() || work_clean.is_empty() || slot_clean.is_empty() {
        return None;
    }

    let wanted: Vec<String> = preferred_formats
        .iter()
        .map(|f| normalize_format(f))
        .filter(|f| f != "bin")
        .collect();

    if let Some(index) = read_work_index(layout, &source_clean, work_clean) {
        let matching: Vec<&SharedAssetEntry> = index
            .assets
            .values()
            .filter(|e| e.slot == slot_clean && is_published_file(Path::new(&e.path)))
            .collect();
        if !wanted.is_empty() {
            for fmt in &wanted {
                if let Some(hit) = matching.iter().find(|e| {
                    e.format.eq_ignore_ascii_case(fmt) || e.variant.eq_ignore_ascii_case(fmt)
                }) {
                    return Some((*hit).clone());
                }
            }
        }
        if wanted.is_empty()
            && let Some(best) = matching.into_iter().max_by_key(|e| e.updated_at_ms)
        {
            return Some(best.clone());
        }
    }

    if source_clean == "pixiv"
        && let Ok(illust_id) = work_clean.parse::<u64>()
        && let Some(page_num) = slot_clean
            .strip_prefix('p')
            .filter(|s| s.chars().all(|c| c.is_ascii_digit()))
        && let Ok(raw) = fs::read_to_string(layout.shared_pixiv_index_path(illust_id))
        && let Ok(json) = serde_json::from_str::<serde_json::Value>(&raw)
        && let Some(path_str) = json
            .get("pages")
            .and_then(|p| p.get(page_num))
            .and_then(serde_json::Value::as_str)
    {
        let p = Path::new(path_str);
        if is_published_file(p) {
            let ext = extract_extension(path_str);
            if wanted.is_empty() || wanted.iter().any(|w| w.eq_ignore_ascii_case(&ext)) {
                return Some(entry_from_disk_path(slot_clean, &ext, p));
            }
        }
    }

    let probe_formats: Vec<String> = if !wanted.is_empty() {
        wanted
    } else if slot_clean.eq_ignore_ascii_case("ugoira") {
        vec!["gif".into(), "mp4".into(), "webp".into(), "zip".into()]
    } else if slot_clean.eq_ignore_ascii_case("video") {
        vec!["mp4".into(), "webm".into(), "mov".into(), "mkv".into()]
    } else {
        vec!["jpg".into(), "png".into(), "webp".into(), "gif".into(), "mp4".into()]
    };
    for fmt in probe_formats {
        let candidate =
            shared_fallback_asset_path(layout, &source_clean, work_clean, slot_clean, &fmt);
        if is_published_file(&candidate) {
            return Some(entry_from_disk_path(slot_clean, &fmt, &candidate));
        }
    }
    None
}

pub fn list_work_assets(
    layout: &FreyaLayout,
    source: &str,
    work_id: &str,
) -> Vec<SharedAssetEntry> {
    let source_clean = source.trim().to_ascii_lowercase();
    let work_clean = work_id.trim();
    let Some(index) = read_work_index(layout, &source_clean, work_clean) else {
        return Vec::new();
    };
    index
        .assets
        .into_values()
        .filter(|e| is_published_file(Path::new(&e.path)))
        .collect()
}

fn entry_from_disk_path(slot: &str, format: &str, path: &Path) -> SharedAssetEntry {
    let size_bytes = fs::metadata(path).map(|m| m.len()).unwrap_or(0);
    SharedAssetEntry {
        slot: slot.to_string(),
        variant: format.to_string(),
        kind: SharedMediaKind::from_extension(format),
        format: format.to_string(),
        path: path.to_string_lossy().into_owned(),
        size_bytes,
        updated_at_ms: 0,
        source_url: None,
    }
}

fn now_unix_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}
