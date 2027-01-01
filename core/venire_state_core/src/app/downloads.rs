use super::*;

impl Child<'_, DownloadQueueState> {
    pub(super) fn validate(
        state: &DownloadQueueState,
        _active: Option<&str>,
        ev: &DownloadEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut DownloadQueueState,
        ev: DownloadEvent,
    ) -> ChildCommand<DownloadEvent> {
        let host_op = match &ev {
            DownloadEvent::Enqueue {
                task_id,
                source,
                target_path,
                ..
            } => Some(HostOperation::ScheduleDownload {
                task_id: task_id.trim().to_string(),
                source: source.trim().to_string(),
                target_path: target_path.trim().to_string(),
            }),
            DownloadEvent::Pause { task_id } => Some(HostOperation::PauseDownload {
                task_id: task_id.trim().to_string(),
            }),
            DownloadEvent::Cancel { task_id } => Some(HostOperation::CancelDownload {
                task_id: task_id.trim().to_string(),
            }),
            DownloadEvent::Resume { task_id } | DownloadEvent::Retry { task_id } => state
                .task(task_id)
                .map(|t| HostOperation::ScheduleDownload {
                    task_id: t.task_id.clone(),
                    source: t.source.clone(),
                    target_path: t.target_path.clone(),
                }),
            DownloadEvent::Complete {
                task_id,
                bytes_downloaded,
            } => Some(HostOperation::CompleteDownload {
                task_id: task_id.trim().to_string(),
                bytes_downloaded: *bytes_downloaded,
            }),
            DownloadEvent::Fail { task_id, error } => Some(HostOperation::FailDownload {
                task_id: task_id.trim().to_string(),
                error: error.clone(),
            }),
            DownloadEvent::ClearFinished => Some(HostOperation::ClearFinishedDownloads),
            _ => None,
        };

        match state.apply(ev) {
            Ok(true) => {
                self.changed.set(true);
                if let Some(op) = host_op {
                    emit_render_and_host(op)
                } else {
                    render()
                }
            }
            Ok(false) | Err(_) => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &DownloadQueueState) -> DownloadQueueView {
        state.view()
    }
}
