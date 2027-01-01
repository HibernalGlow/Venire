//! Framework-agnostic Emoji Reaction, Radial Wheel, Rating, Keep ("暂存") Linkage,
//! and Custom Settings Crux domain slice (ADR-0028).
//!
//! Zero UI / FFI / I/O dependencies.

use std::collections::{BTreeMap, BTreeSet, VecDeque};
#[path = "reactions_cache.rs"]
mod cache;


use crate::revision::StateError;

pub use super::reactions_types::*;
pub use super::reactions_wheel::*;

#[derive(Debug, Clone)]
pub struct ReactionsState {
    pub wheel_config: ReactionWheelConfig,
    pub auto_bookmark_on_react: bool,
    pub catalog: Vec<ReactionEmoji>,
    pub artwork_states: BTreeMap<String, SubjectReactionState>,
    pub artist_states: BTreeMap<String, SubjectReactionState>,
    pub recent_artwork_ids: Vec<String>,
    pub recent_artist_ids: Vec<String>,
    pub last_undo: Option<ReactionUndoEntry>,
    recency: VecDeque<(ReactionSubject, String)>,
    next_custom_seq: u64,
    next_undo_seq: u64,
}

impl Default for ReactionsState {
    fn default() -> Self {
        Self {
            wheel_config: ReactionWheelConfig::default(),
            auto_bookmark_on_react: false,
            catalog: builtin_reaction_emojis(),
            artwork_states: BTreeMap::new(),
            artist_states: BTreeMap::new(),
            recent_artwork_ids: Vec::new(),
            recent_artist_ids: Vec::new(),
            last_undo: None,
            recency: VecDeque::new(),
            next_custom_seq: 1,
            next_undo_seq: 1,
        }
    }
}

impl ReactionsState {
    pub fn subject_state(
        &self,
        subject: ReactionSubject,
        subject_key: &str,
    ) -> SubjectReactionState {
        let key = subject_key.trim();
        self.map_ref(subject)
            .get(key)
            .cloned()
            .unwrap_or_else(|| SubjectReactionState::empty(subject, key.to_string()))
    }

    pub fn validate(&self, event: &ReactionsEvent) -> Result<(), StateError> {
        match event {
            ReactionsEvent::ResetSubjects | ReactionsEvent::AcknowledgeMutation { .. } => Ok(()),
            ReactionsEvent::HydrateConfig { raw_wheel_json, .. } => {
                ReactionWheelConfig::from_raw_json(raw_wheel_json)?;
                Ok(())
            }
            ReactionsEvent::HydrateCatalog { .. } => Ok(()),
            ReactionsEvent::HydrateSubjectState { state } => {
                if state.subject_key.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "subject_key".into(),
                    });
                }
                Ok(())
            }
            ReactionsEvent::HydrateRecent { .. } => Ok(()),
            ReactionsEvent::UpdateWheelConfig { .. } | ReactionsEvent::ResetWheelConfig => Ok(()),
            ReactionsEvent::SetWheelOption { option, .. } => {
                if matches!(
                    option.as_str(),
                    "secondRingEnabled"
                        | "showSlotLabels"
                        | "useTwitterEmojiFont"
                        | "hapticsEnabled"
                ) {
                    Ok(())
                } else {
                    Err(StateError::InvalidArgument {
                        message: format!("unsupported wheel option: {option}"),
                    })
                }
            }
            ReactionsEvent::SetRingSlotCount { count, .. } => {
                if (*count < MIN_SLOTS_PER_RING) || (*count > MAX_SLOTS_PER_RING) {
                    Err(StateError::InvalidArgument {
                        message: format!(
                            "slot count must be between {MIN_SLOTS_PER_RING} and {MAX_SLOTS_PER_RING}"
                        ),
                    })
                } else {
                    Ok(())
                }
            }
            ReactionsEvent::AssignRingSlot {
                is_outer,
                index,
                emoji_id,
            } => {
                let eid = emoji_id.trim();
                if eid.is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "emoji_id".into(),
                    });
                }
                let slots = if *is_outer {
                    &self.wheel_config.outer_slot_ids
                } else {
                    &self.wheel_config.inner_slot_ids
                };
                if *index >= slots.len() {
                    return Err(StateError::InvalidArgument {
                        message: format!("slot index {index} out of bounds"),
                    });
                }
                if !self.catalog.iter().any(|e| e.emoji_id == eid) {
                    return Err(StateError::NotFound {
                        entity: "reaction_emoji".into(),
                        id: eid.to_string(),
                    });
                }
                Ok(())
            }
            ReactionsEvent::SetWheelGeometry {
                inner_radius,
                outer_ring_offset,
                slot_size,
                deadzone_radius,
                ..
            } => {
                for (name, val) in [
                    ("inner_radius", *inner_radius),
                    ("outer_ring_offset", *outer_ring_offset),
                    ("slot_size", *slot_size),
                    ("deadzone_radius", *deadzone_radius),
                ] {
                    if let Some(v) = val
                        && !v.is_finite()
                    {
                        return Err(StateError::InvalidArgument {
                            message: format!("{name} must be finite"),
                        });
                    }
                }
                Ok(())
            }
            ReactionsEvent::SetAutoBookmarkOnReact { .. } => Ok(()),
            ReactionsEvent::ToggleReaction {
                subject_key,
                emoji_id,
                ..
            } => {
                if subject_key.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "subject_key".into(),
                    });
                }
                let eid = emoji_id.trim();
                if eid.is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "emoji_id".into(),
                    });
                }
                if !self.catalog.iter().any(|e| e.emoji_id == eid) {
                    return Err(StateError::NotFound {
                        entity: "reaction_emoji".into(),
                        id: eid.to_string(),
                    });
                }
                Ok(())
            }
            ReactionsEvent::SetRating {
                subject_key,
                rating,
                ..
            } => {
                if subject_key.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "subject_key".into(),
                    });
                }
                if let Some(score) = rating
                    && (!score.is_finite() || *score < 0.0 || *score > 10.0)
                {
                    return Err(StateError::InvalidArgument {
                        message: "rating must be within 0.0..=10.0".into(),
                    });
                }
                Ok(())
            }
            ReactionsEvent::ToggleExplicitKeep { subject_key, .. } => {
                if subject_key.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "subject_key".into(),
                    });
                }
                Ok(())
            }
            ReactionsEvent::UpsertCustomEmoji {
                emoji_id,
                glyph,
                image_ref,
                label,
                ..
            } => {
                if label.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "label".into(),
                    });
                }
                if glyph.trim().is_empty() && image_ref.trim().is_empty() {
                    return Err(StateError::InvalidArgument {
                        message: "glyph or image_ref is required".into(),
                    });
                }
                if let Some(id) = emoji_id {
                    let trimmed = id.trim();
                    if let Some(existing) = self.catalog.iter().find(|e| e.emoji_id == trimmed)
                        && existing.builtin
                    {
                        return Err(StateError::InvalidArgument {
                            message: format!("cannot edit builtin emoji: {trimmed}"),
                        });
                    }
                }
                Ok(())
            }
            ReactionsEvent::DeleteCustomEmoji { emoji_id } => {
                let eid = emoji_id.trim();
                if eid.is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "emoji_id".into(),
                    });
                }
                let Some(existing) = self.catalog.iter().find(|e| e.emoji_id == eid) else {
                    return Err(StateError::NotFound {
                        entity: "reaction_emoji".into(),
                        id: eid.to_string(),
                    });
                };
                if existing.builtin {
                    return Err(StateError::InvalidArgument {
                        message: format!("cannot delete builtin emoji: {eid}"),
                    });
                }
                Ok(())
            }
            ReactionsEvent::ReorderCatalog { ordered_ids } => {
                if ordered_ids.is_empty() {
                    return Err(StateError::InvalidArgument {
                        message: "ordered_ids cannot be empty".into(),
                    });
                }
                Ok(())
            }
            ReactionsEvent::UndoLast => Ok(()),
        }
    }

    pub fn apply(
        &mut self,
        event: ReactionsEvent,
    ) -> Result<(bool, Option<ReactionMutationEffect>), StateError> {
        self.validate(&event)?;
        match event {
            ReactionsEvent::ResetSubjects => {
                self.recency.clear();
                self.artwork_states.clear();
                self.artist_states.clear();
                self.last_undo = None;
                self.recent_artwork_ids.clear();
                self.recent_artist_ids.clear();
                Ok((true, None))
            }
            ReactionsEvent::AcknowledgeMutation { local_token, undo_token, failed } => {
                let Some(entry) = self.last_undo.as_mut().filter(|u| u.token == local_token) else {
                    return Ok((false, None));
                };
                if failed {
                    let previous = entry.previous.clone();
                    self.project_subject(previous);
                    self.last_undo = None;
                } else if let Some(token) = undo_token.filter(|v| !v.trim().is_empty()) {
                    entry.token = token;
                } else {
                    self.last_undo = None;
                }
                Ok((true, None))
            }
            ReactionsEvent::HydrateConfig {
                raw_wheel_json,
                auto_bookmark_on_react,
            } => {
                let parsed = ReactionWheelConfig::from_raw_json(&raw_wheel_json)?;
                let changed = parsed != self.wheel_config
                    || self.auto_bookmark_on_react != auto_bookmark_on_react;
                self.wheel_config = parsed;
                self.auto_bookmark_on_react = auto_bookmark_on_react;
                Ok((changed, None))
            }
            ReactionsEvent::HydrateCatalog { mut items } => {
                if items.is_empty() {
                    return Ok((false, None));
                }
                items.sort_by(|a, b| {
                    a.sort_order
                        .cmp(&b.sort_order)
                        .then_with(|| a.emoji_id.cmp(&b.emoji_id))
                });
                let changed = self.catalog != items;
                self.catalog = items;
                Ok((changed, None))
            }
            ReactionsEvent::HydrateSubjectState { mut state } => {
                state.subject_key = state.subject_key.trim().to_string();
                Ok((self.project_subject(state), None))
            }
            ReactionsEvent::HydrateRecent { subject, emoji_ids } => {
                let mut cleaned = Vec::new();
                for id in emoji_ids {
                    let trimmed = id.trim();
                    if !trimmed.is_empty()
                        && !cleaned.iter().any(|x| x == trimmed)
                        && self.catalog.iter().any(|e| e.emoji_id == trimmed)
                    {
                        cleaned.push(trimmed.to_string());
                    }
                    if cleaned.len() >= MAX_RECENT_PER_SCOPE {
                        break;
                    }
                }
                let list = match subject {
                    ReactionSubject::Artwork => &mut self.recent_artwork_ids,
                    ReactionSubject::Artist => &mut self.recent_artist_ids,
                };
                let changed = *list != cleaned;
                *list = cleaned;
                Ok((changed, None))
            }
            ReactionsEvent::UpdateWheelConfig { config } => {
                let next = config.normalized();
                if next == self.wheel_config {
                    return Ok((false, None));
                }
                self.wheel_config = next;
                let encoded_json = self.encoded_wheel_config();
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistWheelConfig { encoded_json }),
                ))
            }
            ReactionsEvent::SetWheelOption { option, enabled } => {
                let mut next = self.wheel_config.clone();
                match option.as_str() {
                    "secondRingEnabled" => next.second_ring_enabled = enabled,
                    "showSlotLabels" => next.show_slot_labels = enabled,
                    "useTwitterEmojiFont" => next.use_twitter_emoji_font = enabled,
                    "hapticsEnabled" => next.haptics_enabled = enabled,
                    _ => unreachable!(),
                }
                if next == self.wheel_config {
                    return Ok((false, None));
                }
                self.wheel_config = next;
                let encoded_json = self.encoded_wheel_config();
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistWheelConfig { encoded_json }),
                ))
            }
            ReactionsEvent::SetRingSlotCount { is_outer, count } => {
                let clamped = count.clamp(MIN_SLOTS_PER_RING, MAX_SLOTS_PER_RING);
                let current = if is_outer {
                    &self.wheel_config.outer_slot_ids
                } else {
                    &self.wheel_config.inner_slot_ids
                };
                let resized = resize_slots(current, clamped, &self.catalog);
                let mut next = self.wheel_config.clone();
                if is_outer {
                    next.outer_slot_ids = resized;
                } else {
                    next.inner_slot_ids = resized;
                }
                let next = next.normalized();
                if next == self.wheel_config {
                    return Ok((false, None));
                }
                self.wheel_config = next;
                let encoded_json = self.encoded_wheel_config();
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistWheelConfig { encoded_json }),
                ))
            }
            ReactionsEvent::AssignRingSlot {
                is_outer,
                index,
                emoji_id,
            } => {
                let eid = emoji_id.trim().to_string();
                let mut next = self.wheel_config.clone();
                let slots = if is_outer {
                    &mut next.outer_slot_ids
                } else {
                    &mut next.inner_slot_ids
                };
                if slots[index] == eid {
                    return Ok((false, None));
                }
                if let Some(existing_idx) = slots.iter().position(|id| id == &eid) {
                    slots.swap(existing_idx, index);
                } else {
                    slots[index] = eid;
                }
                let next = next.normalized();
                self.wheel_config = next;
                let encoded_json = self.encoded_wheel_config();
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistWheelConfig { encoded_json }),
                ))
            }
            ReactionsEvent::SetWheelGeometry {
                inner_radius,
                outer_ring_offset,
                slot_size,
                deadzone_radius,
                long_press_delay_ms,
            } => {
                let mut next = self.wheel_config.clone();
                if let Some(v) = inner_radius {
                    next.inner_radius = v;
                }
                if let Some(v) = outer_ring_offset {
                    next.outer_ring_offset = v;
                }
                if let Some(v) = slot_size {
                    next.slot_size = v;
                }
                if let Some(v) = deadzone_radius {
                    next.deadzone_radius = v;
                }
                if let Some(v) = long_press_delay_ms {
                    next.long_press_delay_ms = v;
                }
                let next = next.normalized();
                if next == self.wheel_config {
                    return Ok((false, None));
                }
                self.wheel_config = next;
                let encoded_json = self.encoded_wheel_config();
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistWheelConfig { encoded_json }),
                ))
            }
            ReactionsEvent::ResetWheelConfig => {
                let defaults = ReactionWheelConfig::default();
                if self.wheel_config == defaults {
                    return Ok((false, None));
                }
                self.wheel_config = defaults;
                let encoded_json = self.encoded_wheel_config();
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistWheelConfig { encoded_json }),
                ))
            }
            ReactionsEvent::SetAutoBookmarkOnReact { enabled } => {
                if self.auto_bookmark_on_react == enabled {
                    return Ok((false, None));
                }
                self.auto_bookmark_on_react = enabled;
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistAutoBookmark { enabled }),
                ))
            }
            ReactionsEvent::ToggleReaction {
                subject,
                subject_key,
                emoji_id,
            } => {
                let key = subject_key.trim().to_string();
                let eid = emoji_id.trim().to_string();
                let emoji_label = self
                    .catalog
                    .iter()
                    .find(|e| e.emoji_id == eid)
                    .map(|e| format!("{} {}", e.glyph, e.label))
                    .unwrap_or_else(|| eid.clone());
                let previous = self.subject_state(subject, &key);
                let mut next = previous.clone();
                let active = if let Some(pos) = next.emoji_ids.iter().position(|id| id == &eid) {
                    next.emoji_ids.remove(pos);
                    false
                } else {
                    next.emoji_ids.push(eid.clone());
                    self.sort_emoji_ids(&mut next.emoji_ids);
                    true
                };
                let auto_exited_keep = next.recompute_keep();
                let is_kept = next.is_kept;
                self.project_subject(next);
                if active {
                    self.record_recent(subject, &eid);
                }
                let token = format!("pending:{}", self.next_undo_seq);
                self.next_undo_seq = self.next_undo_seq.saturating_add(1);
                let summary = if !active && auto_exited_keep {
                    format!("已移除 {emoji_label} 并移出暂存")
                } else if !active {
                    format!("已移除 {emoji_label}")
                } else {
                    format!("已添加 {emoji_label}")
                };
                self.last_undo = Some(ReactionUndoEntry {
                    token,
                    subject,
                    subject_key: key.clone(),
                    previous,
                    summary,
                    auto_exited_keep,
                });
                let auto_bookmark =
                    active && subject == ReactionSubject::Artwork && self.auto_bookmark_on_react;
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistReactionToggle {
                        subject,
                        subject_key: key,
                        emoji_id: eid,
                        active,
                        is_kept,
                        auto_bookmark,
                    }),
                ))
            }
            ReactionsEvent::SetRating {
                subject,
                subject_key,
                rating,
            } => {
                let key = subject_key.trim().to_string();
                let rounded = rating.map(|r| (r.clamp(0.0, 10.0) * 10.0).round() / 10.0);
                let previous = self.subject_state(subject, &key);
                if previous.rating == rounded {
                    return Ok((false, None));
                }
                let mut next = previous.clone();
                next.rating = rounded;
                let auto_exited_keep = next.recompute_keep();
                let is_kept = next.is_kept;
                self.project_subject(next);
                let token = format!("pending:{}", self.next_undo_seq);
                self.next_undo_seq = self.next_undo_seq.saturating_add(1);
                let summary = match rounded {
                    Some(s) => format!("已评分 {s:.1}"),
                    None if auto_exited_keep => "已清除评分并移出暂存".to_string(),
                    None => "已清除评分".to_string(),
                };
                self.last_undo = Some(ReactionUndoEntry {
                    token,
                    subject,
                    subject_key: key.clone(),
                    previous,
                    summary,
                    auto_exited_keep,
                });
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistReactionRating {
                        subject,
                        subject_key: key,
                        rating_tenths: rounded.map(|r| (r * 10.0).round() as u16),
                        is_kept,
                    }),
                ))
            }
            ReactionsEvent::ToggleExplicitKeep { subject_key, kept } => {
                let key = subject_key.trim().to_string();
                let mut next = self.subject_state(ReactionSubject::Artwork, &key);
                if next.explicit_keep == kept && next.is_kept == (kept || !next.emoji_ids.is_empty() || next.rating.is_some()) {
                    return Ok((false, None));
                }
                next.explicit_keep = kept;
                next.recompute_keep();
                let effective_kept = next.is_kept;
                self.project_subject(next);
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistKeepState {
                        subject_key: key,
                        kept: effective_kept,
                    }),
                ))
            }
            ReactionsEvent::UpsertCustomEmoji {
                emoji_id,
                glyph,
                image_ref,
                label,
                group_key,
                equivalent_tag,
                sort_order,
            } => {
                let id = emoji_id
                    .as_deref()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .map(ToOwned::to_owned)
                    .unwrap_or_else(|| {
                        loop {
                            let id = format!("custom:{}", self.next_custom_seq);
                            self.next_custom_seq = self.next_custom_seq.wrapping_add(1);
                            if !self.catalog.iter().any(|e| e.emoji_id == id) { break id; }
                        }
                    });
                let existing_order = self
                    .catalog
                    .iter()
                    .find(|e| e.emoji_id == id)
                    .map(|e| e.sort_order);
                let next_order = sort_order
                    .or(existing_order)
                    .unwrap_or_else(|| self.catalog.len() as i64);
                let entry = ReactionEmoji {
                    emoji_id: id.clone(),
                    glyph: glyph.trim().to_string(),
                    image_ref: image_ref.trim().to_string(),
                    label: label.trim().to_string(),
                    group_key: normalize_group_key(&group_key),
                    builtin: false,
                    sort_order: next_order,
                    updated_at: self.catalog.iter().map(|e| e.updated_at).max().unwrap_or(0).saturating_add(1),
                    equivalent_tag: equivalent_tag
                        .as_deref()
                        .map(str::trim)
                        .filter(|s| !s.is_empty())
                        .map(ToOwned::to_owned),
                };
                if let Some(pos) = self.catalog.iter().position(|e| e.emoji_id == id) {
                    self.catalog[pos] = entry.clone();
                } else {
                    self.catalog.push(entry.clone());
                }
                self.sort_catalog();
                Ok((
                    true,
                    Some(ReactionMutationEffect::PersistCustomEmoji { emoji: entry }),
                ))
            }
            ReactionsEvent::DeleteCustomEmoji { emoji_id } => {
                let eid = emoji_id.trim().to_string();
                self.catalog.retain(|e| e.emoji_id != eid);
                self.recent_artwork_ids.retain(|id| id != &eid);
                self.recent_artist_ids.retain(|id| id != &eid);
                for state in self.artwork_states.values_mut() {
                    if state.emoji_ids.iter().any(|id| id == &eid) {
                        state.emoji_ids.retain(|id| id != &eid);
                        state.recompute_keep();
                    }
                }
                for state in self.artist_states.values_mut() {
                    state.emoji_ids.retain(|id| id != &eid);
                }
                self.wheel_config.inner_slot_ids.retain(|id| id != &eid);
                self.wheel_config.outer_slot_ids.retain(|id| id != &eid);
                self.wheel_config = self.wheel_config.clone().normalized();
                Ok((
                    true,
                    Some(ReactionMutationEffect::DeleteCustomEmoji { emoji_id: eid }),
                ))
            }
            ReactionsEvent::ReorderCatalog { ordered_ids } => {
                let mut rank = BTreeMap::new();
                let mut next_order = 0_i64;
                for raw in &ordered_ids {
                    let id = raw.trim();
                    if !id.is_empty() && !rank.contains_key(id) {
                        rank.insert(id.to_string(), next_order);
                        next_order += 1;
                    }
                }
                for emoji in &mut self.catalog {
                    if let Some(&ord) = rank.get(&emoji.emoji_id) {
                        emoji.sort_order = ord;
                    } else {
                        emoji.sort_order = next_order;
                        next_order += 1;
                    }
                }
                self.sort_catalog();
                let full_order: Vec<String> =
                    self.catalog.iter().map(|e| e.emoji_id.clone()).collect();
                let catalog_order: BTreeMap<String, i64> = self
                    .catalog
                    .iter()
                    .map(|e| (e.emoji_id.clone(), e.sort_order))
                    .collect();
                for state in self.artwork_states.values_mut() {
                    sort_ids_by_rank(&mut state.emoji_ids, &catalog_order);
                }
                for state in self.artist_states.values_mut() {
                    sort_ids_by_rank(&mut state.emoji_ids, &catalog_order);
                }
                Ok((
                    true,
                    Some(ReactionMutationEffect::ReorderCatalog {
                        ordered_ids: full_order,
                    }),
                ))
            }
            ReactionsEvent::UndoLast => {
                let Some(entry) = self.last_undo.take() else {
                    return Ok((false, None));
                };
                self.project_subject(entry.previous);
                Ok((
                    true,
                    Some(ReactionMutationEffect::UndoReaction { token: entry.token }),
                ))
            }
        }
    }

    pub fn view(&self) -> ReactionsView {
        ReactionsView {
            wheel_config: self.wheel_config.clone(),
            wheel_config_json: self.encoded_wheel_config(),
            auto_bookmark_on_react: self.auto_bookmark_on_react,
            active_slot_count: self.wheel_config.active_slot_count(),
            catalog: self.catalog.clone(),
            recent_artwork_ids: self.recent_artwork_ids.clone(),
            recent_artist_ids: self.recent_artist_ids.clone(),
            tracked_subject_count: self.artwork_states.len() + self.artist_states.len(),
            last_undo: self.last_undo.clone(),
        }
    }

    fn encoded_wheel_config(&self) -> String {
        serde_json::to_string(&self.wheel_config).unwrap_or_else(|_| "{}".to_string())
    }

    fn map_ref(&self, subject: ReactionSubject) -> &BTreeMap<String, SubjectReactionState> {
        match subject {
            ReactionSubject::Artwork => &self.artwork_states,
            ReactionSubject::Artist => &self.artist_states,
        }
    }

    fn map_mut(&mut self, subject: ReactionSubject) -> &mut BTreeMap<String, SubjectReactionState> {
        match subject {
            ReactionSubject::Artwork => &mut self.artwork_states,
            ReactionSubject::Artist => &mut self.artist_states,
        }
    }

    fn record_recent(&mut self, subject: ReactionSubject, emoji_id: &str) {
        let list = match subject {
            ReactionSubject::Artwork => &mut self.recent_artwork_ids,
            ReactionSubject::Artist => &mut self.recent_artist_ids,
        };
        list.retain(|id| id != emoji_id);
        list.insert(0, emoji_id.to_string());
        if list.len() > MAX_RECENT_PER_SCOPE {
            list.truncate(MAX_RECENT_PER_SCOPE);
        }
    }

    fn sort_catalog(&mut self) {
        self.catalog.sort_by(|a, b| {
            a.sort_order
                .cmp(&b.sort_order)
                .then_with(|| a.emoji_id.cmp(&b.emoji_id))
        });
    }

    fn sort_emoji_ids(&self, ids: &mut [String]) {
        let rank: BTreeMap<String, i64> = self
            .catalog
            .iter()
            .map(|e| (e.emoji_id.clone(), e.sort_order))
            .collect();
        sort_ids_by_rank(ids, &rank);
    }
}

fn sort_ids_by_rank(ids: &mut [String], rank: &BTreeMap<String, i64>) {
    ids.sort_by(|a, b| {
        let ra = rank.get(a).copied().unwrap_or(i64::MAX);
        let rb = rank.get(b).copied().unwrap_or(i64::MAX);
        ra.cmp(&rb).then_with(|| a.cmp(b))
    });
}

fn resize_slots(current: &[String], target: usize, catalog: &[ReactionEmoji]) -> Vec<String> {
    let clamped = target.clamp(MIN_SLOTS_PER_RING, MAX_SLOTS_PER_RING);
    if current.len() >= clamped {
        return current.iter().take(clamped).cloned().collect();
    }
    let mut out = current.to_vec();
    let mut seen: BTreeSet<String> = out.iter().cloned().collect();
    for item in catalog {
        if out.len() >= clamped {
            break;
        }
        if seen.insert(item.emoji_id.clone()) {
            out.push(item.emoji_id.clone());
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn seeds_12_builtins_and_protects_from_delete() {
        let mut state = ReactionsState::default();
        assert_eq!(state.catalog.len(), 12);
        assert_eq!(state.catalog[0].emoji_id, "heart");
        assert_eq!(state.catalog[11].emoji_id, "later");
        assert!(
            state
                .apply(ReactionsEvent::DeleteCustomEmoji {
                    emoji_id: "heart".into(),
                })
                .is_err()
        );
    }

    #[test]
    fn reaction_keep_linkage_rating_and_undo_round_trip() {
        let mut state = ReactionsState::default();
        state
            .apply(ReactionsEvent::SetAutoBookmarkOnReact { enabled: true })
            .unwrap();

        let (changed, eff) = state
            .apply(ReactionsEvent::ToggleReaction {
                subject: ReactionSubject::Artwork,
                subject_key: "pixiv:101".into(),
                emoji_id: "heart".into(),
            })
            .unwrap();
        assert!(changed);
        assert!(matches!(
            eff,
            Some(ReactionMutationEffect::PersistReactionToggle {
                active: true,
                is_kept: true,
                auto_bookmark: true,
                ..
            })
        ));
        let art = state.subject_state(ReactionSubject::Artwork, "pixiv:101");
        assert!(art.is_kept);
        assert_eq!(art.emoji_ids, vec!["heart".to_string()]);
        assert_eq!(state.recent_artwork_ids, vec!["heart".to_string()]);

        // Removing last emoji without rating or explicit keep auto-exits keep
        let (changed, eff) = state
            .apply(ReactionsEvent::ToggleReaction {
                subject: ReactionSubject::Artwork,
                subject_key: "pixiv:101".into(),
                emoji_id: "heart".into(),
            })
            .unwrap();
        assert!(changed);
        assert!(matches!(
            eff,
            Some(ReactionMutationEffect::PersistReactionToggle {
                active: false,
                is_kept: false,
                auto_bookmark: false,
                ..
            })
        ));
        assert!(!state.subject_state(ReactionSubject::Artwork, "pixiv:101").is_kept);
        assert!(state.last_undo.as_ref().unwrap().auto_exited_keep);

        // Undo restores emoji & keep
        let (changed, _) = state.apply(ReactionsEvent::UndoLast).unwrap();
        assert!(changed);
        let restored = state.subject_state(ReactionSubject::Artwork, "pixiv:101");
        assert!(restored.is_kept);
        assert_eq!(restored.emoji_ids, vec!["heart".to_string()]);

        // Rating also keeps artwork even after emoji removal
        state
            .apply(ReactionsEvent::SetRating {
                subject: ReactionSubject::Artwork,
                subject_key: "pixiv:101".into(),
                rating: Some(8.64),
            })
            .unwrap();
        assert_eq!(
            state.subject_state(ReactionSubject::Artwork, "pixiv:101").rating,
            Some(8.6)
        );
        state
            .apply(ReactionsEvent::ToggleReaction {
                subject: ReactionSubject::Artwork,
                subject_key: "pixiv:101".into(),
                emoji_id: "heart".into(),
            })
            .unwrap();
        assert!(state.subject_state(ReactionSubject::Artwork, "pixiv:101").is_kept);
    }

    #[test]
    fn custom_emoji_crud_reorder_and_wheel_slot_customization() {
        let mut state = ReactionsState::default();
        let (changed, _) = state
            .apply(ReactionsEvent::UpsertCustomEmoji {
                emoji_id: None,
                glyph: "🦋".into(),
                image_ref: String::new(),
                label: "蝶".into(),
                group_key: "style".into(),
                equivalent_tag: Some("butterfly".into()),
                sort_order: None,
            })
            .unwrap();
        assert!(changed);
        assert_eq!(state.catalog.len(), 13);
        let custom_id = state.catalog.last().unwrap().emoji_id.clone();

        state
            .apply(ReactionsEvent::ReorderCatalog {
                ordered_ids: vec![custom_id.clone(), "fire".into()],
            })
            .unwrap();
        assert_eq!(state.catalog[0].emoji_id, custom_id);
        assert_eq!(state.catalog[1].emoji_id, "fire");

        state
            .apply(ReactionsEvent::SetRingSlotCount {
                is_outer: false,
                count: 8,
            })
            .unwrap();
        assert_eq!(state.wheel_config.inner_slot_ids.len(), 8);

        // Assigning duplicate swaps slots instead of collapsing
        let first_before = state.wheel_config.inner_slot_ids[0].clone();
        let second_before = state.wheel_config.inner_slot_ids[1].clone();
        state
            .apply(ReactionsEvent::AssignRingSlot {
                is_outer: false,
                index: 0,
                emoji_id: second_before.clone(),
            })
            .unwrap();
        assert_eq!(state.wheel_config.inner_slot_ids[0], second_before);
        assert_eq!(state.wheel_config.inner_slot_ids[1], first_before);

        // Assign custom emoji, then delete custom emoji -> cleaned safely
        state
            .apply(ReactionsEvent::AssignRingSlot {
                is_outer: false,
                index: 0,
                emoji_id: custom_id.clone(),
            })
            .unwrap();
        state
            .apply(ReactionsEvent::DeleteCustomEmoji {
                emoji_id: custom_id.clone(),
            })
            .unwrap();
        assert!(!state.wheel_config.inner_slot_ids.contains(&custom_id));
    }

}
