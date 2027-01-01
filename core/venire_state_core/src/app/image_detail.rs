use super::*;

impl Child<'_, ImageDetailState> {
    pub(super) fn validate(
        _state: &ImageDetailState,
        _active: Option<&str>,
        ev: &ImageDetailEvent,
    ) -> Result<(), StateError> {
        match ev {
            ImageDetailEvent::Open { id, .. } if id.trim().is_empty() => {
                Err(StateError::EmptyIdentifier {
                    field: "artwork_id".into(),
                })
            }
            _ => Ok(()),
        }
    }
    pub(super) fn reduce(
        &self,
        state: &mut ImageDetailState,
        ev: ImageDetailEvent,
    ) -> ChildCommand<ImageDetailEvent> {
        if state.apply(ev) {
            self.changed.set(true);
            render()
        } else {
            Command::done()
        }
    }
    pub(super) fn project(&self, state: &ImageDetailState) -> ImageDetailView {
        state.view().clone()
    }
}
