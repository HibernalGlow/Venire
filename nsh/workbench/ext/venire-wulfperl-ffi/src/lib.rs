//! Precompiled C-ABI shared library (`libvenire_wulfperl_ffi.dylib`) wrapping
//! Venire's `wulfperl` local media/archive engine and `skwir` (`local_tags` /
//! TagSpaces / name-tags) so `nsh dev` and `nsh test` never recompile 250+ crates.

use std::ffi::{CStr, CString, c_char};
use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

const DEMO_CBZ_PATH: &str = concat!(
    env!("CARGO_MANIFEST_DIR"),
    "/../../../spikes/reader-gpu/fixtures/demo.cbz"
);

/// Dispatches a JSON request to Wulfperl + Skwir and returns a heap-allocated C string.
/// Caller MUST free the returned pointer using `venire_wulfperl_free_string`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_wulfperl_dispatch_json(
    method: *const c_char,
    params_json: *const c_char,
) -> *mut c_char {
    let method_str = if method.is_null() {
        ""
    } else {
        // SAFETY: Caller passes a valid NUL-terminated UTF-8 C string.
        unsafe { CStr::from_ptr(method) }.to_str().unwrap_or("")
    };
    let params_str = if params_json.is_null() {
        "{}"
    } else {
        // SAFETY: Caller passes a valid NUL-terminated UTF-8 C string.
        unsafe { CStr::from_ptr(params_json) }.to_str().unwrap_or("{}")
    };

    let response = dispatch_internal(method_str, params_str);
    CString::new(response)
        .unwrap_or_else(|_| CString::new("{\"ok\":false,\"code\":\"NUL_IN_RESPONSE\"}").unwrap())
        .into_raw()
}

/// Frees a C string previously returned by `venire_wulfperl_dispatch_json`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn venire_wulfperl_free_string(ptr: *mut c_char) {
    if !ptr.is_null() {
        // SAFETY: `ptr` was created by `CString::into_raw` in `venire_wulfperl_dispatch_json`.
        unsafe {
            drop(CString::from_raw(ptr));
        }
    }
}

pub fn dispatch_internal(method: &str, params_json: &str) -> String {
    match method {
        "status" => status_blocking(),
        "available_roots" => available_roots_blocking(),
        "list_directory" => {
            #[derive(Deserialize)]
            #[serde(rename_all = "camelCase")]
            struct P {
                path: String,
                #[serde(default)]
                show_hidden: bool,
            }
            match serde_json::from_str::<P>(params_json) {
                Ok(p) => list_directory_blocking(&p.path, p.show_hidden),
                Err(e) => err_json("INVALID_PARAMS", &e.to_string()),
            }
        }
        "tag_index" => {
            #[derive(Deserialize)]
            #[serde(rename_all = "camelCase")]
            struct P {
                root: String,
                #[serde(default)]
                query: String,
                #[serde(default = "default_limit")]
                limit: u32,
            }
            fn default_limit() -> u32 {
                24
            }
            match serde_json::from_str::<P>(params_json) {
                Ok(p) => tag_index_blocking(&p.root, &p.query, p.limit),
                Err(e) => err_json("INVALID_PARAMS", &e.to_string()),
            }
        }
        "edit_tag" => {
            #[derive(Deserialize)]
            #[serde(rename_all = "camelCase")]
            struct P {
                path: String,
                tag: String,
                add: bool,
            }
            match serde_json::from_str::<P>(params_json) {
                Ok(p) => edit_tag_blocking(&p.path, &p.tag, p.add),
                Err(e) => err_json("INVALID_PARAMS", &e.to_string()),
            }
        }
        "open_source" => {
            #[derive(Deserialize)]
            #[serde(rename_all = "camelCase")]
            struct P {
                path: String,
            }
            match serde_json::from_str::<P>(params_json) {
                Ok(p) => open_source_blocking(&p.path),
                Err(e) => err_json("INVALID_PARAMS", &e.to_string()),
            }
        }
        "render_page" => {
            #[derive(Deserialize)]
            #[serde(rename_all = "camelCase")]
            struct P {
                path: String,
                #[serde(default)]
                page_index: u32,
                #[serde(default = "default_width")]
                max_width: u32,
            }
            fn default_width() -> u32 {
                1600
            }
            match serde_json::from_str::<P>(params_json) {
                Ok(p) => render_page_blocking(&p.path, p.page_index, p.max_width),
                Err(e) => err_json("INVALID_PARAMS", &e.to_string()),
            }
        }
        other => err_json("UNKNOWN_METHOD", &format!("unknown method: {other}")),
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StatusResp {
    ok: bool,
    available: bool,
    engine: &'static str,
    demo_archive_path: Option<String>,
    cache_dir: String,
    skwir_enabled: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RootItemDto {
    label: String,
    path: String,
    kind: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RootsResp {
    ok: bool,
    roots: Vec<RootItemDto>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TagDto {
    raw: String,
    text: String,
    short: String,
    in_sidecar: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct FileEntryDto {
    path: String,
    name: String,
    is_dir: bool,
    is_archive: bool,
    is_image: bool,
    is_video: bool,
    is_audio: bool,
    size: u64,
    modified_secs: i64,
    has_children: bool,
    preview_uri: Option<String>,
    tags: Vec<TagDto>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ListDirResp {
    ok: bool,
    path: String,
    parent_path: Option<String>,
    entries: Vec<FileEntryDto>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TagFacetDto {
    raw: String,
    text: String,
    short: String,
    count: u32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TagIndexResp {
    ok: bool,
    root: String,
    indexed_entries: usize,
    total_files: usize,
    unique_tags: usize,
    source: String,
    has_fulltext: bool,
    facets: Vec<TagFacetDto>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct EditTagResp {
    ok: bool,
    path: String,
    tags: Vec<TagDto>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PageItemDto {
    index: usize,
    name: String,
    size: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct OpenSourceResp {
    ok: bool,
    path: String,
    name: String,
    kind: String,
    page_count: usize,
    total_bytes: u64,
    pages: Vec<PageItemDto>,
    tags: Vec<TagDto>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RenderPageResp {
    ok: bool,
    uri: String,
    width: u32,
    height: u32,
    page_name: String,
    page_index: usize,
    page_count: usize,
}

#[derive(Serialize)]
struct ErrResp<'a> {
    ok: bool,
    code: &'a str,
    message: &'a str,
}

fn err_json(code: &str, message: &str) -> String {
    serde_json::to_string(&ErrResp {
        ok: false,
        code,
        message,
    })
    .unwrap_or_else(|_| "{\"ok\":false}".to_owned())
}

fn status_blocking() -> String {
    let demo = demo_archive_path();
    let cache = cache_dir_path();
    serde_json::to_string(&StatusResp {
        ok: true,
        available: true,
        engine: "wulfperl+skwir",
        demo_archive_path: demo,
        cache_dir: cache.to_string_lossy().into_owned(),
        skwir_enabled: wulfperl::local_tags::enabled(),
    })
    .unwrap_or_else(|_| "{\"ok\":false}".to_owned())
}

fn demo_archive_path() -> Option<String> {
    let p = PathBuf::from(DEMO_CBZ_PATH);
    if p.is_file() {
        fs::canonicalize(&p)
            .ok()
            .or(Some(p))
            .map(|x| x.to_string_lossy().into_owned())
    } else {
        None
    }
}

fn cache_dir_path() -> PathBuf {
    if let Ok(home) = std::env::var("HOME") {
        let freya_cache = PathBuf::from(home).join(".Freya/cache/wulfperl-nsh");
        if fs::create_dir_all(&freya_cache).is_ok() {
            return freya_cache;
        }
    }
    let tmp = std::env::temp_dir().join("venire-wulfperl-nsh");
    let _ = fs::create_dir_all(&tmp);
    tmp
}

fn to_file_uri(path: &Path) -> String {
    let raw = path.to_string_lossy();
    if raw.starts_with("file://") {
        raw.into_owned()
    } else {
        format!("file://{raw}")
    }
}

fn map_tags(path: &Path, is_dir: bool) -> Vec<TagDto> {
    wulfperl::local_tags::display(path, is_dir)
        .into_iter()
        .map(|t| TagDto {
            raw: t.raw,
            text: t.text,
            short: t.short,
            in_sidecar: t.in_sidecar,
        })
        .collect()
}

fn is_direct_browser_image_ext(path: &Path) -> bool {
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase())
        .unwrap_or_default();
    matches!(ext.as_str(), "jpg" | "jpeg" | "png" | "webp" | "gif" | "bmp")
}

fn available_roots_blocking() -> String {
    let mut roots = Vec::new();
    if let Some(demo) = demo_archive_path() {
        roots.push(RootItemDto {
            label: "内置示例 (demo.cbz)".to_owned(),
            path: demo,
            kind: "archive",
        });
    }
    for root in wulfperl::file_tree::get_available_roots() {
        roots.push(RootItemDto {
            label: root.label,
            path: root.path,
            kind: "folder",
        });
    }
    serde_json::to_string(&RootsResp { ok: true, roots })
        .unwrap_or_else(|e| err_json("SERIALIZE_ERROR", &e.to_string()))
}

fn list_directory_blocking(path: &str, show_hidden: bool) -> String {
    let dir = PathBuf::from(path);
    match wulfperl::file_tree::list_directory_with_hidden(&dir, show_hidden) {
        Ok(nodes) => {
            let parent_path = dir.parent().map(|p| p.to_string_lossy().into_owned());
            let entries = nodes
                .into_iter()
                .map(|node| {
                    let node_path = PathBuf::from(&node.path);
                    let preview_uri = if node.is_image && is_direct_browser_image_ext(&node_path) {
                        Some(to_file_uri(&node_path))
                    } else {
                        None
                    };
                    let tags = map_tags(&node_path, node.is_dir);
                    FileEntryDto {
                        path: node.path,
                        name: node.name,
                        is_dir: node.is_dir,
                        is_archive: node.is_archive,
                        is_image: node.is_image,
                        is_video: node.is_video,
                        is_audio: node.is_audio,
                        size: node.size,
                        modified_secs: node.modified_secs,
                        has_children: node.has_children,
                        preview_uri,
                        tags,
                    }
                })
                .collect();
            serde_json::to_string(&ListDirResp {
                ok: true,
                path: dir.to_string_lossy().into_owned(),
                parent_path,
                entries,
            })
            .unwrap_or_else(|e| err_json("SERIALIZE_ERROR", &e.to_string()))
        }
        Err(err) => err_json("LIST_DIR_FAILED", &err.to_string()),
    }
}

fn tag_index_blocking(root: &str, query: &str, limit: u32) -> String {
    let root_path = PathBuf::from(root);
    let max_facets = (limit as usize).clamp(1, 128);
    let summary = if query.trim().is_empty() {
        match wulfperl::local_tags::build_tag_index(&root_path, max_facets, false) {
            Ok(s) => s,
            Err(err) => return err_json("TAG_INDEX_FAILED", &err.to_string()),
        }
    } else {
        wulfperl::local_tags::query_tag_index(&root_path, query.trim(), max_facets)
    };
    serde_json::to_string(&TagIndexResp {
        ok: true,
        root: summary.root,
        indexed_entries: summary.indexed_entries,
        total_files: summary.total_files,
        unique_tags: summary.unique_tags,
        source: summary.source,
        has_fulltext: summary.has_fulltext,
        facets: summary
            .facets
            .into_iter()
            .map(|f| TagFacetDto {
                raw: f.raw,
                text: f.text,
                short: f.short,
                count: f.count,
            })
            .collect(),
    })
    .unwrap_or_else(|e| err_json("SERIALIZE_ERROR", &e.to_string()))
}

fn edit_tag_blocking(path: &str, tag: &str, add: bool) -> String {
    let target = PathBuf::from(path);
    if let Err(err) = wulfperl::local_tags::edit(&target, tag.trim(), add) {
        return err_json("EDIT_TAG_FAILED", &err.to_string());
    }
    let tags = map_tags(&target, target.is_dir());
    serde_json::to_string(&EditTagResp {
        ok: true,
        path: path.to_owned(),
        tags,
    })
    .unwrap_or_else(|e| err_json("SERIALIZE_ERROR", &e.to_string()))
}

fn open_source_blocking(path: &str) -> String {
    let target = PathBuf::from(path);
    let source = match wulfperl::LocalSource::open(&target) {
        Ok(src) => src,
        Err(err) => return err_json("OPEN_SOURCE_FAILED", &err.to_string()),
    };
    let name = target
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or(path)
        .to_owned();
    let pages = source
        .pages()
        .iter()
        .enumerate()
        .map(|(index, p)| PageItemDto {
            index,
            name: p.name.clone(),
            size: p.size,
        })
        .collect();
    let tags = map_tags(&target, target.is_dir());
    serde_json::to_string(&OpenSourceResp {
        ok: true,
        path: source.root().to_string_lossy().into_owned(),
        name,
        kind: source.kind().label().to_owned(),
        page_count: source.len(),
        total_bytes: source.total_bytes(),
        pages,
        tags,
    })
    .unwrap_or_else(|e| err_json("SERIALIZE_ERROR", &e.to_string()))
}

fn render_page_blocking(path: &str, page_index: u32, _max_width: u32) -> String {
    let target = PathBuf::from(path);
    let source = match wulfperl::LocalSource::open(&target) {
        Ok(src) => src,
        Err(err) => return err_json("OPEN_SOURCE_FAILED", &err.to_string()),
    };
    if source.is_empty() {
        return err_json("EMPTY_SOURCE", "该来源不包含可阅读的图片页");
    }
    let idx = (page_index as usize).min(source.len().saturating_sub(1));
    let page_entry = &source.pages()[idx];

    if let wulfperl::Locator::MediaFile = page_entry.locator {
        if is_direct_browser_image_ext(&target) {
            let (width, height) = source.page_size(idx).unwrap_or((0, 0));
            return serde_json::to_string(&RenderPageResp {
                ok: true,
                uri: to_file_uri(&target),
                width,
                height,
                page_name: page_entry.name.clone(),
                page_index: idx,
                page_count: source.len(),
            })
            .unwrap_or_else(|e| err_json("SERIALIZE_ERROR", &e.to_string()));
        }
    } else if let wulfperl::Locator::FolderPath(rel) = &page_entry.locator {
        let abs = target.join(rel);
        if abs.is_file() && is_direct_browser_image_ext(&abs) {
            let (width, height) = source.page_size(idx).unwrap_or((0, 0));
            return serde_json::to_string(&RenderPageResp {
                ok: true,
                uri: to_file_uri(&abs),
                width,
                height,
                page_name: page_entry.name.clone(),
                page_index: idx,
                page_count: source.len(),
            })
            .unwrap_or_else(|e| err_json("SERIALIZE_ERROR", &e.to_string()));
        }
    }

    let bytes = match source.page_bytes(idx) {
        Ok(b) => b,
        Err(err) => return err_json("READ_PAGE_FAILED", &err.to_string()),
    };
    let (width, height) = wulfperl::probe_size(&bytes).unwrap_or((0, 0));
    let ext = Path::new(&page_entry.name)
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase())
        .filter(|e| matches!(e.as_str(), "jpg" | "jpeg" | "png" | "webp" | "gif" | "bmp"))
        .unwrap_or_else(|| "png".to_owned());

    let mut hasher = Sha256::new();
    hasher.update(path.as_bytes());
    hasher.update(b"::");
    hasher.update(page_entry.name.as_bytes());
    hasher.update(page_entry.size.to_le_bytes());
    let hash_hex = format!("{:x}", hasher.finalize());
    let cache_file = cache_dir_path().join(format!("{}.{ext}", &hash_hex[..24]));

    if !cache_file.is_file() {
        if let Err(err) = fs::write(&cache_file, &bytes) {
            return err_json("CACHE_WRITE_FAILED", &err.to_string());
        }
    }

    serde_json::to_string(&RenderPageResp {
        ok: true,
        uri: to_file_uri(&cache_file),
        width,
        height,
        page_name: page_entry.name.clone(),
        page_index: idx,
        page_count: source.len(),
    })
    .unwrap_or_else(|e| err_json("SERIALIZE_ERROR", &e.to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_status_and_lists_available_roots() {
        let status = dispatch_internal("status", "{}");
        assert!(status.contains("\"available\":true"), "status={status}");
        let roots = dispatch_internal("available_roots", "{}");
        assert!(roots.contains("\"ok\":true"), "roots={roots}");
        assert!(roots.contains("demo.cbz"), "expected demo.cbz in roots: {roots}");
    }

    #[test]
    fn opens_and_renders_demo_cbz_pages() {
        let demo = demo_archive_path().expect("demo.cbz fixture should exist");
        let opened = dispatch_internal(
            "open_source",
            &serde_json::json!({ "path": demo }).to_string(),
        );
        assert!(opened.contains("\"pageCount\":2"), "opened={opened}");
        assert!(opened.contains("pages/001.png"), "opened={opened}");

        let page0 = dispatch_internal(
            "render_page",
            &serde_json::json!({ "path": demo, "pageIndex": 0, "maxWidth": 1280 }).to_string(),
        );
        assert!(page0.contains("\"ok\":true"), "page0={page0}");
        assert!(page0.contains("\"width\":128"), "page0={page0}");
        assert!(page0.contains("\"height\":192"), "page0={page0}");
        assert!(page0.contains("file://"), "page0={page0}");
    }
}
