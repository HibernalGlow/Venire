use super::*;

impl Child<'_, XWorkspaceState> {
    pub(super) fn validate(
        state: &XWorkspaceState,
        _active: Option<&str>,
        ev: &XWorkspaceEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }

    pub(super) fn reduce(
        &self,
        state: &mut XWorkspaceState,
        ev: XWorkspaceEvent,
    ) -> ChildCommand<XWorkspaceEvent> {
        match state.apply(ev) {
            Ok(true) => {
                self.changed.set(true);
                render()
            }
            Ok(false) | Err(_) => Command::done(),
        }
    }

    pub(super) fn project(&self, state: &XWorkspaceState) -> XWorkspaceView {
        state.view()
    }
}
