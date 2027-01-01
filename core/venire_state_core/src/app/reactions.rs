use super::*;

impl Child<'_, ReactionsState> {
    pub(super) fn validate(
        state: &ReactionsState,
        _active: Option<&str>,
        ev: &ReactionsEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut ReactionsState,
        ev: ReactionsEvent,
    ) -> ChildCommand<ReactionsEvent> {
        let active_account = self
            .active
            .map(str::to_owned)
            .unwrap_or_else(|| "default".to_string());
        match state.apply(ev) {
            Ok((true, effect)) => {
                self.changed.set(true);
                let host_op = effect.map(|eff| match eff {
                    ReactionMutationEffect::PersistWheelConfig { encoded_json } => {
                        HostOperation::PersistReactionWheelConfig { encoded_json }
                    }
                    ReactionMutationEffect::PersistAutoBookmark { enabled } => {
                        HostOperation::PersistReactionAutoBookmark { enabled }
                    }
                    ReactionMutationEffect::PersistReactionToggle {
                        subject,
                        subject_key,
                        emoji_id,
                        active,
                        is_kept,
                        auto_bookmark,
                    } => HostOperation::PersistReactionToggle {
                        subject: subject.as_str().to_string(),
                        subject_key,
                        emoji_id,
                        active,
                        is_kept,
                        auto_bookmark,
                    },
                    ReactionMutationEffect::PersistReactionRating {
                        subject,
                        subject_key,
                        rating_tenths,
                        is_kept,
                    } => HostOperation::PersistReactionRating {
                        subject: subject.as_str().to_string(),
                        subject_key,
                        rating_tenths,
                        is_kept,
                    },
                    ReactionMutationEffect::PersistKeepState { subject_key, kept } => {
                        HostOperation::PersistKeepState {
                            account_id: active_account,
                            key: subject_key,
                            kept,
                        }
                    }
                    ReactionMutationEffect::PersistCustomEmoji { emoji } => {
                        HostOperation::PersistCustomReactionEmoji {
                            emoji_id: emoji.emoji_id,
                            glyph: emoji.glyph,
                            image_ref: emoji.image_ref,
                            label: emoji.label,
                            group_key: emoji.group_key,
                            sort_order: emoji.sort_order,
                            equivalent_tag: emoji.equivalent_tag,
                        }
                    }
                    ReactionMutationEffect::DeleteCustomEmoji { emoji_id } => {
                        HostOperation::DeleteCustomReactionEmoji { emoji_id }
                    }
                    ReactionMutationEffect::ReorderCatalog { ordered_ids } => {
                        HostOperation::ReorderReactionCatalog { ordered_ids }
                    }
                    ReactionMutationEffect::UndoReaction { token } => {
                        HostOperation::UndoReaction { token }
                    }
                });
                if let Some(op) = host_op {
                    emit_render_and_host(op)
                } else {
                    render()
                }
            }
            Ok((false, _)) | Err(_) => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &ReactionsState) -> ReactionsView {
        state.view()
    }
}
