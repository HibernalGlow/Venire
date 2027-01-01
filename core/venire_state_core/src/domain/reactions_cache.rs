//! Bound per-subject display snapshots. Authoritative reactions stay in the store.
use super::{ReactionsState, SubjectReactionState};

impl ReactionsState {
    pub(super) fn project_subject(&mut self, state: SubjectReactionState) -> bool {
        let subject = state.subject;
        let key = state.subject_key.clone();
        let item = (subject, key.clone());
        self.recency.retain(|v| v != &item);
        self.recency.push_back(item);
        while self.recency.len() > 256 {
            if let Some((subject, old)) = self.recency.pop_front() {
                self.map_mut(subject).remove(&old);
            }
        }
        let map = self.map_mut(subject);
        if map.get(&key) == Some(&state) {
            return false;
        }
        map.insert(key, state);
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::reactions::{
        ReactionMutationEffect, ReactionSubject, ReactionsEvent, reaction_artwork_key,
    };

    #[test]
    fn canonical_key_and_bounded_history() {
        assert_eq!(reaction_artwork_key("illust:42"), "pixiv:42");
        assert_eq!(reaction_artwork_key("booru:danbooru:42"), "danbooru:42");
        assert_eq!(reaction_artwork_key("pixiv:42"), "pixiv:42");
        let mut s = ReactionsState::default();
        for i in 0..1024 {
            let state = SubjectReactionState::empty(ReactionSubject::Artwork, format!("pixiv:{i}"));
            s.apply(ReactionsEvent::HydrateSubjectState { state })
                .unwrap();
        }
        assert_eq!(s.view().tracked_subject_count, 256);
        assert!(!s.artwork_states.contains_key("pixiv:1"));
        assert!(s.artwork_states.contains_key("pixiv:1023"));
    }

    #[test]
    fn acknowledgement_uses_backend_token_and_stale_failure_does_not_rollback_newer_intent() {
        let mut s = ReactionsState::default();
        let rate = |rating| ReactionsEvent::SetRating {
            subject: ReactionSubject::Artwork,
            subject_key: "pixiv:77".into(),
            rating,
        };
        let ack = |local_token, failed| ReactionsEvent::AcknowledgeMutation {
            local_token,
            undo_token: Some("undo:123_4".into()),
            failed,
        };
        s.apply(rate(Some(8.9))).unwrap();
        let first = s.last_undo.as_ref().unwrap().token.clone();
        s.apply(rate(None)).unwrap();
        let second = s.last_undo.as_ref().unwrap().token.clone();
        assert!(!s.apply(ack(first, true)).unwrap().0);
        assert!(s.apply(ack(second, false)).unwrap().0);
        assert!(matches!(s.apply(ReactionsEvent::UndoLast).unwrap().1,
            Some(ReactionMutationEffect::UndoReaction{token}) if token == "undo:123_4"));
        assert_eq!(s.artwork_states["pixiv:77"].rating, Some(8.9));
        s.apply(rate(Some(2.0))).unwrap();
        let failed = s.last_undo.as_ref().unwrap().token.clone();
        s.apply(ack(failed, true)).unwrap();
        assert_eq!(s.artwork_states["pixiv:77"].rating, Some(8.9));
        s.apply(ReactionsEvent::ResetSubjects).unwrap();
        assert_eq!(s.view().tracked_subject_count, 0);
        assert!(s.last_undo.is_none());
    }
}
