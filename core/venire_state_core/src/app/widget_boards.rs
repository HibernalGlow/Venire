use super::*;

impl Child<'_, Boards> {
    pub(super) fn validate(
        state: &Boards,
        _active: Option<&str>,
        ev: &BoardEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(&self, state: &mut Boards, ev: BoardEvent) -> ChildCommand<BoardEvent> {
        if state.apply(ev) {
            self.changed.set(true);
            render()
        } else {
            Command::done()
        }
    }
    pub(super) fn project(&self, state: &Boards) -> BoardViews {
        state.view()
    }
}
