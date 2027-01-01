use super::*;

impl Child<'_, LibraryGuardState> {
    pub(super) fn validate(
        state: &LibraryGuardState,
        active: Option<&str>,
        ev: &LibraryGuardEvent,
    ) -> Result<(), StateError> {
        state.validate(active, ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut LibraryGuardState,
        ev: LibraryGuardEvent,
    ) -> ChildCommand<LibraryGuardEvent> {
        let active = self.active.map(str::to_owned);
        enum PendingGuardOp {
            Keep {
                account_id: String,
                key: String,
                kept: bool,
            },
            Bookmark {
                account_id: String,
                artwork_id: String,
                bookmarked: bool,
            },
            Mute {
                account_id: String,
            },
        }
        let pending_op = active.as_ref().and_then(|account_id| match &ev {
            LibraryGuardEvent::SetKept { key, kept } => Some(PendingGuardOp::Keep {
                account_id: account_id.clone(),
                key: key.trim().to_string(),
                kept: *kept,
            }),
            LibraryGuardEvent::SetBookmarked {
                artwork_id,
                bookmarked,
            } => Some(PendingGuardOp::Bookmark {
                account_id: account_id.clone(),
                artwork_id: artwork_id.trim().to_string(),
                bookmarked: *bookmarked,
            }),
            LibraryGuardEvent::AddMutedTag { .. }
            | LibraryGuardEvent::RemoveMutedTag { .. }
            | LibraryGuardEvent::AddMutedPixivUser { .. }
            | LibraryGuardEvent::RemoveMutedPixivUser { .. }
            | LibraryGuardEvent::AddMutedPixivWork { .. }
            | LibraryGuardEvent::RemoveMutedPixivWork { .. }
            | LibraryGuardEvent::AddMutedExternalWork { .. }
            | LibraryGuardEvent::RemoveMutedExternalWork { .. } => Some(PendingGuardOp::Mute {
                account_id: account_id.clone(),
            }),
            LibraryGuardEvent::HydrateAccountLibrary { .. } => None,
        });

        match state.apply(active.as_deref(), ev) {
            Ok(true) => {
                self.changed.set(true);
                let host_op = pending_op.map(|p| match p {
                    PendingGuardOp::Keep {
                        account_id,
                        key,
                        kept,
                    } => HostOperation::PersistKeepState {
                        account_id,
                        key,
                        kept,
                    },
                    PendingGuardOp::Bookmark {
                        account_id,
                        artwork_id,
                        bookmarked,
                    } => HostOperation::PersistBookmarkState {
                        account_id,
                        artwork_id,
                        bookmarked,
                    },
                    PendingGuardOp::Mute { account_id } => {
                        let guard_view = state.view(Some(&account_id));
                        HostOperation::PersistMuteRules {
                            account_id,
                            muted_tags: guard_view.muted_tags,
                            muted_pixiv_user_ids: guard_view.muted_pixiv_user_ids,
                            muted_pixiv_work_ids: guard_view.muted_pixiv_work_ids,
                            muted_external_keys: guard_view.muted_external_keys,
                        }
                    }
                });
                if let Some(op) = host_op {
                    emit_render_and_host(op)
                } else {
                    render()
                }
            }
            Ok(false) | Err(_) => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &LibraryGuardState) -> LibraryGuardView {
        state.view(self.active)
    }
}
