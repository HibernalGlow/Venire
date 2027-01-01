use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

/// Source namespace for artworks/works.
///
/// Preserves Venire/Ptilo's critical isolation invariant: numeric Pixiv IDs
/// (`work_id` / `user_id`) must NEVER falsely mute external sources (e.g.
/// Gelbooru / Danbooru / Yande.re) that happen to share the same numeric ID.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(tag = "kind", content = "name", rename_all = "snake_case")]
pub enum ContentSource {
    Pixiv,
    External(String),
}

impl ContentSource {
    pub fn canonical_external_key(source_name: &str, work_id: &str) -> String {
        format!(
            "{}:{}",
            source_name.trim().to_ascii_lowercase(),
            work_id.trim()
        )
    }
}

/// Query descriptor for checking whether an artwork is muted under an account.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ArtworkMuteQuery<'a> {
    pub source: &'a ContentSource,
    pub work_id: &'a str,
    pub user_id: Option<&'a str>,
    pub tags: &'a [&'a str],
}

/// Per-account Keep / Bookmark / Mute collections.
/// Uses `BTreeSet` for deterministic ordering across serialization and snapshots.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct AccountLibraryState {
    pub kept_keys: BTreeSet<String>,
    pub bookmarked_ids: BTreeSet<String>,
    /// Stored in lowercase for case-insensitive matching.
    pub muted_tags: BTreeSet<String>,
    /// Pixiv-only numeric/string user IDs.
    pub muted_pixiv_user_ids: BTreeSet<String>,
    /// Pixiv-only numeric/string work IDs.
    pub muted_pixiv_work_ids: BTreeSet<String>,
    /// Scoped external mute keys formatted as `<source_lowercase>:<work_id>`.
    pub muted_external_keys: BTreeSet<String>,
}

impl AccountLibraryState {
    /// Evaluates whether an artwork should be hidden for this account.
    ///
    /// Rules:
    /// 1. Muted tags match case-insensitively across ALL sources.
    /// 2. `muted_pixiv_work_ids` and `muted_pixiv_user_ids` ONLY match `ContentSource::Pixiv`.
    /// 3. `muted_external_keys` ONLY match `ContentSource::External(name)` with exact scoped key.
    pub fn is_artwork_muted(&self, query: &ArtworkMuteQuery<'_>) -> bool {
        if query
            .tags
            .iter()
            .any(|tag| self.muted_tags.contains(&tag.trim().to_ascii_lowercase()))
        {
            return true;
        }

        match query.source {
            ContentSource::Pixiv => {
                if self.muted_pixiv_work_ids.contains(query.work_id.trim()) {
                    return true;
                }
                if let Some(uid) = query.user_id
                    && self.muted_pixiv_user_ids.contains(uid.trim())
                {
                    return true;
                }
                false
            }
            ContentSource::External(source_name) => {
                let scoped = ContentSource::canonical_external_key(source_name, query.work_id);
                self.muted_external_keys.contains(&scoped)
            }
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct LibraryGuardState {
    by_account: BTreeMap<String, AccountLibraryState>,
}

/// Read-only projection for the currently active account.
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct LibraryGuardView {
    pub account_id: Option<String>,
    pub kept_count: usize,
    pub bookmarked_count: usize,
    pub muted_tag_count: usize,
    pub kept_keys: Vec<String>,
    pub bookmarked_ids: Vec<String>,
    pub muted_tags: Vec<String>,
    pub muted_pixiv_user_ids: Vec<String>,
    pub muted_pixiv_work_ids: Vec<String>,
    pub muted_external_keys: Vec<String>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum LibraryGuardEvent {
    SetKept {
        key: String,
        kept: bool,
    },
    SetBookmarked {
        artwork_id: String,
        bookmarked: bool,
    },
    AddMutedTag {
        tag: String,
    },
    RemoveMutedTag {
        tag: String,
    },
    AddMutedPixivUser {
        user_id: String,
    },
    RemoveMutedPixivUser {
        user_id: String,
    },
    AddMutedPixivWork {
        work_id: String,
    },
    RemoveMutedPixivWork {
        work_id: String,
    },
    AddMutedExternalWork {
        source: String,
        work_id: String,
    },
    RemoveMutedExternalWork {
        source: String,
        work_id: String,
    },
    HydrateAccountLibrary {
        account_id: String,
        state: AccountLibraryState,
    },
}

impl LibraryGuardState {
    pub fn validate(
        &self,
        active_account_id: Option<&str>,
        event: &LibraryGuardEvent,
    ) -> Result<(), StateError> {
        match event {
            LibraryGuardEvent::HydrateAccountLibrary { account_id, .. } => {
                if account_id.trim().is_empty() {
                    return Err(StateError::EmptyAccountId);
                }
                Ok(())
            }
            other => {
                if active_account_id.is_none() {
                    return Err(StateError::NoActiveAccount);
                }
                match other {
                    LibraryGuardEvent::SetKept { key, .. } => require_non_empty("key", key),
                    LibraryGuardEvent::SetBookmarked { artwork_id, .. } => {
                        require_non_empty("artwork_id", artwork_id)
                    }
                    LibraryGuardEvent::AddMutedTag { tag }
                    | LibraryGuardEvent::RemoveMutedTag { tag } => require_non_empty("tag", tag),
                    LibraryGuardEvent::AddMutedPixivUser { user_id }
                    | LibraryGuardEvent::RemoveMutedPixivUser { user_id } => {
                        require_non_empty("user_id", user_id)
                    }
                    LibraryGuardEvent::AddMutedPixivWork { work_id }
                    | LibraryGuardEvent::RemoveMutedPixivWork { work_id } => {
                        require_non_empty("work_id", work_id)
                    }
                    LibraryGuardEvent::AddMutedExternalWork { source, work_id }
                    | LibraryGuardEvent::RemoveMutedExternalWork { source, work_id } => {
                        require_non_empty("source", source)?;
                        require_non_empty("work_id", work_id)
                    }
                    LibraryGuardEvent::HydrateAccountLibrary { .. } => unreachable!(),
                }
            }
        }
    }

    pub fn apply(
        &mut self,
        active_account_id: Option<&str>,
        event: LibraryGuardEvent,
    ) -> Result<bool, StateError> {
        self.validate(active_account_id, &event)?;

        if let LibraryGuardEvent::HydrateAccountLibrary {
            account_id,
            mut state,
        } = event
        {
            let account_id = account_id.trim().to_string();
            state.kept_keys = normalize_trimmed_set(state.kept_keys);
            state.bookmarked_ids = normalize_trimmed_set(state.bookmarked_ids);
            // Normalize muted_tags to lowercase on hydration so invariant always holds.
            state.muted_tags = state
                .muted_tags
                .into_iter()
                .map(|t| t.trim().to_ascii_lowercase())
                .filter(|t| !t.is_empty())
                .collect();
            state.muted_pixiv_user_ids = normalize_trimmed_set(state.muted_pixiv_user_ids);
            state.muted_pixiv_work_ids = normalize_trimmed_set(state.muted_pixiv_work_ids);
            state.muted_external_keys = state
                .muted_external_keys
                .into_iter()
                .filter_map(|raw| {
                    let trimmed = raw.trim();
                    if trimmed.is_empty() {
                        return None;
                    }
                    if let Some((src, wid)) = trimmed.split_once(':') {
                        let s = src.trim();
                        let w = wid.trim();
                        if s.is_empty() || w.is_empty() {
                            None
                        } else {
                            Some(ContentSource::canonical_external_key(s, w))
                        }
                    } else {
                        Some(trimmed.to_ascii_lowercase())
                    }
                })
                .collect();
            let changed = self.by_account.get(&account_id) != Some(&state);
            self.by_account.insert(account_id, state);
            return Ok(changed);
        }

        let account_id = active_account_id
            .ok_or(StateError::NoActiveAccount)?
            .to_string();
        let entry = self.by_account.entry(account_id).or_default();

        let changed = match event {
            LibraryGuardEvent::SetKept { key, kept } => {
                let k = key.trim().to_string();
                if kept {
                    entry.kept_keys.insert(k)
                } else {
                    entry.kept_keys.remove(&k)
                }
            }
            LibraryGuardEvent::SetBookmarked {
                artwork_id,
                bookmarked,
            } => {
                let id = artwork_id.trim().to_string();
                if bookmarked {
                    entry.bookmarked_ids.insert(id)
                } else {
                    entry.bookmarked_ids.remove(&id)
                }
            }
            LibraryGuardEvent::AddMutedTag { tag } => {
                entry.muted_tags.insert(tag.trim().to_ascii_lowercase())
            }
            LibraryGuardEvent::RemoveMutedTag { tag } => {
                entry.muted_tags.remove(&tag.trim().to_ascii_lowercase())
            }
            LibraryGuardEvent::AddMutedPixivUser { user_id } => entry
                .muted_pixiv_user_ids
                .insert(user_id.trim().to_string()),
            LibraryGuardEvent::RemoveMutedPixivUser { user_id } => {
                entry.muted_pixiv_user_ids.remove(user_id.trim())
            }
            LibraryGuardEvent::AddMutedPixivWork { work_id } => entry
                .muted_pixiv_work_ids
                .insert(work_id.trim().to_string()),
            LibraryGuardEvent::RemoveMutedPixivWork { work_id } => {
                entry.muted_pixiv_work_ids.remove(work_id.trim())
            }
            LibraryGuardEvent::AddMutedExternalWork { source, work_id } => {
                let key = ContentSource::canonical_external_key(&source, &work_id);
                entry.muted_external_keys.insert(key)
            }
            LibraryGuardEvent::RemoveMutedExternalWork { source, work_id } => {
                let key = ContentSource::canonical_external_key(&source, &work_id);
                entry.muted_external_keys.remove(&key)
            }
            LibraryGuardEvent::HydrateAccountLibrary { .. } => unreachable!(),
        };

        Ok(changed)
    }

    pub fn remove_account(&mut self, account_id: &str) {
        self.by_account.remove(account_id);
    }

    pub fn account_state(&self, account_id: &str) -> Option<&AccountLibraryState> {
        self.by_account.get(account_id)
    }

    pub fn is_artwork_muted(
        &self,
        active_account_id: Option<&str>,
        query: &ArtworkMuteQuery<'_>,
    ) -> bool {
        let Some(account_id) = active_account_id else {
            return false;
        };
        self.by_account
            .get(account_id)
            .is_some_and(|state| state.is_artwork_muted(query))
    }

    pub fn view(&self, active_account_id: Option<&str>) -> LibraryGuardView {
        let Some(account_id) = active_account_id else {
            return LibraryGuardView::default();
        };
        let Some(state) = self.by_account.get(account_id) else {
            return LibraryGuardView {
                account_id: Some(account_id.to_string()),
                ..LibraryGuardView::default()
            };
        };

        LibraryGuardView {
            account_id: Some(account_id.to_string()),
            kept_count: state.kept_keys.len(),
            bookmarked_count: state.bookmarked_ids.len(),
            muted_tag_count: state.muted_tags.len(),
            kept_keys: state.kept_keys.iter().cloned().collect(),
            bookmarked_ids: state.bookmarked_ids.iter().cloned().collect(),
            muted_tags: state.muted_tags.iter().cloned().collect(),
            muted_pixiv_user_ids: state.muted_pixiv_user_ids.iter().cloned().collect(),
            muted_pixiv_work_ids: state.muted_pixiv_work_ids.iter().cloned().collect(),
            muted_external_keys: state.muted_external_keys.iter().cloned().collect(),
        }
    }
}

fn normalize_trimmed_set(set: BTreeSet<String>) -> BTreeSet<String> {
    set.into_iter()
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty())
        .collect()
}

fn require_non_empty(field: &str, value: &str) -> Result<(), StateError> {
    if value.trim().is_empty() {
        Err(StateError::EmptyIdentifier {
            field: field.to_string(),
        })
    } else {
        Ok(())
    }
}
