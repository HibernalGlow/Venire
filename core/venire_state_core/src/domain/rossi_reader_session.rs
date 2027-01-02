//! Crux domain for Rossi Reader Session, Per-Book Preferences, Quick Read,
//! Auto-Trim, Super-Resolution/Colorizer Condition Policy, OCR Translation Session,
//! and Video Page Session (`NSH-113`, coordinating `NSH-98`, `NSH-99`, `NSH-100`).

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

use crate::revision::StateError;

// ── Per-book read preference with global fallback ───────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GlobalReadPreference {
    pub read_mode: u8,
    pub double_page_mode: bool,
    pub double_page_offset: bool,
    pub auto_trim_enabled: bool,
    pub trim_threshold: u8,
    pub sr_enabled: bool,
    pub sr_model: String,
    pub colorize_enabled: bool,
    pub ocr_enabled: bool,
    pub ocr_display_mode: String,
}

impl Default for GlobalReadPreference {
    fn default() -> Self {
        Self {
            read_mode: 0,
            double_page_mode: false,
            double_page_offset: false,
            auto_trim_enabled: false,
            trim_threshold: 16,
            sr_enabled: false,
            sr_model: "real_cugan".into(),
            colorize_enabled: false,
            ocr_enabled: false,
            ocr_display_mode: "overlay".into(),
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct ComicReadPreferenceOverride {
    pub read_mode: Option<u8>,
    pub double_page_mode: Option<bool>,
    pub double_page_offset: Option<bool>,
    pub auto_trim_enabled: Option<bool>,
    pub trim_threshold: Option<u8>,
    pub sr_enabled: Option<bool>,
    pub sr_model: Option<String>,
    pub colorize_enabled: Option<bool>,
    pub ocr_enabled: Option<bool>,
    pub ocr_display_mode: Option<String>,
}

impl GlobalReadPreference {
    pub fn resolve_with(&self, ov: Option<&ComicReadPreferenceOverride>) -> Self {
        let Some(o) = ov else {
            return self.clone();
        };
        Self {
            read_mode: o.read_mode.unwrap_or(self.read_mode),
            double_page_mode: o.double_page_mode.unwrap_or(self.double_page_mode),
            double_page_offset: o.double_page_offset.unwrap_or(self.double_page_offset),
            auto_trim_enabled: o.auto_trim_enabled.unwrap_or(self.auto_trim_enabled),
            trim_threshold: o.trim_threshold.unwrap_or(self.trim_threshold),
            sr_enabled: o.sr_enabled.unwrap_or(self.sr_enabled),
            sr_model: o.sr_model.clone().unwrap_or_else(|| self.sr_model.clone()),
            colorize_enabled: o.colorize_enabled.unwrap_or(self.colorize_enabled),
            ocr_enabled: o.ocr_enabled.unwrap_or(self.ocr_enabled),
            ocr_display_mode: o
                .ocr_display_mode
                .clone()
                .unwrap_or_else(|| self.ocr_display_mode.clone()),
        }
    }
}

// ── Super-Resolution Condition Policy (mirrors super_resolution_condition.dart) ─

pub const MAX_SR_OUTPUT_PIXELS: u64 = 48_000_000;
pub const MIN_SR_GAIN_RATIO: f64 = 1.1;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SuperResolutionConditionInput {
    pub source_width: u32,
    pub source_height: u32,
    pub viewport_width: u32,
    pub viewport_height: u32,
    pub scale_factor: u32,
    pub force_upscale: bool,
    pub is_animated: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SuperResolutionDecision {
    Run,
    SkipAnimated,
    SkipGainTooSmall,
    SkipExceedsOutputBudget,
    SkipDisabled,
}

pub fn evaluate_super_resolution_condition(
    enabled: bool,
    input: &SuperResolutionConditionInput,
) -> SuperResolutionDecision {
    if !enabled && !input.force_upscale {
        return SuperResolutionDecision::SkipDisabled;
    }
    if input.is_animated {
        return SuperResolutionDecision::SkipAnimated;
    }
    // OpenSpec `rossi-reader-enhancements`: invalid dimensions/scale (<= 0) ALWAYS skip,
    // while `force_upscale` bypasses 1.1x gain gate and 48 MP output pixel budget.
    if input.source_width == 0 || input.source_height == 0 || input.scale_factor == 0 {
        return SuperResolutionDecision::SkipExceedsOutputBudget;
    }
    let scale = u64::from(input.scale_factor);
    let out_pixels = u64::from(input.source_width)
        .saturating_mul(scale)
        .saturating_mul(u64::from(input.source_height))
        .saturating_mul(scale);
    if !input.force_upscale && out_pixels > MAX_SR_OUTPUT_PIXELS {
        return SuperResolutionDecision::SkipExceedsOutputBudget;
    }
    if !input.force_upscale {
        let gain_w = f64::from(input.viewport_width) / f64::from(input.source_width);
        let gain_h = f64::from(input.viewport_height) / f64::from(input.source_height);
        if gain_w.max(gain_h) < MIN_SR_GAIN_RATIO {
            return SuperResolutionDecision::SkipGainTooSmall;
        }
    }
    SuperResolutionDecision::Run
}

// ── Quick Read & Shelf Book Navigation ──────────────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct QuickReadDecision {
    pub chapter_id: String,
    pub page_index: u32,
    pub use_offline: bool,
}

pub fn resolve_quick_read(
    last_read_chapter_id: Option<&str>,
    last_read_page_index: u32,
    ordered_chapter_ids: &[String],
    read_chapter_ids: &[String],
    downloaded_chapter_ids: &[String],
) -> Option<QuickReadDecision> {
    let chosen = last_read_chapter_id
        .filter(|id| !id.trim().is_empty())
        .map(ToOwned::to_owned)
        .or_else(|| {
            ordered_chapter_ids
                .iter()
                .find(|id| !read_chapter_ids.contains(id))
                .cloned()
        })
        .or_else(|| ordered_chapter_ids.first().cloned())?;
    let page_index = if last_read_chapter_id == Some(chosen.as_str()) {
        last_read_page_index
    } else {
        0
    };
    let use_offline = downloaded_chapter_ids.contains(&chosen);
    Some(QuickReadDecision {
        chapter_id: chosen,
        page_index,
        use_offline,
    })
}

// ── OCR Translation & Video Page Session States ─────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum PageProcessingStatus {
    #[default]
    Idle,
    Queued,
    Running,
    Ready,
    Failed,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct VideoPageSessionState {
    pub active: bool,
    pub page_index: u32,
    pub position_ms: u64,
    pub duration_ms: u64,
    pub paused: bool,
    pub muted: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub subtitle_track: Option<String>,
}

// ── Crux Domain State / Events / ViewModel ──────────────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiReaderSessionEvent {
    OpenBook {
        unique_key: String,
        chapter_id: String,
        page_index: u32,
        shelf_context_keys: Vec<String>,
    },
    TurnPage {
        page_index: u32,
    },
    CloseBook,
    SetGlobalPreference {
        preference: GlobalReadPreference,
    },
    SetBookPreferenceOverride {
        unique_key: String,
        overrides: ComicReadPreferenceOverride,
    },
    SetOcrPageStatus {
        epoch: u64,
        page_index: u32,
        status: PageProcessingStatus,
    },
    SetEnhancementPageStatus {
        epoch: u64,
        page_index: u32,
        status: PageProcessingStatus,
    },
    ToggleOriginalCompare {
        enabled: bool,
    },
    /// Session-only temporary force upscale toggle (OpenSpec `rossi-reader-enhancements`).
    /// Never persisted; resets automatically on OpenBook / CloseBook.
    SetForceUpscale {
        enabled: bool,
    },
    UpdateVideoState {
        video: VideoPageSessionState,
    },
}

#[derive(Debug, Clone, Default)]
pub struct RossiReaderSessionState {
    pub session_epoch: u64,
    pub active_book_key: Option<String>,
    pub active_chapter_id: Option<String>,
    pub current_page_index: u32,
    pub shelf_context_keys: Vec<String>,
    pub global_preference: GlobalReadPreference,
    pub book_overrides: BTreeMap<String, ComicReadPreferenceOverride>,
    pub ocr_page_status: BTreeMap<u32, PageProcessingStatus>,
    pub enhancement_page_status: BTreeMap<u32, PageProcessingStatus>,
    pub original_compare: bool,
    pub force_upscale: bool,
    pub video: VideoPageSessionState,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct RossiReaderSessionView {
    pub session_epoch: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active_book_key: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active_chapter_id: Option<String>,
    pub current_page_index: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub prev_book_key: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub next_book_key: Option<String>,
    pub effective_preference: GlobalReadPreference,
    pub current_page_ocr_status: PageProcessingStatus,
    pub current_page_enhancement_status: PageProcessingStatus,
    pub original_compare: bool,
    pub force_upscale: bool,
    pub video: VideoPageSessionState,
}

impl RossiReaderSessionState {
    pub fn validate(&self, event: &RossiReaderSessionEvent) -> Result<(), StateError> {
        match event {
            RossiReaderSessionEvent::OpenBook {
                unique_key,
                chapter_id,
                ..
            } => {
                if unique_key.trim().is_empty() || chapter_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "reader_book".into(),
                    });
                }
                Ok(())
            }
            RossiReaderSessionEvent::SetBookPreferenceOverride { unique_key, .. } => {
                if unique_key.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "unique_key".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(&mut self, event: RossiReaderSessionEvent) -> bool {
        match event {
            RossiReaderSessionEvent::OpenBook {
                unique_key,
                chapter_id,
                page_index,
                shelf_context_keys,
            } => {
                // Bump epoch so stale OCR/SR results from previous book/chapter are ignored.
                self.session_epoch = self.session_epoch.saturating_add(1);
                self.active_book_key = Some(unique_key.trim().to_string());
                self.active_chapter_id = Some(chapter_id.trim().to_string());
                self.current_page_index = page_index;
                self.shelf_context_keys = shelf_context_keys;
                self.ocr_page_status.clear();
                self.enhancement_page_status.clear();
                self.original_compare = false;
                self.force_upscale = false;
                self.video = VideoPageSessionState::default();
                true
            }
            RossiReaderSessionEvent::TurnPage { page_index } => {
                if self.current_page_index == page_index {
                    return false;
                }
                self.current_page_index = page_index;
                // Stop video playback on page turn (NSH-100 contract).
                if self.video.active && self.video.page_index != page_index {
                    self.video.paused = true;
                    self.video.active = false;
                }
                true
            }
            RossiReaderSessionEvent::CloseBook => {
                if self.active_book_key.is_none() {
                    return false;
                }
                self.session_epoch = self.session_epoch.saturating_add(1);
                self.active_book_key = None;
                self.active_chapter_id = None;
                self.ocr_page_status.clear();
                self.enhancement_page_status.clear();
                self.original_compare = false;
                self.force_upscale = false;
                self.video = VideoPageSessionState::default();
                true
            }
            RossiReaderSessionEvent::SetGlobalPreference { preference } => {
                if self.global_preference == preference {
                    return false;
                }
                self.global_preference = preference;
                true
            }
            RossiReaderSessionEvent::SetBookPreferenceOverride {
                unique_key,
                overrides,
            } => {
                if overrides.sr_enabled == Some(false) {
                    self.force_upscale = false;
                }
                self.book_overrides
                    .insert(unique_key.trim().to_string(), overrides);
                true
            }
            RossiReaderSessionEvent::SetOcrPageStatus {
                epoch,
                page_index,
                status,
            } => {
                if epoch != self.session_epoch {
                    return false;
                }
                self.ocr_page_status.insert(page_index, status);
                true
            }
            RossiReaderSessionEvent::SetEnhancementPageStatus {
                epoch,
                page_index,
                status,
            } => {
                if epoch != self.session_epoch {
                    return false;
                }
                self.enhancement_page_status.insert(page_index, status);
                true
            }
            RossiReaderSessionEvent::ToggleOriginalCompare { enabled } => {
                if self.original_compare == enabled {
                    return false;
                }
                self.original_compare = enabled;
                true
            }
            RossiReaderSessionEvent::SetForceUpscale { enabled } => {
                if self.force_upscale == enabled {
                    return false;
                }
                self.force_upscale = enabled;
                // Re-evaluate previously skipped/failed pages immediately.
                self.enhancement_page_status.clear();
                true
            }
            RossiReaderSessionEvent::UpdateVideoState { video } => {
                self.video = video;
                true
            }
        }
    }

    pub fn view(&self) -> RossiReaderSessionView {
        let effective_preference = self.global_preference.resolve_with(
            self.active_book_key
                .as_deref()
                .and_then(|k| self.book_overrides.get(k)),
        );
        let (prev_book_key, next_book_key) = self
            .active_book_key
            .as_deref()
            .and_then(|k| self.shelf_context_keys.iter().position(|x| x == k))
            .map(|idx| {
                let prev = idx
                    .checked_sub(1)
                    .and_then(|i| self.shelf_context_keys.get(i))
                    .cloned();
                let next = self.shelf_context_keys.get(idx + 1).cloned();
                (prev, next)
            })
            .unwrap_or((None, None));
        RossiReaderSessionView {
            session_epoch: self.session_epoch,
            active_book_key: self.active_book_key.clone(),
            active_chapter_id: self.active_chapter_id.clone(),
            current_page_index: self.current_page_index,
            prev_book_key,
            next_book_key,
            effective_preference,
            current_page_ocr_status: self
                .ocr_page_status
                .get(&self.current_page_index)
                .copied()
                .unwrap_or_default(),
            current_page_enhancement_status: self
                .enhancement_page_status
                .get(&self.current_page_index)
                .copied()
                .unwrap_or_default(),
            original_compare: self.original_compare,
            force_upscale: self.force_upscale,
            video: self.video.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sr_condition_and_epoch_isolation() {
        assert_eq!(
            evaluate_super_resolution_condition(
                true,
                &SuperResolutionConditionInput {
                    source_width: 800,
                    source_height: 1200,
                    viewport_width: 1600,
                    viewport_height: 2400,
                    scale_factor: 2,
                    force_upscale: false,
                    is_animated: false,
                }
            ),
            SuperResolutionDecision::Run
        );
        // OpenSpec `rossi-reader-enhancements`: force_upscale bypasses 48 MP budget, while non-force skips.
        assert_eq!(
            evaluate_super_resolution_condition(
                true,
                &SuperResolutionConditionInput {
                    source_width: 4000,
                    source_height: 4000,
                    viewport_width: 4000,
                    viewport_height: 4000,
                    scale_factor: 4,
                    force_upscale: false,
                    is_animated: false,
                }
            ),
            SuperResolutionDecision::SkipExceedsOutputBudget
        );
        assert_eq!(
            evaluate_super_resolution_condition(
                false,
                &SuperResolutionConditionInput {
                    source_width: 4000,
                    source_height: 4000,
                    viewport_width: 4000,
                    viewport_height: 4000,
                    scale_factor: 4,
                    force_upscale: true,
                    is_animated: false,
                }
            ),
            SuperResolutionDecision::Run
        );
        assert_eq!(
            evaluate_super_resolution_condition(
                true,
                &SuperResolutionConditionInput {
                    source_width: 0,
                    source_height: 1200,
                    viewport_width: 1600,
                    viewport_height: 2400,
                    scale_factor: 2,
                    force_upscale: true,
                    is_animated: false,
                }
            ),
            SuperResolutionDecision::SkipExceedsOutputBudget
        );

        let mut st = RossiReaderSessionState::default();
        st.apply(RossiReaderSessionEvent::OpenBook {
            unique_key: "bika:1".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            shelf_context_keys: vec!["bika:0".into(), "bika:1".into(), "bika:2".into()],
        });
        let ep1 = st.view().session_epoch;
        st.apply(RossiReaderSessionEvent::OpenBook {
            unique_key: "bika:2".into(),
            chapter_id: "ch1".into(),
            page_index: 0,
            shelf_context_keys: vec!["bika:0".into(), "bika:1".into(), "bika:2".into()],
        });
        // Stale OCR result from ep1 must be ignored
        assert!(!st.apply(RossiReaderSessionEvent::SetOcrPageStatus {
            epoch: ep1,
            page_index: 0,
            status: PageProcessingStatus::Ready,
        }));
        assert_eq!(st.view().prev_book_key.as_deref(), Some("bika:1"));
    }

    #[test]
    fn full_override_quick_read_video_and_enhancement_epoch() {
        let global = GlobalReadPreference::default();
        let ov = ComicReadPreferenceOverride {
            read_mode: Some(2),
            double_page_mode: Some(true),
            double_page_offset: Some(true),
            auto_trim_enabled: Some(true),
            trim_threshold: Some(24),
            sr_enabled: Some(true),
            sr_model: Some("realesrgan_4x".into()),
            colorize_enabled: Some(true),
            ocr_enabled: Some(true),
            ocr_display_mode: Some("bilingual".into()),
        };
        let resolved = global.resolve_with(Some(&ov));
        assert_eq!(resolved.read_mode, 2);
        assert!(resolved.double_page_mode);
        assert!(resolved.double_page_offset);
        assert!(resolved.auto_trim_enabled);
        assert_eq!(resolved.trim_threshold, 24);
        assert!(resolved.sr_enabled);
        assert_eq!(resolved.sr_model, "realesrgan_4x");
        assert!(resolved.colorize_enabled);
        assert!(resolved.ocr_enabled);
        assert_eq!(resolved.ocr_display_mode, "bilingual");
        assert_eq!(global.resolve_with(None), global);

        assert_eq!(
            evaluate_super_resolution_condition(
                false,
                &SuperResolutionConditionInput {
                    source_width: 800,
                    source_height: 1200,
                    viewport_width: 1600,
                    viewport_height: 2400,
                    scale_factor: 2,
                    force_upscale: false,
                    is_animated: false,
                }
            ),
            SuperResolutionDecision::SkipDisabled
        );
        assert_eq!(
            evaluate_super_resolution_condition(
                true,
                &SuperResolutionConditionInput {
                    source_width: 800,
                    source_height: 1200,
                    viewport_width: 820,
                    viewport_height: 1220,
                    scale_factor: 2,
                    force_upscale: false,
                    is_animated: false,
                }
            ),
            SuperResolutionDecision::SkipGainTooSmall
        );
        assert_eq!(
            evaluate_super_resolution_condition(
                true,
                &SuperResolutionConditionInput {
                    source_width: 800,
                    source_height: 1200,
                    viewport_width: 1600,
                    viewport_height: 2400,
                    scale_factor: 2,
                    force_upscale: false,
                    is_animated: true,
                }
            ),
            SuperResolutionDecision::SkipAnimated
        );

        let qr_last = resolve_quick_read(
            Some("ch2"),
            7,
            &["ch1".into(), "ch2".into(), "ch3".into()],
            &["ch1".into()],
            &["ch2".into()],
        )
        .unwrap();
        assert_eq!(qr_last.chapter_id, "ch2");
        assert_eq!(qr_last.page_index, 7);
        assert!(qr_last.use_offline);

        let qr_unread = resolve_quick_read(
            None,
            0,
            &["ch1".into(), "ch2".into(), "ch3".into()],
            &["ch1".into()],
            &["ch3".into()],
        )
        .unwrap();
        assert_eq!(qr_unread.chapter_id, "ch2");
        assert_eq!(qr_unread.page_index, 0);
        assert!(!qr_unread.use_offline);

        let mut st = RossiReaderSessionState::default();
        st.apply(RossiReaderSessionEvent::SetGlobalPreference { preference: global });
        st.apply(RossiReaderSessionEvent::OpenBook {
            unique_key: "bika:1".into(),
            chapter_id: "ch1".into(),
            page_index: 2,
            shelf_context_keys: vec!["bika:0".into(), "bika:1".into(), "bika:2".into()],
        });
        st.apply(RossiReaderSessionEvent::SetBookPreferenceOverride {
            unique_key: "bika:1".into(),
            overrides: ov,
        });
        let view = st.view();
        assert_eq!(view.prev_book_key.as_deref(), Some("bika:0"));
        assert_eq!(view.next_book_key.as_deref(), Some("bika:2"));
        assert_eq!(view.effective_preference.trim_threshold, 24);
        assert_eq!(view.effective_preference.ocr_display_mode, "bilingual");

        let ep = view.session_epoch;
        assert!(st.apply(RossiReaderSessionEvent::SetEnhancementPageStatus {
            epoch: ep,
            page_index: 2,
            status: PageProcessingStatus::Ready,
        }));
        assert!(!st.apply(RossiReaderSessionEvent::SetEnhancementPageStatus {
            epoch: ep + 1,
            page_index: 2,
            status: PageProcessingStatus::Failed,
        }));
        assert_eq!(
            st.view().current_page_enhancement_status,
            PageProcessingStatus::Ready
        );
        assert!(st.apply(RossiReaderSessionEvent::ToggleOriginalCompare {
            enabled: true,
        }));
        assert!(st.view().original_compare);

        st.apply(RossiReaderSessionEvent::UpdateVideoState {
            video: VideoPageSessionState {
                active: true,
                page_index: 2,
                position_ms: 1500,
                duration_ms: 10_000,
                paused: false,
                muted: false,
                subtitle_track: Some("zh".into()),
            },
        });
        st.apply(RossiReaderSessionEvent::TurnPage { page_index: 3 });
        assert!(!st.view().video.active);
        assert!(st.view().video.paused);
    }
}
