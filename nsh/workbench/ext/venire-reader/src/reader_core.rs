//! Framework-agnostic core state machine for Venire Reader (`NSH-84`).
//!
//! Zero `nsh-core` or `nsh-gpu` dependencies: this module owns the canonical
//! lightweight `ReaderViewModel`, monotonic `revision` tracking, strict input
//! validation, and `dispatch` / `subscribe` / `execute` / `get_view_model`
//! contracts. Pixel buffers and archive bytes never enter this state layer.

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
    pub mode: ReaderMode,
    pub direction: ReaderDirection,
    pub fit: ReaderFit,
    pub sort: ReaderSort,
    pub zoom: f32,
    pub rotation: u16,
    pub slideshow_interval_ms: u32,
    pub slideshow_paused: bool,
    pub memory_pressure_count: u64,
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
            mode: ReaderMode::Paged,
            direction: ReaderDirection::Ltr,
            fit: ReaderFit::Original,
            sort: ReaderSort::Original,
            zoom: 1.0,
            rotation: 0,
            slideshow_interval_ms: 0,
            slideshow_paused: false,
            memory_pressure_count: 0,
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
    MemoryPressure,
    Close,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ReaderFacadeCommand {
    Ping,
    Open { source: Value },
    MemoryPressure,
    Close,
    ResetForTest,
}

#[derive(Debug, Default)]
pub struct ReaderCore {
    revision: u64,
    model: ReaderViewModel,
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
        self.revision = 0;
        self.model = ReaderViewModel::default();
    }

    fn commit(&mut self, next: ReaderViewModel) -> bool {
        if self.model == next {
            return false;
        }
        self.model = next;
        self.revision = self.revision.saturating_add(1);
        true
    }

    pub fn on_session_opened(&mut self, session_id: u32) -> bool {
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
