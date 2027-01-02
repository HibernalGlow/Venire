//! Framework-agnostic Crux domain for Rossi Reader Engine (`NSH-83`).
//!
//! Zero UI / NSH / GPUI / FRB / UniFFI dependencies.
//! Consolidates Rosier (`viewer/pages.rs`, `viewer/column.rs`, `turn.rs`, `turns.rs`)
//! and latest OpenSpec (`reader-page-continuity/spec.md`) logic into a single
//! deterministic Crux slice (`Event -> Model -> Effect -> ViewModel`) with
//! monotonic `revision: u64` and `session_epoch: u64` fencing:
//! - Page-turn & single/double/RTL spread decisions (primary-texture ownership)
//! - Jump history stack (`back_stack` / `forward_stack`, max depth 20, RTL marks)
//! - Directional & interleaved prefetch window + concurrency batching + stale epoch check
//! - Neighbor prefetch readiness fencing (book/page/width/epoch invalidation + zero-redecode reuse)
//! - Virtualized column viewport planner (`partition_point` binary search)
//! - Reading progress continuity (periodic save idempotency, exit flush, webtoon relayout suppression)
//! - Local read temporary copy lifecycle (`default: true`, epoch-fenced cancel/cleanup)

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub mod math;
pub use math::*;

use crate::revision::StateError;

// ── Page Continuity: Neighbor Prefetch Readiness (`reader-page-continuity`) ──

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NeighborPrefetchSlot {
    pub book_key: String,
    pub page_index: usize,
    pub target_width_px: u32,
    pub epoch: u64,
    pub ready: bool,
}

// ── Page Continuity: Progress Persistence & Exit Flush ──────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProgressContinuityState {
    pub last_saved_page: Option<usize>,
    pub dirty_page: Option<usize>,
    pub save_in_flight: bool,
    pub exit_flush_pending: bool,
    pub user_turned: bool,
    pub relayout_suppressing: bool,
}

// ── Page Continuity: Local Read Temporary Copy Lifecycle ────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LocalCopyPhase {
    #[default]
    Idle,
    Copying,
    Ready,
    FallbackOriginal,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalReadCopyState {
    pub enabled: bool,
    pub copy_epoch: u64,
    pub phase: LocalCopyPhase,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active_copy_path: Option<String>,
}

impl Default for LocalReadCopyState {
    fn default() -> Self {
        Self {
            // OpenSpec `reader-page-continuity`: default enabled when unset.
            enabled: true,
            copy_epoch: 0,
            phase: LocalCopyPhase::Idle,
            active_copy_path: None,
        }
    }
}

// ── Crux Domain Events / Effects / State / ViewModel ────────────────────────

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiReaderEngineEvent {
    OpenBook {
        book_key: String,
        total_pages: usize,
        initial_page: usize,
        #[serde(default)]
        double_page: bool,
        #[serde(default)]
        cover_alone: bool,
        #[serde(default)]
        rtl: bool,
        #[serde(default)]
        display_width_px: u32,
    },
    /// Repeated `ReaderReady` notifications must never overwrite user turns or delay saves.
    ReaderReady {
        restored_page: Option<usize>,
    },
    TurnPage {
        delta: i32,
    },
    GoToPage {
        page_index: usize,
    },
    JumpBack,
    JumpForward,
    SetLayoutOptions {
        double_page: bool,
        cover_alone: bool,
        rtl: bool,
        display_width_px: u32,
    },
    BeginNeighborPrefetch {
        page_index: usize,
        target_width_px: u32,
    },
    CompleteNeighborPrefetch {
        book_key: String,
        page_index: usize,
        target_width_px: u32,
        epoch: u64,
    },
    UpdateNeighborRealWidth {
        page_index: usize,
        required_width_px: u32,
    },
    BeginRelayout {
        remapped_page: usize,
    },
    EndRelayout,
    ReportViewportPage {
        page_index: usize,
    },
    BeginProgressSave,
    CompleteProgressSave {
        saved_page: usize,
    },
    SetLocalCopyEnabled {
        enabled: bool,
    },
    CompleteLocalCopy {
        copy_epoch: u64,
        copy_path: String,
    },
    FailLocalCopy {
        copy_epoch: u64,
    },
    CloseBook,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum RossiReaderEngineEffect {
    PersistProgress {
        book_key: String,
        page_index: usize,
        is_exit_flush: bool,
    },
    StartLocalCopy {
        book_key: String,
        copy_epoch: u64,
    },
    CleanupLocalCopy {
        copy_path: String,
    },
}

#[derive(Debug, Clone, Default)]
pub struct RossiReaderEngineState {
    pub revision: u64,
    pub session_epoch: u64,
    pub book_key: Option<String>,
    pub total_pages: usize,
    pub current_page: usize,
    pub double_page: bool,
    pub cover_alone: bool,
    pub rtl: bool,
    pub display_width_px: u32,
    pub jump_history: JumpHistoryState,
    pub neighbor_slots: BTreeMap<usize, NeighborPrefetchSlot>,
    pub reused_ready_frame_count: u64,
    pub progress: ProgressContinuityState,
    pub local_copy: LocalReadCopyState,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct RossiReaderEngineView {
    pub revision: u64,
    pub session_epoch: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub book_key: Option<String>,
    pub total_pages: usize,
    pub current_page: usize,
    pub double_page: bool,
    pub cover_alone: bool,
    pub rtl: bool,
    pub display_width_px: u32,
    pub spread: SpreadDecision,
    pub progress_ratio: f64,
    pub edge_progress_ratio: f64,
    pub track_position_percent: f64,
    pub show_slider_ticks: bool,
    pub jump_back_count: usize,
    pub jump_forward_count: usize,
    pub ready_neighbor_pages: Vec<usize>,
    pub reused_ready_frame_count: u64,
    pub progress: ProgressContinuityState,
    pub local_copy: LocalReadCopyState,
}

impl Default for SpreadDecision {
    fn default() -> Self {
        Self {
            visible_indices: Vec::new(),
            primary_texture_page: None,
            secondary_page: None,
        }
    }
}

impl RossiReaderEngineState {
    pub fn validate(&self, event: &RossiReaderEngineEvent) -> Result<(), StateError> {
        match event {
            RossiReaderEngineEvent::OpenBook { book_key, .. } => {
                if book_key.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "book_key".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(&mut self, event: RossiReaderEngineEvent) -> (bool, Vec<RossiReaderEngineEffect>) {
        if self.validate(&event).is_err() {
            return (false, Vec::new());
        }
        let mut effects = Vec::new();
        let changed = match event {
            RossiReaderEngineEvent::OpenBook {
                book_key,
                total_pages,
                initial_page,
                double_page,
                cover_alone,
                rtl,
                display_width_px,
            } => {
                if let Some(old_copy) = self.local_copy.active_copy_path.take() {
                    effects.push(RossiReaderEngineEffect::CleanupLocalCopy {
                        copy_path: old_copy,
                    });
                }
                let trimmed = book_key.trim().to_string();
                self.session_epoch = self.session_epoch.saturating_add(1);
                self.book_key = Some(trimmed.clone());
                self.total_pages = total_pages;
                self.current_page = if total_pages == 0 {
                    0
                } else {
                    initial_page.min(total_pages - 1)
                };
                self.double_page = double_page;
                self.cover_alone = cover_alone;
                self.rtl = rtl;
                self.display_width_px = display_width_px;
                self.jump_history = JumpHistoryState::default();
                self.neighbor_slots.clear();
                self.reused_ready_frame_count = 0;
                self.progress = ProgressContinuityState {
                    last_saved_page: None,
                    dirty_page: None,
                    save_in_flight: false,
                    exit_flush_pending: false,
                    user_turned: false,
                    relayout_suppressing: false,
                };
                self.local_copy.copy_epoch = self.local_copy.copy_epoch.saturating_add(1);
                if self.local_copy.enabled {
                    self.local_copy.phase = LocalCopyPhase::Copying;
                    effects.push(RossiReaderEngineEffect::StartLocalCopy {
                        book_key: trimmed,
                        copy_epoch: self.local_copy.copy_epoch,
                    });
                } else {
                    self.local_copy.phase = LocalCopyPhase::FallbackOriginal;
                }
                true
            }
            RossiReaderEngineEvent::ReaderReady { restored_page } => {
                // Never overwrite user turns after reader started, and never reset save state.
                if self.book_key.is_none() || self.progress.user_turned {
                    false
                } else if let Some(page) = restored_page {
                    let clamped = if self.total_pages == 0 {
                        0
                    } else {
                        page.min(self.total_pages - 1)
                    };
                    if clamped != self.current_page {
                        self.current_page = clamped;
                        self.progress.last_saved_page = Some(clamped);
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::TurnPage { delta } => {
                if self.book_key.is_none() || self.total_pages == 0 {
                    false
                } else {
                    let next = step_page_turn(
                        self.current_page,
                        self.total_pages,
                        self.double_page,
                        self.cover_alone,
                        delta,
                    );
                    self.transition_to_page(next, false)
                }
            }
            RossiReaderEngineEvent::GoToPage { page_index } => {
                if self.book_key.is_none() || self.total_pages == 0 {
                    false
                } else {
                    let next = page_index.min(self.total_pages - 1);
                    self.transition_to_page(next, true)
                }
            }
            RossiReaderEngineEvent::JumpBack => {
                if self.book_key.is_none() || self.total_pages <= 1 {
                    false
                } else if let Some(target) = self.jump_history.step_back(self.current_page, self.total_pages) {
                    self.transition_to_page(target, false)
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::JumpForward => {
                if self.book_key.is_none() || self.total_pages <= 1 {
                    false
                } else if let Some(target) = self.jump_history.step_forward(self.current_page, self.total_pages) {
                    self.transition_to_page(target, false)
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::SetLayoutOptions {
                double_page,
                cover_alone,
                rtl,
                display_width_px,
            } => {
                if self.double_page == double_page
                    && self.cover_alone == cover_alone
                    && self.rtl == rtl
                    && self.display_width_px == display_width_px
                {
                    false
                } else {
                    if self.display_width_px != display_width_px {
                        // Target display width changed: invalidate in-flight/ready slots at old width.
                        self.session_epoch = self.session_epoch.saturating_add(1);
                        self.neighbor_slots.clear();
                    }
                    self.double_page = double_page;
                    self.cover_alone = cover_alone;
                    self.rtl = rtl;
                    self.display_width_px = display_width_px;
                    true
                }
            }
            RossiReaderEngineEvent::BeginNeighborPrefetch {
                page_index,
                target_width_px,
            } => {
                let Some(book_key) = self.book_key.clone() else {
                    return (false, effects);
                };
                if page_index >= self.total_pages || target_width_px == 0 {
                    return (false, effects);
                }
                let slot = NeighborPrefetchSlot {
                    book_key,
                    page_index,
                    target_width_px,
                    epoch: self.session_epoch,
                    ready: false,
                };
                if self.neighbor_slots.get(&page_index) == Some(&slot) {
                    false
                } else {
                    self.neighbor_slots.insert(page_index, slot);
                    true
                }
            }
            RossiReaderEngineEvent::CompleteNeighborPrefetch {
                book_key,
                page_index,
                target_width_px,
                epoch,
            } => {
                // OpenSpec `reader-page-continuity`: reject stale completions if book/page/width/epoch changed.
                if epoch != self.session_epoch || self.book_key.as_deref() != Some(book_key.as_str()) {
                    false
                } else if let Some(slot) = self.neighbor_slots.get_mut(&page_index) {
                    if slot.epoch == epoch && slot.target_width_px == target_width_px && !slot.ready {
                        slot.ready = true;
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::UpdateNeighborRealWidth {
                page_index,
                required_width_px,
            } => {
                // OpenSpec `reader-page-continuity`: if required draw width did NOT increase,
                // keep the existing in-flight or ready slot intact.
                if let Some(slot) = self.neighbor_slots.get(&page_index) {
                    if required_width_px > slot.target_width_px {
                        self.neighbor_slots.remove(&page_index);
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
            RossiReaderEngineEvent::BeginRelayout { remapped_page } => {
                let clamped = if self.total_pages == 0 {
                    0
                } else {
                    remapped_page.min(self.total_pages - 1)
                };
                self.progress.relayout_suppressing = true;
                self.current_page = clamped;
                self.progress.dirty_page = Some(clamped);
                true
            }
            RossiReaderEngineEvent::EndRelayout => {
                if !self.progress.relayout_suppressing {
                    false
                } else {
                    self.progress.relayout_suppressing = false;
                    true
                }
            }
            RossiReaderEngineEvent::ReportViewportPage { page_index } => {
                // OpenSpec `reader-page-continuity`: ignore stale viewport reports during relayout.
                if self.book_key.is_none() || self.total_pages == 0 || self.progress.relayout_suppressing {
                    false
                } else {
                    let clamped = page_index.min(self.total_pages - 1);
                    self.transition_to_page(clamped, false)
                }
            }
            RossiReaderEngineEvent::BeginProgressSave => {
                let Some(book_key) = self.book_key.clone() else {
                    return (false, effects);
                };
                if self.progress.save_in_flight {
                    return (false, effects);
                }
                let Some(target) = self.progress.dirty_page else {
                    return (false, effects);
                };
                if self.progress.last_saved_page == Some(target) {
                    self.progress.dirty_page = None;
                    return (false, effects);
                }
                self.progress.save_in_flight = true;
                effects.push(RossiReaderEngineEffect::PersistProgress {
                    book_key,
                    page_index: target,
                    is_exit_flush: false,
                });
                true
            }
            RossiReaderEngineEvent::CompleteProgressSave { saved_page } => {
                if !self.progress.save_in_flight {
                    return (false, effects);
                }
                self.progress.save_in_flight = false;
                self.progress.last_saved_page = Some(saved_page);
                if self.progress.dirty_page == Some(saved_page) {
                    self.progress.dirty_page = None;
                }
                // If user turned to another page during in-flight save and exited, emit final flush now.
                if self.progress.exit_flush_pending {
                    if let (Some(book_key), Some(latest)) =
                        (self.book_key.clone(), self.progress.dirty_page)
                    {
                        if self.progress.last_saved_page != Some(latest) {
                            self.progress.save_in_flight = true;
                            effects.push(RossiReaderEngineEffect::PersistProgress {
                                book_key,
                                page_index: latest,
                                is_exit_flush: true,
                            });
                            return (true, effects);
                        }
                    }
                    self.progress.exit_flush_pending = false;
                    self.finish_close(&mut effects);
                }
                true
            }
            RossiReaderEngineEvent::SetLocalCopyEnabled { enabled } => {
                if self.local_copy.enabled == enabled {
                    false
                } else {
                    self.local_copy.enabled = enabled;
                    true
                }
            }
            RossiReaderEngineEvent::CompleteLocalCopy {
                copy_epoch,
                copy_path,
            } => {
                if copy_epoch != self.local_copy.copy_epoch || self.book_key.is_none() {
                    // Stale copy completed after leaving/switching books -> clean it up immediately.
                    if !copy_path.trim().is_empty() {
                        effects.push(RossiReaderEngineEffect::CleanupLocalCopy { copy_path });
                    }
                    false
                } else {
                    self.local_copy.phase = LocalCopyPhase::Ready;
                    self.local_copy.active_copy_path = Some(copy_path);
                    true
                }
            }
            RossiReaderEngineEvent::FailLocalCopy { copy_epoch } => {
                if copy_epoch != self.local_copy.copy_epoch {
                    false
                } else {
                    self.local_copy.phase = LocalCopyPhase::FallbackOriginal;
                    self.local_copy.active_copy_path = None;
                    true
                }
            }
            RossiReaderEngineEvent::CloseBook => {
                if self.book_key.is_none() {
                    false
                } else if self.progress.save_in_flight {
                    // Wait for in-flight save to finish before flushing final page & closing.
                    self.progress.exit_flush_pending = true;
                    true
                } else {
                    if let (Some(book_key), Some(latest)) =
                        (self.book_key.clone(), self.progress.dirty_page)
                    {
                        if self.progress.last_saved_page != Some(latest) {
                            effects.push(RossiReaderEngineEffect::PersistProgress {
                                book_key,
                                page_index: latest,
                                is_exit_flush: true,
                            });
                        }
                    }
                    self.finish_close(&mut effects);
                    true
                }
            }
        };

        if changed {
            self.revision = self.revision.saturating_add(1);
        }
        (changed, effects)
    }

    fn transition_to_page(&mut self, next: usize, record_jump: bool) -> bool {
        if next == self.current_page {
            return false;
        }
        let prev = self.current_page;
        if record_jump {
            self.jump_history.record_jump(prev, next, self.total_pages);
        }
        self.current_page = next;
        self.progress.user_turned = true;
        self.progress.dirty_page = Some(next);
        // OpenSpec `reader-page-continuity`: if neighbor frame is ready at current width & epoch,
        // consume directly on first frame without re-decoding.
        if let Some(slot) = self.neighbor_slots.remove(&next) {
            if slot.ready
                && slot.epoch == self.session_epoch
                && (self.display_width_px == 0 || slot.target_width_px >= self.display_width_px)
            {
                self.reused_ready_frame_count = self.reused_ready_frame_count.saturating_add(1);
            }
        }
        true
    }

    fn finish_close(&mut self, effects: &mut Vec<RossiReaderEngineEffect>) {
        self.session_epoch = self.session_epoch.saturating_add(1);
        self.local_copy.copy_epoch = self.local_copy.copy_epoch.saturating_add(1);
        if let Some(copy_path) = self.local_copy.active_copy_path.take() {
            effects.push(RossiReaderEngineEffect::CleanupLocalCopy { copy_path });
        }
        self.local_copy.phase = LocalCopyPhase::Idle;
        self.book_key = None;
        self.total_pages = 0;
        self.current_page = 0;
        self.neighbor_slots.clear();
        self.jump_history = JumpHistoryState::default();
        self.progress = ProgressContinuityState::default();
    }

    pub fn view(&self) -> RossiReaderEngineView {
        let spread = resolve_visible_spread(
            self.current_page as isize,
            self.total_pages as isize,
            self.double_page,
            self.cover_alone,
            self.rtl,
        );
        let ready_neighbor_pages = self
            .neighbor_slots
            .values()
            .filter(|s| s.ready && s.epoch == self.session_epoch)
            .map(|s| s.page_index)
            .collect();
        RossiReaderEngineView {
            revision: self.revision,
            session_epoch: self.session_epoch,
            book_key: self.book_key.clone(),
            total_pages: self.total_pages,
            current_page: self.current_page,
            double_page: self.double_page,
            cover_alone: self.cover_alone,
            rtl: self.rtl,
            display_width_px: self.display_width_px,
            spread,
            progress_ratio: compute_progress_ratio(self.current_page, self.total_pages),
            edge_progress_ratio: compute_edge_progress_ratio(self.current_page, self.total_pages),
            track_position_percent: compute_track_position_percent(
                self.current_page,
                self.total_pages,
                self.rtl,
            ),
            show_slider_ticks: should_show_slider_ticks(self.total_pages),
            jump_back_count: self.jump_history.back_stack.len(),
            jump_forward_count: self.jump_history.forward_stack.len(),
            ready_neighbor_pages,
            reused_ready_frame_count: self.reused_ready_frame_count,
            progress: self.progress.clone(),
            local_copy: self.local_copy.clone(),
        }
    }
}


#[cfg(test)]
mod tests;
