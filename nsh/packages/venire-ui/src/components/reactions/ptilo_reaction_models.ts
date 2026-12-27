/**
 * Pure models and helpers for NSH AST Group F (`reactions/`).
 *
 * Grounded 1:1 in:
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_rating_bar.dart#L14-L39`
 * - `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_rating_widgets.dart`
 * - `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_filter_section.dart`
 */

export type PtiloReactionSubject = "artwork" | "artist";
export type PtiloReactionMatchMode = "any" | "all" | "exclude";
export type PtiloReactionKeepScope = "all" | "plain_keep_only" | "reacted_only";
export type PtiloReactionRatingScope = "all" | "rated_only" | "unrated_only";

export interface PtiloReactionEmojiSpec {
  readonly emojiId: string;
  readonly glyph: string;
  readonly label: string;
  readonly isDeleted?: boolean;
}

export const PTILO_DEFAULT_REACTION_EMOJIS: readonly PtiloReactionEmojiSpec[] = [
  { emojiId: "fire", glyph: "🔥", label: "强烈" },
  { emojiId: "art", glyph: "🎨", label: "画风" },
  { emojiId: "sparkle", glyph: "✨", label: "氛围" },
  { emojiId: "heart", glyph: "❤️", label: "心动" },
];

/**
 * Formats a `0.0`–`10.0` rating (`"8.6"`, full 10 as `"10"`); `null` stays `null`.
 * 1:1 port of `formatVenireRating` in `venire_rating_bar.dart#L14-L19`.
 */
export function formatVenireRating(rating: number | null | undefined): string | null {
  if (rating == null || !Number.isFinite(rating)) return null;
  const clamped = Math.max(0, Math.min(10, rating));
  const tenths = Math.round(clamped * 10);
  if (tenths >= 100) return "10";
  return `${Math.floor(tenths / 10)}.${tenths % 10}`;
}

/**
 * Snaps a raw score into `[0.0, 10.0]` in `0.1` increments.
 * 1:1 port of `snapVenireRating` in `venire_rating_bar.dart#L22-L25`.
 */
export function snapVenireRating(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  const clamped = Math.max(0, Math.min(10, raw));
  return Math.round(clamped * 10) / 10;
}

/**
 * Maps a local vertical coordinate (`0` = top = `10.0`, `height` = bottom = `0.0`).
 * 1:1 port of `venireRatingAtVertical` in `venire_rating_bar.dart#L28-L31`.
 */
export function venireRatingAtVertical(localY: number, height: number): number {
  if (height <= 0) return 0;
  return snapVenireRating((1 - localY / height) * 10);
}

/**
 * Maps a local horizontal coordinate (`0` = left = `0.0`, `width` = right = `10.0`).
 * 1:1 port of `venireRatingAtHorizontal` in `venire_rating_bar.dart#L34-L37`.
 */
export function venireRatingAtHorizontal(localX: number, width: number): number {
  if (width <= 0) return 0;
  return snapVenireRating((localX / width) * 10);
}

/** Immutable toggle helper matching `PtiloReactionFilterSection._toggleId`. */
export function toggleReactionEmojiId(
  current: readonly string[],
  emojiId: string,
): readonly string[] {
  const exists = current.includes(emojiId);
  if (exists) return current.filter((id) => id !== emojiId);
  return [...current, emojiId];
}
