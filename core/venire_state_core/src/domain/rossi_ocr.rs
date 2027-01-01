//! Framework-agnostic Crux domain slice for Rossi Manga Page OCR & Translation (`NSH-98`).
//!
//! Sinks OCR task scheduling, language/engine configuration (mirroring
//! `vendor/rossi/lib/service/ocr/ocr_settings.dart`), LRU page cache, epoch-isolated
//! result state, fallback handling, and bilingual selection state into pure Rust Core.
//!
//! Hard boundaries:
//! - Zero UI, DOM, Flutter, FRB, UniFFI, or NSH dependencies.
//! - Never stores or exposes API keys in `OcrLanguageConfig` / `RossiOcrView`.

use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, VecDeque};

use crate::revision::StateError;

pub const DEFAULT_OCR_TARGET_LANG: &str = "zh-Hans";
pub const DEFAULT_OCR_MAX_CACHE_ENTRIES: usize = 128;

/// Translation engine choice mirroring `OcrTranslateEngine`.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum OcrTranslateEngine {
    #[default]
    AppleOnDevice,
    MlKitOnDevice,
    Endpoint,
    HyMt2Local,
    IndexLocal,
}

impl OcrTranslateEngine {
    pub fn requires_endpoint(self) -> bool {
        matches!(self, Self::Endpoint)
    }

    pub fn supports_glossary(self) -> bool {
        !matches!(self, Self::IndexLocal)
    }
}

/// ONNX execution provider preference mirroring `OcrSettings.epChoices`.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum OcrExecutionProvider {
    #[default]
    Auto,
    Cpu,
    Coreml,
    Directml,
}

/// Recognizer model profile mirroring `OcrRecognizerProfile`.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum OcrRecognizerProfile {
    CtcLight,
    #[default]
    MangaOcrLegacy,
}

/// Preprocessing stage gate mirroring `TranslatePreprocessStage`.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum OcrPreprocessStage {
    Ocr,
    Inpaint,
    #[default]
    Translate,
}

/// Display rendering mode mirroring `TranslateDisplayMode`.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum OcrDisplayMode {
    #[default]
    Overlay,
    Baked,
}

/// Language, engine, and pipeline configuration (sanitized — no API keys).
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct OcrLanguageConfig {
    pub source_lang: String,
    pub target_lang: String,
    pub glossary: String,
    pub engine: OcrTranslateEngine,
    pub ep: OcrExecutionProvider,
    pub recognizer_profile: OcrRecognizerProfile,
    pub preprocess_stage: OcrPreprocessStage,
    pub display_mode: OcrDisplayMode,
    pub auto_translate_page: bool,
    pub skip_inpaint: bool,
    pub clean_base_translation_sr: bool,
    pub compact_local_translation: bool,
    pub vlm_refine_enabled: bool,
    pub base_url: String,
    pub model: String,
}

impl Default for OcrLanguageConfig {
    fn default() -> Self {
        Self {
            source_lang: "ja".into(),
            target_lang: DEFAULT_OCR_TARGET_LANG.into(),
            glossary: String::new(),
            engine: OcrTranslateEngine::default(),
            ep: OcrExecutionProvider::default(),
            recognizer_profile: OcrRecognizerProfile::default(),
            preprocess_stage: OcrPreprocessStage::default(),
            display_mode: OcrDisplayMode::default(),
            auto_translate_page: false,
            skip_inpaint: false,
            clean_base_translation_sr: true,
            compact_local_translation: false,
            vlm_refine_enabled: false,
            base_url: String::new(),
            model: String::new(),
        }
    }
}

impl OcrLanguageConfig {
    pub fn is_ready(&self) -> bool {
        if !self.engine.requires_endpoint() {
            return true;
        }
        !self.base_url.trim().is_empty() && !self.model.trim().is_empty()
    }
}

/// Execution plan derived from `OcrLanguageConfig`.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct OcrStagePlan {
    pub run_detect: bool,
    pub run_recognize: bool,
    pub run_inpaint: bool,
    pub run_translate: bool,
}

impl OcrStagePlan {
    pub fn from_config(cfg: &OcrLanguageConfig) -> Self {
        let wants_inpaint = matches!(
            cfg.preprocess_stage,
            OcrPreprocessStage::Inpaint | OcrPreprocessStage::Translate
        );
        Self {
            run_detect: true,
            run_recognize: true,
            run_inpaint: wants_inpaint && !cfg.skip_inpaint,
            run_translate: matches!(cfg.preprocess_stage, OcrPreprocessStage::Translate),
        }
    }
}

/// Normalized speech-bubble translation block (`0.0..=1.0`).
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OcrBlock {
    pub id: u32,
    pub x: f32,
    pub y: f32,
    pub width: f32,
    pub height: f32,
    pub source_text: String,
    pub translated_text: String,
    pub vertical: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum OcrPageStatus {
    #[default]
    Idle,
    Queued,
    Running,
    Ready,
    FallbackOriginal,
    Failed,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OcrFallbackReason {
    Offline,
    ModelUnavailable,
    Error,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum OcrChapterPhase {
    #[default]
    Idle,
    Running,
    Paused,
    Completed,
    Failed,
}

/// Composite cache key isolating results by book, chapter, page, language, and stage.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct OcrCacheKey {
    pub book_key: String,
    pub chapter_id: String,
    pub page_index: u32,
    pub target_lang: String,
    pub stage: u8,
}

impl OcrCacheKey {
    pub fn new(
        book_key: &str,
        chapter_id: &str,
        page_index: u32,
        target_lang: &str,
        stage: OcrPreprocessStage,
    ) -> Self {
        let stage_code = match stage {
            OcrPreprocessStage::Ocr => 0,
            OcrPreprocessStage::Inpaint => 1,
            OcrPreprocessStage::Translate => 2,
        };
        Self {
            book_key: book_key.trim().to_string(),
            chapter_id: chapter_id.trim().to_string(),
            page_index,
            target_lang: target_lang.trim().to_string(),
            stage: stage_code,
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct OcrCachedPage {
    pub blocks: Vec<OcrBlock>,
    pub skipped_inpaint: bool,
    pub updated_at_ms: u64,
}

/// Dynamic focus-rerouted chapter scheduler (never schedules a done page twice).
#[derive(Debug, Clone, Default)]
pub struct OcrTaskScheduler {
    total_pages: u32,
    focus_page: u32,
    done_pages: Vec<bool>,
}

impl OcrTaskScheduler {
    pub fn new(total_pages: u32, start_page: u32) -> Self {
        let focus = if total_pages == 0 {
            0
        } else {
            start_page.min(total_pages - 1)
        };
        Self {
            total_pages,
            focus_page: focus,
            done_pages: vec![false; total_pages as usize],
        }
    }

    pub fn focus(&mut self, page_index: u32) {
        if self.total_pages > 0 {
            self.focus_page = page_index.min(self.total_pages - 1);
        }
    }

    pub fn mark_done(&mut self, page_index: u32) {
        if let Some(slot) = self.done_pages.get_mut(page_index as usize) {
            *slot = true;
        }
    }

    pub fn next_page(&mut self) -> Option<u32> {
        if self.total_pages == 0 {
            return None;
        }
        // Prefer focus page forward, then wrap around.
        for offset in 0..self.total_pages {
            let idx = (self.focus_page + offset) % self.total_pages;
            if let Some(done) = self.done_pages.get_mut(idx as usize)
                && !*done
            {
                *done = true;
                return Some(idx);
            }
        }
        None
    }

    pub fn remaining(&self) -> u32 {
        self.done_pages.iter().filter(|d| !**d).count() as u32
    }

    pub fn done_count(&self) -> u32 {
        self.done_pages.iter().filter(|d| **d).count() as u32
    }

    pub fn total_pages(&self) -> u32 {
        self.total_pages
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiOcrEvent {
    OpenBook {
        book_key: String,
        chapter_id: String,
        page_index: u32,
        total_pages: u32,
    },
    CloseBook,
    TurnPage {
        page_index: u32,
    },
    SetConfig {
        config: OcrLanguageConfig,
    },
    SetPageEnabled {
        enabled: bool,
    },
    SetOriginalPreview {
        enabled: bool,
    },
    SetBilingualOpen {
        open: bool,
    },
    SelectBlock {
        block_id: Option<u32>,
    },
    StartChapterQueue {
        total_pages: u32,
    },
    PauseChapterQueue,
    StopChapterQueue,
    EnqueuePage {
        epoch: u64,
        page_index: u32,
    },
    CompletePage {
        epoch: u64,
        page_index: u32,
        blocks: Vec<OcrBlock>,
        skipped_inpaint: bool,
        updated_at_ms: u64,
    },
    FallbackPage {
        epoch: u64,
        page_index: u32,
        reason: OcrFallbackReason,
        error: Option<String>,
    },
}

#[derive(Debug, Clone)]
pub struct RossiOcrState {
    pub session_epoch: u64,
    pub revision: u64,
    pub active_book_key: Option<String>,
    pub active_chapter_id: Option<String>,
    pub current_page_index: u32,
    pub total_pages: u32,
    pub page_enabled: bool,
    pub original_preview: bool,
    pub bilingual_open: bool,
    pub selected_block_id: Option<u32>,
    pub config: OcrLanguageConfig,
    pub chapter_phase: OcrChapterPhase,
    pub scheduler: OcrTaskScheduler,
    pub max_cache_entries: usize,
    cache: BTreeMap<OcrCacheKey, OcrCachedPage>,
    cache_order: VecDeque<OcrCacheKey>,
    page_status: BTreeMap<u32, OcrPageStatus>,
    page_fallback: BTreeMap<u32, OcrFallbackReason>,
    page_error: BTreeMap<u32, String>,
    page_cache_hit: BTreeMap<u32, bool>,
}

impl Default for RossiOcrState {
    fn default() -> Self {
        Self {
            session_epoch: 0,
            revision: 0,
            active_book_key: None,
            active_chapter_id: None,
            current_page_index: 0,
            total_pages: 0,
            page_enabled: false,
            original_preview: false,
            bilingual_open: false,
            selected_block_id: None,
            config: OcrLanguageConfig::default(),
            chapter_phase: OcrChapterPhase::Idle,
            scheduler: OcrTaskScheduler::default(),
            max_cache_entries: DEFAULT_OCR_MAX_CACHE_ENTRIES,
            cache: BTreeMap::new(),
            cache_order: VecDeque::new(),
            page_status: BTreeMap::new(),
            page_fallback: BTreeMap::new(),
            page_error: BTreeMap::new(),
            page_cache_hit: BTreeMap::new(),
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RossiOcrView {
    pub revision: u64,
    pub session_epoch: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active_book_key: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active_chapter_id: Option<String>,
    pub current_page_index: u32,
    pub total_pages: u32,
    pub page_enabled: bool,
    pub original_preview: bool,
    pub bilingual_open: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub selected_block_id: Option<u32>,
    pub config: OcrLanguageConfig,
    pub stage_plan: OcrStagePlan,
    pub config_ready: bool,
    pub chapter_phase: OcrChapterPhase,
    pub chapter_done: u32,
    pub chapter_total: u32,
    pub page_status: OcrPageStatus,
    pub overlay_visible: bool,
    pub blocked_by_original_preview: bool,
    pub cache_hit: bool,
    pub cache_entries: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fallback_reason: Option<OcrFallbackReason>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    pub blocks: Vec<OcrBlock>,
}

impl RossiOcrState {
    pub fn validate(&self, event: &RossiOcrEvent) -> Result<(), StateError> {
        match event {
            RossiOcrEvent::OpenBook {
                book_key,
                chapter_id,
                ..
            } => {
                if book_key.trim().is_empty() || chapter_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "ocr_book".into(),
                    });
                }
                Ok(())
            }
            RossiOcrEvent::SetConfig { config } => {
                if config.target_lang.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "target_lang".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    fn active_cache_key(&self, page_index: u32) -> Option<OcrCacheKey> {
        let book = self.active_book_key.as_deref()?;
        let chapter = self.active_chapter_id.as_deref()?;
        Some(OcrCacheKey::new(
            book,
            chapter,
            page_index,
            &self.config.target_lang,
            self.config.preprocess_stage,
        ))
    }

    fn restore_if_cached(&mut self, page_index: u32) {
        if let Some(key) = self.active_cache_key(page_index)
            && self.cache.contains_key(&key)
        {
            self.page_status.insert(page_index, OcrPageStatus::Ready);
            self.page_cache_hit.insert(page_index, true);
            self.page_fallback.remove(&page_index);
            self.page_error.remove(&page_index);
        }
    }

    fn insert_cache(&mut self, key: OcrCacheKey, entry: OcrCachedPage) {
        if let Some(pos) = self.cache_order.iter().position(|k| k == &key) {
            self.cache_order.remove(pos);
        }
        self.cache.insert(key.clone(), entry);
        self.cache_order.push_back(key);
        let limit = self.max_cache_entries.max(1);
        while self.cache_order.len() > limit {
            if let Some(oldest) = self.cache_order.pop_front() {
                self.cache.remove(&oldest);
            }
        }
    }

    fn bump(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }

    pub fn apply(&mut self, event: RossiOcrEvent) -> bool {
        let changed = match event {
            RossiOcrEvent::OpenBook {
                book_key,
                chapter_id,
                page_index,
                total_pages,
            } => {
                self.session_epoch = self.session_epoch.saturating_add(1);
                self.active_book_key = Some(book_key.trim().to_string());
                self.active_chapter_id = Some(chapter_id.trim().to_string());
                self.current_page_index = page_index;
                self.total_pages = total_pages;
                self.selected_block_id = None;
                self.original_preview = false;
                self.chapter_phase = OcrChapterPhase::Idle;
                self.scheduler = OcrTaskScheduler::new(total_pages, page_index);
                self.page_status.clear();
                self.page_fallback.clear();
                self.page_error.clear();
                self.page_cache_hit.clear();
                self.restore_if_cached(page_index);
                true
            }
            RossiOcrEvent::CloseBook => {
                if self.active_book_key.is_none() {
                    return false;
                }
                self.session_epoch = self.session_epoch.saturating_add(1);
                self.active_book_key = None;
                self.active_chapter_id = None;
                self.selected_block_id = None;
                self.chapter_phase = OcrChapterPhase::Idle;
                self.page_status.clear();
                self.page_fallback.clear();
                self.page_error.clear();
                self.page_cache_hit.clear();
                true
            }
            RossiOcrEvent::TurnPage { page_index } => {
                if self.current_page_index == page_index {
                    return false;
                }
                self.current_page_index = page_index;
                self.selected_block_id = None;
                self.scheduler.focus(page_index);
                self.restore_if_cached(page_index);
                true
            }
            RossiOcrEvent::SetConfig { config } => {
                if self.config == config {
                    return false;
                }
                self.config = config;
                self.selected_block_id = None;
                let cur = self.current_page_index;
                self.restore_if_cached(cur);
                true
            }
            RossiOcrEvent::SetPageEnabled { enabled } => {
                if self.page_enabled == enabled {
                    return false;
                }
                self.page_enabled = enabled;
                if !enabled {
                    self.selected_block_id = None;
                }
                true
            }
            RossiOcrEvent::SetOriginalPreview { enabled } => {
                if self.original_preview == enabled {
                    return false;
                }
                self.original_preview = enabled;
                true
            }
            RossiOcrEvent::SetBilingualOpen { open } => {
                if self.bilingual_open == open {
                    return false;
                }
                self.bilingual_open = open;
                true
            }
            RossiOcrEvent::SelectBlock { block_id } => {
                if self.selected_block_id == block_id {
                    return false;
                }
                self.selected_block_id = block_id;
                true
            }
            RossiOcrEvent::StartChapterQueue { total_pages } => {
                if total_pages == 0 {
                    return false;
                }
                if self.scheduler.total_pages() != total_pages
                    || self.chapter_phase == OcrChapterPhase::Idle
                    || self.chapter_phase == OcrChapterPhase::Completed
                {
                    self.scheduler = OcrTaskScheduler::new(total_pages, self.current_page_index);
                }
                self.total_pages = total_pages;
                self.chapter_phase = OcrChapterPhase::Running;
                true
            }
            RossiOcrEvent::PauseChapterQueue => {
                if self.chapter_phase != OcrChapterPhase::Running {
                    return false;
                }
                self.chapter_phase = OcrChapterPhase::Paused;
                true
            }
            RossiOcrEvent::StopChapterQueue => {
                if self.chapter_phase == OcrChapterPhase::Idle {
                    return false;
                }
                self.chapter_phase = OcrChapterPhase::Idle;
                self.scheduler = OcrTaskScheduler::new(self.total_pages, self.current_page_index);
                true
            }
            RossiOcrEvent::EnqueuePage { epoch, page_index } => {
                if epoch != self.session_epoch {
                    return false;
                }
                if let Some(key) = self.active_cache_key(page_index)
                    && self.cache.contains_key(&key)
                {
                    self.page_status.insert(page_index, OcrPageStatus::Ready);
                    self.page_cache_hit.insert(page_index, true);
                    self.scheduler.mark_done(page_index);
                    return true;
                }
                self.page_status.insert(page_index, OcrPageStatus::Running);
                self.page_cache_hit.insert(page_index, false);
                self.page_fallback.remove(&page_index);
                self.page_error.remove(&page_index);
                true
            }
            RossiOcrEvent::CompletePage {
                epoch,
                page_index,
                blocks,
                skipped_inpaint,
                updated_at_ms,
            } => {
                if epoch != self.session_epoch {
                    return false;
                }
                if let Some(key) = self.active_cache_key(page_index) {
                    self.insert_cache(
                        key,
                        OcrCachedPage {
                            blocks,
                            skipped_inpaint,
                            updated_at_ms,
                        },
                    );
                }
                self.page_status.insert(page_index, OcrPageStatus::Ready);
                self.page_cache_hit.insert(page_index, false);
                self.page_fallback.remove(&page_index);
                self.page_error.remove(&page_index);
                self.scheduler.mark_done(page_index);
                if self.chapter_phase == OcrChapterPhase::Running
                    && self.scheduler.remaining() == 0
                {
                    self.chapter_phase = OcrChapterPhase::Completed;
                }
                true
            }
            RossiOcrEvent::FallbackPage {
                epoch,
                page_index,
                reason,
                error,
            } => {
                if epoch != self.session_epoch {
                    return false;
                }
                self.page_status
                    .insert(page_index, OcrPageStatus::FallbackOriginal);
                self.page_cache_hit.insert(page_index, false);
                self.page_fallback.insert(page_index, reason);
                if let Some(msg) = error {
                    self.page_error.insert(page_index, msg);
                } else {
                    self.page_error.remove(&page_index);
                }
                true
            }
        };

        if changed {
            self.bump();
        }
        changed
    }

    pub fn view(&self) -> RossiOcrView {
        let cur = self.current_page_index;
        let blocks = self
            .active_cache_key(cur)
            .and_then(|k| self.cache.get(&k))
            .map(|e| e.blocks.clone())
            .unwrap_or_default();
        let page_status = self
            .page_status
            .get(&cur)
            .copied()
            .unwrap_or(if !blocks.is_empty() {
                OcrPageStatus::Ready
            } else {
                OcrPageStatus::Idle
            });
        let blocked = self.page_enabled && self.original_preview;
        let overlay_visible = self.page_enabled
            && !self.original_preview
            && page_status == OcrPageStatus::Ready
            && !blocks.is_empty()
            && self.config.display_mode == OcrDisplayMode::Overlay;
        RossiOcrView {
            revision: self.revision,
            session_epoch: self.session_epoch,
            active_book_key: self.active_book_key.clone(),
            active_chapter_id: self.active_chapter_id.clone(),
            current_page_index: cur,
            total_pages: self.total_pages,
            page_enabled: self.page_enabled,
            original_preview: self.original_preview,
            bilingual_open: self.bilingual_open,
            selected_block_id: self.selected_block_id,
            stage_plan: OcrStagePlan::from_config(&self.config),
            config_ready: self.config.is_ready(),
            config: self.config.clone(),
            chapter_phase: self.chapter_phase,
            chapter_done: self.scheduler.done_count(),
            chapter_total: self.scheduler.total_pages(),
            page_status,
            overlay_visible,
            blocked_by_original_preview: blocked,
            cache_hit: self.page_cache_hit.get(&cur).copied().unwrap_or(false),
            cache_entries: self.cache.len(),
            fallback_reason: self.page_fallback.get(&cur).copied(),
            error: self.page_error.get(&cur).cloned(),
            blocks,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_block(id: u32) -> OcrBlock {
        OcrBlock {
            id,
            x: 0.1,
            y: 0.15,
            width: 0.25,
            height: 0.12,
            source_text: "待て！".into(),
            translated_text: "等等！".into(),
            vertical: true,
        }
    }

    #[test]
    fn reuses_lru_cache_across_page_turn_and_reopen() {
        let mut st = RossiOcrState::default();
        assert!(st.apply(RossiOcrEvent::OpenBook {
            book_key: "bika:1".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            total_pages: 5,
        }));
        let ep1 = st.view().session_epoch;
        let rev_after_open = st.view().revision;
        assert!(st.apply(RossiOcrEvent::SetPageEnabled { enabled: true }));
        assert!(st.apply(RossiOcrEvent::CompletePage {
            epoch: ep1,
            page_index: 0,
            blocks: vec![sample_block(0)],
            skipped_inpaint: false,
            updated_at_ms: 1000,
        }));
        assert!(st.view().overlay_visible);
        assert!(st.view().revision > rev_after_open);

        st.apply(RossiOcrEvent::TurnPage { page_index: 2 });
        assert_eq!(st.view().page_status, OcrPageStatus::Idle);
        st.apply(RossiOcrEvent::TurnPage { page_index: 0 });
        assert!(st.view().cache_hit);
        assert_eq!(st.view().blocks.len(), 1);

        st.apply(RossiOcrEvent::CloseBook);
        st.apply(RossiOcrEvent::OpenBook {
            book_key: "bika:1".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            total_pages: 5,
        });
        assert!(st.view().cache_hit);
        assert_eq!(st.view().blocks.len(), 1);
    }

    #[test]
    fn book_switch_bumps_epoch_and_discards_stale_results() {
        let mut st = RossiOcrState::default();
        st.apply(RossiOcrEvent::OpenBook {
            book_key: "bika:1".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            total_pages: 4,
        });
        let stale_epoch = st.view().session_epoch;
        st.apply(RossiOcrEvent::OpenBook {
            book_key: "bika:2".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            total_pages: 4,
        });
        assert!(st.view().session_epoch > stale_epoch);

        assert!(!st.apply(RossiOcrEvent::CompletePage {
            epoch: stale_epoch,
            page_index: 0,
            blocks: vec![sample_block(1)],
            skipped_inpaint: false,
            updated_at_ms: 2000,
        }));
        assert_eq!(st.view().blocks.len(), 0);
        assert_eq!(st.view().cache_entries, 0);
    }

    #[test]
    fn fallback_original_preview_and_scheduler_reroute() {
        let mut st = RossiOcrState::default();
        st.apply(RossiOcrEvent::OpenBook {
            book_key: "local:1".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            total_pages: 3,
        });
        let ep = st.view().session_epoch;
        st.apply(RossiOcrEvent::SetPageEnabled { enabled: true });
        st.apply(RossiOcrEvent::FallbackPage {
            epoch: ep,
            page_index: 0,
            reason: OcrFallbackReason::Offline,
            error: Some("offline".into()),
        });
        assert_eq!(st.view().page_status, OcrPageStatus::FallbackOriginal);
        assert_eq!(st.view().fallback_reason, Some(OcrFallbackReason::Offline));
        assert!(!st.view().overlay_visible);

        st.apply(RossiOcrEvent::CompletePage {
            epoch: ep,
            page_index: 0,
            blocks: vec![sample_block(0)],
            skipped_inpaint: true,
            updated_at_ms: 3000,
        });
        assert!(st.view().overlay_visible);
        st.apply(RossiOcrEvent::SetOriginalPreview { enabled: true });
        assert!(st.view().blocked_by_original_preview);
        assert!(!st.view().overlay_visible);

        let mut sched = OcrTaskScheduler::new(4, 0);
        assert_eq!(sched.next_page(), Some(0));
        sched.mark_done(3);
        sched.focus(2);
        assert_eq!(sched.next_page(), Some(2));
        assert_eq!(sched.next_page(), Some(1));
        assert_eq!(sched.next_page(), None);
    }

    #[test]
    fn config_stage_plan_and_readiness_rules() {
        let mut cfg = OcrLanguageConfig::default();
        assert!(cfg.is_ready());
        let plan = OcrStagePlan::from_config(&cfg);
        assert!(plan.run_detect && plan.run_recognize && plan.run_inpaint && plan.run_translate);

        cfg.skip_inpaint = true;
        let plan_skip = OcrStagePlan::from_config(&cfg);
        assert!(!plan_skip.run_inpaint && plan_skip.run_translate);

        cfg.engine = OcrTranslateEngine::Endpoint;
        assert!(!cfg.is_ready());
        cfg.base_url = "http://localhost:11434".into();
        cfg.model = "qwen2.5:7b".into();
        assert!(cfg.is_ready());
        assert!(!OcrTranslateEngine::IndexLocal.supports_glossary());
    }
}
