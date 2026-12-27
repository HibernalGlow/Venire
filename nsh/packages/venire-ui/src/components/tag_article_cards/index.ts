/**
 * Re-exports `PtiloTrendingTagCard` from `../cards` as `PtiloHotTagClusterCard`
 * (single source of truth, zero duplicate code) alongside the newly migrated
 * `PtiloSpotlightArticleCard`.
 */

export {
  PtiloTrendingTagCard as PtiloHotTagClusterCard,
  type PtiloTagAccentFamily as PtiloClusterAccent,
  type PtiloTrendingTagCardProps as PtiloHotTagClusterCardProps,
} from "../cards";
export {
  PtiloSpotlightArticleCard,
  type PtiloSpotlightArticleCardProps,
  type PtiloSpotlightArticleData,
} from "./PtiloSpotlightArticleCard";
export {
  evalArticleHoverLift,
  PTILO_TAG_ARTICLE_MOTION,
} from "./PtiloTagArticleMotion";
