use super::*;

impl Child<'_, RpcCacheState> {
    pub(super) fn validate(
        state: &RpcCacheState,
        _active: Option<&str>,
        ev: &RpcCacheEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut RpcCacheState,
        ev: RpcCacheEvent,
    ) -> ChildCommand<RpcCacheEvent> {
        match state.apply(ev) {
            Ok((true, Some(RpcCacheMutationEffect::RefreshStats))) => {
                self.changed.set(true);
                emit_render_and_host(HostOperation::RefreshRpcCacheStats)
            }
            Ok((true, Some(RpcCacheMutationEffect::Clear { scope_prefix }))) => {
                self.changed.set(true);
                emit_render_and_host(HostOperation::ClearRpcCache { scope_prefix })
            }
            Ok((true, None)) => {
                self.changed.set(true);
                render()
            }
            Ok((false, _)) | Err(_) => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &RpcCacheState) -> RpcCacheView {
        state.view()
    }
}
