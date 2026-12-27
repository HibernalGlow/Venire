/**
 * Motion inventory for Ptilo Tag Cluster & Spotlight Article Cards
 * (`ptilo_feed_tag_and_article_cards.dart`).
 */

export const PTILO_TAG_ARTICLE_MOTION = {
  hoverLift: {
    durationMs: 180,
    curve: "cubic-bezier(0.20, 0.00, 0.00, 1.00)",
    maxLiftPx: -4,
  },
} as const;

/**
 * Evaluates emphasized-decelerate progress `[0..1]` for hover lift
 * matching `Curves.easeOutCubic` / M3E fast spatial easing.
 */
export function evalArticleHoverLift(elapsedMs: number, durationMs = 180): number {
  const t = Math.max(0, Math.min(1, elapsedMs / durationMs));
  return 1 - Math.pow(1 - t, 3);
}
