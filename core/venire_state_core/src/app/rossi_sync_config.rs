use super::*;

impl Child<'_, RossiSyncConfigState> {
    pub(super) fn validate(
        state: &RossiSyncConfigState,
        _active: Option<&str>,
        ev: &RossiSyncConfigEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut RossiSyncConfigState,
        ev: RossiSyncConfigEvent,
    ) -> ChildCommand<RossiSyncConfigEvent> {
        let host_op = match &ev {
            RossiSyncConfigEvent::TriggerCloudSync { mode } => {
                Some(HostOperation::RunRossiCloudSync {
                    mode: mode.trim().to_string(),
                })
            }
            RossiSyncConfigEvent::RequestBackupExport { destination_path } => {
                Some(HostOperation::RunRossiBackupExport {
                    destination_path: destination_path.trim().to_string(),
                })
            }
            RossiSyncConfigEvent::RequestBackupRestore { archive_path } => {
                Some(HostOperation::RunRossiBackupRestore {
                    archive_path: archive_path.trim().to_string(),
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
    pub(super) fn project(&self, state: &RossiSyncConfigState) -> RossiSyncConfigView {
        state.view()
    }
}
