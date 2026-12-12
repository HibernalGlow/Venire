use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

/// Timestamp field used to bucket and order timeline sections.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum TimelineAxis {
    #[default]
    PublishedAt,
    BookmarkedAt,
    IngestedAt,
}

/// Chronological ordering direction of timeline sections.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum TimelineOrder {
    #[default]
    Descending,
    Ascending,
}

/// Time-slice granularity used to partition items into timeline sections.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum TimelineGranularity {
    #[default]
    SmartRelative,
    Day,
    Week,
    Month,
    Quarter,
    Year,
    Burst,
}

/// Optional secondary grouping inside each time section.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum TimelineSubGroup {
    #[default]
    None,
    Artist,
    Source,
    MediaKind,
    Series,
}

/// Sorting applied inside each time section (or sub-group).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum TimelineIntraSort {
    #[default]
    PreserveOrder,
    TimeDesc,
    TimeAsc,
    PopularityDesc,
}

/// Presentation hint for secondary sub-groups inside a section.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum TimelineSubGroupLayout {
    #[default]
    InheritFeed,
    HorizontalSwimlane,
}

/// Built-in one-tap presets for common browsing workflows.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelinePreset {
    Off,
    DailyFollow,
    ArtistChronicle,
    MonthlyHighlights,
}

/// Declares which timeline dimensions are valid for a given feed scope.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineScopeCapabilities {
    pub allowed_axes: BTreeSet<TimelineAxis>,
    pub allowed_sub_groups: BTreeSet<TimelineSubGroup>,
    pub is_chronological_source: bool,
    pub default_preset: TimelinePreset,
}

impl TimelineScopeCapabilities {
    pub fn following() -> Self {
        Self {
            allowed_axes: BTreeSet::from([TimelineAxis::PublishedAt]),
            allowed_sub_groups: BTreeSet::from([
                TimelineSubGroup::None,
                TimelineSubGroup::Artist,
                TimelineSubGroup::Source,
                TimelineSubGroup::MediaKind,
            ]),
            is_chronological_source: true,
            default_preset: TimelinePreset::DailyFollow,
        }
    }

    pub fn artist_profile() -> Self {
        Self {
            allowed_axes: BTreeSet::from([TimelineAxis::PublishedAt]),
            allowed_sub_groups: BTreeSet::from([
                TimelineSubGroup::None,
                TimelineSubGroup::MediaKind,
                TimelineSubGroup::Series,
            ]),
            is_chronological_source: true,
            default_preset: TimelinePreset::ArtistChronicle,
        }
    }

    pub fn bookmarks() -> Self {
        Self {
            allowed_axes: BTreeSet::from([
                TimelineAxis::PublishedAt,
                TimelineAxis::BookmarkedAt,
            ]),
            allowed_sub_groups: BTreeSet::from([
                TimelineSubGroup::None,
                TimelineSubGroup::Artist,
                TimelineSubGroup::Source,
                TimelineSubGroup::MediaKind,
                TimelineSubGroup::Series,
            ]),
            is_chronological_source: true,
            default_preset: TimelinePreset::MonthlyHighlights,
        }
    }

    pub fn search() -> Self {
        Self {
            allowed_axes: BTreeSet::from([TimelineAxis::PublishedAt]),
            allowed_sub_groups: BTreeSet::from([
                TimelineSubGroup::None,
                TimelineSubGroup::Artist,
                TimelineSubGroup::Source,
                TimelineSubGroup::MediaKind,
            ]),
            is_chronological_source: false,
            default_preset: TimelinePreset::Off,
        }
    }

    pub fn ranking() -> Self {
        Self {
            allowed_axes: BTreeSet::from([TimelineAxis::PublishedAt]),
            allowed_sub_groups: BTreeSet::from([
                TimelineSubGroup::None,
                TimelineSubGroup::Artist,
                TimelineSubGroup::MediaKind,
            ]),
            is_chronological_source: false,
            default_preset: TimelinePreset::Off,
        }
    }

    pub fn for_destination(destination: &str) -> Self {
        match destination {
            "following" => Self::following(),
            "artist" => Self::artist_profile(),
            "bookmarks" | "library" | "watchLater" => Self::bookmarks(),
            "search" => Self::search(),
            "ranking" => Self::ranking(),
            _ => Self::search(),
        }
    }
}

fn default_burst_gap_hours() -> u32 {
    12
}

/// Framework-agnostic timeline grouping configuration persisted per feed scope.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineConfig {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub axis: TimelineAxis,
    #[serde(default)]
    pub order: TimelineOrder,
    #[serde(default)]
    pub granularity: TimelineGranularity,
    #[serde(default)]
    pub sub_group: TimelineSubGroup,
    #[serde(default)]
    pub intra_sort: TimelineIntraSort,
    #[serde(default)]
    pub sub_group_layout: TimelineSubGroupLayout,
    #[serde(default)]
    pub collapse_after: Option<u32>,
    #[serde(default = "default_burst_gap_hours")]
    pub burst_gap_hours: u32,
}

impl Default for TimelineConfig {
    fn default() -> Self {
        Self::disabled()
    }
}

impl TimelineConfig {
    pub const fn disabled() -> Self {
        Self {
            enabled: false,
            axis: TimelineAxis::PublishedAt,
            order: TimelineOrder::Descending,
            granularity: TimelineGranularity::SmartRelative,
            sub_group: TimelineSubGroup::None,
            intra_sort: TimelineIntraSort::PreserveOrder,
            sub_group_layout: TimelineSubGroupLayout::InheritFeed,
            collapse_after: None,
            burst_gap_hours: 12,
        }
    }

    pub const fn from_preset(preset: TimelinePreset) -> Self {
        match preset {
            TimelinePreset::Off => Self::disabled(),
            TimelinePreset::DailyFollow => Self {
                enabled: true,
                axis: TimelineAxis::PublishedAt,
                order: TimelineOrder::Descending,
                granularity: TimelineGranularity::SmartRelative,
                sub_group: TimelineSubGroup::Artist,
                intra_sort: TimelineIntraSort::PreserveOrder,
                sub_group_layout: TimelineSubGroupLayout::InheritFeed,
                collapse_after: Some(4),
                burst_gap_hours: 12,
            },
            TimelinePreset::ArtistChronicle => Self {
                enabled: true,
                axis: TimelineAxis::PublishedAt,
                order: TimelineOrder::Descending,
                granularity: TimelineGranularity::Month,
                sub_group: TimelineSubGroup::None,
                intra_sort: TimelineIntraSort::TimeDesc,
                sub_group_layout: TimelineSubGroupLayout::InheritFeed,
                collapse_after: None,
                burst_gap_hours: 12,
            },
            TimelinePreset::MonthlyHighlights => Self {
                enabled: true,
                axis: TimelineAxis::PublishedAt,
                order: TimelineOrder::Descending,
                granularity: TimelineGranularity::Month,
                sub_group: TimelineSubGroup::None,
                intra_sort: TimelineIntraSort::PopularityDesc,
                sub_group_layout: TimelineSubGroupLayout::InheritFeed,
                collapse_after: None,
                burst_gap_hours: 12,
            },
        }
    }

    pub fn matched_preset(&self) -> Option<TimelinePreset> {
        if !self.enabled {
            return Some(TimelinePreset::Off);
        }
        for preset in [
            TimelinePreset::DailyFollow,
            TimelinePreset::ArtistChronicle,
            TimelinePreset::MonthlyHighlights,
        ] {
            if *self == Self::from_preset(preset) {
                return Some(preset);
            }
        }
        None
    }

    /// Clamps unsupported axes, sub-groups, and numeric bounds for [capabilities].
    pub fn normalize_for(&self, capabilities: &TimelineScopeCapabilities) -> Self {
        let axis = if capabilities.allowed_axes.contains(&self.axis) {
            self.axis
        } else {
            capabilities
                .allowed_axes
                .iter()
                .next()
                .copied()
                .unwrap_or(TimelineAxis::PublishedAt)
        };
        let sub_group = if capabilities.allowed_sub_groups.contains(&self.sub_group) {
            self.sub_group
        } else {
            TimelineSubGroup::None
        };
        let sub_group_layout = if sub_group == TimelineSubGroup::None {
            TimelineSubGroupLayout::InheritFeed
        } else {
            self.sub_group_layout
        };
        let collapse_after = if sub_group == TimelineSubGroup::None {
            None
        } else {
            self.collapse_after.filter(|&n| n > 0)
        };
        let burst_gap_hours = self.burst_gap_hours.clamp(1, 24 * 30);

        Self {
            enabled: self.enabled,
            axis,
            order: self.order,
            granularity: self.granularity,
            sub_group,
            intra_sort: self.intra_sort,
            sub_group_layout,
            collapse_after,
            burst_gap_hours,
        }
    }

    pub fn encode_json(&self) -> String {
        serde_json::to_string(self).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn decode_json_or_default(raw: &str) -> Self {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return Self::disabled();
        }
        serde_json::from_str::<Self>(trimmed)
            .map(|cfg| Self {
                collapse_after: cfg.collapse_after.filter(|&n| n > 0),
                burst_gap_hours: cfg.burst_gap_hours.clamp(1, 24 * 30),
                ..cfg
            })
            .unwrap_or_else(|_| Self::disabled())
    }
}

/// Per-destination registry of persisted [TimelineConfig] values.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineScopeConfigs {
    #[serde(default)]
    pub by_destination: BTreeMap<String, TimelineConfig>,
}

impl TimelineScopeConfigs {
    pub fn get_for(&self, destination: &str) -> TimelineConfig {
        let caps = TimelineScopeCapabilities::for_destination(destination);
        self.by_destination
            .get(destination)
            .cloned()
            .unwrap_or_else(TimelineConfig::disabled)
            .normalize_for(&caps)
    }

    pub fn set_for(&mut self, destination: impl Into<String>, config: TimelineConfig) -> TimelineConfig {
        let dest = destination.into();
        let caps = TimelineScopeCapabilities::for_destination(&dest);
        let normalized = config.normalize_for(&caps);
        self.by_destination.insert(dest, normalized.clone());
        normalized
    }

    pub fn encode_json(&self) -> String {
        serde_json::to_string(self).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn decode_json_or_default(raw: &str) -> Self {
        serde_json::from_str::<Self>(raw.trim()).unwrap_or_default()
    }
}
