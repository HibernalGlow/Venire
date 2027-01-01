//! Canonical constants, domain enums, tier classifiers, and timeline config
//! for `feed_density` (`PtiloFeedDensityPopover` parity, ADR-0028).

use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------
// Canonical Constants (1:1 parity with `ptilo_feed_density_popover.dart`)
// ---------------------------------------------------------------------------

pub const MASONRY_MIN_WIDTH_MIN: u16 = 140;
pub const MASONRY_MIN_WIDTH_MAX: u16 = 320;
pub const MASONRY_MIN_WIDTH_DEFAULT: u16 = 210;

pub const GRID_SPACING_MIN: u16 = 4;
pub const GRID_SPACING_MAX: u16 = 24;
pub const GRID_SPACING_DEFAULT: u16 = 12;

pub const CORNER_RADIUS_MIN: u16 = 0;
pub const CORNER_RADIUS_MAX: u16 = 32;
pub const CORNER_RADIUS_DEFAULT: u16 = 8;

pub const DENSITY_OFFSET_MIN: i8 = -1;
pub const DENSITY_OFFSET_MAX: i8 = 2;
pub const DENSITY_OFFSET_DEFAULT: i8 = 0;

pub const SOCIAL_MIN_WIDTH_MIN: u16 = 220;
pub const SOCIAL_MIN_WIDTH_MAX: u16 = 760;
pub const SOCIAL_MIN_WIDTH_DEFAULT: u16 = 460;

pub const SOCIAL_MULTI_COLUMN_MIN: u16 = 320;
pub const SOCIAL_MULTI_COLUMN_MAX: u16 = 1200;
pub const SOCIAL_MULTI_COLUMN_DEFAULT: u16 = 600;

// ---------------------------------------------------------------------------
// Domain Enums
// ---------------------------------------------------------------------------

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FeedLayoutMode {
    #[default]
    Masonry,
    Stream,
}

impl FeedLayoutMode {
    pub fn parse_loose(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "stream" | "social" | "feed" | "list" => Self::Stream,
            _ => Self::Masonry,
        }
    }

    pub fn storage_value(self) -> &'static str {
        match self {
            Self::Masonry => "masonry",
            Self::Stream => "stream",
        }
    }

    pub fn toggled(self) -> Self {
        match self {
            Self::Masonry => Self::Stream,
            Self::Stream => Self::Masonry,
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CardAspectMode {
    #[default]
    Masonry,
    Square,
    Portrait,
    Landscape,
}

impl CardAspectMode {
    pub fn parse_loose(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "square" | "1:1" => Self::Square,
            "portrait" | "3:4" => Self::Portrait,
            "landscape" | "4:3" => Self::Landscape,
            _ => Self::Masonry,
        }
    }

    pub fn storage_value(self) -> &'static str {
        match self {
            Self::Masonry => "MASONRY",
            Self::Square => "SQUARE",
            Self::Portrait => "PORTRAIT",
            Self::Landscape => "LANDSCAPE",
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CardInfoStyle {
    #[default]
    Overlay,
    Below,
    Minimal,
}

impl CardInfoStyle {
    pub fn parse_loose(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "below" | "classic" => Self::Below,
            "minimal" | "pure" => Self::Minimal,
            _ => Self::Overlay,
        }
    }

    pub fn storage_value(self) -> &'static str {
        match self {
            Self::Overlay => "overlay",
            Self::Below => "below",
            Self::Minimal => "minimal",
        }
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SocialArrangement {
    #[default]
    Single,
    Double,
    Merged,
}

impl SocialArrangement {
    pub fn from_storage(merge_single_image_posts: bool, column_mode: &str) -> Self {
        if merge_single_image_posts {
            Self::Merged
        } else if column_mode.trim().eq_ignore_ascii_case("DOUBLE") {
            Self::Double
        } else {
            Self::Single
        }
    }

    pub fn column_mode_storage(self) -> &'static str {
        match self {
            Self::Double => "DOUBLE",
            Self::Single | Self::Merged => "SINGLE",
        }
    }

    pub fn merge_single_image_posts(self) -> bool {
        matches!(self, Self::Merged)
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CardTagDisplayMode {
    #[default]
    Off,
    FavoritesOnly,
    All,
}

impl CardTagDisplayMode {
    pub fn parse_loose(raw: &str) -> Self {
        match raw.trim().to_ascii_uppercase().as_str() {
            "ALL" | "ALWAYS" => Self::All,
            "FAVORITES_ONLY" | "FAVORITES" | "BOOKMARKED" => Self::FavoritesOnly,
            _ => Self::Off,
        }
    }

    pub fn storage_value(self) -> &'static str {
        match self {
            Self::Off => "OFF",
            Self::FavoritesOnly => "FAVORITES_ONLY",
            Self::All => "ALL",
        }
    }

    pub fn shows_tags(self) -> bool {
        !matches!(self, Self::Off)
    }
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DensityTier {
    Compact,
    Medium,
    Loose,
}

pub fn classify_masonry_tier(width_dp: u16) -> DensityTier {
    if width_dp <= 170 {
        DensityTier::Compact
    } else if width_dp <= 240 {
        DensityTier::Medium
    } else {
        DensityTier::Loose
    }
}

pub fn classify_social_tier(width_dp: u16) -> DensityTier {
    if width_dp <= 380 {
        DensityTier::Compact
    } else if width_dp <= 540 {
        DensityTier::Medium
    } else {
        DensityTier::Loose
    }
}

// ---------------------------------------------------------------------------
// Timeline Grouping Configuration (1:1 parity with `_TimelineConfigSection`)
// ---------------------------------------------------------------------------

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelineAxis {
    #[default]
    PublishedAt,
    BookmarkedAt,
    IngestedAt,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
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

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelineOrder {
    #[default]
    Descending,
    Ascending,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelineSubGroup {
    #[default]
    None,
    Artist,
    Source,
    MediaKind,
    Series,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelineSubGroupLayout {
    #[default]
    InheritFeed,
    HorizontalSwimlane,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelineIntraSort {
    #[default]
    PreserveOrder,
    TimeDesc,
    TimeAsc,
    PopularityDesc,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelinePreset {
    #[default]
    Off,
    DailyFollow,
    ArtistChronicle,
    MonthlyHighlights,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineConfig {
    pub enabled: bool,
    #[serde(default)]
    pub axis: TimelineAxis,
    #[serde(default)]
    pub granularity: TimelineGranularity,
    #[serde(default)]
    pub order: TimelineOrder,
    #[serde(default)]
    pub sub_group: TimelineSubGroup,
    #[serde(default)]
    pub sub_group_layout: TimelineSubGroupLayout,
    #[serde(default)]
    pub collapse_after: Option<u8>,
    #[serde(default)]
    pub intra_sort: TimelineIntraSort,
}

impl Default for TimelineConfig {
    fn default() -> Self {
        Self::disabled()
    }
}

impl TimelineConfig {
    pub fn disabled() -> Self {
        Self {
            enabled: false,
            axis: TimelineAxis::PublishedAt,
            granularity: TimelineGranularity::SmartRelative,
            order: TimelineOrder::Descending,
            sub_group: TimelineSubGroup::None,
            sub_group_layout: TimelineSubGroupLayout::InheritFeed,
            collapse_after: None,
            intra_sort: TimelineIntraSort::PreserveOrder,
        }
    }

    pub fn from_preset(preset: TimelinePreset) -> Self {
        match preset {
            TimelinePreset::Off => Self::disabled(),
            TimelinePreset::DailyFollow => Self {
                enabled: true,
                axis: TimelineAxis::PublishedAt,
                granularity: TimelineGranularity::SmartRelative,
                order: TimelineOrder::Descending,
                sub_group: TimelineSubGroup::Artist,
                sub_group_layout: TimelineSubGroupLayout::InheritFeed,
                collapse_after: Some(6),
                intra_sort: TimelineIntraSort::TimeDesc,
            },
            TimelinePreset::ArtistChronicle => Self {
                enabled: true,
                axis: TimelineAxis::PublishedAt,
                granularity: TimelineGranularity::Month,
                order: TimelineOrder::Descending,
                sub_group: TimelineSubGroup::None,
                sub_group_layout: TimelineSubGroupLayout::InheritFeed,
                collapse_after: None,
                intra_sort: TimelineIntraSort::TimeDesc,
            },
            TimelinePreset::MonthlyHighlights => Self {
                enabled: true,
                axis: TimelineAxis::PublishedAt,
                granularity: TimelineGranularity::Month,
                order: TimelineOrder::Descending,
                sub_group: TimelineSubGroup::None,
                sub_group_layout: TimelineSubGroupLayout::InheritFeed,
                collapse_after: None,
                intra_sort: TimelineIntraSort::PopularityDesc,
            },
        }
    }

    pub fn matched_preset(&self) -> Option<TimelinePreset> {
        if !self.enabled {
            return Some(TimelinePreset::Off);
        }
        if *self == Self::from_preset(TimelinePreset::DailyFollow) {
            return Some(TimelinePreset::DailyFollow);
        }
        if *self == Self::from_preset(TimelinePreset::ArtistChronicle) {
            return Some(TimelinePreset::ArtistChronicle);
        }
        if *self == Self::from_preset(TimelinePreset::MonthlyHighlights) {
            return Some(TimelinePreset::MonthlyHighlights);
        }
        None
    }

    pub fn normalize(mut self) -> Self {
        self.collapse_after = self.collapse_after.and_then(|v| {
            if v == 0 {
                None
            } else {
                Some(v.clamp(1, 32))
            }
        });
        self
    }
}
