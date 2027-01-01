use super::*;

impl Child<'_, FeedDensityState> {
    pub(super) fn validate(
        state: &FeedDensityState,
        _active: Option<&str>,
        ev: &FeedDensityEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut FeedDensityState,
        ev: FeedDensityEvent,
    ) -> ChildCommand<FeedDensityEvent> {
        match state.apply(ev) {
            Ok((true, effect)) => {
                self.changed.set(true);
                match effect {
                    Some(FeedDensityMutationEffect::PersistKv { entries }) => {
                        emit_render_and_host(HostOperation::PersistFeedDensitySettings { entries })
                    }
                    Some(FeedDensityMutationEffect::PersistTimeline {
                        destination,
                        config,
                    }) => emit_render_and_host(HostOperation::PersistFeedTimelineConfig {
                        destination,
                        config_json: serde_json::to_string(&config).unwrap_or_else(|_| "{}".into()),
                    }),
                    Some(FeedDensityMutationEffect::PersistKvAndTimeline {
                        entries,
                        destination,
                        config,
                    }) => {
                        let kv_op = HostOperation::PersistFeedDensitySettings { entries };
                        let tl_op = HostOperation::PersistFeedTimelineConfig {
                            destination,
                            config_json: serde_json::to_string(&config)
                                .unwrap_or_else(|_| "{}".into()),
                        };
                        let (kv_cb, tl_cb) = (kv_op.clone(), tl_op.clone());
                        Command::all([
                            render(),
                            Command::request_from_shell(kv_op).then_send(move |ack| {
                                ChildEvent::HostAck {
                                    operation: kv_cb,
                                    ack,
                                }
                            }),
                            Command::request_from_shell(tl_op).then_send(move |ack| {
                                ChildEvent::HostAck {
                                    operation: tl_cb,
                                    ack,
                                }
                            }),
                        ])
                    }
                    None => render(),
                }
            }
            Ok((false, _)) | Err(_) => Command::done(),
        }
    }
    pub(super) fn project(&self, state: &FeedDensityState) -> FeedDensityView {
        state.view()
    }
}
