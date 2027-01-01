use super::*;

impl Child<'_, RossiPolicyState> {
    pub(super) fn validate(
        state: &RossiPolicyState,
        _active: Option<&str>,
        ev: &RossiPolicyEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut RossiPolicyState,
        ev: RossiPolicyEvent,
    ) -> ChildCommand<RossiPolicyEvent> {
        let host_op = match &ev {
            RossiPolicyEvent::RecordSearchHistory { plugin_id, keyword } => {
                Some(HostOperation::PersistRossiSearchHistory {
                    plugin_id: plugin_id.trim().to_string(),
                    keyword: Some(keyword.trim().to_string()),
                })
            }
            RossiPolicyEvent::ClearSearchHistory { plugin_id } => {
                Some(HostOperation::PersistRossiSearchHistory {
                    plugin_id: plugin_id.trim().to_string(),
                    keyword: None,
                })
            }
            _ => None,
        };
        let persist_policy = matches!(
            ev,
            RossiPolicyEvent::SetShowRestrictedSources { .. }
                | RossiPolicyEvent::SetMaskedKeywords { .. }
        );
        if state.apply(ev) {
            self.changed.set(true);
            if let Some(op) = host_op {
                emit_render_and_host(op)
            } else if persist_policy {
                emit_render_and_host(HostOperation::PersistRossiPolicySettings {
                    show_restricted_sources: state.show_restricted_sources,
                    masked_keywords: state.masked_keywords.clone(),
                })
            } else {
                render()
            }
        } else {
            Command::done()
        }
    }
    pub(super) fn project(&self, state: &RossiPolicyState) -> RossiPolicyView {
        state.view()
    }
}
