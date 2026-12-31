//! Viewport-local Crux slice. Scroll ticks never clone the global workspace,
//! invalidate other subscribers, or cross the bridge as a list of items.
use crate::{Revisioned, VenireEffect};
use crux_core::{App, Command, Core, render::render};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ScrollChromeEvent {
    /// Mount, change page, or reconfigure the two independent preferences.
    Reset { top: bool, dock: bool },
    /// Absolute logical coordinates from the primary vertical viewport only.
    Scroll { offset: f64, extent: f64 },
    /// Each detail column has its own native scroll origin.
    DetailScroll {
        previous: f64,
        offset: f64,
        extent: f64,
    },
    /// Vertical pose from DetailGesture, independent of list offsets and horizontal paging.
    DetailExpansion { previous: f64, current: f64 },
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct ScrollChromeView {
    pub top_hidden: bool,
    pub dock_hidden: bool,
}

#[derive(Default)]
pub struct ScrollChromeModel {
    top: bool,
    dock: bool,
    offset: f64,
    view: ScrollChromeView,
    revision: u64,
}

#[derive(Default)]
pub struct ScrollChrome;

fn scroll_visibility(previous: f64, offset: f64, extent: f64) -> Option<(f64, Option<bool>)> {
    if !previous.is_finite() || !offset.is_finite() || !extent.is_finite() || extent < 0.0 {
        return None;
    }
    // Clamp both samples to the current range so growing the viewport
    // cannot be misinterpreted as a reverse swipe.
    let current = offset.clamp(0.0, extent);
    let delta = current - previous.clamp(0.0, extent);
    let hidden = if current == 0.0 || delta < -10.0 {
        Some(false)
    } else if delta > 10.0 {
        Some(true)
    } else {
        None
    };
    Some((current, hidden))
}

impl App for ScrollChrome {
    type Model = ScrollChromeModel;
    type ViewModel = Revisioned<ScrollChromeView>;
    type Event = ScrollChromeEvent;
    type Effect = VenireEffect;

    fn update(
        &self,
        event: Self::Event,
        model: &mut Self::Model,
    ) -> Command<Self::Effect, Self::Event> {
        let hidden = match event {
            ScrollChromeEvent::Reset { top, dock } => {
                model.top = top;
                model.dock = dock;
                model.offset = 0.0;
                false
            }
            ScrollChromeEvent::Scroll { offset, extent } => {
                let Some((current, hidden)) = scroll_visibility(model.offset, offset, extent)
                else {
                    return Command::done();
                };
                model.offset = current;
                let Some(hidden) = hidden else {
                    return Command::done();
                };
                hidden
            }
            ScrollChromeEvent::DetailScroll {
                previous,
                offset,
                extent,
            } => {
                // A layout pass can publish zero again when the cover folds.
                if previous == offset || extent <= 0.0 {
                    return Command::done();
                }
                let Some((_, Some(hidden))) = scroll_visibility(previous, offset, extent) else {
                    return Command::done();
                };
                hidden
            }
            ScrollChromeEvent::DetailExpansion { previous, current } => {
                if !(0.0..=1.0).contains(&previous)
                    || !(0.0..=1.0).contains(&current)
                    || previous == current
                {
                    return Command::done();
                }
                // Direction and slop have already been resolved by DetailGesture.
                current > previous
            }
        };
        let next = ScrollChromeView {
            top_hidden: hidden && model.top,
            dock_hidden: hidden && model.dock,
        };
        if next == model.view {
            return Command::done();
        }
        model.view = next;
        model.revision = model.revision.saturating_add(1);
        render()
    }

    fn view(&self, model: &Self::Model) -> Self::ViewModel {
        Revisioned::new(model.revision, model.view)
    }
}

pub struct ScrollChromeRuntime(Core<ScrollChrome>);

impl Default for ScrollChromeRuntime {
    fn default() -> Self {
        Self(Core::new())
    }
}

impl ScrollChromeRuntime {
    /// Reset always returns an initial projection, even for a newly mounted
    /// subscriber. Identical scroll projections produce no bridge traffic back.
    pub fn dispatch(&mut self, event: ScrollChromeEvent) -> Option<Revisioned<ScrollChromeView>> {
        let effects = self.0.process_event(event);
        (matches!(event, ScrollChromeEvent::Reset { .. }) || !effects.is_empty())
            .then(|| self.0.view())
    }
}
