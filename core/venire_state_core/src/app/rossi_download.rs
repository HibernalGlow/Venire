use super::*;

impl Child<'_, RossiDownloadState> {
    pub(super) fn validate(
        state: &RossiDownloadState,
        _active: Option<&str>,
        ev: &RossiDownloadEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut RossiDownloadState,
        ev: RossiDownloadEvent,
    ) -> ChildCommand<RossiDownloadEvent> {
        let host_op = match &ev {
            RossiDownloadEvent::Enqueue {
                task_id,
                source,
                comic_id,
                chapter_ids,
                ..
            } => Some(HostOperation::ScheduleRossiDownload {
                task_id: task_id.trim().to_string(),
                source: source.trim().to_string(),
                comic_id: comic_id.trim().to_string(),
                chapter_ids: chapter_ids.clone(),
            }),
            RossiDownloadEvent::DeleteDownloadedComic { source, comic_id } => {
                Some(HostOperation::DeleteRossiDownloadedComic {
                    source: source.trim().to_string(),
                    comic_id: comic_id.trim().to_string(),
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
    pub(super) fn project(&self, state: &RossiDownloadState) -> RossiDownloadView {
        state.view()
    }
}
