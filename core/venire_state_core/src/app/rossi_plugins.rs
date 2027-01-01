use super::*;

impl Child<'_, RossiPluginsState> {
    pub(super) fn validate(
        state: &RossiPluginsState,
        _active: Option<&str>,
        ev: &RossiPluginsEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut RossiPluginsState,
        ev: RossiPluginsEvent,
    ) -> ChildCommand<RossiPluginsEvent> {
        let shell_op = match &ev {
            RossiPluginsEvent::RequestWebLogin {
                plugin_id,
                login_url,
            } => Some(ShellBridgeOperation::OpenPluginWebLogin {
                plugin_id: plugin_id.trim().to_string(),
                login_url: login_url.trim().to_string(),
            }),
            _ => None,
        };
        let host_op = match &ev {
            RossiPluginsEvent::SetPluginEnabled { uuid, enabled } => {
                Some(HostOperation::PersistRossiPluginState {
                    uuid: uuid.trim().to_string(),
                    enabled: *enabled,
                })
            }
            RossiPluginsEvent::InvalidateBytecodeCache { uuid } => {
                Some(HostOperation::InvalidateRossiPluginBytecode {
                    uuid: uuid.trim().to_string(),
                })
            }
            RossiPluginsEvent::CompleteWebLogin {
                plugin_id,
                cookies_json,
            } => Some(HostOperation::PersistRossiPluginCookies {
                plugin_id: plugin_id.trim().to_string(),
                cookies_json: cookies_json.clone(),
            }),
            _ => None,
        };
        if state.apply(ev) {
            self.changed.set(true);
            if let Some(op) = shell_op {
                Command::all([
                    render(),
                    Command::request_from_shell(op)
                        .then_send(|ack| ChildEvent::ShellBridgeAck { ack }),
                ])
            } else if let Some(op) = host_op {
                emit_render_and_host(op)
            } else {
                render()
            }
        } else {
            Command::done()
        }
    }
    pub(super) fn project(&self, state: &RossiPluginsState) -> RossiPluginsView {
        state.view()
    }
}
