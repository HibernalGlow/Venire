//! Crux domain for Rossi Plugins, Cloud Updates, Bytecode Cache, Dynamic Filter Schema,
//! Web Login Bridge, and Search Subscription / Follow Detection (`NSH-111`).
//!
//! Ported from:
//! - `vendor/rossi/lib/plugin/utils/plugin_version_utils.dart`
//! - `vendor/rossi/lib/plugin/{plugin_registry_service,plugin_cloud_update_service,plugin_bytecode_cache}.dart`
//! - `vendor/rossi/lib/page/comic_follow/cubit/search_subscription_detection.dart`
//! - `vendor/rossi/lib/page/comic_list/scene_filter/plugin_list_filter_schema.dart`

pub mod discover;

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::cmp::Ordering;
use std::collections::BTreeMap;

use crate::revision::StateError;

// ── Version comparator (exact port of plugin_version_utils.dart) ────────────

#[derive(Debug, Clone, PartialEq, Eq)]
enum VersionToken {
    Num(u64),
    Alpha(String),
}

fn tokenize_version(raw: &str) -> Vec<VersionToken> {
    let mut s = raw.trim();
    if s.is_empty() {
        return vec![VersionToken::Num(0)];
    }
    let bytes = s.as_bytes();
    if bytes.len() >= 2
        && (bytes[0] == b'v' || bytes[0] == b'V')
        && bytes[1].is_ascii_alphanumeric()
    {
        s = &s[1..];
    }
    let mut tokens = Vec::new();
    let mut chars = s.chars().peekable();
    while let Some(&c) = chars.peek() {
        if c.is_ascii_digit() {
            let mut num_str = String::new();
            while let Some(&d) = chars.peek() {
                if d.is_ascii_digit() {
                    num_str.push(d);
                    chars.next();
                } else {
                    break;
                }
            }
            tokens.push(VersionToken::Num(num_str.parse::<u64>().unwrap_or(0)));
        } else if c.is_ascii_alphabetic() {
            let mut alpha = String::new();
            while let Some(&a) = chars.peek() {
                if a.is_ascii_alphabetic() {
                    alpha.push(a.to_ascii_lowercase());
                    chars.next();
                } else {
                    break;
                }
            }
            tokens.push(VersionToken::Alpha(alpha));
        } else {
            chars.next();
        }
    }
    if tokens.is_empty() {
        tokens.push(VersionToken::Alpha(s.to_lowercase()));
    }
    tokens
}

pub fn compare_version(left_raw: &str, right_raw: &str) -> Ordering {
    let left = tokenize_version(left_raw);
    let right = tokenize_version(right_raw);
    let max_len = left.len().max(right.len());
    for i in 0..max_len {
        let l = left.get(i).cloned().unwrap_or(VersionToken::Num(0));
        let r = right.get(i).cloned().unwrap_or(VersionToken::Num(0));
        let ord = match (l, r) {
            (VersionToken::Num(a), VersionToken::Num(b)) => a.cmp(&b),
            (VersionToken::Alpha(a), VersionToken::Alpha(b)) => a.cmp(&b),
            (VersionToken::Num(_), VersionToken::Alpha(_)) => Ordering::Greater,
            (VersionToken::Alpha(_), VersionToken::Num(_)) => Ordering::Less,
        };
        if ord != Ordering::Equal {
            return ord;
        }
    }
    Ordering::Equal
}

// ── SearchSubscriptionDetection (exact port of search_subscription_detection.dart) ─

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SearchSubscriptionRecord {
    pub unique_key: String,
    pub plugin_id: String,
    pub keyword: String,
    pub last_first_comic_id: String,
    pub last_first_comic_title: String,
    pub last_first_chapter_count: i32,
    pub detected_first_comic_id: String,
    pub detected_first_comic_title: String,
    pub detected_first_chapter_count: i32,
    pub has_update: bool,
    pub last_check_failed: bool,
    pub deleted: bool,
    pub update_time_ms: i64,
    pub updated_at_ms: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SubscriptionFirstComic {
    pub id: String,
    pub title: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SearchSubscriptionCheckResult {
    pub subscription: SearchSubscriptionRecord,
    pub newly_updated: bool,
}

pub fn resolve_search_subscription_check(
    sub: &SearchSubscriptionRecord,
    first_comic: Option<&SubscriptionFirstComic>,
    first_chapter_count: Option<i32>,
    now_ms: i64,
) -> SearchSubscriptionCheckResult {
    let was_update = sub.has_update;
    let Some(comic) = first_comic else {
        let mut next = sub.clone();
        next.last_check_failed = true;
        next.update_time_ms = now_ms;
        next.updated_at_ms = now_ms;
        return SearchSubscriptionCheckResult {
            subscription: next,
            newly_updated: false,
        };
    };

    let first_id = comic.id.trim().to_string();
    let first_title = comic.title.clone();
    let first_changed =
        first_id != sub.last_first_comic_id || first_title != sub.last_first_comic_title;

    if first_changed {
        let mut next = sub.clone();
        next.detected_first_comic_id = first_id;
        next.detected_first_comic_title = first_title;
        next.detected_first_chapter_count = first_chapter_count.unwrap_or(0);
        next.has_update = true;
        next.last_check_failed = false;
        next.update_time_ms = now_ms;
        next.updated_at_ms = now_ms;
        return SearchSubscriptionCheckResult {
            subscription: next,
            newly_updated: !was_update,
        };
    }

    let Some(chapter_count) = first_chapter_count else {
        let mut next = sub.clone();
        next.last_check_failed = true;
        next.update_time_ms = now_ms;
        next.updated_at_ms = now_ms;
        return SearchSubscriptionCheckResult {
            subscription: next,
            newly_updated: false,
        };
    };

    let has_new_chapters = chapter_count > sub.last_first_chapter_count;
    let mut next = sub.clone();
    next.detected_first_comic_id = first_id;
    next.detected_first_comic_title = first_title;
    next.detected_first_chapter_count = chapter_count;
    next.has_update = has_new_chapters;
    next.last_check_failed = false;
    next.update_time_ms = now_ms;
    next.updated_at_ms = now_ms;
    SearchSubscriptionCheckResult {
        subscription: next,
        newly_updated: has_new_chapters && !was_update,
    }
}

pub fn resolve_search_subscription_read(
    sub: &SearchSubscriptionRecord,
    now_ms: i64,
) -> Option<SearchSubscriptionRecord> {
    if sub.deleted {
        return None;
    }
    let has_detected = !sub.detected_first_comic_id.trim().is_empty();
    let aligned_id = if has_detected {
        sub.detected_first_comic_id.clone()
    } else {
        sub.last_first_comic_id.clone()
    };
    let aligned_title = if has_detected {
        sub.detected_first_comic_title.clone()
    } else {
        sub.last_first_comic_title.clone()
    };
    let aligned_count = if has_detected {
        sub.detected_first_chapter_count
            .max(sub.last_first_chapter_count)
    } else {
        sub.last_first_chapter_count
    };
    if !sub.has_update
        && !sub.last_check_failed
        && aligned_id == sub.last_first_comic_id
        && aligned_title == sub.last_first_comic_title
        && aligned_count == sub.last_first_chapter_count
    {
        return None;
    }
    let mut next = sub.clone();
    next.last_first_comic_id = aligned_id;
    next.last_first_comic_title = aligned_title;
    next.last_first_chapter_count = aligned_count;
    next.has_update = false;
    next.last_check_failed = false;
    next.updated_at_ms = now_ms;
    Some(next)
}

// ── Plugin Registry, Cloud Updates & Filter Schema ──────────────────────────

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PluginRegistryEntry {
    pub uuid: String,
    pub name: String,
    pub version: String,
    pub enabled: bool,
    pub sort_order: i32,
    pub declared_restricted: bool,
    #[serde(default)]
    pub repo: String,
    #[serde(default)]
    pub bytecode_hash: Option<String>,
    #[serde(default)]
    pub available_update_version: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CloudPluginCatalogItem {
    pub uuid: String,
    pub version: String,
    pub channel: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DynamicFilterField {
    pub key: String,
    pub label: String,
    pub field_type: String,
    #[serde(default)]
    pub value: Value,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum WebLoginStatus {
    #[default]
    Idle,
    AwaitingWebView {
        plugin_id: String,
        login_url: String,
    },
    Completed {
        plugin_id: String,
    },
    Failed {
        plugin_id: String,
        message: String,
    },
}

// ── Crux Domain State / Events / ViewModel ──────────────────────────────────

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum RossiPluginsEvent {
    HydrateRegistry {
        plugins: Vec<PluginRegistryEntry>,
    },
    ApplyCloudCatalog {
        items: Vec<CloudPluginCatalogItem>,
    },
    SetPluginEnabled {
        uuid: String,
        enabled: bool,
    },
    ReorderPlugins {
        uuids: Vec<String>,
    },
    InvalidateBytecodeCache {
        uuid: String,
    },
    SetSceneFilters {
        scene_key: String,
        fields: Vec<DynamicFilterField>,
    },
    HydrateSubscriptions {
        subscriptions: Vec<SearchSubscriptionRecord>,
    },
    ApplySubscriptionCheck {
        unique_key: String,
        first_comic: Option<SubscriptionFirstComic>,
        first_chapter_count: Option<i32>,
        now_ms: i64,
    },
    MarkSubscriptionRead {
        unique_key: String,
        now_ms: i64,
    },
    RequestWebLogin {
        plugin_id: String,
        login_url: String,
    },
    CompleteWebLogin {
        plugin_id: String,
        cookies_json: String,
    },
    FailWebLogin {
        plugin_id: String,
        message: String,
    },
}

#[derive(Debug, Clone, Default)]
pub struct RossiPluginsState {
    pub plugins: BTreeMap<String, PluginRegistryEntry>,
    pub scene_filters: BTreeMap<String, Vec<DynamicFilterField>>,
    pub subscriptions: BTreeMap<String, SearchSubscriptionRecord>,
    pub web_login: WebLoginStatus,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RossiPluginsView {
    pub plugins: Vec<PluginRegistryEntry>,
    pub updatable_count: usize,
    pub unread_subscription_count: usize,
    pub web_login: WebLoginStatus,
}

impl RossiPluginsState {
    pub fn validate(&self, event: &RossiPluginsEvent) -> Result<(), StateError> {
        match event {
            RossiPluginsEvent::SetPluginEnabled { uuid, .. }
            | RossiPluginsEvent::InvalidateBytecodeCache { uuid } => {
                if uuid.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "uuid".into(),
                    });
                }
                Ok(())
            }
            RossiPluginsEvent::RequestWebLogin {
                plugin_id,
                login_url,
            } => {
                if plugin_id.trim().is_empty() || login_url.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "web_login".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn apply(&mut self, event: RossiPluginsEvent) -> bool {
        match event {
            RossiPluginsEvent::HydrateRegistry { plugins } => {
                self.plugins.clear();
                for p in plugins {
                    self.plugins.insert(p.uuid.clone(), p);
                }
                true
            }
            RossiPluginsEvent::ApplyCloudCatalog { items } => {
                let mut changed = false;
                for item in items {
                    if let Some(entry) = self.plugins.get_mut(item.uuid.trim()) {
                        let next_update = if compare_version(&item.version, &entry.version)
                            == Ordering::Greater
                        {
                            Some(item.version)
                        } else {
                            None
                        };
                        if entry.available_update_version != next_update {
                            entry.available_update_version = next_update;
                            changed = true;
                        }
                    }
                }
                changed
            }
            RossiPluginsEvent::SetPluginEnabled { uuid, enabled } => {
                if let Some(entry) = self.plugins.get_mut(uuid.trim()) {
                    if entry.enabled == enabled {
                        return false;
                    }
                    entry.enabled = enabled;
                    return true;
                }
                false
            }
            RossiPluginsEvent::ReorderPlugins { uuids } => {
                for (idx, uuid) in uuids.iter().enumerate() {
                    if let Some(entry) = self.plugins.get_mut(uuid.trim()) {
                        entry.sort_order = idx as i32;
                    }
                }
                true
            }
            RossiPluginsEvent::InvalidateBytecodeCache { uuid } => {
                if let Some(entry) = self.plugins.get_mut(uuid.trim()) {
                    if entry.bytecode_hash.is_none() {
                        return false;
                    }
                    entry.bytecode_hash = None;
                    return true;
                }
                false
            }
            RossiPluginsEvent::SetSceneFilters { scene_key, fields } => {
                self.scene_filters
                    .insert(scene_key.trim().to_string(), fields);
                true
            }
            RossiPluginsEvent::HydrateSubscriptions { subscriptions } => {
                self.subscriptions.clear();
                for s in subscriptions {
                    self.subscriptions.insert(s.unique_key.clone(), s);
                }
                true
            }
            RossiPluginsEvent::ApplySubscriptionCheck {
                unique_key,
                first_comic,
                first_chapter_count,
                now_ms,
            } => {
                if let Some(sub) = self.subscriptions.get(unique_key.trim()) {
                    let res = resolve_search_subscription_check(
                        sub,
                        first_comic.as_ref(),
                        first_chapter_count,
                        now_ms,
                    );
                    self.subscriptions
                        .insert(res.subscription.unique_key.clone(), res.subscription);
                    return true;
                }
                false
            }
            RossiPluginsEvent::MarkSubscriptionRead { unique_key, now_ms } => {
                if let Some(sub) = self.subscriptions.get(unique_key.trim()) {
                    if let Some(updated) = resolve_search_subscription_read(sub, now_ms) {
                        self.subscriptions
                            .insert(updated.unique_key.clone(), updated);
                        return true;
                    }
                }
                false
            }
            RossiPluginsEvent::RequestWebLogin {
                plugin_id,
                login_url,
            } => {
                self.web_login = WebLoginStatus::AwaitingWebView {
                    plugin_id: plugin_id.trim().to_string(),
                    login_url: login_url.trim().to_string(),
                };
                true
            }
            RossiPluginsEvent::CompleteWebLogin { plugin_id, .. } => {
                self.web_login = WebLoginStatus::Completed {
                    plugin_id: plugin_id.trim().to_string(),
                };
                true
            }
            RossiPluginsEvent::FailWebLogin { plugin_id, message } => {
                self.web_login = WebLoginStatus::Failed {
                    plugin_id: plugin_id.trim().to_string(),
                    message,
                };
                true
            }
        }
    }

    pub fn view(&self) -> RossiPluginsView {
        let mut plugins: Vec<PluginRegistryEntry> = self.plugins.values().cloned().collect();
        plugins.sort_by_key(|p| (p.sort_order, p.name.clone()));
        let updatable_count = plugins
            .iter()
            .filter(|p| p.available_update_version.is_some())
            .count();
        let unread_subscription_count = self
            .subscriptions
            .values()
            .filter(|s| !s.deleted && s.has_update)
            .count();
        RossiPluginsView {
            plugins,
            updatable_count,
            unread_subscription_count,
            web_login: self.web_login.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn version_comparison_matches_dart_semantics() {
        assert_eq!(compare_version("v1.2.10", "1.2.2"), Ordering::Greater);
        assert_eq!(compare_version("1.0.0", "1.0.0-beta.1"), Ordering::Greater);
        assert_eq!(compare_version("V2.0", "2.0.0"), Ordering::Equal);
    }

    #[test]
    fn search_subscription_detection_preserves_unread_on_network_failure() {
        let sub = SearchSubscriptionRecord {
            unique_key: "bika:witch".into(),
            plugin_id: "bika".into(),
            keyword: "witch".into(),
            last_first_comic_id: "c1".into(),
            last_first_comic_title: "Book 1".into(),
            last_first_chapter_count: 5,
            detected_first_comic_id: "c1".into(),
            detected_first_comic_title: "Book 1".into(),
            detected_first_chapter_count: 5,
            has_update: false,
            last_check_failed: false,
            deleted: false,
            update_time_ms: 0,
            updated_at_ms: 0,
        };
        let res = resolve_search_subscription_check(
            &sub,
            Some(&SubscriptionFirstComic {
                id: "c2".into(),
                title: "Book 2".into(),
            }),
            None,
            1000,
        );
        assert!(res.newly_updated);
        assert!(res.subscription.has_update);

        // Network failure keeps has_update true
        let failed = resolve_search_subscription_check(&res.subscription, None, None, 2000);
        assert!(failed.subscription.has_update);
        assert!(failed.subscription.last_check_failed);

        // Mark read aligns last* to detected*
        let read = resolve_search_subscription_read(&failed.subscription, 3000).unwrap();
        assert!(!read.has_update);
        assert_eq!(read.last_first_comic_id, "c2");
    }
}
