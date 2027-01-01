use super::*;

impl Child<'_, AccountSyncState> {
    pub(super) fn validate(
        state: &AccountSyncState,
        _active: Option<&str>,
        ev: &AccountSyncEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut AccountSyncState,
        ev: AccountSyncEvent,
    ) -> ChildCommand<AccountSyncEvent> {
        let is_request_sync = matches!(ev, AccountSyncEvent::RequestSync);

        match state.apply(ev) {
            Ok(true) => {
                self.changed.set(true);
                if is_request_sync && let Some(account_id) = state.active_account_id.clone() {
                    let op = HostOperation::TriggerSync { account_id };
                    return emit_render_and_host(op);
                }
                render()
            }
            Ok(false) | Err(_) => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &AccountSyncState) -> AccountSyncView {
        state.view()
    }
}
