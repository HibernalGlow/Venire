use super::*;

impl Child<'_, ArtistWorkspaceState> {
    pub(super) fn validate(
        state: &ArtistWorkspaceState,
        _active: Option<&str>,
        ev: &ArtistWorkspaceEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut ArtistWorkspaceState,
        ev: ArtistWorkspaceEvent,
    ) -> ChildCommand<ArtistWorkspaceEvent> {
        let follow_op = match &ev {
            ArtistWorkspaceEvent::SetFollow {
                source_id,
                artist_id,
                following,
            } => Some(HostOperation::PersistArtistFollow {
                source_id: source_id.trim().to_ascii_lowercase(),
                artist_id: artist_id.trim().to_string(),
                following: *following,
            }),
            _ => None,
        };
        match state.apply(ev) {
            Ok(true) => {
                self.changed.set(true);
                if let Some(op) = follow_op {
                    emit_render_and_host(op)
                } else {
                    render()
                }
            }
            Ok(false) | Err(_) => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &ArtistWorkspaceState) -> ArtistWorkspaceView {
        state.view()
    }
}
