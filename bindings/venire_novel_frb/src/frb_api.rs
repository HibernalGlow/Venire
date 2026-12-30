//! FRB 2.13.0 入口（ADR-0025 §2.3）。
//! 解析/分页/搜索/朗读/锚点均为非 sync 函数，FRB 生成为异步调用并运行在 Rust 线程池；
//! 仅 O(1) 纯函数（`prefs_normalize`、`dispose`）标记 sync。文档以 handle 持有，避免跨界拷贝全文。

use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{LazyLock, Mutex};

use novel_core::anchor::Anchor;
use novel_core::document::Document;
use novel_core::layout::{self, HostResults, LayoutCache, MeasureRequest, MeasureResult, Viewport};
use novel_core::model::BlockKind;
use novel_core::prefs::Preferences;

struct Entry {
    doc: Document,
    cache: LayoutCache,
}

static NEXT: AtomicU64 = AtomicU64::new(1);
static DOCS: LazyLock<Mutex<HashMap<u64, Entry>>> = LazyLock::new(|| Mutex::new(HashMap::new()));

const BAD_HANDLE: &str = "{\"error\":\"invalid document handle\"}";

fn with_entry(handle: u64, f: impl FnOnce(&mut Entry) -> String) -> String {
    let Ok(mut map) = DOCS.lock() else {
        return "{\"error\":\"document mutex poisoned\"}".into();
    };
    match map.get_mut(&handle) {
        Some(e) => f(e),
        None => BAD_HANDLE.into(),
    }
}

#[flutter_rust_bridge::frb(init)]
pub fn init_venire_novel_frb() {
    flutter_rust_bridge::setup_default_user_utils();
}

/// 解析源文本并返回文档 handle（异步）。
pub fn parse_document(source: String, local_txt: bool) -> u64 {
    let doc = novel_core::parse::parse_str(&source, local_txt);
    let handle = NEXT.fetch_add(1, Ordering::Relaxed);
    if let Ok(mut map) = DOCS.lock() {
        map.insert(
            handle,
            Entry {
                doc,
                cache: LayoutCache::default(),
            },
        );
    }
    handle
}

#[flutter_rust_bridge::frb(sync)]
pub fn dispose_document(handle: u64) {
    if let Ok(mut map) = DOCS.lock() {
        map.remove(&handle);
    }
}

/// 目录 + 图片标记 + 分页起点（JSON）。
pub fn document_info(handle: u64) -> String {
    with_entry(handle, |e| {
        serde_json::json!({
            "length": e.doc.source.len(),
            "outline": e.doc.outline(),
            "imageMarkers": e.doc.image_markers(),
            "pageStarts": e.doc.page_starts,
        })
        .to_string()
    })
}

/// 宿主测量所需的块显示文本：`{"<block_index>": "<text>"}`（跳过分页符/图片块）。
pub fn block_texts(handle: u64) -> String {
    with_entry(handle, |e| {
        let m: HashMap<String, String> = e
            .doc
            .blocks
            .iter()
            .enumerate()
            .filter(|(_, b)| !matches!(b.kind, BlockKind::PageBreak | BlockKind::Image))
            .map(|(i, b)| (i.to_string(), String::from_utf16_lossy(&b.text)))
            .collect();
        serde_json::to_string(&m).unwrap_or_else(|_| "{}".into())
    })
}

/// 增量测量协议第 1 步：返回缓存中尚缺的 `MeasureRequest[]`（JSON）。
pub fn layout_measure_requests(handle: u64, width: f32, style_key: u64) -> String {
    with_entry(handle, |e| {
        let doc_hash = layout::document_hash(&e.doc);
        let reqs: Vec<MeasureRequest> = e
            .doc
            .blocks
            .iter()
            .enumerate()
            .filter(|(_, b)| !matches!(b.kind, BlockKind::PageBreak | BlockKind::Image))
            .filter(|(i, _)| !e.cache.has_measure(doc_hash, style_key, width, *i))
            .map(|(i, _)| MeasureRequest {
                block_index: i as u32,
                display_from: 0,
                width,
                style_key,
            })
            .collect();
        serde_json::to_string(&reqs).unwrap_or_else(|_| "[]".into())
    })
}

/// 增量测量协议第 2 步：提交 `{blockIndex: MeasureResult}`（JSON）并分页，返回 `Page[]`。
pub fn paginate(
    handle: u64,
    width: f32,
    height: f32,
    style_key: u64,
    results_json: String,
) -> String {
    let results: HashMap<u32, MeasureResult> =
        serde_json::from_str(&results_json).unwrap_or_default();
    with_entry(handle, |e| {
        let pages = layout::paginate(
            &e.doc,
            Viewport { width, height },
            style_key,
            &mut HostResults(results),
            &mut e.cache,
        );
        serde_json::to_string(&pages).unwrap_or_else(|_| "[]".into())
    })
}

pub fn search(handle: u64, query: String, regex: bool, case_sensitive: bool) -> String {
    with_entry(handle, |e| {
        let r = novel_core::search::find(&e.doc, &query, regex, case_sensitive, None);
        serde_json::to_string(&r).unwrap_or_else(|_| "{}".into())
    })
}

pub fn speech_from(handle: u64, offset: u32, limit: u32) -> String {
    with_entry(handle, |e| {
        serde_json::to_string(&e.doc.speech(offset, (limit as usize).max(2)))
            .unwrap_or_else(|_| "[]".into())
    })
}

/// 生成锚点 JSON（`{offset, context, contextOffset}`）。
pub fn anchor_at(handle: u64, offset: u32) -> String {
    with_entry(handle, |e| {
        serde_json::to_string(&Anchor::at(&e.doc.source, offset)).unwrap_or_else(|_| "{}".into())
    })
}

/// 解析锚点 JSON 为当前文档中的偏移；非法锚点返回 -1。
pub fn anchor_resolve(handle: u64, anchor_json: String) -> i64 {
    let Ok(anchor) = serde_json::from_str::<Anchor>(&anchor_json) else {
        return -1;
    };
    let Ok(map) = DOCS.lock() else { return -1 };
    map.get(&handle)
        .map_or(-1, |e| anchor.resolve(&e.doc.source) as i64)
}

#[flutter_rust_bridge::frb(sync)]
pub fn prefs_normalize(json: String) -> String {
    Preferences::from_json(&json).to_json()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn handle_lifecycle_and_two_step_measure_protocol() {
        let h = parse_document("[chapter:一]\n正文正文\n[newpage]\n续".into(), false);
        let reqs: Vec<MeasureRequest> =
            serde_json::from_str(&layout_measure_requests(h, 300.0, 7)).unwrap();
        assert!(!reqs.is_empty());
        let results: HashMap<u32, MeasureResult> = reqs
            .iter()
            .map(|r| {
                (
                    r.block_index,
                    MeasureResult {
                        line_breaks: vec![0],
                        line_heights: vec![30.0],
                        height: 30.0,
                    },
                )
            })
            .collect();
        let pages = paginate(h, 300.0, 600.0, 7, serde_json::to_string(&results).unwrap());
        assert!(pages.starts_with('['));
        assert_eq!(layout_measure_requests(h, 300.0, 7), "[]");
        let a = anchor_at(h, 3);
        assert_eq!(anchor_resolve(h, a), 3);
        dispose_document(h);
        assert_eq!(document_info(h), BAD_HANDLE);
        assert!(prefs_normalize("{\"fontSize\":999}".into()).contains("48"));
    }
}
