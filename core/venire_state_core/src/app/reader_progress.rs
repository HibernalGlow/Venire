use super::*;

impl Child<'_, crate::reader_source::ReaderProgress> {
    pub(super) fn validate(
        _state: &crate::reader_source::ReaderProgress,
        _active: Option<&str>,
        ev: &crate::reader_source::ReaderProgressEvent,
    ) -> Result<(), StateError> {
        ev.validate()
    }
    pub(super) fn reduce(
        &self,
        state: &mut crate::reader_source::ReaderProgress,
        ev: crate::reader_source::ReaderProgressEvent,
    ) -> ChildCommand<crate::reader_source::ReaderProgressEvent> {
        if state.apply(ev) {
            self.changed.set(true);
            render()
        } else {
            Command::done()
        }
    }
    pub(super) fn project(
        &self,
        state: &crate::reader_source::ReaderProgress,
    ) -> crate::reader_source::ReaderProgressView {
        state.view()
    }
}
