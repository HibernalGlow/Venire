//! Framework-agnostic core state machine for Venire Reader (`NSH-84`).
//!
//! Zero `nsh-core` or `nsh-gpu` dependencies: this module owns the canonical
//! lightweight `ReaderViewModel`, monotonic `revision` tracking, strict input
//! validation, and `dispatch` / `subscribe` / `execute` / `get_view_model`
//! contracts. Pixel buffers and archive bytes never enter this state layer.

use crate::enhance::{UpscaleState, model_scale, normalize_resolution_threshold, supported_here};
use crate::translate::{TranslateDisplayMode, TranslatePrefs, TranslatePreprocessStage, TranslateState};
use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReaderLoadState {
    #[default]
    Idle,
    Loading,
    Ready,
    Error,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReaderMode {
    #[default]
    Paged,
    Double,
    Vertical,
}

impl ReaderMode {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "paged" => Some(Self::Paged),
            "double" => Some(Self::Double),
            "vertical" => Some(Self::Vertical),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReaderDirection {
    #[default]
    Ltr,
    Rtl,
}

impl ReaderDirection {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "ltr" => Some(Self::Ltr),
            "rtl" => Some(Self::Rtl),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReaderFit {
    #[default]
    Original,
    Contain,
    FitWidth,
    FitHeight,
}

impl ReaderFit {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "original" => Some(Self::Original),
            "contain" => Some(Self::Contain),
            "fit_width" => Some(Self::FitWidth),
            "fit_height" => Some(Self::FitHeight),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReaderSort {
    #[default]
    Original,
    Name,
    NameDesc,
    Reverse,
}

impl ReaderSort {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "original" => Some(Self::Original),
            "name" => Some(Self::Name),
            "name_desc" => Some(Self::NameDesc),
            "reverse" => Some(Self::Reverse),
            _ => None,
        }
    }
}

/// Mutually exclusive reader gesture lock owned by Rust Core (`NSH-72`).
///
/// Prevents pan/pinch/loupe/radial gestures from stealing focus from one another.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReaderGestureMode {
    #[default]
    Idle,
    Pan,
    Pinch,
    Loupe,
    Radial,
}

impl ReaderGestureMode {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "idle" => Some(Self::Idle),
            "pan" => Some(Self::Pan),
            "pinch" => Some(Self::Pinch),
            "loupe" => Some(Self::Loupe),
            "radial" => Some(Self::Radial),
            _ => None,
        }
    }

    pub fn can_transition_to(self, next: Self) -> bool {
        if self == next || next == Self::Idle || self == Self::Idle {
            return true;
        }
        // Exclusive overlays (Loupe, Radial) block Pan/Pinch until released.
        // Pan and Pinch cannot steal directly without returning to Idle.
        false
    }
}

/// Lightweight UI-facing reader projection (never contains pixel or archive bytes).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReaderViewModel {
    pub session: u32,
    pub load_state: ReaderLoadState,
    pub page: usize,
    pub source_page: usize,
    pub page_count: usize,
    pub order: Vec<usize>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub image_pages: Vec<usize>,
    pub mode: ReaderMode,
    pub direction: ReaderDirection,
    pub fit: ReaderFit,
    pub sort: ReaderSort,
    pub zoom: f32,
    pub rotation: u16,
    pub slideshow_interval_ms: u32,
    pub slideshow_paused: bool,
    #[serde(default)]
    pub gesture_mode: ReaderGestureMode,
    pub memory_pressure_count: u64,
    #[serde(default)]
    pub upscale: UpscaleState,
    #[serde(default)]
    pub translate: TranslateState,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub last_error: Option<String>,
}

impl Default for ReaderViewModel {
    fn default() -> Self {
        Self {
            session: 0,
            load_state: ReaderLoadState::Idle,
            page: 0,
            source_page: 0,
            page_count: 0,
            order: Vec::new(),
            image_pages: Vec::new(),
            mode: ReaderMode::Paged,
            direction: ReaderDirection::Ltr,
            fit: ReaderFit::Original,
            sort: ReaderSort::Original,
            zoom: 1.0,
            rotation: 0,
            slideshow_interval_ms: 0,
            slideshow_paused: false,
            gesture_mode: ReaderGestureMode::Idle,
            memory_pressure_count: 0,
            upscale: crate::enhance::initial_state(),
            translate: TranslateState::default(),
            last_error: None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RevisionedReaderViewModel {
    pub revision: u64,
    pub data: ReaderViewModel,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReaderDispatchResult {
    pub ok: bool,
    pub changed: bool,
    pub revision: u64,
    pub session: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReaderSubscribeResult {
    pub revision: u64,
    pub changed: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub view_model: Option<RevisionedReaderViewModel>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReaderExecuteResult {
    pub ok: bool,
    pub command: String,
    pub revision: u64,
    pub session: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ReaderEvent {
    Open { source: Value },
    GoTo { page: u32 },
    Next,
    Prev,
    SetMode { mode: String },
    SetDirection { direction: String },
    SetFit { fit: String },
    ZoomTo { zoom: f64 },
    Rotate { degrees: i32 },
    SetSort { order: String },
    SetSlideshow { interval_ms: u32 },
    PauseSlideshow { paused: bool },
    SetUpscale { enabled: bool },
    SetForceUpscale { enabled: bool },
    SetDenoise { enabled: bool },
    SetOriginalPreview { enabled: bool },
    SetUpscaleModel { model_id: String },
    SetUpscaleAuto { enabled: bool },
    SetUpscaleResolutionThreshold { threshold: String },
    SetUpscaleConditional { enabled: bool },
    SetTranslationVisible { visible: bool },
    TogglePageTranslation,
    SetTranslationDisplayMode { mode: String },
    SetBilingualPanel { open: bool },
    SetTranslatePreprocessStage { stage: String },
    SetTranslateAutoPage { enabled: bool },
    SetTranslateSkipInpaint { enabled: bool },
    StartChapterPreTranslate,
    PauseChapterPreTranslate,
    StopChapterPreTranslate,
    SetGestureMode { mode: String },
    MemoryPressure,
    Close,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ReaderFacadeCommand {
    Ping,
    Open { source: Value },
    MemoryPressure,
    CacheStats,
    TrimMemory,
    Prefetch {
        around_page: u32,
        #[serde(default)]
        ahead: u32,
        #[serde(default)]
        behind: u32,
    },
    Close,
    ResetForTest,
}

#[derive(Debug, Default)]
pub struct ReaderCore {
    revision: u64,
    model: ReaderViewModel,
    pressure_at_open: u64,
    pub(crate) wheel: venire_state_core::domain::reader_wheel::ReaderWheel,
    pub(crate) book_key: String,
    pub(crate) sr_edited: bool,
    pub(crate) distances: Option<(usize, usize)>,
    #[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
    image_names: Vec<String>,
    #[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
    standalone_pages: Vec<bool>,
    #[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
    matched_indices: Option<Vec<usize>>,
}

impl ReaderCore {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn revision(&self) -> u64 {
        self.revision
    }

    pub fn session(&self) -> u32 {
        self.model.session
    }

    pub fn view(&self) -> RevisionedReaderViewModel {
        RevisionedReaderViewModel {
            revision: self.revision,
            data: self.model.clone(),
        }
    }

    pub fn subscribe(&self, since_revision: u32) -> ReaderSubscribeResult {
        let changed = self.revision > u64::from(since_revision);
        ReaderSubscribeResult {
            revision: self.revision,
            changed,
            view_model: if changed { Some(self.view()) } else { None },
        }
    }

    pub fn reset_for_test(&mut self) {
        self.wheel = Default::default();
        self.revision = 0;
        self.model = ReaderViewModel::default();
    }

    fn commit(&mut self, mut next: ReaderViewModel) -> bool {
        if next.source_page != self.model.source_page {
            next.upscale.reset_page((0, 0));
        }
        #[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
        let next = self.project_spread(next);
        if self.model == next {
            return false;
        }
        self.model = next;
        self.revision = self.revision.saturating_add(1);
        true
    }

    pub(crate) fn restore_enhancement(
        &mut self,
        state: UpscaleState,
        translate_prefs: TranslatePrefs,
        distances: (usize, usize),
    ) {
        self.distances = Some(distances);
        let mut next = self.model.clone();
        next.upscale = state;
        next.translate.preprocess_stage = translate_prefs.preprocess_stage;
        next.translate.auto_translate_page = translate_prefs.auto_translate_page;
        next.translate.skip_inpaint = translate_prefs.skip_inpaint;
        self.commit(next);
    }
    // The public pressure counter is process-wide. Scope speculative work to this book.
    pub(crate) fn can_prefetch(&self) -> bool {
        self.model.session != 0 && self.model.memory_pressure_count == self.pressure_at_open
    }

    pub fn on_session_opened(&mut self, session_id: u32) -> bool {
        self.pressure_at_open = self.model.memory_pressure_count;
        self.wheel = Default::default();
        self.sr_edited = false;
        self.distances = None;
        self.book_key.clear();
        #[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
        {
            self.image_names.clear();
            self.standalone_pages.clear();
            self.matched_indices = None;
        }
        let mut next = ReaderViewModel {
            session: session_id,
            load_state: ReaderLoadState::Loading,
            memory_pressure_count: self.model.memory_pressure_count,
            ..ReaderViewModel::default()
        };
        next.last_error = None;
        self.commit(next)
    }

    pub fn on_open_failed(&mut self, reason: impl Into<String>) -> bool {
        let mut next = self.model.clone();
        next.last_error = Some(reason.into());
        self.commit(next)
    }

    pub fn on_closed(&mut self) -> bool {
        #[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
        {
            self.image_names.clear();
            self.standalone_pages.clear();
            self.matched_indices = None;
        }
        if self.model.session == 0 && self.model.load_state == ReaderLoadState::Idle {
            return false;
        }
        let next = ReaderViewModel {
            session: 0,
            load_state: ReaderLoadState::Idle,
            memory_pressure_count: self.model.memory_pressure_count,
            ..ReaderViewModel::default()
        };
        self.commit(next)
    }

    pub fn on_memory_pressure(&mut self) -> bool {
        let mut next = self.model.clone();
        next.memory_pressure_count = next.memory_pressure_count.saturating_add(1);
        self.commit(next)
    }

    pub fn set_mode(&mut self, mode: ReaderMode) -> bool {
        let mut next = self.model.clone();
        next.mode = mode;
        self.commit(next)
    }

    pub fn set_direction(&mut self, direction: ReaderDirection) -> bool {
        let mut next = self.model.clone();
        next.direction = direction;
        self.commit(next)
    }

    pub fn set_fit(&mut self, fit: ReaderFit) -> bool {
        let mut next = self.model.clone();
        next.fit = fit;
        next.zoom = 1.0;
        self.commit(next)
    }

    pub fn set_zoom(&mut self, zoom: f32) -> bool {
        if !zoom.is_finite() {
            return false;
        }
        let clamped = zoom.clamp(0.5, 8.0);
        let mut next = self.model.clone();
        next.zoom = clamped;
        self.commit(next)
    }

    pub fn rotate_quarters(&mut self, quarters: i32) -> bool {
        let current = i32::from(self.model.rotation / 90);
        let turn = (current + quarters).rem_euclid(4) as u16;
        let mut next = self.model.clone();
        next.rotation = turn * 90;
        self.commit(next)
    }

    pub fn set_sort(&mut self, sort: ReaderSort) -> bool {
        let mut next = self.model.clone();
        next.sort = sort;
        self.commit(next)
    }

    pub fn set_slideshow(&mut self, interval_ms: u32) -> bool {
        let mut next = self.model.clone();
        next.slideshow_interval_ms = interval_ms;
        next.slideshow_paused = false;
        self.commit(next)
    }

    pub fn pause_slideshow(&mut self, paused: bool) -> bool {
        if self.model.slideshow_interval_ms == 0 {
            return false;
        }
        let mut next = self.model.clone();
        next.slideshow_paused = paused;
        self.commit(next)
    }

    pub fn on_viewport_page(
        &mut self,
        session_id: u32,
        page: usize,
        source_page: usize,
        page_count: usize,
    ) -> bool {
        if self.model.session != session_id {
            return false;
        }
        let mut next = self.model.clone();
        next.page = page;
        next.source_page = source_page;
        next.page_count = page_count;
        self.commit(next)
    }

    pub fn on_viewport_load_state(
        &mut self,
        session_id: u32,
        state: ReaderLoadState,
        page: usize,
        source_page: usize,
        page_count: usize,
    ) -> bool {
        if self.model.session != session_id {
            return false;
        }
        let mut next = self.model.clone();
        next.load_state = state;
        next.page = page;
        next.source_page = source_page;
        next.page_count = page_count;
        if state == ReaderLoadState::Ready {
            next.last_error = None;
        }
        self.commit(next)
    }

    #[allow(clippy::too_many_arguments)]
    pub fn on_viewport_settings(
        &mut self,
        session_id: u32,
        sort: ReaderSort,
        interval_ms: u32,
        paused: bool,
        mode: ReaderMode,
        direction: ReaderDirection,
        fit: ReaderFit,
        zoom: f32,
        rotation: u16,
    ) -> bool {
        if self.model.session != session_id {
            return false;
        }
        let mut next = self.model.clone();
        next.sort = sort;
        next.slideshow_interval_ms = interval_ms;
        next.slideshow_paused = paused;
        next.mode = mode;
        next.direction = direction;
        next.fit = fit;
        next.zoom = zoom;
        next.rotation = rotation;
        self.commit(next)
    }

    pub fn on_viewport_order(&mut self, session_id: u32, order: Vec<usize>) -> bool {
        if self.model.session != session_id {
            return false;
        }
        let mut next = self.model.clone();
        next.order = order;
        self.commit(next)
    }

    pub fn on_viewport_error(&mut self, session_id: u32, message: String) -> bool {
        if self.model.session != session_id {
            return false;
        }
        let mut next = self.model.clone();
        next.load_state = ReaderLoadState::Error;
        next.last_error = Some(message);
        self.commit(next)
    }

    pub(crate) fn projection(&self) -> &ReaderViewModel {
        &self.model
    }
    pub(crate) fn upscale(&self) -> &UpscaleState {
        &self.model.upscale
    }

    pub(crate) fn report_upscale(
        &mut self,
        session: u32,
        page: usize,
        mut state: UpscaleState,
    ) -> bool {
        state.auto_enabled = self.model.upscale.auto_enabled;
        state.resolution_threshold = self.model.upscale.resolution_threshold.clone();
        state.conditional_enabled = self.model.upscale.conditional_enabled;
        if session != self.session()
            || page != self.model.source_page
            || self.model.upscale.book_enabled != state.book_enabled
            || self.model.upscale.model_id != state.model_id
            || self.model.upscale.options() != state.options()
            || self.model.upscale.original_preview != state.original_preview
            || self.model.upscale == state
        {
            return false;
        }
        self.model.upscale = state;
        self.revision = self.revision.saturating_add(1);
        true
    }

    pub fn set_upscale(&mut self, enabled: bool) -> bool {
        let mut next = self.model.clone();
        if next.upscale.book_enabled == enabled {
            return false;
        }
        next.upscale.book_enabled = enabled;
        if !enabled {
            next.upscale.force_upscale = false;
        }
        let (sw, sh) = (next.upscale.source_width, next.upscale.source_height);
        next.upscale.reset_page((sw, sh));
        self.commit(next)
    }

    pub fn set_force_upscale(&mut self, enabled: bool) -> bool {
        let mut next = self.model.clone();
        if next.upscale.force_upscale == enabled {
            return false;
        }
        next.upscale.force_upscale = enabled;
        let (sw, sh) = (next.upscale.source_width, next.upscale.source_height);
        next.upscale.reset_page((sw, sh));
        self.commit(next)
    }

    pub fn set_denoise(&mut self, enabled: bool) -> bool {
        let mut next = self.model.clone();
        if next.upscale.denoise_enabled == enabled {
            return false;
        }
        next.upscale.denoise_enabled = enabled;
        let (sw, sh) = (next.upscale.source_width, next.upscale.source_height);
        next.upscale.reset_page((sw, sh));
        self.commit(next)
    }

    pub fn set_original_preview(&mut self, enabled: bool) -> bool {
        let mut next = self.model.clone();
        if next.upscale.original_preview == enabled {
            return false;
        }
        next.upscale.original_preview = enabled;
        let (sw, sh) = (next.upscale.source_width, next.upscale.source_height);
        next.upscale.reset_page((sw, sh));
        next.translate.sync_original_preview(enabled);
        self.commit(next)
    }

    pub fn set_upscale_model(&mut self, model_id: &str) -> bool {
        if !supported_here(model_id) {
            return false;
        }
        let mut next = self.model.clone();
        if next.upscale.model_id == model_id {
            return false;
        }
        next.upscale.model_id = model_id.to_string();
        next.upscale.scale = model_scale(model_id);
        let (sw, sh) = (next.upscale.source_width, next.upscale.source_height);
        next.upscale.reset_page((sw, sh));
        self.commit(next)
    }

    pub fn set_upscale_auto(&mut self, enabled: bool) -> bool {
        let mut next = self.model.clone();
        if next.upscale.auto_enabled == enabled {
            return false;
        }
        next.upscale.auto_enabled = enabled;
        self.commit(next)
    }

    pub fn set_upscale_resolution_threshold(&mut self, threshold: &str) -> bool {
        let Some(canonical) = normalize_resolution_threshold(threshold) else {
            return false;
        };
        let mut next = self.model.clone();
        if next.upscale.resolution_threshold == canonical {
            return false;
        }
        next.upscale.resolution_threshold = canonical.to_string();
        let (sw, sh) = (next.upscale.source_width, next.upscale.source_height);
        next.upscale.reset_page((sw, sh));
        self.commit(next)
    }

    pub fn set_upscale_conditional(&mut self, enabled: bool) -> bool {
        let mut next = self.model.clone();
        if next.upscale.conditional_enabled == enabled {
            return false;
        }
        next.upscale.conditional_enabled = enabled;
        let (sw, sh) = (next.upscale.source_width, next.upscale.source_height);
        next.upscale.reset_page((sw, sh));
        self.commit(next)
    }

    pub fn set_translation_visible(&mut self, visible: bool) -> bool {
        let mut next = self.model.clone();
        let original_preview = next.upscale.original_preview;
        next.translate.set_page_enabled(visible, original_preview);
        self.commit(next)
    }

    pub fn toggle_page_translation(&mut self) -> bool {
        let target = !self.model.translate.page_enabled;
        self.set_translation_visible(target)
    }

    pub fn set_translation_display_mode(&mut self, mode: TranslateDisplayMode) -> bool {
        let mut next = self.model.clone();
        next.translate.display_mode = mode;
        self.commit(next)
    }

    pub fn set_bilingual_panel(&mut self, open: bool) -> bool {
        let mut next = self.model.clone();
        next.translate.bilingual_open = open;
        self.commit(next)
    }

    pub fn set_translate_preprocess_stage(&mut self, stage: TranslatePreprocessStage) -> bool {
        let mut next = self.model.clone();
        if next.translate.preprocess_stage == stage {
            return false;
        }
        next.translate.preprocess_stage = stage;
        self.commit(next)
    }

    pub fn set_translate_auto_page(&mut self, enabled: bool) -> bool {
        let mut next = self.model.clone();
        if next.translate.auto_translate_page == enabled {
            return false;
        }
        next.translate.auto_translate_page = enabled;
        self.commit(next)
    }

    pub fn set_translate_skip_inpaint(&mut self, enabled: bool) -> bool {
        let mut next = self.model.clone();
        if next.translate.skip_inpaint == enabled {
            return false;
        }
        next.translate.skip_inpaint = enabled;
        self.commit(next)
    }

    pub fn ocr_stage_plan(&self) -> crate::ocr_pipeline::OcrStagePlan {
        crate::ocr_pipeline::OcrStagePlan::from_prefs(&TranslatePrefs {
            preprocess_stage: self.model.translate.preprocess_stage,
            auto_translate_page: self.model.translate.auto_translate_page,
            skip_inpaint: self.model.translate.skip_inpaint,
        })
    }

    pub fn start_chapter_pre_translate(&mut self) -> bool {
        let total = self.model.page_count.max(1);
        let mut next = self.model.clone();
        next.translate.start_chapter(total);
        self.commit(next)
    }

    pub fn pause_chapter_pre_translate(&mut self) -> bool {
        let mut next = self.model.clone();
        next.translate.pause_chapter();
        self.commit(next)
    }

    pub fn stop_chapter_pre_translate(&mut self) -> bool {
        let mut next = self.model.clone();
        next.translate.stop_chapter();
        self.commit(next)
    }

    /// Transitions the mutually exclusive reader gesture lock (`idle | pan | pinch | loupe | radial`).
    /// Returns `Err` if a competing active gesture holds the lock.
    pub fn set_gesture_mode(&mut self, mode: ReaderGestureMode) -> Result<bool, String> {
        if !self.model.gesture_mode.can_transition_to(mode) {
            return Err(format!(
                "gesture_locked:{:?}->{:?}",
                self.model.gesture_mode, mode
            ));
        }
        if self.model.gesture_mode == mode {
            return Ok(false);
        }
        let mut next = self.model.clone();
        next.gesture_mode = mode;
        Ok(self.commit(next))
    }

    /// Computes a clamped metadata-only prefetch window `[start, end]` without allocating buffers.
    pub fn prefetch_window(&self, around_page: u32, ahead: u32, behind: u32) -> (usize, usize, usize) {
        let total = self.model.page_count;
        if total == 0 {
            return (0, 0, 0);
        }
        let center = (around_page as usize).min(total - 1);
        let start = center.saturating_sub(behind as usize);
        let end = (center.saturating_add(ahead as usize)).min(total - 1);
        (start, end, end - start + 1)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn core_revision_is_monotonic_and_idempotent() {
        let mut core = ReaderCore::new();
        assert_eq!(core.revision(), 0);
        assert!(!core.subscribe(0).changed);
        assert!(core.subscribe(0).view_model.is_none());

        assert!(core.on_session_opened(1));
        assert_eq!(core.revision(), 1);
        let sub = core.subscribe(0);
        assert!(sub.changed);
        assert_eq!(sub.revision, 1);
        assert_eq!(sub.view_model.as_ref().unwrap().data.session, 1);
        assert_eq!(
            sub.view_model.as_ref().unwrap().data.load_state,
            ReaderLoadState::Loading
        );

        // Idempotent mode/direction/fit do not bump revision
        assert!(!core.set_mode(ReaderMode::Paged));
        assert_eq!(core.revision(), 1);
        assert!(core.set_mode(ReaderMode::Double));
        assert_eq!(core.revision(), 2);
        assert!(!core.set_mode(ReaderMode::Double));
        assert_eq!(core.revision(), 2);

        // Slideshow pause requires active interval
        assert!(!core.pause_slideshow(true));
        assert_eq!(core.revision(), 2);
        assert!(core.set_slideshow(1500));
        assert_eq!(core.revision(), 3);
        assert!(core.pause_slideshow(true));
        assert_eq!(core.revision(), 4);
        assert!(!core.pause_slideshow(true));
        assert_eq!(core.revision(), 4);

        // Stale session updates are fenced out
        assert!(!core.on_viewport_page(999, 1, 1, 10));
        assert_eq!(core.revision(), 4);
        assert!(core.on_viewport_page(1, 2, 2, 10));
        assert_eq!(core.revision(), 5);

        // Close is idempotent after first close
        assert!(core.on_closed());
        assert_eq!(core.revision(), 6);
        assert!(!core.on_closed());
        assert_eq!(core.revision(), 6);
    }

    #[test]
    fn gesture_mode_arbitration_is_mutually_exclusive_and_idempotent() {
        let mut core = ReaderCore::new();
        core.on_session_opened(3);
        let rev0 = core.revision();
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Idle), Ok(false));
        assert_eq!(core.revision(), rev0);

        // Loupe locks out Pan, Pinch, and Radial until released back to Idle.
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Loupe), Ok(true));
        assert_eq!(core.revision(), rev0 + 1);
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Loupe), Ok(false));
        assert!(core.set_gesture_mode(ReaderGestureMode::Pan).is_err());
        assert!(core.set_gesture_mode(ReaderGestureMode::Pinch).is_err());
        assert!(core.set_gesture_mode(ReaderGestureMode::Radial).is_err());
        assert_eq!(core.revision(), rev0 + 1);

        // Release to Idle, then Radial locks out Pan.
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Idle), Ok(true));
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Radial), Ok(true));
        assert!(core.set_gesture_mode(ReaderGestureMode::Pan).is_err());
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Idle), Ok(true));

        // Pan and Pinch cannot steal directly without returning to Idle.
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Pan), Ok(true));
        assert!(core.set_gesture_mode(ReaderGestureMode::Pinch).is_err());
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Idle), Ok(true));
        assert_eq!(core.set_gesture_mode(ReaderGestureMode::Pinch), Ok(true));
    }

    #[test]
    fn prefetch_window_clamps_to_page_count_without_allocating_bytes() {
        let mut core = ReaderCore::new();
        assert_eq!(core.prefetch_window(5, 8, 4), (0, 0, 0));
        core.on_session_opened(2);
        core.on_viewport_load_state(2, ReaderLoadState::Ready, 1, 1, 10);
        assert_eq!(core.prefetch_window(1, 8, 4), (0, 9, 10));
        assert_eq!(core.prefetch_window(5, 2, 1), (4, 7, 4));
        assert_eq!(core.prefetch_window(99, 3, 2), (7, 9, 3));
    }

    #[test]
    fn view_model_stays_lightweight_without_pixel_or_ui_transient_keys() {
        let mut core = ReaderCore::new();
        core.on_session_opened(7);
        core.on_viewport_order(7, vec![1, 0]);
        core.on_viewport_load_state(7, ReaderLoadState::Ready, 0, 1, 2);
        let json = serde_json::to_string(&core.view()).unwrap();
        for forbidden in ["rgba", "pixels", "bytes", "hover", "popover", "draft_input"] {
            assert!(
                !json.contains(forbidden),
                "unexpected heavyweight/transient field {forbidden} in {json}"
            );
        }
    }
}

#[cfg(any(feature = "image-viewport", feature = "appkit-media"))]
#[path = "image_viewport.rs"]
mod image_viewport;

#[path = "image_fit.rs"]
mod image_fit;
