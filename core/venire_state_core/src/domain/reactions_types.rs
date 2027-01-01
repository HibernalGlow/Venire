//! Core data models and config normalization for Emoji Reactions & Radial Wheel.

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::revision::StateError;

pub const MIN_SLOTS_PER_RING: usize = 4;
pub const MAX_SLOTS_PER_RING: usize = 8;
pub const MAX_RECENT_PER_SCOPE: usize = 12;

pub const DEFAULT_INNER_SLOT_IDS: &[&str] = &["heart", "fire", "style", "comp", "pin", "later"];
pub const DEFAULT_OUTER_SLOT_IDS: &[&str] = &["color", "dark", "laugh", "touch", "world", "story"];
pub const CANONICAL_GROUPS: &[&str] = &[
    "favorite",
    "style",
    "composition",
    "color",
    "mood",
    "use",
    "other",
];

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReactionSubject {
    Artwork,
    Artist,
}

impl ReactionSubject {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Artwork => "artwork",
            Self::Artist => "artist",
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReactionEmoji {
    pub emoji_id: String,
    pub glyph: String,
    #[serde(default)]
    pub image_ref: String,
    pub label: String,
    pub group_key: String,
    #[serde(default)]
    pub builtin: bool,
    #[serde(default)]
    pub sort_order: i64,
    #[serde(default)]
    pub updated_at: i64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub equivalent_tag: Option<String>,
}

pub fn builtin_reaction_emojis() -> Vec<ReactionEmoji> {
    const SPECS: &[(&str, &str, &str, &str, i64)] = &[
        ("heart", "❤️", "喜欢", "favorite", 0),
        ("fire", "🔥", "强烈", "favorite", 1),
        ("style", "🎨", "画风", "style", 2),
        ("comp", "✨", "构图", "composition", 3),
        ("color", "🌸", "色彩", "color", 4),
        ("pin", "📌", "重看", "use", 5),
        ("laugh", "😂", "好笑", "mood", 6),
        ("touch", "😢", "触动", "mood", 7),
        ("dark", "🖤", "暗黑", "color", 8),
        ("world", "🧠", "设定", "other", 9),
        ("story", "📖", "剧情", "other", 10),
        ("later", "⏳", "待定", "use", 11),
    ];
    SPECS
        .iter()
        .map(|(id, glyph, label, group_key, sort_order)| ReactionEmoji {
            emoji_id: (*id).to_string(),
            glyph: (*glyph).to_string(),
            image_ref: String::new(),
            label: (*label).to_string(),
            group_key: (*group_key).to_string(),
            builtin: true,
            sort_order: *sort_order,
            updated_at: 0,
            equivalent_tag: None,
        })
        .collect()
}

pub fn normalize_group_key(raw: &str) -> String {
    match raw.trim().to_ascii_lowercase().as_str() {
        "favorite" | "love" => "favorite".to_string(),
        "style" => "style".to_string(),
        "composition" => "composition".to_string(),
        "color" => "color".to_string(),
        "mood" => "mood".to_string(),
        "use" | "utility" => "use".to_string(),
        _ => "other".to_string(),
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReactionWheelConfig {
    #[serde(default = "default_inner_slots")]
    pub inner_slot_ids: Vec<String>,
    #[serde(default)]
    pub second_ring_enabled: bool,
    #[serde(default = "default_outer_slots")]
    pub outer_slot_ids: Vec<String>,
    #[serde(default = "default_inner_radius")]
    pub inner_radius: f64,
    #[serde(default = "default_outer_ring_offset")]
    pub outer_ring_offset: f64,
    #[serde(default = "default_slot_size")]
    pub slot_size: f64,
    #[serde(default = "default_deadzone_radius")]
    pub deadzone_radius: f64,
    #[serde(default = "default_long_press_delay_ms")]
    pub long_press_delay_ms: u32,
    #[serde(default = "default_true")]
    pub haptics_enabled: bool,
    #[serde(default = "default_true")]
    pub show_slot_labels: bool,
    #[serde(default = "default_true")]
    pub use_twitter_emoji_font: bool,
}

fn default_inner_slots() -> Vec<String> {
    DEFAULT_INNER_SLOT_IDS.iter().map(|s| (*s).to_string()).collect()
}
fn default_outer_slots() -> Vec<String> {
    DEFAULT_OUTER_SLOT_IDS.iter().map(|s| (*s).to_string()).collect()
}
const fn default_inner_radius() -> f64 {
    78.0
}
const fn default_outer_ring_offset() -> f64 {
    54.0
}
const fn default_slot_size() -> f64 {
    44.0
}
const fn default_deadzone_radius() -> f64 {
    26.0
}
const fn default_long_press_delay_ms() -> u32 {
    160
}
const fn default_true() -> bool {
    true
}

impl Default for ReactionWheelConfig {
    fn default() -> Self {
        Self {
            inner_slot_ids: default_inner_slots(),
            second_ring_enabled: false,
            outer_slot_ids: default_outer_slots(),
            inner_radius: default_inner_radius(),
            outer_ring_offset: default_outer_ring_offset(),
            slot_size: default_slot_size(),
            deadzone_radius: default_deadzone_radius(),
            long_press_delay_ms: default_long_press_delay_ms(),
            haptics_enabled: true,
            show_slot_labels: true,
            use_twitter_emoji_font: true,
        }
    }
}

impl ReactionWheelConfig {
    pub fn outer_radius(&self) -> f64 {
        self.inner_radius + self.outer_ring_offset
    }

    pub fn outer_threshold_radius(&self) -> f64 {
        self.inner_radius + self.outer_ring_offset * 0.45
    }

    pub fn active_slot_count(&self) -> usize {
        self.inner_slot_ids.len()
            + if self.second_ring_enabled {
                self.outer_slot_ids.len()
            } else {
                0
            }
    }

    pub fn normalized(mut self) -> Self {
        self.inner_slot_ids = normalize_slots(&self.inner_slot_ids, DEFAULT_INNER_SLOT_IDS);
        self.outer_slot_ids = normalize_slots(&self.outer_slot_ids, DEFAULT_OUTER_SLOT_IDS);
        self.inner_radius = finite_clamp(self.inner_radius, 58.0, 120.0, default_inner_radius());
        self.outer_ring_offset =
            finite_clamp(self.outer_ring_offset, 44.0, 84.0, default_outer_ring_offset());
        self.slot_size = finite_clamp(self.slot_size, 40.0, 60.0, default_slot_size());
        self.deadzone_radius =
            finite_clamp(self.deadzone_radius, 18.0, 42.0, default_deadzone_radius());
        self.long_press_delay_ms = self.long_press_delay_ms.clamp(80, 400);
        self
    }

    pub fn from_raw_json(raw: &str) -> Result<Self, StateError> {
        if raw.trim().is_empty() {
            return Ok(Self::default());
        }
        let val: serde_json::Value =
            serde_json::from_str(raw).map_err(|e| StateError::InvalidArgument {
                message: format!("invalid wheelConfig JSON: {e}"),
            })?;
        if !val.is_object() {
            return Err(StateError::InvalidArgument {
                message: "wheelConfig JSON must be an object".into(),
            });
        }
        let parsed: Self =
            serde_json::from_value(val).map_err(|e| StateError::InvalidArgument {
                message: format!("invalid wheelConfig fields: {e}"),
            })?;
        Ok(parsed.normalized())
    }
}

fn finite_clamp(value: f64, min: f64, max: f64, fallback: f64) -> f64 {
    if value.is_finite() {
        value.clamp(min, max)
    } else {
        fallback
    }
}

fn normalize_slots(input: &[String], fallback: &[&str]) -> Vec<String> {
    let mut cleaned = Vec::new();
    let mut seen = BTreeSet::new();
    for raw in input {
        let id = raw.trim();
        if !id.is_empty() && seen.insert(id.to_string()) {
            cleaned.push(id.to_string());
        }
        if cleaned.len() >= MAX_SLOTS_PER_RING {
            break;
        }
    }
    if cleaned.len() < MIN_SLOTS_PER_RING {
        for fb in fallback {
            if seen.insert((*fb).to_string()) {
                cleaned.push((*fb).to_string());
            }
            if cleaned.len() >= MIN_SLOTS_PER_RING {
                break;
            }
        }
    }
    cleaned
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SubjectReactionState {
    pub subject: ReactionSubject,
    pub subject_key: String,
    #[serde(default)]
    pub emoji_ids: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rating: Option<f64>,
    #[serde(default)]
    pub is_kept: bool,
    #[serde(default)]
    pub explicit_keep: bool,
}

impl SubjectReactionState {
    pub fn empty(subject: ReactionSubject, subject_key: String) -> Self {
        Self {
            subject,
            subject_key,
            emoji_ids: Vec::new(),
            rating: None,
            is_kept: false,
            explicit_keep: false,
        }
    }

    pub fn recompute_keep(&mut self) -> bool {
        let prev = self.is_kept;
        self.is_kept = if self.subject == ReactionSubject::Artwork {
            self.explicit_keep || !self.emoji_ids.is_empty() || self.rating.is_some()
        } else {
            false
        };
        prev && !self.is_kept
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReactionUndoEntry {
    pub token: String,
    pub subject: ReactionSubject,
    pub subject_key: String,
    pub previous: SubjectReactionState,
    pub summary: String,
    pub auto_exited_keep: bool,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]

#[serde(tag = "type", rename_all = "snake_case")]
pub enum ReactionsEvent {
    /// Drop account-scoped hints and undo history before hydrating a new account.
    ResetSubjects,
    /// Only the backend can mint a token usable by reactions.undo.
    AcknowledgeMutation {
        local_token: String,
        undo_token: Option<String>,
        failed: bool,
    },
    HydrateConfig {
        raw_wheel_json: String,
        auto_bookmark_on_react: bool,
    },
    HydrateCatalog {
        items: Vec<ReactionEmoji>,
    },
    HydrateSubjectState {
        state: SubjectReactionState,
    },
    HydrateRecent {
        subject: ReactionSubject,
        emoji_ids: Vec<String>,
    },
    UpdateWheelConfig {
        config: ReactionWheelConfig,
    },
    SetWheelOption {
        option: String,
        enabled: bool,
    },
    SetRingSlotCount {
        is_outer: bool,
        count: usize,
    },
    AssignRingSlot {
        is_outer: bool,
        index: usize,
        emoji_id: String,
    },
    SetWheelGeometry {
        inner_radius: Option<f64>,
        outer_ring_offset: Option<f64>,
        slot_size: Option<f64>,
        deadzone_radius: Option<f64>,
        long_press_delay_ms: Option<u32>,
    },
    ResetWheelConfig,
    SetAutoBookmarkOnReact {
        enabled: bool,
    },
    ToggleReaction {
        subject: ReactionSubject,
        subject_key: String,
        emoji_id: String,
    },
    SetRating {
        subject: ReactionSubject,
        subject_key: String,
        rating: Option<f64>,
    },
    ToggleExplicitKeep {
        subject_key: String,
        kept: bool,
    },
    UpsertCustomEmoji {
        emoji_id: Option<String>,
        glyph: String,
        image_ref: String,
        label: String,
        group_key: String,
        equivalent_tag: Option<String>,
        sort_order: Option<i64>,
    },
    DeleteCustomEmoji {
        emoji_id: String,
    },
    ReorderCatalog {
        ordered_ids: Vec<String>,
    },
    UndoLast,
}

#[derive(Debug, Clone, PartialEq)]
pub enum ReactionMutationEffect {
    PersistWheelConfig { encoded_json: String },
    PersistAutoBookmark { enabled: bool },
    PersistReactionToggle {
        subject: ReactionSubject,
        subject_key: String,
        emoji_id: String,
        active: bool,
        is_kept: bool,
        auto_bookmark: bool,
    },
    PersistReactionRating {
        subject: ReactionSubject,
        subject_key: String,
        rating_tenths: Option<u16>,
        is_kept: bool,
    },
    PersistKeepState {
        subject_key: String,
        kept: bool,
    },
    PersistCustomEmoji { emoji: ReactionEmoji },
    DeleteCustomEmoji { emoji_id: String },
    ReorderCatalog { ordered_ids: Vec<String> },
    UndoReaction { token: String },
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ReactionsView {
    pub wheel_config: ReactionWheelConfig,
    pub wheel_config_json: String,
    pub auto_bookmark_on_react: bool,
    pub active_slot_count: usize,
    pub catalog: Vec<ReactionEmoji>,
    pub recent_artwork_ids: Vec<String>,
    pub recent_artist_ids: Vec<String>,
    pub tracked_subject_count: usize,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub last_undo: Option<ReactionUndoEntry>,
}

/// Normalize workbench keys to the artwork identity shared with Ptilo's local store.
pub fn reaction_artwork_key(raw: &str) -> String {
    let id = raw.trim();
    if let Some(native) = id.strip_prefix("illust:") {
        return format!("pixiv:{native}");
    }
    id.strip_prefix("booru:").unwrap_or(id).to_string()
}

impl ReactionsView {
    /// PtiloReactionShortcuts alternates newly edited custom emoji with recents.
    /// Neither ring should be duplicated by the shortcut arc.
    pub fn shortcuts(&self, subject: ReactionSubject) -> Vec<String> {
        use std::collections::BTreeSet;
        let cfg = &self.wheel_config;
        let mut seen: BTreeSet<_> = cfg.inner_slot_ids.iter().collect();
        if cfg.second_ring_enabled {
            seen.extend(&cfg.outer_slot_ids);
        }
        let mut custom: Vec<_> = self.catalog.iter().filter(|e| !e.builtin).collect();
        custom.sort_by_key(|e| (std::cmp::Reverse(e.updated_at), &e.emoji_id));
        let mut custom = custom.into_iter().map(|e| &e.emoji_id);
        let mut recent = match subject {
            ReactionSubject::Artwork => self.recent_artwork_ids.iter(),
            ReactionSubject::Artist => self.recent_artist_ids.iter(),
        }.filter(|id| self.catalog.iter().any(|e| &e.emoji_id == *id));
        let mut result = Vec::with_capacity(6);
        while result.len() < 6 {
            let before = result.len();
            if let Some(id) = custom.find(|id| seen.insert(*id)) {
                result.push(id.clone());
            }
            if result.len() < 6 && let Some(id) = recent.find(|id| seen.insert(*id)) {
                result.push(id.clone());
            }
            if result.len() == before { break; }
        }
        result
    }
}

#[test]
fn shortcuts_interleave_recent_and_custom_without_duplicating_configured_rings() {
    let mut view = ReactionsView {
        catalog: builtin_reaction_emojis(),
        recent_artwork_ids: ["heart", "color", "mood", "story", "world", "touch"]
            .map(String::from).to_vec(),
        ..Default::default()
    };
    for i in 0..4 {
        let mut emoji = view.catalog[0].clone();
        emoji.builtin = false;
        emoji.updated_at = i;
        emoji.emoji_id = format!("custom:{i}");
        view.catalog.push(emoji);
    }
    assert_eq!(view.shortcuts(ReactionSubject::Artwork),
        ["custom:3","color","custom:2","story","custom:1","world"]);
    view.wheel_config.second_ring_enabled = true;
    assert_eq!(view.shortcuts(ReactionSubject::Artwork),["custom:3","custom:2","custom:1","custom:0"]);
}

/// Mirrors VenireEmojiFont.toTwemojiCodePointKey. A custom label must never
/// become a network request. Only emoji sequences qualify for image fallback.
pub fn twemoji_keys(glyph: &str) -> Vec<String> {
    let glyph = glyph.trim();
    if glyph.is_empty()
        || glyph.len() > 96
        || !glyph.chars().any(|ch| {
            matches!(ch as u32,
        0x20e3 | 0x2190..=0x2bff | 0x1f000..=0x1faff)
        })
        || !glyph.chars().all(|ch| {
            matches!(ch as u32,
        0x23 | 0x2a | 0x30..=0x39 | 0x200d | 0x20e3 | 0x2190..=0x2bff | 0xfe0f |
        0x1f000..=0x1faff | 0xe0020..=0xe007f)
        })
    {
        return vec![];
    }
    let key = |keep: bool| {
        glyph
            .chars()
            .filter(|ch| keep || *ch != '\u{fe0f}')
            .map(|ch| format!("{:x}", ch as u32))
            .collect::<Vec<_>>()
            .join("-")
    };
    let mut keys = vec![key(glyph.contains('\u{200d}'))];
    let alternate = key(true);
    if alternate != keys[0] {
        keys.push(alternate);
    }
    keys
}

#[test]
fn twemoji_variants_and_non_emoji_text() {
    assert_eq!(twemoji_keys("❤️"), ["2764", "2764-fe0f"]);
    assert_eq!(twemoji_keys("❤️‍🔥"), ["2764-fe0f-200d-1f525"]);
    assert_eq!(twemoji_keys("🔥"), ["1f525"]);
    assert!(twemoji_keys("custom🔥").is_empty());
    assert!(twemoji_keys("").is_empty());
}
