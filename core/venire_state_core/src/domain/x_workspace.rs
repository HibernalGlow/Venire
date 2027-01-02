use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

const MAX_SEARCH_HISTORY: usize = 12;
const MAX_NAV_DEPTH: usize = 16;
const MAX_OVERRIDES: usize = 256;

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum XLayoutMode {
    #[default]
    Stream,
    Masonry,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum XSearchMode {
    #[default]
    Posts,
    Users,
    Timeline,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum XSearchProduct {
    #[default]
    Top,
    Latest,
    Media,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum XReplySort {
    #[default]
    Relevance,
    Latest,
    Likes,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum XNotifTab {
    #[default]
    All,
    Mentions,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum XPostReactionKind {
    Like,
    Retweet,
    Bookmark,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum XUserRelationKind {
    Follow,
    Mute,
    Block,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum XNavEntry {
    Profile {
        user_id: String,
        handle: String,
        display_name: String,
        active_tab: String,
    },
    PostDetail {
        post_id: String,
        reply_sort: XReplySort,
    },
    Article {
        post_id: String,
        title: String,
    },
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum XWorkspaceEvent {
    SetLayoutMode {
        mode: XLayoutMode,
    },
    SetSearchMode {
        mode: XSearchMode,
    },
    SetSearchProduct {
        product: XSearchProduct,
    },
    AddSearchHistory {
        query: String,
    },
    RemoveSearchHistory {
        query: String,
    },
    ClearSearchHistory,
    SetNotifTab {
        tab: XNotifTab,
    },
    SetBadgeCounts {
        notifications_unread: u32,
        dm_unread: u32,
    },
    SetActiveList {
        list_id: Option<String>,
    },
    SetActiveDmRoom {
        room_id: Option<String>,
    },
    PushOverlay {
        entry: XNavEntry,
    },
    SetProfileTab {
        tab: String,
    },
    SetReplySort {
        sort: XReplySort,
    },
    PopOverlay,
    ClearOverlays,
    SetPostReaction {
        post_id: String,
        kind: XPostReactionKind,
        active: bool,
    },
    SetUserRelation {
        user_id: String,
        kind: XUserRelationKind,
        active: bool,
    },
    MarkPostDeleted {
        post_id: String,
    },
    ResetSession,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct XWorkspaceView {
    pub layout_mode: XLayoutMode,
    pub search_mode: XSearchMode,
    pub search_product: XSearchProduct,
    pub search_history: Vec<String>,
    pub notif_tab: XNotifTab,
    pub notifications_unread: u32,
    pub dm_unread: u32,
    pub active_list_id: Option<String>,
    pub active_dm_room_id: Option<String>,
    pub nav_stack: Vec<XNavEntry>,
    pub liked_overrides: BTreeMap<String, bool>,
    pub retweeted_overrides: BTreeMap<String, bool>,
    pub bookmarked_overrides: BTreeMap<String, bool>,
    pub followed_overrides: BTreeMap<String, bool>,
    pub muted_overrides: BTreeMap<String, bool>,
    pub blocked_overrides: BTreeMap<String, bool>,
    pub deleted_post_ids: Vec<String>,
}

#[derive(Debug, Clone, Default)]
pub struct XWorkspaceState {
    pub layout_mode: XLayoutMode,
    pub search_mode: XSearchMode,
    pub search_product: XSearchProduct,
    pub search_history: Vec<String>,
    pub notif_tab: XNotifTab,
    pub notifications_unread: u32,
    pub dm_unread: u32,
    pub active_list_id: Option<String>,
    pub active_dm_room_id: Option<String>,
    pub nav_stack: Vec<XNavEntry>,
    pub liked_overrides: BTreeMap<String, bool>,
    pub retweeted_overrides: BTreeMap<String, bool>,
    pub bookmarked_overrides: BTreeMap<String, bool>,
    pub followed_overrides: BTreeMap<String, bool>,
    pub muted_overrides: BTreeMap<String, bool>,
    pub blocked_overrides: BTreeMap<String, bool>,
    pub deleted_post_ids: BTreeSet<String>,
}

fn bounded_insert(map: &mut BTreeMap<String, bool>, key: String, val: bool) -> bool {
    if map.get(&key) == Some(&val) {
        return false;
    }
    if !map.contains_key(&key) && map.len() >= MAX_OVERRIDES {
        if let Some(first) = map.keys().next().cloned() {
            map.remove(&first);
        }
    }
    map.insert(key, val);
    true
}

impl XWorkspaceState {
    pub fn validate(&self, event: &XWorkspaceEvent) -> Result<(), StateError> {
        match event {
            XWorkspaceEvent::SetPostReaction { post_id, .. }
            | XWorkspaceEvent::MarkPostDeleted { post_id } => {
                if post_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "post_id".into(),
                    });
                }
                Ok(())
            }
            XWorkspaceEvent::SetUserRelation { user_id, .. } => {
                if user_id.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "user_id".into(),
                    });
                }
                Ok(())
            }
            XWorkspaceEvent::PushOverlay { entry } => match entry {
                XNavEntry::Profile {
                    user_id, handle, ..
                } => {
                    if user_id.trim().is_empty() && handle.trim().is_empty() {
                        return Err(StateError::EmptyIdentifier {
                            field: "user_id".into(),
                        });
                    }
                    Ok(())
                }
                XNavEntry::PostDetail { post_id, .. } | XNavEntry::Article { post_id, .. } => {
                    if post_id.trim().is_empty() {
                        return Err(StateError::EmptyIdentifier {
                            field: "post_id".into(),
                        });
                    }
                    Ok(())
                }
            },
            _ => Ok(()),
        }
    }

    pub fn apply(&mut self, event: XWorkspaceEvent) -> Result<bool, StateError> {
        self.validate(&event)?;
        match event {
            XWorkspaceEvent::SetLayoutMode { mode } => {
                if self.layout_mode == mode {
                    return Ok(false);
                }
                self.layout_mode = mode;
                Ok(true)
            }
            XWorkspaceEvent::SetSearchMode { mode } => {
                if self.search_mode == mode {
                    return Ok(false);
                }
                self.search_mode = mode;
                Ok(true)
            }
            XWorkspaceEvent::SetSearchProduct { product } => {
                if self.search_product == product {
                    return Ok(false);
                }
                self.search_product = product;
                Ok(true)
            }
            XWorkspaceEvent::AddSearchHistory { query } => {
                let q = query.trim().to_string();
                if q.is_empty() {
                    return Ok(false);
                }
                if self.search_history.first().map(String::as_str) == Some(q.as_str()) {
                    return Ok(false);
                }
                self.search_history.retain(|item| item != &q);
                self.search_history.insert(0, q);
                self.search_history.truncate(MAX_SEARCH_HISTORY);
                Ok(true)
            }
            XWorkspaceEvent::RemoveSearchHistory { query } => {
                let q = query.trim();
                let before = self.search_history.len();
                self.search_history.retain(|item| item != q);
                Ok(self.search_history.len() != before)
            }
            XWorkspaceEvent::ClearSearchHistory => {
                if self.search_history.is_empty() {
                    return Ok(false);
                }
                self.search_history.clear();
                Ok(true)
            }
            XWorkspaceEvent::SetNotifTab { tab } => {
                if self.notif_tab == tab {
                    return Ok(false);
                }
                self.notif_tab = tab;
                Ok(true)
            }
            XWorkspaceEvent::SetBadgeCounts {
                notifications_unread,
                dm_unread,
            } => {
                if self.notifications_unread == notifications_unread
                    && self.dm_unread == dm_unread
                {
                    return Ok(false);
                }
                self.notifications_unread = notifications_unread;
                self.dm_unread = dm_unread;
                Ok(true)
            }
            XWorkspaceEvent::SetActiveList { list_id } => {
                let next = list_id
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty());
                if self.active_list_id == next {
                    return Ok(false);
                }
                self.active_list_id = next;
                Ok(true)
            }
            XWorkspaceEvent::SetActiveDmRoom { room_id } => {
                let next = room_id
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty());
                if self.active_dm_room_id == next {
                    return Ok(false);
                }
                self.active_dm_room_id = next;
                Ok(true)
            }
            XWorkspaceEvent::PushOverlay { entry } => {
                if self.nav_stack.last() == Some(&entry) {
                    return Ok(false);
                }
                if self.nav_stack.len() >= MAX_NAV_DEPTH {
                    self.nav_stack.remove(0);
                }
                self.nav_stack.push(entry);
                Ok(true)
            }
            XWorkspaceEvent::SetProfileTab { tab } => {
                let normalized = tab.trim().to_string();
                if normalized.is_empty() {
                    return Ok(false);
                }
                if let Some(XNavEntry::Profile { active_tab, .. }) = self.nav_stack.last_mut() {
                    if *active_tab == normalized {
                        return Ok(false);
                    }
                    *active_tab = normalized;
                    return Ok(true);
                }
                Ok(false)
            }
            XWorkspaceEvent::SetReplySort { sort } => {
                if let Some(XNavEntry::PostDetail { reply_sort, .. }) = self.nav_stack.last_mut()
                {
                    if *reply_sort == sort {
                        return Ok(false);
                    }
                    *reply_sort = sort;
                    return Ok(true);
                }
                Ok(false)
            }
            XWorkspaceEvent::PopOverlay => Ok(self.nav_stack.pop().is_some()),
            XWorkspaceEvent::ClearOverlays => {
                if self.nav_stack.is_empty() {
                    return Ok(false);
                }
                self.nav_stack.clear();
                Ok(true)
            }
            XWorkspaceEvent::SetPostReaction {
                post_id,
                kind,
                active,
            } => {
                let id = post_id.trim().to_string();
                let map = match kind {
                    XPostReactionKind::Like => &mut self.liked_overrides,
                    XPostReactionKind::Retweet => &mut self.retweeted_overrides,
                    XPostReactionKind::Bookmark => &mut self.bookmarked_overrides,
                };
                Ok(bounded_insert(map, id, active))
            }
            XWorkspaceEvent::SetUserRelation {
                user_id,
                kind,
                active,
            } => {
                let id = user_id.trim().to_string();
                let map = match kind {
                    XUserRelationKind::Follow => &mut self.followed_overrides,
                    XUserRelationKind::Mute => &mut self.muted_overrides,
                    XUserRelationKind::Block => &mut self.blocked_overrides,
                };
                Ok(bounded_insert(map, id, active))
            }
            XWorkspaceEvent::MarkPostDeleted { post_id } => {
                Ok(self.deleted_post_ids.insert(post_id.trim().to_string()))
            }
            XWorkspaceEvent::ResetSession => {
                let had_data = self.notifications_unread != 0
                    || self.dm_unread != 0
                    || self.active_list_id.is_some()
                    || self.active_dm_room_id.is_some()
                    || !self.nav_stack.is_empty()
                    || !self.liked_overrides.is_empty()
                    || !self.retweeted_overrides.is_empty()
                    || !self.bookmarked_overrides.is_empty()
                    || !self.followed_overrides.is_empty()
                    || !self.muted_overrides.is_empty()
                    || !self.blocked_overrides.is_empty()
                    || !self.deleted_post_ids.is_empty();
                if !had_data {
                    return Ok(false);
                }
                self.notifications_unread = 0;
                self.dm_unread = 0;
                self.active_list_id = None;
                self.active_dm_room_id = None;
                self.nav_stack.clear();
                self.liked_overrides.clear();
                self.retweeted_overrides.clear();
                self.bookmarked_overrides.clear();
                self.followed_overrides.clear();
                self.muted_overrides.clear();
                self.blocked_overrides.clear();
                self.deleted_post_ids.clear();
                Ok(true)
            }
        }
    }

    pub fn view(&self) -> XWorkspaceView {
        XWorkspaceView {
            layout_mode: self.layout_mode,
            search_mode: self.search_mode,
            search_product: self.search_product,
            search_history: self.search_history.clone(),
            notif_tab: self.notif_tab,
            notifications_unread: self.notifications_unread,
            dm_unread: self.dm_unread,
            active_list_id: self.active_list_id.clone(),
            active_dm_room_id: self.active_dm_room_id.clone(),
            nav_stack: self.nav_stack.clone(),
            liked_overrides: self.liked_overrides.clone(),
            retweeted_overrides: self.retweeted_overrides.clone(),
            bookmarked_overrides: self.bookmarked_overrides.clone(),
            followed_overrides: self.followed_overrides.clone(),
            muted_overrides: self.muted_overrides.clone(),
            blocked_overrides: self.blocked_overrides.clone(),
            deleted_post_ids: self.deleted_post_ids.iter().cloned().collect(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn overlay_stack_push_update_and_pop_restores_context() {
        let mut state = XWorkspaceState::default();
        assert!(state
            .apply(XWorkspaceEvent::PushOverlay {
                entry: XNavEntry::PostDetail {
                    post_id: "p1".into(),
                    reply_sort: XReplySort::Relevance,
                },
            })
            .unwrap());
        assert!(state
            .apply(XWorkspaceEvent::PushOverlay {
                entry: XNavEntry::Profile {
                    user_id: "u1".into(),
                    handle: "alice".into(),
                    display_name: "Alice".into(),
                    active_tab: "posts".into(),
                },
            })
            .unwrap());
        assert!(state
            .apply(XWorkspaceEvent::SetProfileTab { tab: "media".into() })
            .unwrap());
        assert_eq!(state.nav_stack.len(), 2);
        assert!(state.apply(XWorkspaceEvent::PopOverlay).unwrap());
        assert_eq!(
            state.nav_stack.last(),
            Some(&XNavEntry::PostDetail {
                post_id: "p1".into(),
                reply_sort: XReplySort::Relevance,
            })
        );
    }

    #[test]
    fn optimistic_overrides_validate_and_reset_on_session_clear() {
        let mut state = XWorkspaceState::default();
        assert!(state
            .apply(XWorkspaceEvent::SetPostReaction {
                post_id: " ".into(),
                kind: XPostReactionKind::Like,
                active: true,
            })
            .is_err());
        assert!(state
            .apply(XWorkspaceEvent::SetPostReaction {
                post_id: "p1".into(),
                kind: XPostReactionKind::Like,
                active: true,
            })
            .unwrap());
        assert_eq!(state.view().liked_overrides.get("p1"), Some(&true));
        assert!(state.apply(XWorkspaceEvent::ResetSession).unwrap());
        assert!(state.view().liked_overrides.is_empty());
    }
}
