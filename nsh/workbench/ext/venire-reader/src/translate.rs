//! Manga OCR & translation state machine ported from Rossi
//! (`vendor/rossi/rust/ocr_core/` + `reader_translate_toolbar_chip.dart`).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TranslatePhase {
    #[default]
    Idle,
    Building,
    Showing,
    BlockedByOriginalPreview,
    Failed,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TranslateDisplayMode {
    #[default]
    Overlay,
    Baked,
}

impl TranslateDisplayMode {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "overlay" => Some(Self::Overlay),
            "baked" => Some(Self::Baked),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TranslatePreprocessStage {
    Ocr,
    Inpaint,
    #[default]
    Translate,
}

impl TranslatePreprocessStage {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim() {
            "ocr" => Some(Self::Ocr),
            "inpaint" => Some(Self::Inpaint),
            "translate" => Some(Self::Translate),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Ocr => "ocr",
            Self::Inpaint => "inpaint",
            Self::Translate => "translate",
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct TranslatePrefs {
    pub preprocess_stage: TranslatePreprocessStage,
    pub auto_translate_page: bool,
    pub skip_inpaint: bool,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ChapterPreTranslatePhase {
    #[default]
    Idle,
    Running,
    Paused,
    Completed,
    Failed,
}

/// Normalized speech-bubble translation block (coordinates in `0.0..=1.0`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TranslatedBlock {
    pub id: u32,
    pub x: f32,
    pub y: f32,
    pub width: f32,
    pub height: f32,
    pub source_text: String,
    pub translated_text: String,
    pub vertical: bool,
}

/// Lightweight UI-facing translation & chapter pre-translate projection.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TranslateState {
    pub page_enabled: bool,
    pub phase: TranslatePhase,
    pub display_mode: TranslateDisplayMode,
    pub bilingual_open: bool,
    pub target_lang: String,
    #[serde(default)]
    pub preprocess_stage: TranslatePreprocessStage,
    #[serde(default)]
    pub auto_translate_page: bool,
    #[serde(default)]
    pub skip_inpaint: bool,
    pub chapter_phase: ChapterPreTranslatePhase,
    pub chapter_done: usize,
    pub chapter_total: usize,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub blocks: Vec<TranslatedBlock>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub notice: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

impl Default for TranslateState {
    fn default() -> Self {
        Self {
            page_enabled: false,
            phase: TranslatePhase::Idle,
            display_mode: TranslateDisplayMode::Overlay,
            bilingual_open: false,
            target_lang: "zh-CN".to_string(),
            preprocess_stage: TranslatePreprocessStage::Translate,
            auto_translate_page: false,
            skip_inpaint: false,
            chapter_phase: ChapterPreTranslatePhase::Idle,
            chapter_done: 0,
            chapter_total: 0,
            blocks: Vec::new(),
            notice: None,
            error: None,
        }
    }
}

impl TranslateState {
    pub fn sync_original_preview(&mut self, original_preview: bool) {
        if !self.page_enabled {
            self.phase = TranslatePhase::Idle;
            return;
        }
        self.phase = if original_preview {
            TranslatePhase::BlockedByOriginalPreview
        } else {
            TranslatePhase::Showing
        };
    }

    pub fn set_page_enabled(&mut self, enabled: bool, original_preview: bool) {
        self.page_enabled = enabled;
        self.error = None;
        if !enabled {
            self.phase = TranslatePhase::Idle;
            self.notice = None;
        } else {
            self.sync_original_preview(original_preview);
        }
    }

    pub fn start_chapter(&mut self, total_pages: usize) {
        if total_pages == 0 {
            return;
        }
        self.chapter_total = total_pages;
        if self.chapter_done >= total_pages {
            self.chapter_done = 0;
        }
        self.chapter_phase = ChapterPreTranslatePhase::Running;
        self.error = None;
    }

    pub fn pause_chapter(&mut self) {
        if self.chapter_phase == ChapterPreTranslatePhase::Running {
            self.chapter_phase = ChapterPreTranslatePhase::Paused;
        }
    }

    pub fn stop_chapter(&mut self) {
        self.chapter_phase = ChapterPreTranslatePhase::Idle;
        self.chapter_done = 0;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn original_preview_blocks_and_restores_translation_showing() {
        let mut state = TranslateState::default();
        state.set_page_enabled(true, false);
        assert_eq!(state.phase, TranslatePhase::Showing);
        state.sync_original_preview(true);
        assert_eq!(state.phase, TranslatePhase::BlockedByOriginalPreview);
        state.sync_original_preview(false);
        assert_eq!(state.phase, TranslatePhase::Showing);
        state.set_page_enabled(false, false);
        assert_eq!(state.phase, TranslatePhase::Idle);
    }
}
