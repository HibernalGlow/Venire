//! Venire Task 4.7: Reader fault-injection & recovery state machine.
//!
//! Enforces at-most-once canvas rebuild per fault cycle, exact preservation of
//! page/direction/zoom center across recovery, single-close semantics for stale
//! surface references, and clean fallback to the legacy route when in-page
//! recovery cannot hold.
use std::collections::{HashMap, HashSet};

/// Faults that can interrupt the active reader rendering surface.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum RecoveryFault {
    DeviceLost,
    FirstFrameTimeout,
    BackgroundRebuild,
    BlackFrame,
}

/// Reading layout/direction preserved across surface rebuilds and fallback.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ReaderDirection {
    Webtoon,
    Ltr,
    Rtl,
    Vertical,
    DoubleLtr,
    DoubleRtl,
}

/// Snapshot of the reader viewport state that must survive recovery or fallback.
#[derive(Debug, Clone, PartialEq)]
pub struct ReaderViewportState {
    pub session_id: String,
    pub page_index: usize,
    pub direction: ReaderDirection,
    pub zoom_percent: u16,
    /// Normalized horizontal focal point in `[0.0, 1.0]`.
    pub focus_x: f32,
    /// Normalized vertical focal point in `[0.0, 1.0]`.
    pub focus_y: f32,
    pub generation: u64,
}

/// Action emitted by [`ReaderRecoveryController`] in response to a fault.
#[derive(Debug, Clone, PartialEq)]
pub enum RecoveryAction {
    /// Tear down the stale generation once and rebuild the canvas once with
    /// the preserved viewport state.
    RebuildCanvas {
        next_generation: u64,
        restore: ReaderViewportState,
        close_stale_generation: Option<u64>,
    },
    /// Stop retrying in-place and hand off to the legacy reader route so the
    /// book remains readable at the exact same position and zoom center.
    FallbackToLegacyRoute {
        restore: ReaderViewportState,
        reason: RecoveryFault,
        close_stale_generation: Option<u64>,
    },
    /// Fault ignored (stale generation or already handed off to fallback).
    NoOp,
}

#[derive(Debug, Clone)]
pub struct ReaderRecoveryController {
    viewport: ReaderViewportState,
    max_rebuilds: u32,
    rebuild_attempts: u32,
    pending_rebuild_generation: Option<u64>,
    fallen_back: bool,
    closed_generations: HashSet<u64>,
    close_counts: HashMap<u64, usize>,
}

impl ReaderRecoveryController {
    /// Creates a controller enforcing Task 4.7's default budget of at most 1 rebuild.
    pub fn new(initial: ReaderViewportState) -> Self {
        Self::with_max_rebuilds(initial, 1)
    }

    pub fn with_max_rebuilds(initial: ReaderViewportState, max_rebuilds: u32) -> Self {
        Self {
            viewport: initial,
            max_rebuilds,
            rebuild_attempts: 0,
            pending_rebuild_generation: None,
            fallen_back: false,
            closed_generations: HashSet::new(),
            close_counts: HashMap::new(),
        }
    }

    pub fn viewport(&self) -> &ReaderViewportState {
        &self.viewport
    }

    pub fn rebuild_attempts(&self) -> u32 {
        self.rebuild_attempts
    }

    pub fn is_fallen_back(&self) -> bool {
        self.fallen_back
    }

    pub fn pending_rebuild_generation(&self) -> Option<u64> {
        self.pending_rebuild_generation
    }

    /// Returns how many times a given surface generation was closed (always 0 or 1).
    pub fn close_count(&self, generation: u64) -> usize {
        self.close_counts.get(&generation).copied().unwrap_or(0)
    }

    /// Updates the current page, direction, and zoom center while active.
    pub fn update_viewport(
        &mut self,
        page_index: usize,
        direction: ReaderDirection,
        zoom_percent: u16,
        focus_x: f32,
        focus_y: f32,
    ) {
        if self.fallen_back {
            return;
        }
        self.viewport.page_index = page_index;
        self.viewport.direction = direction;
        self.viewport.zoom_percent = zoom_percent;
        self.viewport.focus_x = focus_x.clamp(0.0, 1.0);
        self.viewport.focus_y = focus_y.clamp(0.0, 1.0);
    }

    /// Idempotently closes a stale surface reference. Returns `true` only on the
    /// first close for `generation`, guaranteeing single-close semantics.
    pub fn close_stale_reference(&mut self, generation: u64) -> bool {
        if self.closed_generations.insert(generation) {
            *self.close_counts.entry(generation).or_insert(0) += 1;
            true
        } else {
            false
        }
    }

    /// Injects a surface fault observed on `observed_generation`.
    pub fn inject_fault(
        &mut self,
        fault: RecoveryFault,
        observed_generation: u64,
    ) -> RecoveryAction {
        if self.fallen_back || observed_generation != self.viewport.generation {
            return RecoveryAction::NoOp;
        }

        let close_stale_generation = if self.close_stale_reference(observed_generation) {
            Some(observed_generation)
        } else {
            None
        };

        if self.rebuild_attempts < self.max_rebuilds {
            self.rebuild_attempts += 1;
            let next_generation = self.viewport.generation.saturating_add(1);
            self.viewport.generation = next_generation;
            self.pending_rebuild_generation = Some(next_generation);
            RecoveryAction::RebuildCanvas {
                next_generation,
                restore: self.viewport.clone(),
                close_stale_generation,
            }
        } else {
            self.fallen_back = true;
            self.pending_rebuild_generation = None;
            RecoveryAction::FallbackToLegacyRoute {
                restore: self.viewport.clone(),
                reason: fault,
                close_stale_generation,
            }
        }
    }

    /// Confirms that the rebuilt surface presented a valid non-black first frame.
    pub fn confirm_first_frame(&mut self, generation: u64) -> bool {
        if self.fallen_back || generation != self.viewport.generation {
            return false;
        }
        if self.pending_rebuild_generation == Some(generation) {
            self.pending_rebuild_generation = None;
        }
        true
    }
}
