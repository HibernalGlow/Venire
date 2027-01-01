use super::*;

impl Child<'_, Pages> {
    pub(super) fn validate(
        state: &Pages,
        _active: Option<&str>,
        ev: &PagesEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(&self, state: &mut Pages, ev: PagesEvent) -> ChildCommand<PagesEvent> {
        if state.apply(ev) {
            self.changed.set(true);
            render()
        } else {
            Command::done()
        }
    }
    pub(super) fn project(&self, state: &Pages) -> PagesView {
        state.view()
    }
}
