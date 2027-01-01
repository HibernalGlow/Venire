//! Per-window Crux slice for titlebar double-click detection and deduplication.
//!
//! Replicates Flutter's `_PassiveTitleBarTapRecognizer`
//! (`flutter/packages/venire_window_chrome/lib/src/venire_title_bar_drag_area.dart`)
//! and Skwir ADR-138 single-owner claim rules (`window_drag.rs`):
//! - Primary button only.
//! - Underlying controls, content, and tab-strip (`double_tap_enabled = false`)
//!   claim the press and prevent ancestor titlebar regions from triggering zoom.
//! - Overlapping titlebar regions sharing a `press_id` yield exactly one winner.
//! - Double-tap fires only within `DOUBLE_TAP_TIMEOUT_MS` (300 ms) and
//!   `DOUBLE_TAP_SLOP_PX` (18.0 logical px), then immediately resets history so
//!   a third tap never re-triggers.
//! - Cancel or Reset clears pending press and tap history.

use crate::{Revisioned, VenireEffect};
use crux_core::{App, Command, Core, render::render};
use serde::{Deserialize, Serialize};

/// Matches Flutter `kDoubleTapTimeout` (300 ms).
pub const DOUBLE_TAP_TIMEOUT_MS: f64 = 300.0;
/// Matches Flutter `kDoubleTapSlop` (18.0 logical px).
pub const DOUBLE_TAP_SLOP_PX: f64 = 18.0;

#[derive(Debug, Copy, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum RegionKind {
    TitleBar,
    TabStrip,
    Content,
    Control,
}

#[derive(Debug, Copy, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Action {
    Move,
    DoubleClick,
    KeepClick,
    Menu,
}

#[derive(Debug, Copy, Clone, Deserialize, Serialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Event {
    /// Two-phase pointer press start (mirrors `PointerDownEvent` + hit claim).
    PointerDown {
        press_id: u64,
        x: f64,
        y: f64,
        time_ms: f64,
        primary: bool,
        region: RegionKind,
        double_tap_enabled: bool,
    },
    /// Two-phase pointer release (mirrors `PointerUpEvent` tap acceptance).
    PointerUp {
        press_id: u64,
        x: f64,
        y: f64,
        time_ms: f64,
    },
    /// Single-phase press for host surfaces that do not emit separate down/up
    /// events (e.g. NSH `View.onPress`). Applies identical claim, timeout, and
    /// slop rules.
    DirectPress {
        press_id: u64,
        x: f64,
        y: f64,
        time_ms: f64,
        primary: bool,
        region: RegionKind,
        double_tap_enabled: bool,
    },
    /// Secondary button click on empty titlebar (system window menu).
    SecondaryClick {
        press_id: u64,
        region: RegionKind,
    },
    /// Pointer cancel / gesture rejection: clears active press and tap history.
    Cancel { press_id: Option<u64> },
    /// Reset state when window chrome style switches (`native` <-> `transparent`/`fused`).
    Reset,
}

#[derive(Debug, Default, Copy, Clone, Serialize, Deserialize, PartialEq)]
pub struct View {
    pub claimed_press_id: Option<u64>,
    pub awaiting_second_tap: bool,
    pub last_tap_time_ms: Option<f64>,
    pub action: Option<Action>,
    pub action_count: u64,
}

#[derive(Copy, Clone)]
struct TapRecord {
    x: f64,
    y: f64,
    time_ms: f64,
}

#[derive(Copy, Clone)]
struct ActivePress {
    press_id: u64,
    region: RegionKind,
    double_tap_enabled: bool,
}

#[derive(Default)]
pub struct Model {
    active_press: Option<ActivePress>,
    last_claimed_press_id: Option<u64>,
    last_tap: Option<TapRecord>,
    view: View,
    revision: u64,
}

fn coords_valid(x: f64, y: f64, time_ms: f64) -> bool {
    x.is_finite() && y.is_finite() && time_ms.is_finite() && time_ms >= 0.0
}

impl Model {
    fn reset_history(&mut self) {
        self.last_tap = None;
        self.view.awaiting_second_tap = false;
        self.view.last_tap_time_ms = None;
    }

    fn is_double_tap(&self, x: f64, y: f64, time_ms: f64) -> bool {
        let Some(prev) = self.last_tap else {
            return false;
        };
        let dt = time_ms - prev.time_ms;
        if !(0.0..=DOUBLE_TAP_TIMEOUT_MS).contains(&dt) {
            return false;
        }
        (x - prev.x).hypot(y - prev.y) <= DOUBLE_TAP_SLOP_PX
    }

    fn record_tap(&mut self, x: f64, y: f64, time_ms: f64) -> Action {
        if self.is_double_tap(x, y, time_ms) {
            self.reset_history();
            self.view.action_count = self.view.action_count.saturating_add(1);
            Action::DoubleClick
        } else {
            self.last_tap = Some(TapRecord { x, y, time_ms });
            self.view.awaiting_second_tap = true;
            self.view.last_tap_time_ms = Some(time_ms);
            Action::Move
        }
    }

    fn claim_press(&mut self, press_id: u64) -> bool {
        if self.last_claimed_press_id == Some(press_id) {
            return false;
        }
        self.last_claimed_press_id = Some(press_id);
        self.view.claimed_press_id = Some(press_id);
        true
    }

    fn apply(&mut self, event: Event) -> bool {
        let prev_action = self.view.action;
        self.view.action = None;

        match event {
            Event::PointerDown {
                press_id,
                x,
                y,
                time_ms,
                primary,
                region,
                double_tap_enabled,
            } => {
                if !primary || !coords_valid(x, y, time_ms) {
                    return prev_action.is_some();
                }
                if !self.claim_press(press_id) {
                    return false;
                }
                match region {
                    RegionKind::Content | RegionKind::Control => {
                        self.active_press = None;
                        self.reset_history();
                        self.view.action = Some(Action::KeepClick);
                    }
                    RegionKind::TabStrip => {
                        self.active_press = Some(ActivePress {
                            press_id,
                            region,
                            double_tap_enabled: false,
                        });
                        self.reset_history();
                        self.view.action = Some(Action::KeepClick);
                    }
                    RegionKind::TitleBar => {
                        if !double_tap_enabled {
                            self.active_press = Some(ActivePress {
                                press_id,
                                region,
                                double_tap_enabled: false,
                            });
                            self.reset_history();
                            self.view.action = Some(Action::KeepClick);
                        } else {
                            self.active_press = Some(ActivePress {
                                press_id,
                                region,
                                double_tap_enabled: true,
                            });
                            self.view.action = Some(Action::Move);
                        }
                    }
                }
                true
            }
            Event::PointerUp {
                press_id,
                x,
                y,
                time_ms,
            } => {
                if !coords_valid(x, y, time_ms) {
                    return false;
                }
                let Some(active) = self.active_press else {
                    return false;
                };
                if active.press_id != press_id {
                    return false;
                }
                self.active_press = None;
                if active.region == RegionKind::TitleBar && active.double_tap_enabled {
                    let act = self.record_tap(x, y, time_ms);
                    if act == Action::DoubleClick {
                        self.view.action = Some(Action::DoubleClick);
                    }
                }
                true
            }
            Event::DirectPress {
                press_id,
                x,
                y,
                time_ms,
                primary,
                region,
                double_tap_enabled,
            } => {
                if !primary || !coords_valid(x, y, time_ms) {
                    return false;
                }
                if !self.claim_press(press_id) {
                    return false;
                }
                match region {
                    RegionKind::Content | RegionKind::Control | RegionKind::TabStrip => {
                        self.reset_history();
                        self.view.action = Some(Action::KeepClick);
                    }
                    RegionKind::TitleBar if !double_tap_enabled => {
                        self.reset_history();
                        self.view.action = Some(Action::KeepClick);
                    }
                    RegionKind::TitleBar => {
                        self.view.action = Some(self.record_tap(x, y, time_ms));
                    }
                }
                true
            }
            Event::SecondaryClick { press_id, region } => {
                if !self.claim_press(press_id) {
                    return false;
                }
                if region == RegionKind::TitleBar {
                    self.view.action = Some(Action::Menu);
                    true
                } else {
                    false
                }
            }
            Event::Cancel { press_id } => {
                if let Some(id) = press_id
                    && self.active_press.is_some_and(|p| p.press_id != id)
                {
                    return false;
                }
                let had_state = self.active_press.is_some() || self.last_tap.is_some();
                self.active_press = None;
                self.reset_history();
                had_state
            }
            Event::Reset => {
                let had_state = self.active_press.is_some()
                    || self.last_tap.is_some()
                    || self.last_claimed_press_id.is_some()
                    || self.view.action_count > 0;
                self.active_press = None;
                self.last_claimed_press_id = None;
                self.view = View::default();
                self.last_tap = None;
                had_state
            }
        }
    }
}

#[derive(Default)]
pub struct TitlebarGesture;

impl App for TitlebarGesture {
    type Model = Model;
    type ViewModel = Revisioned<View>;
    type Event = Event;
    type Effect = VenireEffect;

    fn update(&self, event: Event, model: &mut Model) -> Command<VenireEffect, Event> {
        let mut prev = model.view;
        prev.action = None;
        let changed = model.apply(event);
        if !changed && model.view == prev {
            return Command::done();
        }
        model.revision = model.revision.saturating_add(1);
        render()
    }

    fn view(&self, model: &Model) -> Revisioned<View> {
        Revisioned::new(model.revision, model.view)
    }
}

pub struct Runtime(Core<TitlebarGesture>);

impl Default for Runtime {
    fn default() -> Self {
        Self(Core::new())
    }
}

impl Runtime {
    pub fn dispatch(&mut self, event: Event) -> Option<Revisioned<View>> {
        (!self.0.process_event(event).is_empty()).then(|| self.0.view())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use Event::*;

    fn tap_pair(rt: &mut Runtime, press_id: u64, x: f64, y: f64, t: f64, region: RegionKind) -> Option<Action> {
        let down = rt.dispatch(PointerDown {
            press_id,
            x,
            y,
            time_ms: t,
            primary: true,
            region,
            double_tap_enabled: true,
        });
        let up = rt.dispatch(PointerUp {
            press_id,
            x,
            y,
            time_ms: t + 10.0,
        });
        up.and_then(|s| s.data.action).or_else(|| down.and_then(|s| s.data.action))
    }

    #[test]
    fn titlebar_double_click_triggers_once_and_third_tap_resets() {
        let mut rt = Runtime::default();
        assert_eq!(tap_pair(&mut rt, 1, 100.0, 16.0, 0.0, RegionKind::TitleBar), Some(Action::Move));
        let second = rt.dispatch(PointerDown {
            press_id: 2,
            x: 102.0,
            y: 16.0,
            time_ms: 200.0,
            primary: true,
            region: RegionKind::TitleBar,
            double_tap_enabled: true,
        });
        assert_eq!(second.unwrap().data.action, Some(Action::Move));
        let up2 = rt.dispatch(PointerUp {
            press_id: 2,
            x: 102.0,
            y: 16.0,
            time_ms: 210.0,
        }).unwrap();
        assert_eq!(up2.data.action, Some(Action::DoubleClick));
        assert_eq!(up2.data.action_count, 1);

        // Third tap within 300 ms must NOT fire a duplicate double-click.
        let third = tap_pair(&mut rt, 3, 102.0, 16.0, 310.0, RegionKind::TitleBar);
        assert_eq!(third, Some(Action::Move));
    }

    #[test]
    fn overlapping_titlebar_regions_deduplicate_same_press_id() {
        let mut rt = Runtime::default();
        // First tap
        let _ = rt.dispatch(DirectPress {
            press_id: 10,
            x: 50.0,
            y: 10.0,
            time_ms: 0.0,
            primary: true,
            region: RegionKind::TitleBar,
            double_tap_enabled: true,
        });
        // Second physical tap delivered twice from nested drag areas with the same press_id
        let winner = rt.dispatch(DirectPress {
            press_id: 11,
            x: 50.0,
            y: 10.0,
            time_ms: 180.0,
            primary: true,
            region: RegionKind::TitleBar,
            double_tap_enabled: true,
        }).unwrap();
        let duplicate = rt.dispatch(DirectPress {
            press_id: 11,
            x: 50.0,
            y: 10.0,
            time_ms: 180.0,
            primary: true,
            region: RegionKind::TitleBar,
            double_tap_enabled: true,
        });
        assert_eq!(winner.data.action, Some(Action::DoubleClick));
        assert_eq!(winner.data.action_count, 1);
        assert!(duplicate.is_none());
    }

    #[test]
    fn tab_strip_and_content_and_controls_block_window_zoom() {
        let mut rt = Runtime::default();
        for region in [RegionKind::TabStrip, RegionKind::Content, RegionKind::Control] {
            let p1 = rt.dispatch(DirectPress {
                press_id: 100 + region as u64 * 10,
                x: 80.0,
                y: 16.0,
                time_ms: 0.0,
                primary: true,
                region,
                double_tap_enabled: true,
            }).unwrap();
            assert_eq!(p1.data.action, Some(Action::KeepClick));
            // Ancestor titlebar sharing the same press_id is ignored
            assert!(rt.dispatch(DirectPress {
                press_id: 100 + region as u64 * 10,
                x: 80.0,
                y: 16.0,
                time_ms: 0.0,
                primary: true,
                region: RegionKind::TitleBar,
                double_tap_enabled: true,
            }).is_none());
        }
    }

    #[test]
    fn slop_timeout_cancel_and_non_primary_are_enforced() {
        let mut rt = Runtime::default();
        // Exceed spatial slop (19 px > 18 px)
        let _ = rt.dispatch(DirectPress {
            press_id: 1, x: 10.0, y: 10.0, time_ms: 0.0,
            primary: true, region: RegionKind::TitleBar, double_tap_enabled: true,
        });
        let too_far = rt.dispatch(DirectPress {
            press_id: 2, x: 29.0, y: 10.0, time_ms: 100.0,
            primary: true, region: RegionKind::TitleBar, double_tap_enabled: true,
        }).unwrap();
        assert_eq!(too_far.data.action, Some(Action::Move));

        // Exceed timeout (301 ms > 300 ms)
        let too_late = rt.dispatch(DirectPress {
            press_id: 3, x: 29.0, y: 10.0, time_ms: 401.0,
            primary: true, region: RegionKind::TitleBar, double_tap_enabled: true,
        }).unwrap();
        assert_eq!(too_late.data.action, Some(Action::Move));

        // Cancel clears pending tap history
        let _ = rt.dispatch(Cancel { press_id: None }).unwrap();
        let after_cancel = rt.dispatch(DirectPress {
            press_id: 4, x: 29.0, y: 10.0, time_ms: 450.0,
            primary: true, region: RegionKind::TitleBar, double_tap_enabled: true,
        }).unwrap();
        assert_eq!(after_cancel.data.action, Some(Action::Move));

        // Exact boundary (300 ms, 18.0 px) triggers zoom
        let boundary = rt.dispatch(DirectPress {
            press_id: 5, x: 47.0, y: 10.0, time_ms: 750.0,
            primary: true, region: RegionKind::TitleBar, double_tap_enabled: true,
        }).unwrap();
        assert_eq!(boundary.data.action, Some(Action::DoubleClick));

        // Non-primary button ignored
        assert!(rt.dispatch(DirectPress {
            press_id: 6, x: 47.0, y: 10.0, time_ms: 800.0,
            primary: false, region: RegionKind::TitleBar, double_tap_enabled: true,
        }).is_none());

        // Secondary click opens menu only on TitleBar
        let menu = rt.dispatch(SecondaryClick {
            press_id: 7, region: RegionKind::TitleBar,
        }).unwrap();
        assert_eq!(menu.data.action, Some(Action::Menu));
    }

    #[test]
    fn double_tap_disabled_keeps_click_and_monotonic_revision() {
        let mut rt = Runtime::default();
        let r1 = rt.dispatch(DirectPress {
            press_id: 1, x: 0.0, y: 0.0, time_ms: 0.0,
            primary: true, region: RegionKind::TitleBar, double_tap_enabled: false,
        }).unwrap();
        assert_eq!(r1.data.action, Some(Action::KeepClick));
        let r2 = rt.dispatch(DirectPress {
            press_id: 2, x: 0.0, y: 0.0, time_ms: 100.0,
            primary: true, region: RegionKind::TitleBar, double_tap_enabled: false,
        }).unwrap();
        assert_eq!(r2.data.action, Some(Action::KeepClick));
        assert!(r2.revision > r1.revision);
        let reset = rt.dispatch(Reset).unwrap();
        assert_eq!(reset.data, View::default());
        assert!(reset.revision > r2.revision);
    }
}
