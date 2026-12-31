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
                if !offset.is_finite() || !extent.is_finite() || extent < 0.0 {
                    return Command::done();
                }
                // Clamp both samples to the current scroll range. A viewport
                // growing as the bars hide must not count as a reverse swipe.
                let current = offset.clamp(0.0, extent);
                let delta = current - model.offset.min(extent);
                model.offset = current;
                // Ptilo _PhoneBottomDockScaffoldState._onScrollUpdate uses
                // strict per-update thresholds, not accumulated distance.
                if current == 0.0 || delta < -10.0 {
                    false
                } else if delta > 10.0 {
                    true
                } else {
                    return Command::done();
                }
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
