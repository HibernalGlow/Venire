/**
 * Re-exports the canonical 1:1 Flutter-parity `PtiloFeedDensityPanel` and
 * `PtiloFeedDensityPopover` backed by Crux Rust (`core/venire_state_core::domain::feed_density`).
 *
 * Replaces the legacy V28/V29 stub that drifted from
 * `vendor/ptilo/flutter/lib/features/dialogs/ptilo_feed_density_popover.dart`.
 */

export {
  PtiloFeedDensityPanel,
  PtiloFeedDensityPopover,
  type PtiloFeedDensityPanelCallbacks,
  type PtiloFeedDensityPanelProps,
  type PtiloFeedDensityPopoverProps,
} from "../discover/PtiloFeedDensityPanel";
export {
  PtiloFeedTimelineSection,
  type PtiloFeedTimelineSectionProps,
} from "../discover/PtiloFeedTimelineSection";
export {
  densityTierLabel,
  matchTimelinePreset,
  type CardAspectMode,
  type CardInfoStyle,
  type CardTagDisplayMode,
  type DensityTier,
  type FeedDensityViewModel,
  type FeedLayoutMode,
  type SocialArrangement,
  type TimelineAxis,
  type TimelineConfig,
  type TimelineGranularity,
  type TimelineIntraSort,
  type TimelineOrder,
  type TimelinePreset,
  type TimelineSubGroup,
  type TimelineSubGroupLayout,
} from "../discover/feedDensityTypes";
