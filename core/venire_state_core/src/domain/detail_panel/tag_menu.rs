//! Pure framework-agnostic tag filter and tag action menu state machine (`NSH-118`).
//!
//! Mirrors `vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart`
//! (`PtiloContextMenuGuard` + `PtiloTagMenuRegion`):
//! - Tag normalization & site-aware copy URL generation (Pixiv default).
//! - Deterministic tap-action resolution (`toggle_selection` > `open_menu` > `direct_tap` > `none`).
//! - Global non-reentrant popup guard with idempotent release tokens.
//! - Tag filtering (`all` / `favorite` / `blocked` / `selected` + case-insensitive query).
//! - Multi-select toggle/clear state and menu item planning.

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::BTreeSet;

/// Normalized tag key used for deduplication, selection, and matching.
pub fn normalize_tag_key(raw: &str) -> String {
    raw.trim().trim_start_matches('#').trim().to_lowercase()
}

/// Clean display tag text without leading `#` markers.
pub fn clean_tag_name(raw: &str) -> String {
    raw.trim().trim_start_matches('#').trim().to_owned()
}

fn percent_encode_utf8(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for byte in input.bytes() {
        let unreserved =
            byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.' | b'~');
        if unreserved {
            out.push(byte as char);
        } else {
            out.push('%');
            let hex = |n: u8| match n {
                0..=9 => (b'0' + n) as char,
                _ => (b'A' + (n - 10)) as char,
            };
            out.push(hex(byte >> 4));
            out.push(hex(byte & 0x0f));
        }
    }
    out
}

/// Default tag link builder (`ptilo_tag_action_menu.dart`).
/// Non-Pixiv sites return `None` so callers can supply site-specific URLs.
pub fn default_tag_copy_url(raw_tag: &str, site_id: Option<&str>) -> Option<String> {
    let clean = clean_tag_name(raw_tag);
    if clean.is_empty() {
        return None;
    }
    let site = site_id.unwrap_or("pixiv").trim().to_lowercase();
    if site == "pixiv" {
        return Some(format!(
            "https://www.pixiv.net/tags/{}",
            percent_encode_utf8(&clean)
        ));
    }
    None
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TapAction {
    ToggleSelection,
    OpenMenu,
    DirectTap,
    None,
}

/// Flutter `PtiloTagMenuRegion._handleTap` priority order.
pub fn resolve_tap_action(
    multi_select_mode: bool,
    has_toggle_selection: bool,
    open_menu_on_tap: bool,
    has_direct_tap: bool,
) -> TapAction {
    if multi_select_mode && has_toggle_selection {
        TapAction::ToggleSelection
    } else if open_menu_on_tap {
        TapAction::OpenMenu
    } else if has_direct_tap {
        TapAction::DirectTap
    } else {
        TapAction::None
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FilterMode {
    #[default]
    All,
    Favorite,
    Blocked,
    Selected,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FilterCandidate {
    pub name: String,
    #[serde(default)]
    pub translated_name: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FilterInput {
    pub items: Vec<FilterCandidate>,
    #[serde(default)]
    pub query: String,
    #[serde(default)]
    pub mode: FilterMode,
    #[serde(default)]
    pub favorites: Vec<String>,
    #[serde(default)]
    pub muted: Vec<String>,
    #[serde(default)]
    pub selected: Vec<String>,
}

pub fn filter_tags(input: &FilterInput, active_selected: &BTreeSet<String>) -> Value {
    let q = normalize_tag_key(&input.query);
    let fav: BTreeSet<String> = input
        .favorites
        .iter()
        .map(|s| normalize_tag_key(s))
        .filter(|s| !s.is_empty())
        .collect();
    let muted: BTreeSet<String> = input
        .muted
        .iter()
        .map(|s| normalize_tag_key(s))
        .filter(|s| !s.is_empty())
        .collect();
    let sel: BTreeSet<String> = if input.selected.is_empty() {
        active_selected.clone()
    } else {
        input
            .selected
            .iter()
            .map(|s| normalize_tag_key(s))
            .filter(|s| !s.is_empty())
            .collect()
    };

    let mut indices = Vec::new();
    let mut keys = Vec::new();
    for (idx, item) in input.items.iter().enumerate() {
        let key = normalize_tag_key(&item.name);
        if key.is_empty() {
            continue;
        }
        let matches_mode = match input.mode {
            FilterMode::All => true,
            FilterMode::Favorite => fav.contains(&key),
            FilterMode::Blocked => muted.contains(&key),
            FilterMode::Selected => sel.contains(&key),
        };
        if !matches_mode {
            continue;
        }
        if !q.is_empty() {
            let hit_name = key.contains(&q);
            let hit_zh = item
                .translated_name
                .as_deref()
                .map(|t| normalize_tag_key(t).contains(&q))
                .unwrap_or(false);
            if !hit_name && !hit_zh {
                continue;
            }
        }
        indices.push(idx);
        keys.push(key);
    }

    json!({
        "indices": indices,
        "keys": keys,
        "count": indices.len(),
        "total": input.items.len(),
        "mode": input.mode,
    })
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanItemsInput {
    pub tag: String,
    #[serde(default)]
    pub site_id: Option<String>,
    #[serde(default)]
    pub is_favorite: bool,
    #[serde(default)]
    pub is_muted: bool,
    #[serde(default)]
    pub is_selected: bool,
    #[serde(default = "default_true")]
    pub can_view_meaning: bool,
    #[serde(default = "default_true")]
    pub can_toggle_favorite: bool,
    #[serde(default = "default_true")]
    pub can_toggle_mute: bool,
    #[serde(default = "default_true")]
    pub can_search: bool,
    #[serde(default = "default_true")]
    pub can_select: bool,
    #[serde(default = "default_true")]
    pub can_copy: bool,
    #[serde(default)]
    pub can_copy_link: Option<bool>,
    #[serde(default)]
    pub copy_link_label: Option<String>,
}

fn default_true() -> bool {
    true
}

pub fn plan_items(input: &PlanItemsInput) -> Value {
    let clean = clean_tag_name(&input.tag);
    let copy_url = default_tag_copy_url(&clean, input.site_id.as_deref());
    let include_copy_link = input.can_copy_link.unwrap_or(copy_url.is_some());
    let mut items = Vec::new();

    if input.can_view_meaning {
        items.push(json!({
            "id": "ptilo_tag_menu_meaning",
            "icon": "translate_rounded",
            "label": "查看标签释义",
        }));
    }
    if input.can_toggle_favorite {
        items.push(json!({
            "id": "ptilo_tag_menu_favorite",
            "icon": if input.is_favorite { "star_rounded" } else { "star_outline_rounded" },
            "label": if input.is_favorite { "取消收藏标签" } else { "收藏标签" },
            "checked": input.is_favorite,
        }));
    }
    if input.can_toggle_mute {
        items.push(json!({
            "id": "ptilo_tag_menu_mute",
            "icon": if input.is_muted { "check_circle_outline_rounded" } else { "block_rounded" },
            "label": if input.is_muted { "取消屏蔽标签" } else { "屏蔽此标签" },
            "danger": !input.is_muted,
        }));
    }
    if input.can_search {
        items.push(json!({
            "id": "ptilo_tag_menu_search",
            "icon": "search_rounded",
            "label": "搜索此标签",
        }));
    }
    if input.can_select {
        items.push(json!({
            "id": "ptilo_tag_menu_select",
            "icon": if input.is_selected { "check_box_rounded" } else { "check_box_outline_blank_rounded" },
            "label": if input.is_selected { "取消选中" } else { "选中标签" },
            "checked": input.is_selected,
        }));
    }
    if input.can_copy {
        items.push(json!({
            "id": "ptilo_tag_menu_copy",
            "icon": "content_copy_rounded",
            "label": "复制标签",
            "dividerBefore": true,
        }));
    }
    if include_copy_link {
        items.push(json!({
            "id": "ptilo_tag_menu_copy_link",
            "icon": "link_rounded",
            "label": input.copy_link_label.as_deref().unwrap_or("复制标签链接"),
        }));
    }

    json!({
        "cleanTag": clean,
        "copyUrl": copy_url,
        "items": items,
    })
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Change {
    Open {
        tag: String,
        #[serde(default)]
        multi_select: Option<bool>,
        #[serde(default = "default_true")]
        has_toggle_selection: bool,
        #[serde(default = "default_true")]
        open_menu_on_tap: bool,
        #[serde(default)]
        has_direct_tap: bool,
    },
    Close {
        token: u64,
    },
    ResolveTap {
        tag: String,
        #[serde(default)]
        multi_select: Option<bool>,
        #[serde(default = "default_true")]
        has_toggle_selection: bool,
        #[serde(default = "default_true")]
        open_menu_on_tap: bool,
        #[serde(default)]
        has_direct_tap: bool,
    },
    PlanItems {
        input: PlanItemsInput,
    },
    Filter {
        input: FilterInput,
    },
    SetMultiSelect {
        enabled: bool,
    },
    ToggleSelect {
        tag: String,
    },
    ClearSelection,
}

/// Revision-backed tag popup & multi-select state machine inside `detail_panel::Model`.
#[derive(Debug, Default, Clone)]
pub struct TagMenuState {
    next_token: u64,
    active_token: Option<u64>,
    open_tag: Option<String>,
    multi_select: bool,
    selected_keys: BTreeSet<String>,
}

impl TagMenuState {
    pub fn is_open(&self) -> bool {
        self.active_token.is_some()
    }

    pub fn snapshot(&self) -> Value {
        json!({
            "isOpen": self.is_open(),
            "token": self.active_token,
            "openTag": self.open_tag,
            "multiSelect": self.multi_select,
            "selectedKeys": self.selected_keys.iter().cloned().collect::<Vec<_>>(),
        })
    }

    pub fn apply(&mut self, change: Change) -> Option<Value> {
        match change {
            Change::ResolveTap {
                tag,
                multi_select,
                has_toggle_selection,
                open_menu_on_tap,
                has_direct_tap,
            } => {
                let clean = clean_tag_name(&tag);
                if clean.is_empty() {
                    return Some(json!({ "action": TapAction::None, "cleanTag": "" }));
                }
                let action = resolve_tap_action(
                    multi_select.unwrap_or(self.multi_select),
                    has_toggle_selection,
                    open_menu_on_tap,
                    has_direct_tap,
                );
                Some(json!({
                    "action": action,
                    "cleanTag": clean,
                }))
            }
            Change::Open {
                tag,
                multi_select,
                has_toggle_selection,
                open_menu_on_tap,
                has_direct_tap,
            } => {
                let clean = clean_tag_name(&tag);
                if clean.is_empty() {
                    return Some(json!({
                        "opened": false,
                        "reason": "empty_tag",
                        "action": TapAction::None,
                        "state": self.snapshot(),
                    }));
                }
                let action = resolve_tap_action(
                    multi_select.unwrap_or(self.multi_select),
                    has_toggle_selection,
                    open_menu_on_tap,
                    has_direct_tap,
                );
                if action != TapAction::OpenMenu {
                    return Some(json!({
                        "opened": false,
                        "action": action,
                        "cleanTag": clean,
                        "state": self.snapshot(),
                    }));
                }
                if self.active_token.is_some() {
                    return Some(json!({
                        "opened": false,
                        "reason": "guard_busy",
                        "action": action,
                        "cleanTag": clean,
                        "state": self.snapshot(),
                    }));
                }
                self.next_token = self.next_token.checked_add(1)?;
                let token = self.next_token;
                self.active_token = Some(token);
                self.open_tag = Some(clean.clone());
                Some(json!({
                    "opened": true,
                    "token": token,
                    "action": action,
                    "cleanTag": clean,
                    "state": self.snapshot(),
                }))
            }
            Change::Close { token } => {
                if self.active_token == Some(token) {
                    self.active_token = None;
                    self.open_tag = None;
                    Some(json!({ "closed": true, "state": self.snapshot() }))
                } else {
                    Some(json!({ "closed": false, "reason": "stale_token", "state": self.snapshot() }))
                }
            }
            Change::PlanItems { input } => Some(plan_items(&input)),
            Change::Filter { input } => Some(filter_tags(&input, &self.selected_keys)),
            Change::SetMultiSelect { enabled } => {
                self.multi_select = enabled;
                if !enabled {
                    self.selected_keys.clear();
                }
                Some(json!({ "state": self.snapshot() }))
            }
            Change::ToggleSelect { tag } => {
                let key = normalize_tag_key(&tag);
                if key.is_empty() {
                    return None;
                }
                if !self.selected_keys.remove(&key) {
                    self.selected_keys.insert(key.clone());
                }
                Some(json!({ "toggledKey": key, "state": self.snapshot() }))
            }
            Change::ClearSelection => {
                self.selected_keys.clear();
                Some(json!({ "state": self.snapshot() }))
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clean_and_copy_url_match_flutter_and_utf8_encode() {
        assert_eq!(clean_tag_name("  ##原创角色  "), "原创角色");
        assert_eq!(clean_tag_name("   "), "");
        assert_eq!(
            default_tag_copy_url("#landscape", Some("pixiv")).as_deref(),
            Some("https://www.pixiv.net/tags/landscape")
        );
        assert!(
            default_tag_copy_url("#原创", Some("pixiv"))
                .unwrap()
                .starts_with("https://www.pixiv.net/tags/%E5%8E%9F%E5%88%9B")
        );
        assert_eq!(default_tag_copy_url("1girl", Some("danbooru")), None);
    }

    #[test]
    fn tap_action_priority_follows_flutter_region() {
        assert_eq!(resolve_tap_action(true, true, true, true), TapAction::ToggleSelection);
        assert_eq!(resolve_tap_action(false, true, true, true), TapAction::OpenMenu);
        assert_eq!(resolve_tap_action(false, false, false, true), TapAction::DirectTap);
        assert_eq!(resolve_tap_action(false, false, false, false), TapAction::None);
    }

    #[test]
    fn guard_blocks_reentrant_open_and_ignores_stale_close_token() {
        let mut s = TagMenuState::default();
        let first = s
            .apply(Change::Open {
                tag: "#sky".into(),
                multi_select: None,
                has_toggle_selection: true,
                open_menu_on_tap: true,
                has_direct_tap: false,
            })
            .unwrap();
        assert_eq!(first["opened"], true);
        let t1 = first["token"].as_u64().unwrap();
        assert!(s.is_open());

        let blocked = s
            .apply(Change::Open {
                tag: "#cloud".into(),
                multi_select: None,
                has_toggle_selection: true,
                open_menu_on_tap: true,
                has_direct_tap: false,
            })
            .unwrap();
        assert_eq!(blocked["opened"], false);
        assert_eq!(blocked["reason"], "guard_busy");

        // Closing with first token unlocks.
        assert_eq!(s.apply(Change::Close { token: t1 }).unwrap()["closed"], true);
        assert!(!s.is_open());

        // Second owner acquires t2; stale double-close of t1 must NOT unlock t2.
        let second = s
            .apply(Change::Open {
                tag: "#ocean".into(),
                multi_select: None,
                has_toggle_selection: true,
                open_menu_on_tap: true,
                has_direct_tap: false,
            })
            .unwrap();
        let t2 = second["token"].as_u64().unwrap();
        assert_eq!(s.apply(Change::Close { token: t1 }).unwrap()["closed"], false);
        assert!(s.is_open());
        assert_eq!(s.apply(Change::Close { token: t2 }).unwrap()["closed"], true);
        assert!(!s.is_open());
    }

    #[test]
    fn multi_select_and_filter_work_deterministically() {
        let mut s = TagMenuState::default();
        s.apply(Change::SetMultiSelect { enabled: true });
        s.apply(Change::ToggleSelect { tag: "#Fav_Tag".into() });
        assert_eq!(s.snapshot()["selectedKeys"], json!(["fav_tag"]));

        let res = s
            .apply(Change::Filter {
                input: FilterInput {
                    items: vec![
                        FilterCandidate {
                            name: "fav_tag".into(),
                            translated_name: Some("收藏标签".into()),
                        },
                        FilterCandidate {
                            name: "muted_tag".into(),
                            translated_name: Some("屏蔽标签".into()),
                        },
                        FilterCandidate {
                            name: "watercolor".into(),
                            translated_name: Some("水彩".into()),
                        },
                    ],
                    query: "水彩".into(),
                    mode: FilterMode::All,
                    favorites: vec!["fav_tag".into()],
                    muted: vec!["muted_tag".into()],
                    selected: vec![],
                },
            })
            .unwrap();
        assert_eq!(res["indices"], json!([2]));

        let sel_only = s
            .apply(Change::Filter {
                input: FilterInput {
                    items: vec![
                        FilterCandidate {
                            name: "fav_tag".into(),
                            translated_name: None,
                        },
                        FilterCandidate {
                            name: "other".into(),
                            translated_name: None,
                        },
                    ],
                    query: String::new(),
                    mode: FilterMode::Selected,
                    favorites: vec![],
                    muted: vec![],
                    selected: vec![],
                },
            })
            .unwrap();
        assert_eq!(sel_only["keys"], json!(["fav_tag"]));

        s.apply(Change::SetMultiSelect { enabled: false });
        assert_eq!(s.snapshot()["selectedKeys"], json!([]));
    }

    #[test]
    fn plan_items_marks_favorite_danger_and_copy_divider() {
        let out = plan_items(&PlanItemsInput {
            tag: "#sky".into(),
            site_id: Some("pixiv".into()),
            is_favorite: true,
            is_muted: false,
            is_selected: true,
            can_view_meaning: true,
            can_toggle_favorite: true,
            can_toggle_mute: true,
            can_search: true,
            can_select: true,
            can_copy: true,
            can_copy_link: None,
            copy_link_label: None,
        });
        assert_eq!(out["copyUrl"], "https://www.pixiv.net/tags/sky");
        let items = out["items"].as_array().unwrap();
        assert_eq!(items.len(), 7);
        assert_eq!(items[1]["checked"], true);
        assert_eq!(items[2]["danger"], true);
        assert_eq!(items[5]["dividerBefore"], true);
        assert_eq!(items[6]["id"], "ptilo_tag_menu_copy_link");
    }
}
