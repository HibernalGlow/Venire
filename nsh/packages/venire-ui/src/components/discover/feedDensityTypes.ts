/**
 * Shared TypeScript contracts for Waterfall / Social Feed Density, Card Tag Display,
 * and Per-Destination Timeline Grouping (`core/venire_state_core::domain::feed_density`).
 */

export type FeedLayoutMode = "masonry" | "stream";
export type CardAspectMode = "masonry" | "square" | "portrait" | "landscape";
export type CardInfoStyle = "overlay" | "below" | "minimal";
export type SocialArrangement = "single" | "double" | "merged";
export type CardTagDisplayMode = "off" | "favorites_only" | "all";
export type DensityTier = "compact" | "medium" | "loose";

export type TimelineAxis = "publishedAt" | "bookmarkedAt" | "ingestedAt";
export type TimelineGranularity =
  | "smartRelative"
  | "day"
  | "week"
  | "month"
  | "quarter"
  | "year"
  | "burst";
export type TimelineOrder = "descending" | "ascending";
export type TimelineSubGroup = "none" | "artist" | "source" | "mediaKind" | "series";
export type TimelineSubGroupLayout = "inheritFeed" | "horizontalSwimlane";
export type TimelineIntraSort = "preserveOrder" | "timeDesc" | "timeAsc" | "popularityDesc";
export type TimelinePreset = "off" | "dailyFollow" | "artistChronicle" | "monthlyHighlights";

export interface TimelineConfig {
  readonly enabled: boolean;
  readonly axis: TimelineAxis;
  readonly granularity: TimelineGranularity;
  readonly order: TimelineOrder;
  readonly subGroup: TimelineSubGroup;
  readonly subGroupLayout: TimelineSubGroupLayout;
  readonly collapseAfter: number | null;
  readonly intraSort: TimelineIntraSort;
}

export interface FeedDensityViewModel {
  readonly layout_mode: FeedLayoutMode;
  readonly destination_layouts: Readonly<Record<string, FeedLayoutMode>>;
  readonly masonry_min_width_dp: number;
  readonly masonry_tier: DensityTier;
  readonly grid_spacing_dp: number;
  readonly corner_radius_dp: number;
  readonly density_offset: number;
  readonly aspect_mode: CardAspectMode;
  readonly info_style: CardInfoStyle;
  readonly masonry_multi_image_carousel: boolean;
  readonly card_drag_follow: boolean;
  readonly masonry_horizontal_mode: boolean;
  readonly masonry_magnifier: boolean;
  readonly masonry_step_paging: boolean;
  readonly masonry_weighted_wall: boolean;
  readonly social_feed_min_width_dp: number;
  readonly social_tier: DensityTier;
  readonly social_multi_column_threshold_dp: number;
  readonly social_arrangement: SocialArrangement;
  readonly social_horizontal_mode: boolean;
  readonly social_step_paging: boolean;
  readonly card_tag_display_mode: CardTagDisplayMode;
  readonly card_show_tags: boolean;
  readonly timelines: Readonly<Record<string, TimelineConfig>>;
}

export function densityTierLabel(tier: DensityTier, isEn = false): string {
  if (tier === "compact") return isEn ? "Compact" : "紧凑";
  if (tier === "medium") return isEn ? "Medium" : "适中";
  return isEn ? "Loose" : "宽松";
}

export function matchTimelinePreset(cfg: TimelineConfig): TimelinePreset | null {
  if (!cfg.enabled) return "off";
  if (
    cfg.axis === "publishedAt" &&
    cfg.granularity === "smartRelative" &&
    cfg.order === "descending" &&
    cfg.subGroup === "artist" &&
    cfg.subGroupLayout === "inheritFeed" &&
    cfg.collapseAfter === 6 &&
    cfg.intraSort === "timeDesc"
  ) {
    return "dailyFollow";
  }
  if (
    cfg.axis === "publishedAt" &&
    cfg.granularity === "month" &&
    cfg.order === "descending" &&
    cfg.subGroup === "none" &&
    cfg.subGroupLayout === "inheritFeed" &&
    cfg.collapseAfter === null &&
    cfg.intraSort === "timeDesc"
  ) {
    return "artistChronicle";
  }
  if (
    cfg.axis === "publishedAt" &&
    cfg.granularity === "month" &&
    cfg.order === "descending" &&
    cfg.subGroup === "none" &&
    cfg.subGroupLayout === "inheritFeed" &&
    cfg.collapseAfter === null &&
    cfg.intraSort === "popularityDesc"
  ) {
    return "monthlyHighlights";
  }
  return null;
}
