//! Framework-agnostic Crux domain for Waterfall / Social Feed Layout, Density,
//! Card Tag Display, and Per-Destination Timeline Grouping (`PtiloFeedDensityPopover` parity).
//!
//! Zero UI-framework or FFI dependencies (ADR-0028). All clamping, tier classification,
//! preset matching, reset semantics, and canonical Freya `cards.*` KV persistence
//! patches live here as the single source of truth.

mod types;

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::revision::StateError;

pub use types::*;

// ---------------------------------------------------------------------------
// Hydration Payload, Events, State, ViewModel
// ---------------------------------------------------------------------------

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct FeedDensityHydration {
    #[serde(default)]
    pub layout_mode: Option<String>,
    #[serde(default)]
    pub masonry_min_width_dp: Option<i32>,
    #[serde(default)]
    pub grid_spacing_dp: Option<i32>,
    #[serde(default)]
    pub corner_radius_dp: Option<i32>,
    #[serde(default)]
    pub density_offset: Option<i32>,
    #[serde(default)]
    pub aspect_mode: Option<String>,
    #[serde(default)]
    pub info_style: Option<String>,
    #[serde(default)]
    pub masonry_multi_image_carousel: Option<bool>,
    #[serde(default)]
    pub card_drag_follow: Option<bool>,
    #[serde(default)]
    pub masonry_horizontal_mode: Option<bool>,
    #[serde(default)]
    pub masonry_magnifier: Option<bool>,
    #[serde(default)]
    pub masonry_step_paging: Option<bool>,
    #[serde(default)]
    pub masonry_weighted_wall: Option<bool>,
    #[serde(default)]
    pub social_feed_min_width_dp: Option<i32>,
    #[serde(default)]
    pub social_multi_column_threshold_dp: Option<i32>,
    #[serde(default)]
    pub social_post_column_mode: Option<String>,
    #[serde(default)]
    pub merge_single_image_posts: Option<bool>,
    #[serde(default)]
    pub social_horizontal_mode: Option<bool>,
    #[serde(default)]
    pub social_step_paging: Option<bool>,
    #[serde(default)]
    pub card_tag_display_mode: Option<String>,
    #[serde(default)]
    pub card_show_tags: Option<bool>,
    #[serde(default)]
    pub destination_layouts: Option<BTreeMap<String, String>>,
    #[serde(default)]
    pub timelines: Option<BTreeMap<String, TimelineConfig>>,
}

#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum FeedDensityEvent {
    Hydrate {
        settings: FeedDensityHydration,
    },
    SetLayoutMode {
        #[serde(default)]
        destination: Option<String>,
        mode: FeedLayoutMode,
    },
    ToggleLayoutMode {
        #[serde(default)]
        destination: Option<String>,
    },
    SetMasonryMinWidthDp {
        width_dp: i32,
    },
    SetGridSpacingDp {
        spacing_dp: i32,
    },
    SetCornerRadiusDp {
        radius_dp: i32,
    },
    SetDensityOffset {
        offset: i32,
    },
    SetAspectMode {
        mode: CardAspectMode,
    },
    SetInfoStyle {
        style: CardInfoStyle,
    },
    SetMasonryMultiImageCarousel {
        enabled: bool,
    },
    SetCardDragFollow {
        enabled: bool,
    },
    SetMasonryHorizontalMode {
        enabled: bool,
    },
    SetMasonryMagnifier {
        enabled: bool,
    },
    SetMasonryStepPaging {
        enabled: bool,
    },
    SetMasonryWeightedWall {
        enabled: bool,
    },
    SetSocialFeedMinWidthDp {
        width_dp: i32,
    },
    SetSocialMultiColumnThresholdDp {
        threshold_dp: i32,
    },
    SetSocialArrangement {
        arrangement: SocialArrangement,
    },
    SetSocialHorizontalMode {
        enabled: bool,
    },
    SetSocialStepPaging {
        enabled: bool,
    },
    SetCardTagDisplayMode {
        mode: CardTagDisplayMode,
    },
    SetTimelineConfig {
        destination: String,
        config: TimelineConfig,
    },
    ApplyTimelinePreset {
        destination: String,
        preset: TimelinePreset,
    },
    Reset {
        #[serde(default)]
        destination: Option<String>,
        #[serde(default = "default_true")]
        reset_timeline: bool,
    },
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FeedDensityMutationEffect {
    PersistKv {
        entries: BTreeMap<String, Value>,
    },
    PersistKvAndTimeline {
        entries: BTreeMap<String, Value>,
        destination: String,
        config: TimelineConfig,
    },
    PersistTimeline {
        destination: String,
        config: TimelineConfig,
    },
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FeedDensityState {
    pub layout_mode: FeedLayoutMode,
    pub destination_layouts: BTreeMap<String, FeedLayoutMode>,
    pub masonry_min_width_dp: u16,
    pub grid_spacing_dp: u16,
    pub corner_radius_dp: u16,
    pub density_offset: i8,
    pub aspect_mode: CardAspectMode,
    pub info_style: CardInfoStyle,
    pub masonry_multi_image_carousel: bool,
    pub card_drag_follow: bool,
    pub masonry_horizontal_mode: bool,
    pub masonry_magnifier: bool,
    pub masonry_step_paging: bool,
    pub masonry_weighted_wall: bool,
    pub social_feed_min_width_dp: u16,
    pub social_multi_column_threshold_dp: u16,
    pub social_arrangement: SocialArrangement,
    pub social_horizontal_mode: bool,
    pub social_step_paging: bool,
    pub card_tag_display_mode: CardTagDisplayMode,
    pub timelines: BTreeMap<String, TimelineConfig>,
}

impl Default for FeedDensityState {
    fn default() -> Self {
        Self {
            layout_mode: FeedLayoutMode::Masonry,
            destination_layouts: BTreeMap::new(),
            masonry_min_width_dp: MASONRY_MIN_WIDTH_DEFAULT,
            grid_spacing_dp: GRID_SPACING_DEFAULT,
            corner_radius_dp: CORNER_RADIUS_DEFAULT,
            density_offset: DENSITY_OFFSET_DEFAULT,
            aspect_mode: CardAspectMode::Masonry,
            info_style: CardInfoStyle::Overlay,
            masonry_multi_image_carousel: true,
            card_drag_follow: true,
            masonry_horizontal_mode: false,
            masonry_magnifier: false,
            masonry_step_paging: false,
            masonry_weighted_wall: false,
            social_feed_min_width_dp: SOCIAL_MIN_WIDTH_DEFAULT,
            social_multi_column_threshold_dp: SOCIAL_MULTI_COLUMN_DEFAULT,
            social_arrangement: SocialArrangement::Single,
            social_horizontal_mode: false,
            social_step_paging: false,
            card_tag_display_mode: CardTagDisplayMode::Off,
            timelines: BTreeMap::new(),
        }
    }
}

/// Lightweight serializable projection for UI shells (ADR-0028).
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FeedDensityView {
    pub layout_mode: FeedLayoutMode,
    pub destination_layouts: BTreeMap<String, FeedLayoutMode>,
    pub masonry_min_width_dp: u16,
    pub masonry_tier: DensityTier,
    pub grid_spacing_dp: u16,
    pub corner_radius_dp: u16,
    pub density_offset: i8,
    pub aspect_mode: CardAspectMode,
    pub info_style: CardInfoStyle,
    pub masonry_multi_image_carousel: bool,
    pub card_drag_follow: bool,
    pub masonry_horizontal_mode: bool,
    pub masonry_magnifier: bool,
    pub masonry_step_paging: bool,
    pub masonry_weighted_wall: bool,
    pub social_feed_min_width_dp: u16,
    pub social_tier: DensityTier,
    pub social_multi_column_threshold_dp: u16,
    pub social_arrangement: SocialArrangement,
    pub social_horizontal_mode: bool,
    pub social_step_paging: bool,
    pub card_tag_display_mode: CardTagDisplayMode,
    pub card_show_tags: bool,
    pub timelines: BTreeMap<String, TimelineConfig>,
}

impl Default for FeedDensityView {
    fn default() -> Self {
        FeedDensityState::default().view()
    }
}

fn clamp_u16(raw: i32, min: u16, max: u16) -> u16 {
    raw.clamp(i32::from(min), i32::from(max)) as u16
}

fn clamp_i8(raw: i32, min: i8, max: i8) -> i8 {
    raw.clamp(i32::from(min), i32::from(max)) as i8
}

fn clean_destination(dest: Option<String>) -> Option<String> {
    dest.and_then(|d| {
        let trimmed = d.trim();
        if trimmed.is_empty() {
            None
        } else {
            Some(trimmed.to_string())
        }
    })
}

fn kv_one(key: &str, value: Value) -> BTreeMap<String, Value> {
    let mut map = BTreeMap::new();
    map.insert(key.to_string(), value);
    map
}

impl FeedDensityState {
    pub fn validate(&self, event: &FeedDensityEvent) -> Result<(), StateError> {
        match event {
            FeedDensityEvent::SetTimelineConfig { destination, .. }
            | FeedDensityEvent::ApplyTimelinePreset { destination, .. } => {
                if destination.trim().is_empty() {
                    return Err(StateError::EmptyIdentifier {
                        field: "destination".into(),
                    });
                }
                Ok(())
            }
            _ => Ok(()),
        }
    }

    pub fn layout_mode_for(&self, destination: Option<&str>) -> FeedLayoutMode {
        if let Some(dest) = destination.map(str::trim).filter(|s| !s.is_empty())
            && let Some(mode) = self.destination_layouts.get(dest)
        {
            return *mode;
        }
        self.layout_mode
    }

    pub fn apply(
        &mut self,
        event: FeedDensityEvent,
    ) -> Result<(bool, Option<FeedDensityMutationEffect>), StateError> {
        self.validate(&event)?;

        match event {
            FeedDensityEvent::Hydrate { settings } => {
                let prev = self.clone();
                if let Some(raw) = settings.layout_mode.as_deref() {
                    self.layout_mode = FeedLayoutMode::parse_loose(raw);
                }
                if let Some(w) = settings.masonry_min_width_dp {
                    self.masonry_min_width_dp =
                        clamp_u16(w, MASONRY_MIN_WIDTH_MIN, MASONRY_MIN_WIDTH_MAX);
                }
                if let Some(s) = settings.grid_spacing_dp {
                    self.grid_spacing_dp = clamp_u16(s, GRID_SPACING_MIN, GRID_SPACING_MAX);
                }
                if let Some(r) = settings.corner_radius_dp {
                    self.corner_radius_dp = clamp_u16(r, CORNER_RADIUS_MIN, CORNER_RADIUS_MAX);
                }
                if let Some(off) = settings.density_offset {
                    self.density_offset = clamp_i8(off, DENSITY_OFFSET_MIN, DENSITY_OFFSET_MAX);
                }
                if let Some(raw) = settings.aspect_mode.as_deref() {
                    self.aspect_mode = CardAspectMode::parse_loose(raw);
                }
                if let Some(raw) = settings.info_style.as_deref() {
                    self.info_style = CardInfoStyle::parse_loose(raw);
                }
                if let Some(v) = settings.masonry_multi_image_carousel {
                    self.masonry_multi_image_carousel = v;
                }
                if let Some(v) = settings.card_drag_follow {
                    self.card_drag_follow = v;
                }
                if let Some(v) = settings.masonry_horizontal_mode {
                    self.masonry_horizontal_mode = v;
                }
                if let Some(v) = settings.masonry_magnifier {
                    self.masonry_magnifier = v;
                }
                if let Some(v) = settings.masonry_step_paging {
                    self.masonry_step_paging = v;
                }
                if let Some(v) = settings.masonry_weighted_wall {
                    self.masonry_weighted_wall = v;
                }
                if let Some(w) = settings.social_feed_min_width_dp {
                    self.social_feed_min_width_dp =
                        clamp_u16(w, SOCIAL_MIN_WIDTH_MIN, SOCIAL_MIN_WIDTH_MAX);
                }
                if let Some(t) = settings.social_multi_column_threshold_dp {
                    self.social_multi_column_threshold_dp =
                        clamp_u16(t, SOCIAL_MULTI_COLUMN_MIN, SOCIAL_MULTI_COLUMN_MAX);
                }
                if settings.merge_single_image_posts.is_some()
                    || settings.social_post_column_mode.is_some()
                {
                    let merge = settings
                        .merge_single_image_posts
                        .unwrap_or(self.social_arrangement.merge_single_image_posts());
                    let col = settings
                        .social_post_column_mode
                        .as_deref()
                        .unwrap_or(self.social_arrangement.column_mode_storage());
                    self.social_arrangement = SocialArrangement::from_storage(merge, col);
                }
                if let Some(v) = settings.social_horizontal_mode {
                    self.social_horizontal_mode = v;
                }
                if let Some(v) = settings.social_step_paging {
                    self.social_step_paging = v;
                }
                if let Some(raw) = settings.card_tag_display_mode.as_deref() {
                    self.card_tag_display_mode = CardTagDisplayMode::parse_loose(raw);
                } else if let Some(show) = settings.card_show_tags {
                    self.card_tag_display_mode = if show {
                        CardTagDisplayMode::All
                    } else {
                        CardTagDisplayMode::Off
                    };
                }
                if let Some(map) = settings.destination_layouts {
                    for (k, v) in map {
                        let clean = k.trim();
                        if !clean.is_empty() {
                            self.destination_layouts
                                .insert(clean.to_string(), FeedLayoutMode::parse_loose(&v));
                        }
                    }
                }
                if let Some(map) = settings.timelines {
                    for (k, v) in map {
                        let clean = k.trim();
                        if !clean.is_empty() {
                            self.timelines.insert(clean.to_string(), v.normalize());
                        }
                    }
                }
                Ok((*self != prev, None))
            }

            FeedDensityEvent::SetLayoutMode { destination, mode } => {
                let dest = clean_destination(destination);
                if let Some(d) = dest {
                    let prev_effective = self.layout_mode_for(Some(&d));
                    let changed_global = self.layout_mode != mode;
                    self.destination_layouts.insert(d, mode);
                    self.layout_mode = mode;
                    if prev_effective == mode && !changed_global {
                        return Ok((false, None));
                    }
                } else {
                    if self.layout_mode == mode {
                        return Ok((false, None));
                    }
                    self.layout_mode = mode;
                }
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.feedLayoutMode", json!(mode.storage_value())),
                    }),
                ))
            }

            FeedDensityEvent::ToggleLayoutMode { destination } => {
                let next = self.layout_mode_for(destination.as_deref()).toggled();
                self.apply(FeedDensityEvent::SetLayoutMode {
                    destination,
                    mode: next,
                })
            }

            FeedDensityEvent::SetMasonryMinWidthDp { width_dp } => {
                let clamped = clamp_u16(width_dp, MASONRY_MIN_WIDTH_MIN, MASONRY_MIN_WIDTH_MAX);
                if self.masonry_min_width_dp == clamped {
                    return Ok((false, None));
                }
                self.masonry_min_width_dp = clamped;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.cardMinWidthDp", json!(clamped)),
                    }),
                ))
            }

            FeedDensityEvent::SetGridSpacingDp { spacing_dp } => {
                let clamped = clamp_u16(spacing_dp, GRID_SPACING_MIN, GRID_SPACING_MAX);
                if self.grid_spacing_dp == clamped {
                    return Ok((false, None));
                }
                self.grid_spacing_dp = clamped;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.cardGridSpacingDp", json!(clamped)),
                    }),
                ))
            }

            FeedDensityEvent::SetCornerRadiusDp { radius_dp } => {
                let clamped = clamp_u16(radius_dp, CORNER_RADIUS_MIN, CORNER_RADIUS_MAX);
                if self.corner_radius_dp == clamped {
                    return Ok((false, None));
                }
                self.corner_radius_dp = clamped;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.cardCornerRadiusDp", json!(clamped)),
                    }),
                ))
            }

            FeedDensityEvent::SetDensityOffset { offset } => {
                let clamped = clamp_i8(offset, DENSITY_OFFSET_MIN, DENSITY_OFFSET_MAX);
                if self.density_offset == clamped {
                    return Ok((false, None));
                }
                self.density_offset = clamped;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.densityOffset", json!(clamped)),
                    }),
                ))
            }

            FeedDensityEvent::SetAspectMode { mode } => {
                if self.aspect_mode == mode {
                    return Ok((false, None));
                }
                self.aspect_mode = mode;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.cardAspectMode", json!(mode.storage_value())),
                    }),
                ))
            }

            FeedDensityEvent::SetInfoStyle { style } => {
                if self.info_style == style {
                    return Ok((false, None));
                }
                self.info_style = style;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.cardInfoStyle", json!(style.storage_value())),
                    }),
                ))
            }

            FeedDensityEvent::SetMasonryMultiImageCarousel { enabled } => {
                if self.masonry_multi_image_carousel == enabled {
                    return Ok((false, None));
                }
                self.masonry_multi_image_carousel = enabled;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.masonryMultiImageCarousel", json!(enabled)),
                    }),
                ))
            }

            FeedDensityEvent::SetCardDragFollow { enabled } => {
                if self.card_drag_follow == enabled {
                    return Ok((false, None));
                }
                self.card_drag_follow = enabled;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.cardDragFollow", json!(enabled)),
                    }),
                ))
            }

            FeedDensityEvent::SetMasonryHorizontalMode { enabled } => {
                if self.masonry_horizontal_mode == enabled {
                    return Ok((false, None));
                }
                self.masonry_horizontal_mode = enabled;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.masonryHorizontalMode", json!(enabled)),
                    }),
                ))
            }

            FeedDensityEvent::SetMasonryMagnifier { enabled } => {
                if self.masonry_magnifier == enabled {
                    return Ok((false, None));
                }
                self.masonry_magnifier = enabled;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.masonryHoverMagnifier", json!(enabled)),
                    }),
                ))
            }

            FeedDensityEvent::SetMasonryStepPaging { enabled } => {
                if self.masonry_step_paging == enabled {
                    return Ok((false, None));
                }
                self.masonry_step_paging = enabled;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.masonrySwipeStepScroll", json!(enabled)),
                    }),
                ))
            }

            FeedDensityEvent::SetMasonryWeightedWall { enabled } => {
                if self.masonry_weighted_wall == enabled {
                    return Ok((false, None));
                }
                self.masonry_weighted_wall = enabled;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.masonryWeightedWall", json!(enabled)),
                    }),
                ))
            }

            FeedDensityEvent::SetSocialFeedMinWidthDp { width_dp } => {
                let clamped = clamp_u16(width_dp, SOCIAL_MIN_WIDTH_MIN, SOCIAL_MIN_WIDTH_MAX);
                if self.social_feed_min_width_dp == clamped {
                    return Ok((false, None));
                }
                self.social_feed_min_width_dp = clamped;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.socialFeedMinWidthDp", json!(clamped)),
                    }),
                ))
            }

            FeedDensityEvent::SetSocialMultiColumnThresholdDp { threshold_dp } => {
                let clamped = clamp_u16(
                    threshold_dp,
                    SOCIAL_MULTI_COLUMN_MIN,
                    SOCIAL_MULTI_COLUMN_MAX,
                );
                if self.social_multi_column_threshold_dp == clamped {
                    return Ok((false, None));
                }
                self.social_multi_column_threshold_dp = clamped;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.socialMultiColumnThresholdDp", json!(clamped)),
                    }),
                ))
            }

            FeedDensityEvent::SetSocialArrangement { arrangement } => {
                if self.social_arrangement == arrangement {
                    return Ok((false, None));
                }
                self.social_arrangement = arrangement;
                let mut entries = BTreeMap::new();
                entries.insert(
                    "cards.mergeSingleImagePosts".into(),
                    json!(arrangement.merge_single_image_posts()),
                );
                if !matches!(arrangement, SocialArrangement::Merged) {
                    entries.insert(
                        "cards.socialPostColumnMode".into(),
                        json!(arrangement.column_mode_storage()),
                    );
                }
                Ok((true, Some(FeedDensityMutationEffect::PersistKv { entries })))
            }

            FeedDensityEvent::SetSocialHorizontalMode { enabled } => {
                if self.social_horizontal_mode == enabled {
                    return Ok((false, None));
                }
                self.social_horizontal_mode = enabled;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.socialHorizontalMode", json!(enabled)),
                    }),
                ))
            }

            FeedDensityEvent::SetSocialStepPaging { enabled } => {
                if self.social_step_paging == enabled {
                    return Ok((false, None));
                }
                self.social_step_paging = enabled;
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistKv {
                        entries: kv_one("cards.socialSwipeStepScroll", json!(enabled)),
                    }),
                ))
            }

            FeedDensityEvent::SetCardTagDisplayMode { mode } => {
                if self.card_tag_display_mode == mode {
                    return Ok((false, None));
                }
                self.card_tag_display_mode = mode;
                let mut entries = BTreeMap::new();
                entries.insert(
                    "cards.cardTagDisplayMode".into(),
                    json!(mode.storage_value()),
                );
                entries.insert("cards.cardShowTags".into(), json!(mode.shows_tags()));
                Ok((true, Some(FeedDensityMutationEffect::PersistKv { entries })))
            }

            FeedDensityEvent::SetTimelineConfig {
                destination,
                config,
            } => {
                let dest = destination.trim().to_string();
                let normalized = config.normalize();
                if self.timelines.get(&dest) == Some(&normalized) {
                    return Ok((false, None));
                }
                self.timelines.insert(dest.clone(), normalized.clone());
                Ok((
                    true,
                    Some(FeedDensityMutationEffect::PersistTimeline {
                        destination: dest,
                        config: normalized,
                    }),
                ))
            }

            FeedDensityEvent::ApplyTimelinePreset {
                destination,
                preset,
            } => {
                let config = TimelineConfig::from_preset(preset);
                self.apply(FeedDensityEvent::SetTimelineConfig {
                    destination,
                    config,
                })
            }

            FeedDensityEvent::Reset {
                destination,
                reset_timeline,
            } => {
                let dest = clean_destination(destination);
                let prev = self.clone();

                self.aspect_mode = CardAspectMode::Masonry;
                self.masonry_min_width_dp = MASONRY_MIN_WIDTH_DEFAULT;
                self.grid_spacing_dp = GRID_SPACING_DEFAULT;
                self.density_offset = DENSITY_OFFSET_DEFAULT;
                self.masonry_multi_image_carousel = true;
                self.card_drag_follow = true;
                self.masonry_step_paging = false;
                self.social_step_paging = false;
                self.social_feed_min_width_dp = SOCIAL_MIN_WIDTH_DEFAULT;
                self.social_multi_column_threshold_dp = SOCIAL_MULTI_COLUMN_DEFAULT;
                self.social_arrangement = SocialArrangement::Single;
                self.card_tag_display_mode = CardTagDisplayMode::Off;
                self.masonry_horizontal_mode = false;
                self.masonry_magnifier = false;
                self.social_horizontal_mode = false;
                self.masonry_weighted_wall = false;

                let mut entries = BTreeMap::new();
                entries.insert("cards.cardAspectMode".into(), json!("MASONRY"));
                entries.insert(
                    "cards.cardMinWidthDp".into(),
                    json!(MASONRY_MIN_WIDTH_DEFAULT),
                );
                entries.insert("cards.cardGridSpacingDp".into(), json!(GRID_SPACING_DEFAULT));
                entries.insert("cards.densityOffset".into(), json!(DENSITY_OFFSET_DEFAULT));
                entries.insert("cards.masonryMultiImageCarousel".into(), json!(true));
                entries.insert("cards.cardDragFollow".into(), json!(true));
                entries.insert("cards.masonrySwipeStepScroll".into(), json!(false));
                entries.insert("cards.socialSwipeStepScroll".into(), json!(false));
                entries.insert(
                    "cards.socialFeedMinWidthDp".into(),
                    json!(SOCIAL_MIN_WIDTH_DEFAULT),
                );
                entries.insert(
                    "cards.socialMultiColumnThresholdDp".into(),
                    json!(SOCIAL_MULTI_COLUMN_DEFAULT),
                );
                entries.insert("cards.socialPostColumnMode".into(), json!("SINGLE"));
                entries.insert("cards.mergeSingleImagePosts".into(), json!(false));
                entries.insert("cards.cardTagDisplayMode".into(), json!("OFF"));
                entries.insert("cards.cardShowTags".into(), json!(false));
                entries.insert("cards.masonryHorizontalMode".into(), json!(false));
                entries.insert("cards.masonryHoverMagnifier".into(), json!(false));
                entries.insert("cards.socialHorizontalMode".into(), json!(false));
                entries.insert("cards.masonryWeightedWall".into(), json!(false));

                let mut timeline_reset_dest = None;
                if reset_timeline && let Some(d) = dest {
                    let disabled = TimelineConfig::disabled();
                    self.timelines.insert(d.clone(), disabled);
                    timeline_reset_dest = Some(d);
                }

                let changed = *self != prev;
                let effect = if let Some(d) = timeline_reset_dest {
                    Some(FeedDensityMutationEffect::PersistKvAndTimeline {
                        entries,
                        destination: d,
                        config: TimelineConfig::disabled(),
                    })
                } else {
                    Some(FeedDensityMutationEffect::PersistKv { entries })
                };
                Ok((changed || effect.is_some(), effect))
            }
        }
    }

    pub fn view(&self) -> FeedDensityView {
        FeedDensityView {
            layout_mode: self.layout_mode,
            destination_layouts: self.destination_layouts.clone(),
            masonry_min_width_dp: self.masonry_min_width_dp,
            masonry_tier: classify_masonry_tier(self.masonry_min_width_dp),
            grid_spacing_dp: self.grid_spacing_dp,
            corner_radius_dp: self.corner_radius_dp,
            density_offset: self.density_offset,
            aspect_mode: self.aspect_mode,
            info_style: self.info_style,
            masonry_multi_image_carousel: self.masonry_multi_image_carousel,
            card_drag_follow: self.card_drag_follow,
            masonry_horizontal_mode: self.masonry_horizontal_mode,
            masonry_magnifier: self.masonry_magnifier,
            masonry_step_paging: self.masonry_step_paging,
            masonry_weighted_wall: self.masonry_weighted_wall,
            social_feed_min_width_dp: self.social_feed_min_width_dp,
            social_tier: classify_social_tier(self.social_feed_min_width_dp),
            social_multi_column_threshold_dp: self.social_multi_column_threshold_dp,
            social_arrangement: self.social_arrangement,
            social_horizontal_mode: self.social_horizontal_mode,
            social_step_paging: self.social_step_paging,
            card_tag_display_mode: self.card_tag_display_mode,
            card_show_tags: self.card_tag_display_mode.shows_tags(),
            timelines: self.timelines.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_and_tier_classification_match_flutter_original() {
        let state = FeedDensityState::default();
        let v = state.view();
        assert_eq!(v.layout_mode, FeedLayoutMode::Masonry);
        assert_eq!(v.masonry_min_width_dp, 210);
        assert_eq!(v.masonry_tier, DensityTier::Medium);
        assert_eq!(v.grid_spacing_dp, 12);
        assert_eq!(v.aspect_mode, CardAspectMode::Masonry);
        assert!(v.masonry_multi_image_carousel);
        assert!(v.card_drag_follow);
        assert!(!v.masonry_horizontal_mode);
        assert!(!v.masonry_magnifier);
        assert!(!v.masonry_step_paging);
        assert_eq!(v.social_feed_min_width_dp, 460);
        assert_eq!(v.social_tier, DensityTier::Medium);
        assert_eq!(v.social_multi_column_threshold_dp, 600);
        assert_eq!(v.social_arrangement, SocialArrangement::Single);
        assert_eq!(v.card_tag_display_mode, CardTagDisplayMode::Off);

        assert_eq!(classify_masonry_tier(140), DensityTier::Compact);
        assert_eq!(classify_masonry_tier(170), DensityTier::Compact);
        assert_eq!(classify_masonry_tier(171), DensityTier::Medium);
        assert_eq!(classify_masonry_tier(240), DensityTier::Medium);
        assert_eq!(classify_masonry_tier(241), DensityTier::Loose);

        assert_eq!(classify_social_tier(380), DensityTier::Compact);
        assert_eq!(classify_social_tier(381), DensityTier::Medium);
        assert_eq!(classify_social_tier(540), DensityTier::Medium);
        assert_eq!(classify_social_tier(541), DensityTier::Loose);
    }

    #[test]
    fn clamping_idempotency_and_reset_emit_exact_freya_kv() {
        let mut state = FeedDensityState::default();

        let (changed, eff) = state
            .apply(FeedDensityEvent::SetMasonryMinWidthDp { width_dp: 50 })
            .unwrap();
        assert!(changed);
        assert_eq!(state.masonry_min_width_dp, 140);
        assert!(matches!(eff, Some(FeedDensityMutationEffect::PersistKv { .. })));

        let (changed, eff) = state
            .apply(FeedDensityEvent::SetMasonryMinWidthDp { width_dp: 100 })
            .unwrap();
        assert!(!changed);
        assert!(eff.is_none());

        let (changed, eff) = state
            .apply(FeedDensityEvent::SetSocialArrangement {
                arrangement: SocialArrangement::Merged,
            })
            .unwrap();
        assert!(changed);
        match eff {
            Some(FeedDensityMutationEffect::PersistKv { entries }) => {
                assert_eq!(entries.get("cards.mergeSingleImagePosts"), Some(&json!(true)));
            }
            _ => panic!("expected PersistKv"),
        }

        let (changed, eff) = state
            .apply(FeedDensityEvent::ApplyTimelinePreset {
                destination: "following".into(),
                preset: TimelinePreset::DailyFollow,
            })
            .unwrap();
        assert!(changed);
        assert!(matches!(
            eff,
            Some(FeedDensityMutationEffect::PersistTimeline { .. })
        ));
        assert_eq!(
            state
                .timelines
                .get("following")
                .and_then(|c| c.matched_preset()),
            Some(TimelinePreset::DailyFollow)
        );

        let (changed, eff) = state
            .apply(FeedDensityEvent::Reset {
                destination: Some("following".into()),
                reset_timeline: true,
            })
            .unwrap();
        assert!(changed);
        assert_eq!(state.masonry_min_width_dp, 210);
        assert_eq!(state.grid_spacing_dp, 12);
        assert_eq!(state.social_arrangement, SocialArrangement::Single);
        assert_eq!(state.card_tag_display_mode, CardTagDisplayMode::Off);
        assert!(!state.timelines.get("following").unwrap().enabled);
        match eff {
            Some(FeedDensityMutationEffect::PersistKvAndTimeline {
                entries,
                destination,
                config,
            }) => {
                assert_eq!(destination, "following");
                assert!(!config.enabled);
                assert_eq!(entries.get("cards.cardMinWidthDp"), Some(&json!(210)));
                assert_eq!(entries.get("cards.socialPostColumnMode"), Some(&json!("SINGLE")));
                assert_eq!(entries.get("cards.cardTagDisplayMode"), Some(&json!("OFF")));
            }
            _ => panic!("expected PersistKvAndTimeline"),
        }
    }

    #[test]
    fn empty_timeline_destination_is_rejected() {
        let mut state = FeedDensityState::default();
        let err = state.apply(FeedDensityEvent::ApplyTimelinePreset {
            destination: "   ".into(),
            preset: TimelinePreset::ArtistChronicle,
        });
        assert!(err.is_err());
    }
}
