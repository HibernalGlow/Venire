use super::*;

impl Child<'_, BubbleState> {
    pub(super) fn validate(
        state: &BubbleState,
        _active: Option<&str>,
        ev: &BubbleEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut BubbleState,
        ev: BubbleEvent,
    ) -> ChildCommand<BubbleEvent> {
        match state.apply(ev) {
            Ok(Some(effect)) => {
                self.changed.set(true);
                effect.map(emit_render_and_host).unwrap_or_else(render)
            }
            _ => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &BubbleState) -> BubbleView {
        state.view()
    }
}
