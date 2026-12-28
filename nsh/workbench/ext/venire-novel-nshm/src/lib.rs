//! Minimal NSH Native Module (`nshm`) PoC for `NSH-60`.
//!
//! Proves the Venire Rust <-> NSH primary binding strategy:
//! - Single Rust source of truth -> NSH auto-generates TSX declarations (zero `*.gen.ts`, zero `rpc_catalog.py`).
//! - Stable UI Facade (`parse`, `paginate`, `progress`) instead of leaking internal Core/DB types.
//! - Zero FRB dependency (legacy Flutter keeps using `*_frb` against pure `core/*`).

use std::sync::{Mutex, OnceLock};

use nsh_core::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Default)]
struct ProgressState {
    anchor_utf16: u32,
    revision: u64,
}

static PROGRESS: OnceLock<Mutex<ProgressState>> = OnceLock::new();

fn progress_store() -> &'static Mutex<ProgressState> {
    PROGRESS.get_or_init(|| Mutex::new(ProgressState::default()))
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelChapterSummary {
    pub title: String,
    pub offset_utf16: u32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelParseSummary {
    pub total_utf16: u32,
    pub page_break_count: u32,
    pub chapters: Vec<NovelChapterSummary>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelPageSummary {
    pub page_index: u32,
    pub start_utf16: u32,
    pub end_utf16: u32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct NovelProgressSnapshot {
    pub anchor_utf16: u32,
    pub revision: u64,
}

#[native_module("venire-novel-nshm")]
fn native(registry: &mut Registry) {
    registry.module::<NovelFacade>();
}

/// Stable UI-facing facade for the Venire novel reader (`NSH-60` PoC).
#[module]
pub struct NovelFacade;

#[module]
impl NovelFacade {
    /// Parses raw novel source text and returns UTF-16 anchor summary JSON.
    pub async fn parse(source: String) -> String {
        let total_utf16 = source.encode_utf16().count() as u32;
        let mut chapters = Vec::new();
        let mut page_break_count = 0u32;
        let mut offset_utf16 = 0u32;

        for line in source.split_inclusive('\n') {
            let trimmed = line.trim();
            if trimmed.starts_with("[chapter:") && trimmed.ends_with(']') {
                let title = trimmed
                    .trim_start_matches("[chapter:")
                    .trim_end_matches(']')
                    .trim()
                    .to_string();
                chapters.push(NovelChapterSummary {
                    title,
                    offset_utf16,
                });
            } else if trimmed == "[newpage]" {
                page_break_count += 1;
            }
            offset_utf16 += line.encode_utf16().count() as u32;
        }

        if chapters.is_empty() && total_utf16 > 0 {
            chapters.push(NovelChapterSummary {
                title: "开篇".to_string(),
                offset_utf16: 0,
            });
        }

        serde_json::to_string(&NovelParseSummary {
            total_utf16,
            page_break_count,
            chapters,
        })
        .unwrap_or_else(|_| "{\"error\":\"serialize_failed\"}".to_string())
    }

    /// Computes simple fixed-budget UTF-16 page ranges for PoC verification.
    /// Production pagination delegates font measurement back to NSH and finalizes in `venire_novel_core`.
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
        .unwrap_or_else(|_| "{\"error\":\"serialize_failed\"}".to_string())
    }

    /// Reads the current reading progress snapshot.
    pub fn get_progress() -> String {
        let guard = progress_store().lock().unwrap_or_else(|e| e.into_inner());
        serde_json::to_string(&NovelProgressSnapshot {
            anchor_utf16: guard.anchor_utf16,
            revision: guard.revision,
        })
        .unwrap_or_else(|_| "{\"error\":\"serialize_failed\"}".to_string())
    }
}
