//! Borrowed access for summary projections. Avoid cloning all nested detail
//! stacks and metadata each time a shell reads the bar or active workspace.
use crate::{BubbleBarVisualState, BubbleEngine, WorkspaceWindowMode};

impl BubbleEngine {
    pub fn focus_stack(&self) -> &[String] {
        &self.focus_stack
    }

    pub fn window_mode(&self) -> WorkspaceWindowMode {
        self.window_mode
    }

    pub fn bar_state(&self) -> BubbleBarVisualState {
        self.bar_state
    }

    pub fn overflow_open(&self) -> bool {
        self.overflow_open
    }
}
