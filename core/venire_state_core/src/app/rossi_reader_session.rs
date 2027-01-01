use super::*;

impl Child<'_, RossiReaderSessionState> {
    pub(super) fn validate(
        state: &RossiReaderSessionState,
        _active: Option<&str>,
        ev: &RossiReaderSessionEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut RossiReaderSessionState,
        ev: RossiReaderSessionEvent,
    ) -> ChildCommand<RossiReaderSessionEvent> {
        let host_op = match &ev {
            RossiReaderSessionEvent::SetBookPreferenceOverride { unique_key, .. } => {
                Some(HostOperation::PersistRossiBookPreference {
                    unique_key: unique_key.trim().to_string(),
                })
            }
            _ => None,
        };
        if state.apply(ev) {
            self.changed.set(true);
            if let Some(op) = host_op {
                emit_render_and_host(op)
            } else {
                render()
            }
        } else {
            Command::done()
        }
    }
    pub(super) fn project(&self, state: &RossiReaderSessionState) -> RossiReaderSessionView {
        state.view()
    }
}
