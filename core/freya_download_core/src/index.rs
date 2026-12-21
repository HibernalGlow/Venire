use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};

use freya_core::FreyaLayout;

use crate::fs_ops::{
    asset_map_key, atomic_write_bytes, extract_extension, is_published_file, normalize_format,
    shared_fallback_asset_path,
};
use crate::roots::{load_download_roots, match_root_for_path, resolve_asset_disk_path};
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

// Lock a separate file so replacing the published index does not release
// the lock while another download is merging its asset into the same work.
fn lock_work_index(index_path: &Path) -> Result<fs::File, DownloadStoreError> {
    let lock_path = index_path.with_extension("lock");
    if let Some(parent) = lock_path.parent() {
        fs::create_dir_all(parent)?;
    }
    let lock = fs::OpenOptions::new()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(lock_path)?;
    lock.lock()?;
    Ok(lock)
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
    let matched_root = load_download_roots(layout)
        .ok()
        .and_then(|reg| match_root_for_path(&reg, req.path));
    let (root_id, relative_path) = match matched_root {
        Some((rid, rel)) => (Some(rid), Some(rel)),
        None => (None, None),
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
        root_id,
        relative_path,
        content_uri: None,
    };

    let index_path = layout.shared_download_index_path(&source, work_id);
    let _lock = lock_work_index(&index_path)?;
    let mut index = read_work_index(layout, &source, work_id).unwrap_or(SharedWorkDownloadIndex {
        version: SHARED_DOWNLOAD_INDEX_VERSION,
        source: source.clone(),
        work_id: work_id.to_string(),
        assets: BTreeMap::new(),
        metadata: None,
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

pub fn save_work_metadata(
    layout: &FreyaLayout,
    source: &str,
    work_id: &str,
    mut metadata: SharedWorkMetadata,
) -> Result<SharedWorkMetadata, DownloadStoreError> {
    let source_clean = source.trim().to_ascii_lowercase();
    let work_clean = work_id.trim();
    if source_clean.is_empty() || work_clean.is_empty() {
        return Err(DownloadStoreError::InvalidArgument(
            "source and work_id must be non-empty".into(),
        ));
    }
    metadata.source = source_clean.clone();
    metadata.work_id = work_clean.to_string();
    if metadata.updated_at_ms <= 0 {
        metadata.updated_at_ms = now_unix_ms();
    }
    let index_path = layout.shared_download_index_path(&source_clean, work_clean);
    let _lock = lock_work_index(&index_path)?;
    let mut index =
        read_work_index(layout, &source_clean, work_clean).unwrap_or(SharedWorkDownloadIndex {
            version: SHARED_DOWNLOAD_INDEX_VERSION,
            source: source_clean,
            work_id: work_clean.to_string(),
            assets: BTreeMap::new(),
            metadata: None,
        });
    index.version = SHARED_DOWNLOAD_INDEX_VERSION;
    index.metadata = Some(metadata.clone());
    let payload = serde_json::to_vec(&index)?;
    atomic_write_bytes(&index_path, &payload, false)?;
    Ok(metadata)
}

pub fn read_work_metadata(
    layout: &FreyaLayout,
    source: &str,
    work_id: &str,
) -> Option<SharedWorkMetadata> {
    let source_clean = source.trim().to_ascii_lowercase();
    let work_clean = work_id.trim();
    if source_clean.is_empty() || work_clean.is_empty() {
        return None;
    }
    read_work_index(layout, &source_clean, work_clean)?.metadata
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

    let registry = load_download_roots(layout).ok();

    if let Some(index) = read_work_index(layout, &source_clean, work_clean) {
        let matching: Vec<SharedAssetEntry> = index
            .assets
            .values()
            .filter(|e| e.slot == slot_clean)
            .filter_map(|e| resolve_published_entry(e, registry.as_ref()))
            .collect();
        if !wanted.is_empty() {
            for fmt in &wanted {
                if let Some(hit) = matching.iter().find(|e| {
                    e.format.eq_ignore_ascii_case(fmt) || e.variant.eq_ignore_ascii_case(fmt)
                }) {
                    return Some(hit.clone());
                }
            }
        }
        if wanted.is_empty()
            && let Some(best) = matching.into_iter().max_by_key(|e| e.updated_at_ms)
        {
            return Some(best);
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
        vec![
            "jpg".into(),
            "png".into(),
            "webp".into(),
            "gif".into(),
            "mp4".into(),
        ]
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
    let registry = load_download_roots(layout).ok();
    index
        .assets
        .into_values()
        .filter_map(|e| resolve_published_entry(&e, registry.as_ref()))
        .collect()
}

/// Scans `.freya/shared/metadata/downloads/<source>/*.json` and returns every
/// work index that currently has at least one published on-disk asset.
pub fn list_all_work_indices(layout: &FreyaLayout) -> Vec<SharedWorkDownloadIndex> {
    let root = layout.shared_metadata_dir().join("downloads");
    let Ok(sources) = fs::read_dir(&root) else {
        return Vec::new();
    };
    let registry = load_download_roots(layout).ok();
    let mut out = Vec::new();
    for source_entry in sources.flatten() {
        let source_path = source_entry.path();
        if !source_path.is_dir() {
            continue;
        }
        let Ok(files) = fs::read_dir(&source_path) else {
            continue;
        };
        for file_entry in files.flatten() {
            let file_path = file_entry.path();
            if !file_path.is_file() {
                continue;
            }
            let Some(ext) = file_path.extension().and_then(|s| s.to_str()) else {
                continue;
            };
            if !ext.eq_ignore_ascii_case("json") {
                continue;
            }
            let Ok(raw) = fs::read_to_string(&file_path) else {
                continue;
            };
            let Ok(mut index) = serde_json::from_str::<SharedWorkDownloadIndex>(&raw) else {
                continue;
            };
            let mut resolved_assets = BTreeMap::new();
            for (k, asset) in index.assets {
                if let Some(resolved) = resolve_published_entry(&asset, registry.as_ref()) {
                    resolved_assets.insert(k, resolved);
                }
            }
            index.assets = resolved_assets;
            if index.assets.is_empty() {
                continue;
            }
            out.push(index);
        }
    }
    out
}

fn resolve_published_entry(
    entry: &SharedAssetEntry,
    registry: Option<&crate::roots::DownloadRootsRegistry>,
) -> Option<SharedAssetEntry> {
    if let Some(disk_path) = resolve_asset_disk_path(entry, registry)
        && is_published_file(&disk_path)
    {
        let mut out = entry.clone();
        out.path = disk_path.to_string_lossy().into_owned();
        return Some(out);
    }
    if entry
        .content_uri
        .as_deref()
        .is_some_and(|u| !u.trim().is_empty())
    {
        return Some(entry.clone());
    }
    None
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
        root_id: None,
        relative_path: None,
        content_uri: None,
    }
}

fn now_unix_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

const XMP_HEADER: &[u8] = b"http://ns.adobe.com/xap/1.0/\0";
const MAX_XMP_IMAGE_BYTES: u64 = 32 * 1024 * 1024;
const XMP_HEADER_SCAN_BYTES: usize = 65_536;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct SharedWorkTag {
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub translated_name: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct SharedWorkMetadata {
    pub work_id: String,
    #[serde(default)]
    pub source: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub caption: String,
    #[serde(default)]
    pub author_id: String,
    #[serde(default)]
    pub author_name: String,
    #[serde(default)]
    pub author_account: String,
    #[serde(default)]
    pub author_avatar_url: String,
    #[serde(default)]
    pub tags: Vec<SharedWorkTag>,
    #[serde(default)]
    pub work_type: String,
    #[serde(default)]
    pub page_count: u32,
    #[serde(default)]
    pub width: u32,
    #[serde(default)]
    pub height: u32,
    #[serde(default)]
    pub total_bookmarks: u64,
    #[serde(default)]
    pub total_views: u64,
    #[serde(default)]
    pub create_date: String,
    #[serde(default)]
    pub is_r18: bool,
    #[serde(default)]
    pub is_ai: bool,
    #[serde(default)]
    pub source_url: String,
    #[serde(default)]
    pub preview_url: String,
    #[serde(default)]
    pub page_urls: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub series_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub series_title: Option<String>,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub downloaded_by: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub origin_tags: Vec<String>,
    #[serde(default)]
    pub updated_at_ms: i64,
}

impl SharedWorkMetadata {
    pub fn canonical_source_url(&self) -> String {
        let trimmed = self.source_url.trim();
        if !trimmed.is_empty() {
            return trimmed.to_string();
        }
        if self.source.eq_ignore_ascii_case("pixiv") || self.source.trim().is_empty() {
            format!("https://www.pixiv.net/artworks/{}", self.work_id.trim())
        } else {
            String::new()
        }
    }

    pub fn tag_names(&self) -> Vec<String> {
        let mut out = Vec::new();
        for tag in &self.tags {
            let clean = tag.name.trim();
            if !clean.is_empty() && !out.iter().any(|existing: &String| existing == clean) {
                out.push(clean.to_string());
            }
        }
        out
    }
}

/// Formats artwork metadata in the exact sidecar `.txt` schema shared by
/// Pixiv-Shaft (`IllustCaptionExporter.kt`) and PARFAIT (`caption_exporter.dart`).
pub fn format_caption_txt(meta: &SharedWorkMetadata) -> String {
    let mut lines = Vec::new();
    lines.push(format!("标题：{}", meta.title.trim()));
    if !meta.author_name.trim().is_empty() {
        lines.push(format!("作者：{}", meta.author_name.trim()));
    }
    if !meta.author_id.trim().is_empty() {
        lines.push(format!("作者ID：{}", meta.author_id.trim()));
    }
    if !meta.work_id.trim().is_empty() {
        lines.push(format!("作品ID：{}", meta.work_id.trim()));
    }
    let link = meta.canonical_source_url();
    if !link.is_empty() {
        lines.push(format!("作品链接：{link}"));
    }
    let tags = meta.tag_names();
    if !tags.is_empty() {
        lines.push(format!("标签：{}", tags.join(", ")));
    }
    let cleaned_caption = normalize_caption_breaks(&meta.caption);
    if !cleaned_caption.is_empty() {
        lines.push(format!("简介：\n{cleaned_caption}"));
    }
    lines.join("\n\n")
}

fn normalize_caption_breaks(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    let mut rest = raw;
    while !rest.is_empty() {
        if let Some(pos) = rest.find('<') {
            out.push_str(&rest[..pos]);
            let after_lt = &rest[pos..];
            if let Some(end) = after_lt.find('>') {
                let tag = after_lt[1..end].trim().to_ascii_lowercase();
                if tag == "br" || tag == "br/" || tag == "br /" {
                    out.push('\n');
                } else {
                    out.push_str(&after_lt[..=end]);
                }
                rest = &after_lt[end + 1..];
            } else {
                out.push_str(after_lt);
                break;
            }
        } else {
            out.push_str(rest);
            break;
        }
    }
    out.trim().to_string()
}

/// Writes the Shaft & PARFAIT compatible `<stem>.txt` sidecar right next to `image_path`.
pub fn export_caption_sidecar(
    image_path: &Path,
    meta: &SharedWorkMetadata,
) -> Result<PathBuf, DownloadStoreError> {
    let txt_path = image_path.with_extension("txt");
    let content = format_caption_txt(meta);
    atomic_write_bytes(&txt_path, content.as_bytes(), false)?;
    Ok(txt_path)
}

/// Injects Pixiv-Shaft compatible XMP `dc:subject` keywords into a JPEG image
/// as an independent APP1 segment right after the SOI (`FF D8`) marker.
pub fn inject_jpeg_xmp_keywords(
    image_path: &Path,
    tags: &[String],
) -> Result<bool, DownloadStoreError> {
    let ext = image_path
        .extension()
        .and_then(|s| s.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();
    if ext != "jpg" && ext != "jpeg" {
        return Ok(false);
    }
    let mut clean_tags: Vec<String> = Vec::new();
    for raw in tags {
        let trimmed = raw.trim();
        if !trimmed.is_empty() && !clean_tags.iter().any(|t| t == trimmed) {
            clean_tags.push(trimmed.to_string());
        }
    }
    if clean_tags.is_empty() {
        return Ok(false);
    }
    let meta = fs::metadata(image_path)?;
    if meta.len() < 4 || meta.len() > MAX_XMP_IMAGE_BYTES {
        return Ok(false);
    }
    let original = fs::read(image_path)?;
    if original.len() < 4 || original[0] != 0xFF || original[1] != 0xD8 {
        return Ok(false);
    }
    let scan_end = original.len().min(XMP_HEADER_SCAN_BYTES);
    if contains_subsequence(&original[..scan_end], XMP_HEADER) {
        return Ok(false);
    }
    let xmp_xml = build_xmp_packet(&clean_tags);
    let xmp_bytes = xmp_xml.as_bytes();
    let payload_len = XMP_HEADER.len() + xmp_bytes.len();
    let segment_len = payload_len + 2;
    if segment_len > u16::MAX as usize {
        return Ok(false);
    }
    let mut output = Vec::with_capacity(original.len() + 2 + segment_len);
    output.extend_from_slice(&original[..2]);
    output.push(0xFF);
    output.push(0xE1);
    output.push(((segment_len >> 8) & 0xFF) as u8);
    output.push((segment_len & 0xFF) as u8);
    output.extend_from_slice(XMP_HEADER);
    output.extend_from_slice(xmp_bytes);
    output.extend_from_slice(&original[2..]);
    atomic_write_bytes(image_path, &output, false)?;
    Ok(true)
}

fn build_xmp_packet(tags: &[String]) -> String {
    let mut items = String::new();
    for tag in tags {
        items.push_str("<rdf:li>");
        items.push_str(&escape_xml(tag));
        items.push_str("</rdf:li>");
    }
    format!(
        "<?xpacket begin=\"\u{feff}\" id=\"W5M0MpCehiHzreSzNTczkc9d\"?>\
<x:xmpmeta xmlns:x=\"adobe:ns:meta/\">\
<rdf:RDF xmlns:rdf=\"http://www.w3.org/1999/02/22-rdf-syntax-ns#\">\
<rdf:Description rdf:about=\"\" xmlns:dc=\"http://purl.org/dc/elements/1.1/\">\
<dc:subject><rdf:Bag>{items}</rdf:Bag></dc:subject>\
</rdf:Description>\
</rdf:RDF>\
</x:xmpmeta>\
<?xpacket end=\"w\"?>"
    )
}

fn escape_xml(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            other => out.push(other),
        }
    }
    out
}

fn contains_subsequence(haystack: &[u8], needle: &[u8]) -> bool {
    if needle.is_empty() || haystack.len() < needle.len() {
        return false;
    }
    haystack.windows(needle.len()).any(|w| w == needle)
}
