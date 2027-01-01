use super::*;

impl Child<'_, NovelProgressState> {
    pub(super) fn validate(
        state: &NovelProgressState,
        _active: Option<&str>,
        ev: &NovelProgressEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut NovelProgressState,
        ev: NovelProgressEvent,
    ) -> ChildCommand<NovelProgressEvent> {
        let novel_id_for_op = match &ev {
            NovelProgressEvent::UpdateProgress { novel_id, .. }
            | NovelProgressEvent::MarkFinished { novel_id }
            | NovelProgressEvent::ResetProgress { novel_id } => novel_id.trim().to_string(),
        };
        match state.apply(ev) {
            Ok(true) => {
                self.changed.set(true);
                if let Some(entry) = state.entries.get(&novel_id_for_op) {
                    emit_render_and_host(HostOperation::PersistNovelProgress {
                        novel_id: entry.novel_id.clone(),
                        chapter_index: entry.chapter_index,
                        char_offset: entry.char_offset,
                        progress_bps: (entry.progress * 10_000.0).round() as u16,
                        finished: entry.finished,
                    })
                } else {
                    render()
                }
            }
            Ok(false) | Err(_) => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &NovelProgressState) -> NovelProgressView {
        state.view()
    }
}
