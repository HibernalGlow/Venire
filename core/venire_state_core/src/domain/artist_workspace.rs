use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ArtistWorkspaceTab {
    #[default]
    Illusts,
    Manga,
    Novels,
    Bookmarks,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ArtistWorkspaceEvent {
    OpenArtist {
        source_id: String,
        artist_id: String,
        display_name: String,
    },
    SelectTab {
        tab: ArtistWorkspaceTab,
    },
    SetTagFilter {
        tag: Option<String>,
    },
    SetFollow {
        source_id: String,
        artist_id: String,
        following: bool,
    },
    CloseArtist,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ActiveArtistSummary {
    pub source_id: String,
    pub artist_id: String,
    pub display_name: String,
    pub active_tab: ArtistWorkspaceTab,
    pub tag_filter: Option<String>,
    pub is_following: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct ArtistWorkspaceView {
    pub active: Option<ActiveArtistSummary>,
    pub followed_artist_keys: Vec<String>,
    pub recent_artist_keys: Vec<String>,
}

#[derive(Debug, Clone, Default)]
pub struct ArtistWorkspaceState {
    pub active_source_id: Option<String>,
    pub active_artist_id: Option<String>,
    pub active_display_name: Option<String>,
    pub active_tab: ArtistWorkspaceTab,
    pub tag_filter: Option<String>,
    pub followed_artist_keys: BTreeSet<String>,
    pub recent_artist_keys: Vec<String>,
}

impl ArtistWorkspaceState {
    pub fn canonical_key(source_id: &str, artist_id: &str) -> String {
        let src = source_id.trim().to_ascii_lowercase();
        let src = if src.is_empty() {
            "pixiv"
        } else {
            src.as_str()
        };
        format!("{src}:{}", artist_id.trim())
    }

    pub fn validate(&self, event: &ArtistWorkspaceEvent) -> Result<(), StateError> {
        match event {
            ArtistWorkspaceEvent::OpenArtist {
                source_id,
                artist_id,
                ..
            }
            | ArtistWorkspaceEvent::SetFollow {
                source_id,
                artist_id,
                ..
            } => {
                if source_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "source_id".into(),
                    });
                }
                if artist_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "artist_id".into(),
                    });
                }
                Ok(())
            }
            ArtistWorkspaceEvent::SelectTab { .. }
            | ArtistWorkspaceEvent::SetTagFilter { .. }
            | ArtistWorkspaceEvent::CloseArtist => Ok(()),
        }
    }

    pub fn apply(&mut self, event: ArtistWorkspaceEvent) -> Result<bool, StateError> {
        self.validate(&event)?;
        match event {
            ArtistWorkspaceEvent::OpenArtist {
                source_id,
                artist_id,
                display_name,
            } => {
                let src = source_id.trim().to_ascii_lowercase();
                let aid = artist_id.trim().to_string();
                let name = if display_name.trim().is_empty() {
                    aid.clone()
                } else {
                    display_name.trim().to_string()
                };
                let key = Self::canonical_key(&src, &aid);
                let changed = self.active_source_id.as_deref() != Some(src.as_str())
                    || self.active_artist_id.as_deref() != Some(aid.as_str())
                    || self.active_display_name.as_deref() != Some(name.as_str());
                if !changed {
                    return Ok(false);
                }
                self.active_source_id = Some(src);
                self.active_artist_id = Some(aid);
                self.active_display_name = Some(name);
                self.active_tab = ArtistWorkspaceTab::Illusts;
                self.tag_filter = None;
                self.recent_artist_keys.retain(|k| k != &key);
                self.recent_artist_keys.insert(0, key);
                if self.recent_artist_keys.len() > 20 {
                    self.recent_artist_keys.truncate(20);
                }
                Ok(true)
            }
            ArtistWorkspaceEvent::SelectTab { tab } => {
                if self.active_artist_id.is_none() || self.active_tab == tab {
                    return Ok(false);
                }
                self.active_tab = tab;
                Ok(true)
            }
            ArtistWorkspaceEvent::SetTagFilter { tag } => {
                let normalized = tag.map(|t| t.trim().to_string()).filter(|t| !t.is_empty());
                if self.active_artist_id.is_none() || self.tag_filter == normalized {
                    return Ok(false);
                }
                self.tag_filter = normalized;
                Ok(true)
            }
            ArtistWorkspaceEvent::SetFollow {
                source_id,
                artist_id,
                following,
            } => {
                let key = Self::canonical_key(&source_id, &artist_id);
                let changed = if following {
                    self.followed_artist_keys.insert(key)
                } else {
                    self.followed_artist_keys.remove(&key)
                };
                Ok(changed)
            }
            ArtistWorkspaceEvent::CloseArtist => {
                if self.active_artist_id.is_none() {
                    return Ok(false);
                }
                self.active_source_id = None;
                self.active_artist_id = None;
                self.active_display_name = None;
                self.tag_filter = None;
                Ok(true)
            }
        }
    }

    pub fn view(&self) -> ArtistWorkspaceView {
        let active = match (
            &self.active_source_id,
            &self.active_artist_id,
            &self.active_display_name,
        ) {
            (Some(src), Some(aid), Some(name)) => {
                let key = Self::canonical_key(src, aid);
                Some(ActiveArtistSummary {
                    source_id: src.clone(),
                    artist_id: aid.clone(),
                    display_name: name.clone(),
                    active_tab: self.active_tab,
                    tag_filter: self.tag_filter.clone(),
                    is_following: self.followed_artist_keys.contains(&key),
                })
            }
            _ => None,
        };
        ArtistWorkspaceView {
            active,
            followed_artist_keys: self.followed_artist_keys.iter().cloned().collect(),
            recent_artist_keys: self.recent_artist_keys.clone(),
        }
    }
}
