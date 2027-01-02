//! Framework-agnostic Rust source of truth for Ptilo / Venire top bar customization (NSH-34 / NSH-39).
//!
//! Mirrors `ptilo_top_bar_config.dart` and `nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts`
//! with a monotonic-revision Crux-style state machine (`TopBarConfigEvent` -> `TopBarConfigState`
//! -> `TopBarConfigEffect` -> `TopBarConfigView`).
//!
//! Zero dependencies on Flutter, NSH, FRB, UniFFI, or any GUI runtime.

use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};

/// Schema version for `~/.freya/` persisted `navigation.topBarCustomization`.
pub const TOP_BAR_CONFIG_SCHEMA_VERSION: u32 = 1;

/// Canonical `~/.freya/` setting keys.
pub const K_TOP_BAR_CUSTOMIZATION_KEY: &str = "navigation.topBarCustomization";
pub const K_TOP_BAR_EDITOR_MODE_KEY: &str = "navigation.topBarEditorMode";
pub const K_MOBILE_BUBBLE_PLACEMENT_KEY: &str = "navigation.mobileBubblePlacement";

/// All 21 canonical top-bar page scopes (19 Ptilo + 2 Rossi).
pub const PTILO_TOP_BAR_PAGE_IDS: [&str; 21] = [
    "recommend",
    "discover",
    "following",
    "search",
    "archiveHome",
    "archiveFollowing",
    "booruHome",
    "quickReview",
    "ranking",
    "library",
    "keep",
    "watchLater",
    "stats",
    "downloads",
    "me",
    "settings",
    "artist",
    "telegram",
    "x",
    "rossi:discover",
    "rossi:bookshelf",
];

/// Canonical top-bar action IDs.
pub mod action_ids {
    pub const BUBBLE: &str = "bubble";
    pub const UI_MODE: &str = "uiMode";
    pub const SEARCH: &str = "search";
    pub const SYNC: &str = "sync";
    pub const SETTINGS: &str = "settings";
    pub const QUICK_REVIEW: &str = "quickReview";
    pub const REFRESH: &str = "refresh";
    pub const CUSTOMIZE: &str = "customize";
    pub const RESUME_PROGRESS: &str = "resumeProgress";
    pub const JUMP_PAGE: &str = "jumpPage";
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TopBarTabMode {
    Expanded,
    Compact,
    SelectedOnly,
}

impl TopBarTabMode {
    pub fn parse(raw: Option<&str>, fallback: Self) -> Self {
        match raw.map(str::trim) {
            Some("expanded") => Self::Expanded,
            Some("compact") => Self::Compact,
            Some("selectedOnly") => Self::SelectedOnly,
            _ => fallback,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum HeaderItemPlacement {
    Visible,
    Overflow,
    Hidden,
}

impl HeaderItemPlacement {
    pub fn parse(raw: Option<&str>, fallback: Self) -> Self {
        match raw.map(str::trim) {
            Some("visible") => Self::Visible,
            Some("overflow") => Self::Overflow,
            Some("hidden") => Self::Hidden,
            _ => fallback,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum MobileBubblePlacement {
    InTopBar,
    InBottomDock,
    FloatingAboveDock,
}

impl MobileBubblePlacement {
    /// Parses both camelCase and legacy UPPER_SNAKE_CASE values from `~/.freya/`.
    pub fn parse(raw: Option<&str>) -> Self {
        match raw.map(str::trim) {
            Some("inTopBar" | "IN_TOP_BAR") => Self::InTopBar,
            Some("inBottomDock" | "IN_BOTTOM_DOCK") => Self::InBottomDock,
            Some("floatingAboveDock" | "FLOATING_ABOVE_DOCK") => Self::FloatingAboveDock,
            _ => Self::FloatingAboveDock,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum RossiPageStyle {
    Circle,
    Cover,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum RossiPageEdge {
    Auto,
    Top,
    Bottom,
    Left,
    Right,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeaderItemRule {
    pub id: String,
    pub placement: HeaderItemPlacement,
    #[serde(default)]
    pub shaped: bool,
}

impl HeaderItemRule {
    pub fn new(id: impl Into<String>, placement: HeaderItemPlacement, shaped: bool) -> Self {
        Self {
            id: id.into(),
            placement,
            shaped,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AvailableActionDescriptor {
    pub id: String,
    pub default_placement: HeaderItemPlacement,
    #[serde(default)]
    pub is_slot_placeholder: bool,
}

impl AvailableActionDescriptor {
    pub fn new(id: impl Into<String>, default_placement: HeaderItemPlacement, is_slot_placeholder: bool) -> Self {
        Self {
            id: id.into(),
            default_placement,
            is_slot_placeholder,
        }
    }
}

/// Matches Flutter `PtiloTopBarZoneConfig.defaultTopBarActions` 1:1.
pub fn default_top_bar_actions() -> Vec<HeaderItemRule> {
    vec![
        HeaderItemRule::new(action_ids::BUBBLE, HeaderItemPlacement::Visible, false),
        HeaderItemRule::new(action_ids::UI_MODE, HeaderItemPlacement::Visible, false),
        HeaderItemRule::new(action_ids::SYNC, HeaderItemPlacement::Visible, false),
        HeaderItemRule::new(action_ids::SETTINGS, HeaderItemPlacement::Visible, false),
        HeaderItemRule::new(action_ids::SEARCH, HeaderItemPlacement::Hidden, false),
        HeaderItemRule::new(action_ids::QUICK_REVIEW, HeaderItemPlacement::Hidden, false),
        HeaderItemRule::new(action_ids::REFRESH, HeaderItemPlacement::Hidden, false),
    ]
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TopBarZoneConfig {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rossi_page_edge: Option<RossiPageEdge>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rossi_page_style: Option<RossiPageStyle>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rossi_tab_close_button: Option<bool>,
    pub show_search_box: bool,
    pub merge_header_rows: bool,
    pub tab_display_mode: TopBarTabMode,
    pub top_bar_actions: Vec<HeaderItemRule>,
    pub page_actions: Vec<HeaderItemRule>,
}

impl Default for TopBarZoneConfig {
    fn default() -> Self {
        Self {
            rossi_page_edge: None,
            rossi_page_style: None,
            rossi_tab_close_button: None,
            show_search_box: false,
            merge_header_rows: true,
            tab_display_mode: TopBarTabMode::Compact,
            top_bar_actions: default_top_bar_actions(),
            page_actions: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TopBarCustomization {
    pub version: u32,
    #[serde(rename = "default")]
    pub default_config: TopBarZoneConfig,
    #[serde(rename = "pages", default)]
    pub page_overrides: BTreeMap<String, TopBarZoneConfig>,
}

impl Default for TopBarCustomization {
    fn default() -> Self {
        Self {
            version: TOP_BAR_CONFIG_SCHEMA_VERSION,
            default_config: TopBarZoneConfig::default(),
            page_overrides: BTreeMap::new(),
        }
    }
}

impl TopBarCustomization {
    pub fn has_page_override(&self, page_id: &str) -> bool {
        self.page_overrides.contains_key(page_id)
    }

    pub fn resolve_zone_for_page(&self, page_id: &str) -> &TopBarZoneConfig {
        self.page_overrides.get(page_id).unwrap_or(&self.default_config)
    }

    pub fn with_default(&self, next: TopBarZoneConfig) -> Self {
        Self {
            version: TOP_BAR_CONFIG_SCHEMA_VERSION,
            default_config: next,
            page_overrides: self.page_overrides.clone(),
        }
    }

    pub fn with_page_override(&self, page_id: impl Into<String>, next: TopBarZoneConfig) -> Self {
        let mut overrides = self.page_overrides.clone();
        overrides.insert(page_id.into(), next);
        Self {
            version: TOP_BAR_CONFIG_SCHEMA_VERSION,
            default_config: self.default_config.clone(),
            page_overrides: overrides,
        }
    }

    pub fn clear_page_override(&self, page_id: &str) -> Self {
        if !self.page_overrides.contains_key(page_id) {
            return self.clone();
        }
        let mut overrides = self.page_overrides.clone();
        overrides.remove(page_id);
        Self {
            version: TOP_BAR_CONFIG_SCHEMA_VERSION,
            default_config: self.default_config.clone(),
            page_overrides: overrides,
        }
    }

    /// Serializes to compact JSON matching `~/.freya/` schema v1.
    pub fn to_json(&self) -> Result<String, serde_json::Error> {
        serde_json::to_string(self)
    }

    /// Recovers cleanly from malformed/partial persisted JSON.
    pub fn from_json_lenient(raw: &str) -> Self {
        let Ok(value) = serde_json::from_str::<serde_json::Value>(raw) else {
            return Self::default();
        };
        sanitize_customization(&value)
    }
}

/// Partitioned rule buckets ready for UI rendering.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PartitionedTopBarRules {
    pub visible: Vec<HeaderItemRule>,
    pub overflow: Vec<HeaderItemRule>,
    pub hidden: Vec<HeaderItemRule>,
}

/// Reorders a rule list safely without mutating the input slice.
pub fn move_rule(rules: &[HeaderItemRule], from_index: usize, to_index: usize) -> Vec<HeaderItemRule> {
    let mut out = rules.to_vec();
    if from_index >= out.len() || to_index >= out.len() || from_index == to_index {
        return out;
    }
    let moved = out.remove(from_index);
    out.insert(to_index, moved);
    out
}

/// Updates a rule's placement while enforcing the `is_slot_placeholder` invariant:
/// slot placeholders allow `Visible` / `Hidden` and clamp `Overflow` back to `Visible`.
pub fn set_rule_placement(
    rules: &[HeaderItemRule],
    id: &str,
    placement: HeaderItemPlacement,
    available: &[AvailableActionDescriptor],
) -> Vec<HeaderItemRule> {
    let is_slot = available
        .iter()
        .any(|a| a.id == id && a.is_slot_placeholder);
    let safe = if is_slot && placement == HeaderItemPlacement::Overflow {
        HeaderItemPlacement::Visible
    } else {
        placement
    };
    rules
        .iter()
        .map(|r| {
            if r.id == id {
                HeaderItemRule {
                    id: r.id.clone(),
                    placement: safe,
                    shaped: r.shaped,
                }
            } else {
                r.clone()
            }
        })
        .collect()
}

/// Toggles the `shaped` flag on a single action rule.
pub fn set_rule_shaped(rules: &[HeaderItemRule], id: &str, shaped: bool) -> Vec<HeaderItemRule> {
    rules
        .iter()
        .map(|r| {
            if r.id == id {
                HeaderItemRule {
                    id: r.id.clone(),
                    placement: r.placement,
                    shaped,
                }
            } else {
                r.clone()
            }
        })
        .collect()
}

/// Sets `shaped` across all action rules in one step.
pub fn set_all_shaped(rules: &[HeaderItemRule], shaped: bool) -> Vec<HeaderItemRule> {
    rules
        .iter()
        .map(|r| HeaderItemRule {
            id: r.id.clone(),
            placement: r.placement,
            shaped,
        })
        .collect()
}

/// Aligns configured rules with currently available page actions:
/// preserves user ordering, deduplicates (first wins), drops stale IDs,
/// and appends newly available actions with their default placement.
pub fn normalize_rules(
    configured: &[HeaderItemRule],
    available: &[AvailableActionDescriptor],
) -> Vec<HeaderItemRule> {
    let avail_ids: HashSet<&str> = available.iter().map(|a| a.id.as_str()).collect();
    let mut seen: HashSet<&str> = HashSet::new();
    let mut out = Vec::with_capacity(available.len());

    for rule in configured {
        let id = rule.id.as_str();
        if avail_ids.contains(id) && seen.insert(id) {
            out.push(rule.clone());
        }
    }
    for desc in available {
        if seen.insert(desc.id.as_str()) {
            out.push(HeaderItemRule::new(desc.id.clone(), desc.default_placement, false));
        }
    }
    out
}

/// Partitions rules into visible / overflow / hidden buckets while guaranteeing
/// slot placeholders never enter `overflow`.
pub fn partition_rules(
    rules: &[HeaderItemRule],
    available: &[AvailableActionDescriptor],
) -> PartitionedTopBarRules {
    let slot_ids: HashSet<&str> = available
        .iter()
        .filter(|a| a.is_slot_placeholder)
        .map(|a| a.id.as_str())
        .collect();
    let mut visible = Vec::new();
    let mut overflow = Vec::new();
    let mut hidden = Vec::new();

    for rule in rules {
        match rule.placement {
            HeaderItemPlacement::Hidden => hidden.push(rule.clone()),
            HeaderItemPlacement::Overflow if !slot_ids.contains(rule.id.as_str()) => {
                overflow.push(rule.clone())
            }
            _ => visible.push(HeaderItemRule::new(rule.id.clone(), HeaderItemPlacement::Visible, rule.shaped)),
        }
    }
    PartitionedTopBarRules {
        visible,
        overflow,
        hidden,
    }
}

fn sanitize_rule_list(raw: Option<&serde_json::Value>, fallback: &[HeaderItemRule]) -> Vec<HeaderItemRule> {
    let Some(arr) = raw.and_then(|v| v.as_array()) else {
        return fallback.to_vec();
    };
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for entry in arr {
        let Some(obj) = entry.as_object() else { continue };
        let Some(id) = obj.get("id").and_then(|v| v.as_str()) else { continue };
        let trimmed = id.trim();
        if trimmed.is_empty() || !seen.insert(trimmed.to_string()) {
            continue;
        }
        let placement = HeaderItemPlacement::parse(
            obj.get("placement").and_then(|v| v.as_str()),
            HeaderItemPlacement::Visible,
        );
        let shaped = obj.get("shaped").and_then(|v| v.as_bool()).unwrap_or(false);
        out.push(HeaderItemRule::new(trimmed, placement, shaped));
    }
    out
}

pub fn sanitize_zone_config(raw: &serde_json::Value, fallback: &TopBarZoneConfig) -> TopBarZoneConfig {
    let Some(obj) = raw.as_object() else {
        return fallback.clone();
    };
    let rossi_page_edge = obj
        .get("rossiPageEdge")
        .and_then(|v| serde_json::from_value::<RossiPageEdge>(v.clone()).ok());
    let rossi_page_style = obj
        .get("rossiPageStyle")
        .and_then(|v| serde_json::from_value::<RossiPageStyle>(v.clone()).ok());
    let rossi_tab_close_button = obj.get("rossiTabCloseButton").and_then(|v| v.as_bool());
    let show_search_box = obj
        .get("showSearchBox")
        .and_then(|v| v.as_bool())
        .unwrap_or(fallback.show_search_box);
    let merge_header_rows = obj
        .get("mergeHeaderRows")
        .and_then(|v| v.as_bool())
        .unwrap_or(fallback.merge_header_rows);
    let tab_display_mode = TopBarTabMode::parse(
        obj.get("tabDisplayMode").and_then(|v| v.as_str()),
        fallback.tab_display_mode,
    );
    let top_bar_actions = sanitize_rule_list(obj.get("topBarActions"), &fallback.top_bar_actions);
    let page_actions = sanitize_rule_list(obj.get("pageActions"), &fallback.page_actions);

    TopBarZoneConfig {
        rossi_page_edge,
        rossi_page_style,
        rossi_tab_close_button,
        show_search_box,
        merge_header_rows,
        tab_display_mode,
        top_bar_actions,
        page_actions,
    }
}

pub fn sanitize_customization(raw: &serde_json::Value) -> TopBarCustomization {
    let Some(obj) = raw.as_object() else {
        return TopBarCustomization::default();
    };
    let base_default = TopBarZoneConfig::default();
    let default_config = obj
        .get("default")
        .map(|v| sanitize_zone_config(v, &base_default))
        .unwrap_or(base_default);

    let mut page_overrides = BTreeMap::new();
    if let Some(pages) = obj.get("pages").and_then(|v| v.as_object()) {
        for (page_id, zone_val) in pages {
            if page_id.trim().is_empty() || !zone_val.is_object() {
                continue;
            }
            page_overrides.insert(
                page_id.clone(),
                sanitize_zone_config(zone_val, &default_config),
            );
        }
    }
    TopBarCustomization {
        version: TOP_BAR_CONFIG_SCHEMA_VERSION,
        default_config,
        page_overrides,
    }
}

/// Side-effect emitted by the pure Rust Crux state machine for persistence to `~/.freya/`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum TopBarConfigEffect {
    PersistSettings {
        key: String,
        value_json: String,
    },
}

/// Events accepted by `TopBarConfigState`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum TopBarConfigEvent {
    Hydrate {
        customization_json: String,
        bubble_placement: Option<String>,
    },
    SetActiveScope {
        page_id: Option<String>,
    },
    UpdateDraftZone {
        zone: TopBarZoneConfig,
    },
    ToggleShowSearchBox,
    ToggleMergeHeaderRows,
    SetTabDisplayMode {
        mode: TopBarTabMode,
    },
    MoveTopBarAction {
        from_index: usize,
        to_index: usize,
    },
    SetTopBarActionPlacement {
        id: String,
        placement: HeaderItemPlacement,
        available: Vec<AvailableActionDescriptor>,
    },
    SetTopBarActionShaped {
        id: String,
        shaped: bool,
    },
    SetAllTopBarActionsShaped {
        shaped: bool,
        available: Vec<AvailableActionDescriptor>,
    },
    SetDraftBubblePlacement {
        placement: MobileBubblePlacement,
    },
    ClearDraftPageOverride {
        page_id: String,
    },
    DiscardDraft,
    ResetAllToDefault,
    CommitDraft,
}

/// Immutable view snapshot exposed to NSH TSX (which only renders).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TopBarConfigView {
    pub revision: u64,
    pub active_scope_page_id: Option<String>,
    pub has_unsaved_changes: bool,
    pub persisted_bubble_placement: MobileBubblePlacement,
    pub draft_bubble_placement: MobileBubblePlacement,
    pub effective_zone: TopBarZoneConfig,
    pub override_page_ids: Vec<String>,
}

/// Crux-style monotonic-revision state machine for live preview, draft editing,
/// reset, discard, and `~/.freya/` persistence.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TopBarConfigState {
    pub revision: u64,
    pub persisted: TopBarCustomization,
    pub draft: TopBarCustomization,
    pub persisted_bubble: MobileBubblePlacement,
    pub draft_bubble: MobileBubblePlacement,
    pub active_scope_page_id: Option<String>,
}

impl Default for TopBarConfigState {
    fn default() -> Self {
        let base = TopBarCustomization::default();
        Self {
            revision: 0,
            persisted: base.clone(),
            draft: base,
            persisted_bubble: MobileBubblePlacement::FloatingAboveDock,
            draft_bubble: MobileBubblePlacement::FloatingAboveDock,
            active_scope_page_id: None,
        }
    }
}

impl TopBarConfigState {
    pub fn apply(&mut self, event: TopBarConfigEvent) -> Vec<TopBarConfigEffect> {
        let mut effects = Vec::new();
        match event {
            TopBarConfigEvent::Hydrate {
                customization_json,
                bubble_placement,
            } => {
                let hydrated = TopBarCustomization::from_json_lenient(&customization_json);
                let bubble = MobileBubblePlacement::parse(bubble_placement.as_deref());
                self.persisted = hydrated.clone();
                self.draft = hydrated;
                self.persisted_bubble = bubble;
                self.draft_bubble = bubble;
            }
            TopBarConfigEvent::SetActiveScope { page_id } => {
                self.active_scope_page_id = page_id.filter(|s| !s.trim().is_empty());
            }
            TopBarConfigEvent::UpdateDraftZone { zone } => {
                self.draft = match &self.active_scope_page_id {
                    Some(pid) => self.draft.with_page_override(pid.clone(), zone),
                    None => self.draft.with_default(zone),
                };
            }
            TopBarConfigEvent::ToggleShowSearchBox => {
                self.mutate_active_zone(|z| z.show_search_box = !z.show_search_box);
            }
            TopBarConfigEvent::ToggleMergeHeaderRows => {
                self.mutate_active_zone(|z| z.merge_header_rows = !z.merge_header_rows);
            }
            TopBarConfigEvent::SetTabDisplayMode { mode } => {
                self.mutate_active_zone(|z| z.tab_display_mode = mode);
            }
            TopBarConfigEvent::MoveTopBarAction {
                from_index,
                to_index,
            } => {
                self.mutate_active_zone(|z| {
                    z.top_bar_actions = move_rule(&z.top_bar_actions, from_index, to_index);
                });
            }
            TopBarConfigEvent::SetTopBarActionPlacement {
                id,
                placement,
                available,
            } => {
                self.mutate_active_zone(|z| {
                    z.top_bar_actions =
                        set_rule_placement(&z.top_bar_actions, &id, placement, &available);
                });
            }
            TopBarConfigEvent::SetTopBarActionShaped { id, shaped } => {
                self.mutate_active_zone(|z| {
                    z.top_bar_actions = set_rule_shaped(&z.top_bar_actions, &id, shaped);
                });
            }
            TopBarConfigEvent::SetAllTopBarActionsShaped { shaped, available } => {
                let slot_ids: HashSet<&str> = available
                    .iter()
                    .filter(|a| a.is_slot_placeholder)
                    .map(|a| a.id.as_str())
                    .collect();
                self.mutate_active_zone(|z| {
                    z.top_bar_actions = z
                        .top_bar_actions
                        .iter()
                        .map(|r| {
                            if slot_ids.contains(r.id.as_str()) {
                                r.clone()
                            } else {
                                HeaderItemRule::new(r.id.clone(), r.placement, shaped)
                            }
                        })
                        .collect();
                });
            }
            TopBarConfigEvent::SetDraftBubblePlacement { placement } => {
                self.draft_bubble = placement;
            }
            TopBarConfigEvent::ClearDraftPageOverride { page_id } => {
                self.draft = self.draft.clear_page_override(&page_id);
            }
            TopBarConfigEvent::DiscardDraft => {
                self.draft = self.persisted.clone();
                self.draft_bubble = self.persisted_bubble;
            }
            TopBarConfigEvent::ResetAllToDefault => {
                self.draft = TopBarCustomization::default();
                self.draft_bubble = MobileBubblePlacement::FloatingAboveDock;
            }
            TopBarConfigEvent::CommitDraft => {
                self.persisted = self.draft.clone();
                self.persisted_bubble = self.draft_bubble;
                if let Ok(json) = self.persisted.to_json() {
                    effects.push(TopBarConfigEffect::PersistSettings {
                        key: K_TOP_BAR_CUSTOMIZATION_KEY.to_string(),
                        value_json: json,
                    });
                }
                if let Ok(bubble_json) = serde_json::to_string(&self.persisted_bubble) {
                    effects.push(TopBarConfigEffect::PersistSettings {
                        key: K_MOBILE_BUBBLE_PLACEMENT_KEY.to_string(),
                        value_json: bubble_json,
                    });
                }
            }
        }
        self.revision = self.revision.saturating_add(1);
        effects
    }

    fn mutate_active_zone<F: FnOnce(&mut TopBarZoneConfig)>(&mut self, f: F) {
        let mut zone = match &self.active_scope_page_id {
            Some(pid) => self.draft.resolve_zone_for_page(pid).clone(),
            None => self.draft.default_config.clone(),
        };
        f(&mut zone);
        self.draft = match &self.active_scope_page_id {
            Some(pid) => self.draft.with_page_override(pid.clone(), zone),
            None => self.draft.with_default(zone),
        };
    }

    pub fn view(&self) -> TopBarConfigView {
        let effective_zone = match &self.active_scope_page_id {
            Some(pid) => self.draft.resolve_zone_for_page(pid).clone(),
            None => self.draft.default_config.clone(),
        };
        TopBarConfigView {
            revision: self.revision,
            active_scope_page_id: self.active_scope_page_id.clone(),
            has_unsaved_changes: self.draft != self.persisted
                || self.draft_bubble != self.persisted_bubble,
            persisted_bubble_placement: self.persisted_bubble,
            draft_bubble_placement: self.draft_bubble,
            effective_zone,
            override_page_ids: self.draft.page_overrides.keys().cloned().collect(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_available() -> Vec<AvailableActionDescriptor> {
        vec![
            AvailableActionDescriptor::new(action_ids::BUBBLE, HeaderItemPlacement::Visible, true),
            AvailableActionDescriptor::new(action_ids::UI_MODE, HeaderItemPlacement::Visible, false),
            AvailableActionDescriptor::new(action_ids::SYNC, HeaderItemPlacement::Visible, false),
            AvailableActionDescriptor::new(action_ids::SETTINGS, HeaderItemPlacement::Visible, false),
            AvailableActionDescriptor::new(action_ids::SEARCH, HeaderItemPlacement::Hidden, false),
            AvailableActionDescriptor::new(action_ids::REFRESH, HeaderItemPlacement::Hidden, false),
        ]
    }

    #[test]
    fn canonical_page_ids_cover_all_21_scopes() {
        assert_eq!(PTILO_TOP_BAR_PAGE_IDS.len(), 21);
        let unique: HashSet<&str> = PTILO_TOP_BAR_PAGE_IDS.iter().copied().collect();
        assert_eq!(unique.len(), 21);
        assert!(unique.contains("rossi:discover"));
        assert!(unique.contains("rossi:bookshelf"));
    }

    #[test]
    fn slot_placeholder_never_enters_overflow() {
        let avail = sample_available();
        let initial = vec![
            HeaderItemRule::new(action_ids::BUBBLE, HeaderItemPlacement::Overflow, true),
            HeaderItemRule::new(action_ids::SYNC, HeaderItemPlacement::Overflow, false),
            HeaderItemRule::new(action_ids::SETTINGS, HeaderItemPlacement::Hidden, false),
        ];
        let clamped = set_rule_placement(&initial, action_ids::BUBBLE, HeaderItemPlacement::Overflow, &avail);
        assert_eq!(clamped[0].placement, HeaderItemPlacement::Visible);

        let parts = partition_rules(&initial, &avail);
        assert_eq!(parts.visible.len(), 1);
        assert_eq!(parts.visible[0].id, action_ids::BUBBLE);
        assert_eq!(parts.overflow.len(), 1);
        assert_eq!(parts.overflow[0].id, action_ids::SYNC);
        assert_eq!(parts.hidden.len(), 1);
    }

    #[test]
    fn normalize_and_move_preserve_ordering_and_invariants() {
        let avail = sample_available();
        let configured = vec![
            HeaderItemRule::new("stale_removed", HeaderItemPlacement::Visible, true),
            HeaderItemRule::new(action_ids::SYNC, HeaderItemPlacement::Overflow, true),
            HeaderItemRule::new(action_ids::SYNC, HeaderItemPlacement::Hidden, false),
            HeaderItemRule::new(action_ids::BUBBLE, HeaderItemPlacement::Hidden, false),
        ];
        let norm = normalize_rules(&configured, &avail);
        let ids: Vec<&str> = norm.iter().map(|r| r.id.as_str()).collect();
        assert_eq!(ids, vec!["sync", "bubble", "uiMode", "settings", "search", "refresh"]);
        assert_eq!(norm[0].placement, HeaderItemPlacement::Overflow);
        assert!(norm[0].shaped);

        let moved = move_rule(&norm, 0, 2);
        assert_eq!(moved[2].id, "sync");
        assert_eq!(norm[0].id, "sync");
        assert_eq!(move_rule(&norm, 0, 99), norm);
    }

    #[test]
    fn corrupted_json_recovers_safely() {
        assert_eq!(TopBarCustomization::from_json_lenient("{broken"), TopBarCustomization::default());
        assert_eq!(MobileBubblePlacement::parse(Some("IN_TOP_BAR")), MobileBubblePlacement::InTopBar);
        assert_eq!(MobileBubblePlacement::parse(Some("bogus")), MobileBubblePlacement::FloatingAboveDock);

        let partial = TopBarCustomization::from_json_lenient(
            r#"{"default":{"showSearchBox":true,"mergeHeaderRows":false,"tabDisplayMode":"expanded","topBarActions":[{"id":"","placement":"visible"},{"id":"sync","placement":"invalid","shaped":true},{"id":"sync","placement":"hidden"}]},"pages":{"discover":{"showSearchBox":false,"tabDisplayMode":"bogus"}}}"#,
        );
        assert!(partial.default_config.show_search_box);
        assert!(!partial.default_config.merge_header_rows);
        assert_eq!(partial.default_config.tab_display_mode, TopBarTabMode::Expanded);
        assert_eq!(partial.default_config.top_bar_actions.len(), 1);
        assert_eq!(partial.default_config.top_bar_actions[0].placement, HeaderItemPlacement::Visible);
        assert!(partial.default_config.top_bar_actions[0].shaped);
        assert_eq!(partial.resolve_zone_for_page("discover").tab_display_mode, TopBarTabMode::Expanded);
    }

    #[test]
    fn state_machine_draft_preview_commit_discard_and_monotonic_revision() {
        let mut st = TopBarConfigState::default();
        assert_eq!(st.revision, 0);
        assert!(!st.view().has_unsaved_changes);

        // Edit page override for "ranking"
        st.apply(TopBarConfigEvent::SetActiveScope { page_id: Some("ranking".into()) });
        let mut custom_zone = TopBarZoneConfig::default();
        custom_zone.show_search_box = true;
        custom_zone.tab_display_mode = TopBarTabMode::SelectedOnly;
        custom_zone.top_bar_actions = set_all_shaped(&custom_zone.top_bar_actions, true);
        let eff = st.apply(TopBarConfigEvent::UpdateDraftZone { zone: custom_zone.clone() });
        assert!(eff.is_empty());
        assert!(st.view().has_unsaved_changes);
        assert!(st.view().effective_zone.show_search_box);

        // Discard restores clean state and increments revision
        st.apply(TopBarConfigEvent::DiscardDraft);
        assert!(!st.view().has_unsaved_changes);
        assert!(!st.view().effective_zone.show_search_box);

        // Apply again + bubble placement -> Commit emits two PersistSettings effects
        st.apply(TopBarConfigEvent::UpdateDraftZone { zone: custom_zone });
        st.apply(TopBarConfigEvent::SetDraftBubblePlacement {
            placement: MobileBubblePlacement::InTopBar,
        });
        let commit_effects = st.apply(TopBarConfigEvent::CommitDraft);
        assert_eq!(commit_effects.len(), 2);
        assert!(!st.view().has_unsaved_changes);
        assert_eq!(st.view().persisted_bubble_placement, MobileBubblePlacement::InTopBar);
        assert_eq!(st.view().override_page_ids, vec!["ranking".to_string()]);
        assert_eq!(st.revision, 6);

        // Re-hydrate a brand-new state machine from emitted JSON
        let TopBarConfigEffect::PersistSettings { value_json, .. } = &commit_effects[0];
        let mut st2 = TopBarConfigState::default();
        st2.apply(TopBarConfigEvent::Hydrate {
            customization_json: value_json.clone(),
            bubble_placement: Some("inTopBar".into()),
        });
        assert_eq!(st2.persisted, st.persisted);
        assert_eq!(st2.persisted_bubble, MobileBubblePlacement::InTopBar);
    }

    #[test]
    fn granular_events_mutate_active_scope_and_preserve_slot_invariants() {
        let avail = sample_available();
        let mut st = TopBarConfigState::default();
        assert_eq!(st.revision, 0);

        st.apply(TopBarConfigEvent::SetActiveScope {
            page_id: Some("discover".into()),
        });
        st.apply(TopBarConfigEvent::ToggleShowSearchBox);
        st.apply(TopBarConfigEvent::ToggleMergeHeaderRows);
        st.apply(TopBarConfigEvent::SetTabDisplayMode {
            mode: TopBarTabMode::Expanded,
        });
        // Bubble is a slot placeholder: Overflow must clamp to Visible.
        st.apply(TopBarConfigEvent::SetTopBarActionPlacement {
            id: action_ids::BUBBLE.into(),
            placement: HeaderItemPlacement::Overflow,
            available: avail.clone(),
        });
        st.apply(TopBarConfigEvent::SetTopBarActionShaped {
            id: action_ids::SETTINGS.into(),
            shaped: true,
        });
        st.apply(TopBarConfigEvent::MoveTopBarAction {
            from_index: 3,
            to_index: 1,
        });
        // Set all non-slot actions shaped -> bubble stays unshaped.
        st.apply(TopBarConfigEvent::SetAllTopBarActionsShaped {
            shaped: true,
            available: avail,
        });

        let view = st.view();
        assert_eq!(view.revision, 8);
        assert!(view.has_unsaved_changes);
        assert!(view.effective_zone.show_search_box);
        assert!(!view.effective_zone.merge_header_rows);
        assert_eq!(view.effective_zone.tab_display_mode, TopBarTabMode::Expanded);

        let bubble = view
            .effective_zone
            .top_bar_actions
            .iter()
            .find(|r| r.id == action_ids::BUBBLE)
            .unwrap();
        assert_eq!(bubble.placement, HeaderItemPlacement::Visible);
        assert!(!bubble.shaped);
        assert_eq!(view.effective_zone.top_bar_actions[1].id, action_ids::SETTINGS);
        assert!(view.effective_zone.top_bar_actions[1].shaped);
        assert_eq!(view.override_page_ids, vec!["discover".to_string()]);
        // Global default remains untouched.
        assert!(!st.draft.default_config.show_search_box);
        assert!(st.draft.default_config.merge_header_rows);
    }
}
