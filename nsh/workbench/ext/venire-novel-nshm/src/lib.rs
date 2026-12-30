//! Real-core NSH Native Module (`nshm`) for `NSH-60` & `NSH-46`.
//!
//! Architecture & compatibility guarantees:
//! - Links pure `core/venire_novel_core` (`default-features = false`, zero FRB dependency).
//! - Legacy Flutter keeps using `core/venire_novel_core` with default `frb` feature untouched.
//! - Auto-generates TSX declarations via `nsh` (zero hand-written `.d.ts` / `*.gen.ts`).
//! - Implements the `NSH-46` three-stage host font-measurement pagination protocol:
//!   Stage 0: `open_document(source, local_txt)` -> session handle + UTF-16 outline/blocks/markers.
//!   Stage 1: `request_measurements(handle, width, style_key_hex)` -> only cache-missing blocks + text.
//!   Stage 2: Host measures real font line breaks & heights.
//!   Stage 3: `commit_measurements_and_paginate(...)` -> strict JSON validation + `venire_novel_core::layout::paginate`
//!            + zero-drift `Anchor::resolve` & `page_index_of`.

use std::collections::HashMap;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Mutex, OnceLock};

use nsh_core::prelude::*;
use serde::{Deserialize, Serialize};
use venire_novel_core::anchor::Anchor;
use venire_novel_core::document::Document;
use venire_novel_core::layout::{
    self, HostResults, LayoutCache, MeasureResult, Page, Viewport,
};
use venire_novel_core::model::{Block, BlockKind, Span};
use venire_novel_core::prefs::Preferences;

#[derive(Default)]
struct ProgressState {
    anchor_utf16: u32,
    revision: u64,
}

struct NovelSession {
    doc: Document,
    cache: LayoutCache,
    doc_hash: u64,
}

static PROGRESS: OnceLock<Mutex<ProgressState>> = OnceLock::new();
static NEXT_HANDLE: AtomicU32 = AtomicU32::new(1);
static SESSIONS: OnceLock<Mutex<HashMap<u32, NovelSession>>> = OnceLock::new();

fn progress_store() -> &'static Mutex<ProgressState> {
    PROGRESS.get_or_init(|| Mutex::new(ProgressState::default()))
}

fn session_store() -> &'static Mutex<HashMap<u32, NovelSession>> {
    SESSIONS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn error_json(msg: impl AsRef<str>) -> String {
    serde_json::json!({
        "ok": false,
        "error": msg.as_ref(),
    })
    .to_string()
}

fn block_kind_str(kind: BlockKind) -> &'static str {
    match kind {
        BlockKind::Text => "text",
        BlockKind::Chapter => "chapter",
        BlockKind::PageBreak => "page_break",
        BlockKind::Image => "image",
        BlockKind::Jump => "jump",
        BlockKind::Blank => "blank",
    }
}

fn format_u64_hex(v: u64) -> String {
    format!("{v:016x}")
}

fn parse_style_key(raw: &str) -> Result<u64, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("style_key must not be empty".to_string());
    }
    if let Some(hex) = trimmed
        .strip_prefix("0x")
        .or_else(|| trimmed.strip_prefix("0X"))
    {
        return u64::from_str_radix(hex, 16)
            .map_err(|e| format!("invalid hex style_key '{raw}': {e}"));
    }
    u64::from_str_radix(trimmed, 16)
        .or_else(|_| trimmed.parse::<u64>())
        .map_err(|e| format!("invalid style_key '{raw}': {e}"))
}

fn compute_layout_style_key(prefs: &Preferences, font_stack_fingerprint: &str) -> u64 {
    let mut bytes = Vec::with_capacity(96 + font_stack_fingerprint.len());
    bytes.extend_from_slice(b"novel-layout-v1\0");
    bytes.extend_from_slice(prefs.font.as_bytes());
    bytes.push(0);
    bytes.extend_from_slice(&prefs.font_size.to_bits().to_le_bytes());
    bytes.extend_from_slice(&prefs.line_height.to_bits().to_le_bytes());
    bytes.extend_from_slice(&prefs.paragraph_spacing.to_bits().to_le_bytes());
    bytes.extend_from_slice(&prefs.letter_spacing.to_bits().to_le_bytes());
    bytes.extend_from_slice(&prefs.weight.to_le_bytes());
    bytes.extend_from_slice(&prefs.indent.to_le_bytes());
    bytes.push(u8::from(prefs.right_to_left));
    bytes.extend_from_slice(&prefs.max_width.to_bits().to_le_bytes());
    bytes.extend_from_slice(font_stack_fingerprint.as_bytes());
    layout::fnv1a(bytes)
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelChapterSummary {
    pub title: String,
    pub offset_utf16: u32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelImageMarkerSummary {
    pub index: u32,
    pub offset_utf16: u32,
    pub target: String,
    pub fraction: f32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelBlockSummary {
    pub block_index: u32,
    pub kind: String,
    pub start_utf16: u32,
    pub end_utf16: u32,
    pub display_utf16: u32,
    pub text: String,
    pub spans: Vec<Span>,
    pub target: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelParseSummary {
    pub ok: bool,
    pub doc_hash: String,
    pub total_utf16: u32,
    pub block_count: u32,
    pub page_break_count: u32,
    pub page_starts: Vec<u32>,
    pub chapters: Vec<NovelChapterSummary>,
    pub image_markers: Vec<NovelImageMarkerSummary>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OpenDocumentResponse {
    pub ok: bool,
    pub handle: u32,
    pub doc_hash: String,
    pub total_utf16: u32,
    pub block_count: u32,
    pub page_break_count: u32,
    pub page_starts: Vec<u32>,
    pub chapters: Vec<NovelChapterSummary>,
    pub image_markers: Vec<NovelImageMarkerSummary>,
    pub blocks: Vec<NovelBlockSummary>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelPageSummary {
    pub page_index: u32,
    pub start_utf16: u32,
    pub end_utf16: u32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MeasureRequestWithText {
    pub block_index: u32,
    pub kind: String,
    pub display_from: u32,
    pub width: f32,
    pub style_key: String,
    pub display_utf16: u32,
    pub text: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MeasureRequestsResponse {
    pub ok: bool,
    pub handle: u32,
    pub doc_hash: String,
    pub style_key: String,
    pub width: f32,
    pub total_measurable_blocks: usize,
    pub cached_blocks: usize,
    pub requests: Vec<MeasureRequestWithText>,
}

#[derive(Debug, Deserialize)]
struct HostMeasureEntry {
    block_index: u32,
    line_breaks: Vec<u32>,
    line_heights: Vec<f32>,
    height: f32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PaginatedLineSummary {
    pub block_index: u32,
    pub start_utf16: u32,
    pub end_utf16: u32,
    pub height: f32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PaginatedPageSummary {
    pub page_index: u32,
    pub start_utf16: u32,
    pub end_utf16: u32,
    pub lines: Vec<PaginatedLineSummary>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PaginateSessionResponse {
    pub ok: bool,
    pub handle: u32,
    pub doc_hash: String,
    pub style_key: String,
    pub cache_requests_delta: usize,
    pub cache_requests_total: usize,
    pub page_count: usize,
    pub pages: Vec<PaginatedPageSummary>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub resolved_offset_utf16: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub resolved_page_index: Option<usize>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelProgressSnapshot {
    pub anchor_utf16: u32,
    pub revision: u64,
}

fn summarize_block(index: usize, b: &Block) -> NovelBlockSummary {
    NovelBlockSummary {
        block_index: index as u32,
        kind: block_kind_str(b.kind).to_string(),
        start_utf16: b.start,
        end_utf16: b.end,
        display_utf16: b.text.len() as u32,
        text: b.text_string(),
        spans: b.spans.clone(),
        target: b.target.clone(),
    }
}

fn summarize_chapters(doc: &Document) -> Vec<NovelChapterSummary> {
    doc.outline()
        .into_iter()
        .map(|c| NovelChapterSummary {
            title: c.title,
            offset_utf16: c.offset,
        })
        .collect()
}

fn summarize_images(doc: &Document) -> Vec<NovelImageMarkerSummary> {
    doc.image_markers()
        .into_iter()
        .map(|m| NovelImageMarkerSummary {
            index: m.index,
            offset_utf16: m.offset,
            target: m.target,
            fraction: m.fraction,
        })
        .collect()
}

fn parse_host_results_strict(results_json: &str) -> Result<HashMap<u32, MeasureResult>, String> {
    let trimmed = results_json.trim();
    if trimmed.is_empty() {
        return Ok(HashMap::new());
    }
    if trimmed.starts_with('[') {
        let entries: Vec<HostMeasureEntry> = serde_json::from_str(trimmed)
            .map_err(|e| format!("invalid_measure_results_json: {e}"))?;
        let mut map = HashMap::with_capacity(entries.len());
        for entry in entries {
            map.insert(
                entry.block_index,
                MeasureResult {
                    line_breaks: entry.line_breaks,
                    line_heights: entry.line_heights,
                    height: entry.height,
                },
            );
        }
        return Ok(map);
    }
    serde_json::from_str::<HashMap<u32, MeasureResult>>(trimmed)
        .map_err(|e| format!("invalid_measure_results_json: {e}"))
}

fn map_pages(pages: &[Page]) -> Vec<PaginatedPageSummary> {
    pages
        .iter()
        .enumerate()
        .map(|(i, p)| PaginatedPageSummary {
            page_index: i as u32,
            start_utf16: p.start,
            end_utf16: p.end,
            lines: p
                .lines
                .iter()
                .map(|l| PaginatedLineSummary {
                    block_index: l.block_index,
                    start_utf16: l.start,
                    end_utf16: l.end,
                    height: l.height,
                })
                .collect(),
        })
        .collect()
}

#[native_module("venire-novel-nshm")]
fn native(registry: &mut Registry) {
    registry.module::<NovelFacade>();
}

/// Stable UI-facing facade for the Venire novel reader (`NSH-60` + `NSH-46`),
/// backed directly by `core/venire_novel_core` with zero FRB dependency.
#[module]
pub struct NovelFacade;

#[module]
impl NovelFacade {
    /// Parses raw novel source text via real `venire_novel_core::parse_str`
    /// and returns UTF-16 outline, page breaks, and image markers JSON.
    pub async fn parse(source: String) -> String {
        let doc = venire_novel_core::parse_str(&source, false);
        let doc_hash = format_u64_hex(layout::document_hash(&doc));
        let page_break_count = doc
            .blocks
            .iter()
            .filter(|b| b.kind == BlockKind::PageBreak)
            .count() as u32;
        serde_json::to_string(&NovelParseSummary {
            ok: true,
            doc_hash,
            total_utf16: doc.source.len() as u32,
            block_count: doc.blocks.len() as u32,
            page_break_count,
            page_starts: doc.page_starts.clone(),
            chapters: summarize_chapters(&doc),
            image_markers: summarize_images(&doc),
        })
        .unwrap_or_else(|_| error_json("serialize_failed"))
    }

    /// Stage 0 (`NSH-46`): Opens a document session in Rust and returns a handle
    /// plus parsed UTF-16 blocks, outline, page breaks, and image markers.
    pub async fn open_document(source: String, local_txt: bool) -> String {
        let doc = venire_novel_core::parse_str(&source, local_txt);
        let doc_hash_u64 = layout::document_hash(&doc);
        let doc_hash = format_u64_hex(doc_hash_u64);
        let page_break_count = doc
            .blocks
            .iter()
            .filter(|b| b.kind == BlockKind::PageBreak)
            .count() as u32;
        let response = OpenDocumentResponse {
            ok: true,
            handle: 0,
            doc_hash,
            total_utf16: doc.source.len() as u32,
            block_count: doc.blocks.len() as u32,
            page_break_count,
            page_starts: doc.page_starts.clone(),
            chapters: summarize_chapters(&doc),
            image_markers: summarize_images(&doc),
            blocks: doc
                .blocks
                .iter()
                .enumerate()
                .map(|(i, b)| summarize_block(i, b))
                .collect(),
        };
        let handle = NEXT_HANDLE.fetch_add(1, Ordering::Relaxed);
        let mut guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        guard.insert(
            handle,
            NovelSession {
                doc,
                cache: LayoutCache::default(),
                doc_hash: doc_hash_u64,
            },
        );
        let mut out = response;
        out.handle = handle;
        serde_json::to_string(&out).unwrap_or_else(|_| error_json("serialize_failed"))
    }

    /// Releases a previously opened document session and its layout cache.
    pub fn close_document(handle: u32) -> String {
        let mut guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let closed = guard.remove(&handle).is_some();
        serde_json::json!({
            "ok": true,
            "handle": handle,
            "closed": closed,
        })
        .to_string()
    }

    /// Computes a deterministic FNV-1a 64-bit `style_key` from normalized `Preferences`
    /// and host font-stack fingerprint, excluding non-layout fields (theme/brightness/TTS).
    pub fn compute_style_key(prefs_json: String, font_stack_fingerprint: String) -> String {
        let prefs = Preferences::from_json(&prefs_json);
        let style_key = compute_layout_style_key(&prefs, &font_stack_fingerprint);
        serde_json::json!({
            "ok": true,
            "style_key": format_u64_hex(style_key),
            "normalized_prefs": prefs,
        })
        .to_string()
    }

    /// Stage 1 (`NSH-46`): Returns only cache-missing measurable blocks (with display text)
    /// for the host font engine to measure at `(width, style_key_hex)`.
    pub async fn request_measurements(handle: u32, width: f64, style_key_hex: String) -> String {
        if !width.is_finite() || width <= 0.0 {
            return error_json("width must be finite and > 0");
        }
        let style_key = match parse_style_key(&style_key_hex) {
            Ok(v) => v,
            Err(e) => return error_json(e),
        };
        let width_f32 = width as f32;
        let guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let Some(session) = guard.get(&handle) else {
            return error_json("invalid_document_handle");
        };

        let mut total_measurable_blocks = 0usize;
        let mut cached_blocks = 0usize;
        let mut requests = Vec::new();

        for (i, b) in session.doc.blocks.iter().enumerate() {
            if matches!(b.kind, BlockKind::PageBreak | BlockKind::Image) {
                continue;
            }
            total_measurable_blocks += 1;
            if session
                .cache
                .has_measure(session.doc_hash, style_key, width_f32, i)
            {
                cached_blocks += 1;
                continue;
            }
            requests.push(MeasureRequestWithText {
                block_index: i as u32,
                kind: block_kind_str(b.kind).to_string(),
                display_from: 0,
                width: width_f32,
                style_key: format_u64_hex(style_key),
                display_utf16: b.text.len() as u32,
                text: b.text_string(),
            });
        }

        serde_json::to_string(&MeasureRequestsResponse {
            ok: true,
            handle,
            doc_hash: format_u64_hex(session.doc_hash),
            style_key: format_u64_hex(style_key),
            width: width_f32,
            total_measurable_blocks,
            cached_blocks,
            requests,
        })
        .unwrap_or_else(|_| error_json("serialize_failed"))
    }

    /// Stage 3 (`NSH-46`): Validates host font measurements strictly (no cache pollution on bad JSON),
    /// runs real `venire_novel_core::layout::paginate`, and optionally resolves a UTF-16 `Anchor`
    /// to its exact offset and page index with zero drift.
    pub async fn commit_measurements_and_paginate(
        handle: u32,
        width: f64,
        height: f64,
        style_key_hex: String,
        results_json: String,
        current_anchor_json: String,
    ) -> String {
        if !width.is_finite() || width <= 0.0 || !height.is_finite() || height <= 0.0 {
            return error_json("viewport width and height must be finite and > 0");
        }
        let style_key = match parse_style_key(&style_key_hex) {
            Ok(v) => v,
            Err(e) => return error_json(e),
        };
        let host_map = match parse_host_results_strict(&results_json) {
            Ok(m) => m,
            Err(e) => return error_json(e),
        };
        let anchor_opt = if current_anchor_json.trim().is_empty() {
            None
        } else {
            match serde_json::from_str::<Anchor>(&current_anchor_json) {
                Ok(a) => Some(a),
                Err(e) => return error_json(format!("invalid_anchor_json: {e}")),
            }
        };

        let mut guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let Some(session) = guard.get_mut(&handle) else {
            return error_json("invalid_document_handle");
        };

        let before_requests = session.cache.requests;
        let pages = layout::paginate(
            &session.doc,
            Viewport {
                width: width as f32,
                height: height as f32,
            },
            style_key,
            &mut HostResults(host_map),
            &mut session.cache,
        );
        let after_requests = session.cache.requests;

        let (resolved_offset_utf16, resolved_page_index) = match anchor_opt {
            Some(anchor) => {
                let off = anchor.resolve(&session.doc.source);
                let page_idx = layout::page_index_of(&pages, off);
                (Some(off), Some(page_idx))
            }
            None => (None, None),
        };

        serde_json::to_string(&PaginateSessionResponse {
            ok: true,
            handle,
            doc_hash: format_u64_hex(session.doc_hash),
            style_key: format_u64_hex(style_key),
            cache_requests_delta: after_requests.saturating_sub(before_requests),
            cache_requests_total: after_requests,
            page_count: pages.len(),
            pages: map_pages(&pages),
            resolved_offset_utf16,
            resolved_page_index,
        })
        .unwrap_or_else(|_| error_json("serialize_failed"))
    }

    /// Creates a UTF-16 context anchor (`offset` + 16/32 code-unit window) for `offset_utf16`.
    pub fn anchor_at(handle: u32, offset_utf16: u32) -> String {
        let guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let Some(session) = guard.get(&handle) else {
            return error_json("invalid_document_handle");
        };
        let anchor = Anchor::at(&session.doc.source, offset_utf16);
        serde_json::json!({
            "ok": true,
            "anchor": anchor,
            "cloud_page": session.doc.cloud_page(anchor.offset),
            "block_index": session.doc.block_at(anchor.offset),
        })
        .to_string()
    }

    /// Resolves a UTF-16 context anchor JSON against the session document.
    pub fn anchor_resolve(handle: u32, anchor_json: String) -> String {
        let anchor: Anchor = match serde_json::from_str(&anchor_json) {
            Ok(a) => a,
            Err(e) => return error_json(format!("invalid_anchor_json: {e}")),
        };
        let guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let Some(session) = guard.get(&handle) else {
            return error_json("invalid_document_handle");
        };
        let resolved = anchor.resolve(&session.doc.source);
        serde_json::json!({
            "ok": true,
            "offset_utf16": resolved,
            "cloud_page": session.doc.cloud_page(resolved),
            "block_index": session.doc.block_at(resolved),
        })
        .to_string()
    }

    /// Runs literal or regex search via real `venire_novel_core::search::find`.
    pub async fn search(
        handle: u32,
        query: String,
        regex: bool,
        case_sensitive: bool,
    ) -> String {
        let guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let Some(session) = guard.get(&handle) else {
            return error_json("invalid_document_handle");
        };
        let result =
            venire_novel_core::search::find(&session.doc, &query, regex, case_sensitive, None);
        serde_json::json!({
            "ok": result.error.is_none(),
            "hits": result.hits,
            "truncated": result.truncated,
            "error": result.error,
        })
        .to_string()
    }

    /// Splits sentence-level TTS utterances from `offset_utf16` safely across UTF-16 surrogate pairs.
    pub async fn speech_from(handle: u32, offset_utf16: u32, limit: u32) -> String {
        let guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let Some(session) = guard.get(&handle) else {
            return error_json("invalid_document_handle");
        };
        let utterances = session.doc.speech(offset_utf16, (limit as usize).max(2));
        serde_json::json!({
            "ok": true,
            "utterances": utterances,
        })
        .to_string()
    }

    /// Maps a 1-based Pixiv cloud page number to its UTF-16 source offset.
    pub fn jump_to_page(handle: u32, cloud_page_1based: u32) -> String {
        let guard = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let Some(session) = guard.get(&handle) else {
            return error_json("invalid_document_handle");
        };
        let offset = session.doc.jump(i64::from(cloud_page_1based));
        serde_json::json!({
            "ok": offset.is_some(),
            "cloud_page": cloud_page_1based,
            "offset_utf16": offset,
        })
        .to_string()
    }

    /// Computes simple fixed-budget UTF-16 page ranges (backward-compatible NSH-60 PoC helper).
    /// Production pagination uses `request_measurements` + `commit_measurements_and_paginate`.
    pub async fn paginate(total_utf16: u32, chars_per_page: u32) -> String {
        let budget = chars_per_page.max(1);
        let mut pages = Vec::new();
        let mut start = 0u32;
        let mut idx = 0u32;
        while start < total_utf16 {
            let end = (start + budget).min(total_utf16);
            pages.push(NovelPageSummary {
                page_index: idx,
                start_utf16: start,
                end_utf16: end,
            });
            start = end;
            idx += 1;
        }
        serde_json::to_string(&pages).unwrap_or_else(|_| "[]".to_string())
    }

    /// Updates and returns the monotonic UTF-16 reading progress snapshot.
    pub fn set_progress(anchor_utf16: u32) -> String {
        let mut guard = progress_store().lock().unwrap_or_else(|e| e.into_inner());
        guard.anchor_utf16 = anchor_utf16;
        guard.revision += 1;
        serde_json::to_string(&NovelProgressSnapshot {
            anchor_utf16: guard.anchor_utf16,
            revision: guard.revision,
        })
        .unwrap_or_else(|_| error_json("serialize_failed"))
    }

    /// Reads the current reading progress snapshot.
    pub fn get_progress() -> String {
        let guard = progress_store().lock().unwrap_or_else(|e| e.into_inner());
        serde_json::to_string(&NovelProgressSnapshot {
            anchor_utf16: guard.anchor_utf16,
            revision: guard.revision,
        })
        .unwrap_or_else(|_| error_json("serialize_failed"))
    }

    /// Updates monotonic progress for an open document session and emits a Crux
    /// `NovelProgressEvent::UpdateProgress` projection alongside the UTF-16 `Anchor`.
    pub fn set_document_progress(handle: u32, novel_id: String, anchor_utf16: u32) -> String {
        let sessions = session_store().lock().unwrap_or_else(|e| e.into_inner());
        let Some(session) = sessions.get(&handle) else {
            return error_json("invalid_document_handle");
        };
        let total = session.doc.source.len() as u32;
        let anchor = Anchor::at(&session.doc.source, anchor_utf16);
        let outline = session.doc.outline();
        let chapter_index = outline
            .iter()
            .rposition(|c| c.offset <= anchor.offset)
            .unwrap_or(0) as u32;
        let progress = if total == 0 {
            0.0f32
        } else {
            (anchor.offset as f32 / total as f32).clamp(0.0, 1.0)
        };
        let cloud_page = session.doc.cloud_page(anchor.offset);
        drop(sessions);

        let mut p_guard = progress_store().lock().unwrap_or_else(|e| e.into_inner());
        p_guard.anchor_utf16 = anchor.offset;
        p_guard.revision += 1;
        let revision = p_guard.revision;

        serde_json::json!({
            "ok": true,
            "revision": revision,
            "anchor": anchor,
            "cloud_page": cloud_page,
            "total_utf16": total,
            "crux_event": {
                "domain": "novel_progress",
                "payload": {
                    "type": "update_progress",
                    "novel_id": novel_id,
                    "chapter_index": chapter_index,
                    "char_offset": u64::from(anchor.offset),
                    "total_chars": u64::from(total),
                    "progress": progress,
                }
            }
        })
        .to_string()
    }
}

#[cfg(test)]
mod tests_nsh60;

