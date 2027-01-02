use super::*;

impl Child<'_, RossiReaderEngineState> {
    pub(super) fn validate(
        state: &RossiReaderEngineState,
        _active: Option<&str>,
        ev: &RossiReaderEngineEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut RossiReaderEngineState,
        ev: RossiReaderEngineEvent,
    ) -> ChildCommand<RossiReaderEngineEvent> {
        let (changed, _effects) = state.apply(ev);
        if changed {
            self.changed.set(true);
            render()
        } else {
            Command::done()
        }
    }
    pub(super) fn project(&self, state: &RossiReaderEngineState) -> RossiReaderEngineView {
        state.view()
    }
}
