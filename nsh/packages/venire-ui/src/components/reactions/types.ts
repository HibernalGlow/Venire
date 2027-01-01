/**
 * Shared TypeScript contracts for Venire Emoji Reactions, Radial Wheel, Rating,
 * Keep ("暂存") Linkage, and Custom Wheel Settings.
 *
 * Mirrors `core/venire_state_core/src/domain/reactions.rs` (Crux 0.20).
 */

export type ReactionSubject = "artwork" | "artist";

export interface ReactionEmoji {
  readonly emojiId: string;
  readonly glyph: string;
  readonly imageRef: string;
  readonly label: string;
  readonly groupKey: string;
  readonly builtin: boolean;
  readonly sortOrder: number;
  readonly equivalentTag?: string | null;
}

export interface ReactionWheelConfig {
  readonly innerSlotIds: readonly string[];
  readonly secondRingEnabled: boolean;
  readonly outerSlotIds: readonly string[];
  readonly innerRadius: number;
  readonly outerRingOffset: number;
  readonly slotSize: number;
  readonly deadzoneRadius: number;
  readonly longPressDelayMs: number;
  readonly hapticsEnabled: boolean;
  readonly showSlotLabels: boolean;
  readonly useTwitterEmojiFont: boolean;
}

export interface SubjectReactionState {
  readonly subject: ReactionSubject;
  readonly subjectKey: string;
  readonly emojiIds: readonly string[];
  readonly rating?: number | null;
  readonly isKept: boolean;
  readonly explicitKeep: boolean;
}

export interface ReactionUndoEntry {
  readonly token: string;
  readonly subject: ReactionSubject;
  readonly subjectKey: string;
  readonly previous: SubjectReactionState;
  readonly summary: string;
  readonly autoExitedKeep: boolean;
}

export interface ReactionsView {
  readonly wheelConfig: ReactionWheelConfig;
  readonly wheelConfigJson: string;
  readonly autoBookmarkOnReact: boolean;
  readonly activeSlotCount: number;
  readonly catalog: readonly ReactionEmoji[];
  readonly recentArtworkIds: readonly string[];
  readonly recentArtistIds: readonly string[];
  readonly trackedSubjectCount: number;
  readonly lastUndo?: ReactionUndoEntry | null;
}

export interface WheelPoint {
  readonly x: number;
  readonly y: number;
}

export interface WheelRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface WheelSlotLayout {
  readonly ring: number;
  readonly index: number;
  readonly angleRad: number;
  readonly sweepRad: number;
  readonly startRadius: number;
  readonly endRadius: number;
  readonly center: WheelPoint;
}

export interface WheelLayout {
  readonly origin: WheelPoint;
  readonly isInwardFan: boolean;
  readonly hubRadius: number;
  readonly innerSlots: readonly WheelSlotLayout[];
  readonly outerSlots: readonly WheelSlotLayout[];
  readonly shortcutSlots: readonly WheelSlotLayout[];
  readonly ratingBarRect?: WheelRect | null;
  readonly ratingClearRect?: WheelRect | null;
  readonly ratingOnLeft: boolean;
}

export interface WheelLayoutInput {
  readonly anchorX: number;
  readonly anchorY: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly innerCount: number;
  readonly outerCount?: number;
  readonly shortcutCount?: number;
  readonly hasRatingBar?: boolean;
  readonly edgePadding?: number;
}

export type WheelHitResult =
  | { readonly kind: "none" }
  | { readonly kind: "slot"; readonly ring: number; readonly index: number }
  | { readonly kind: "rating_bar"; readonly rating: number }
  | { readonly kind: "rating_clear" };

export interface UpsertCustomEmojiInput {
  readonly emojiId?: string | null;
  readonly glyph: string;
  readonly imageRef?: string;
  readonly label: string;
  readonly groupKey: string;
  readonly equivalentTag?: string | null;
  readonly sortOrder?: number | null;
}

export interface WheelGeometryPatch {
  readonly innerRadius?: number;
  readonly outerRingOffset?: number;
  readonly slotSize?: number;
  readonly deadzoneRadius?: number;
  readonly longPressDelayMs?: number;
}

export type WheelOptionKey =
  | "secondRingEnabled"
  | "showSlotLabels"
  | "useTwitterEmojiFont"
  | "hapticsEnabled";

export interface ReactionController {
  readonly glyphSources?: (glyph:string) => readonly string[];
  readonly shortcuts?: (subject:ReactionSubject) => readonly string[];
  readonly account?: () => number;
  readonly subjectError?: (subject:ReactionSubject,key:string) => string | null;
  readonly lastError?: () => string | null;
  readonly artworkKey?: (id: string) => string;
  readonly view: () => ReactionsView;
  readonly revision: () => number;
  readonly subjectState: (subject: ReactionSubject, subjectKey: string) => SubjectReactionState;
  readonly computeLayout: (input: WheelLayoutInput, config?: ReactionWheelConfig) => WheelLayout;
  readonly hitTest: (
    pointer: WheelPoint,
    layout: WheelLayout,
    canClearRating: boolean,
    config?: ReactionWheelConfig,
    pressOrigin?: WheelPoint,
  ) => WheelHitResult;
  readonly toggleReaction: (subject: ReactionSubject, subjectKey: string, emojiId: string) => void;
  readonly setRating: (subject: ReactionSubject, subjectKey: string, rating: number | null) => void;
  readonly toggleExplicitKeep: (subjectKey: string, kept: boolean) => void;
  readonly setWheelOption: (option: WheelOptionKey, enabled: boolean) => void;
  readonly setAutoBookmarkOnReact: (enabled: boolean) => void;
  readonly setRingSlotCount: (isOuter: boolean, count: number) => void;
  readonly assignRingSlot: (isOuter: boolean, index: number, emojiId: string) => void;
  readonly setWheelGeometry: (patch: WheelGeometryPatch) => void;
  readonly resetWheelConfig: () => void;
  readonly upsertCustomEmoji: (input: UpsertCustomEmojiInput) => void;
  readonly deleteCustomEmoji: (emojiId: string) => void;
  readonly reorderCatalog: (orderedIds: readonly string[]) => void;
  readonly undoLast: () => void;
}

export const REACTION_CANONICAL_GROUPS: readonly {
  readonly key: string;
  readonly label: string;
}[] = [
  { key: "favorite", label: "喜爱" },
  { key: "style", label: "画风" },
  { key: "composition", label: "构图" },
  { key: "color", label: "色彩" },
  { key: "mood", label: "情绪" },
  { key: "use", label: "用途" },
  { key: "other", label: "其他" },
];

export function reactionGroupLabel(groupKey: string): string {
  return REACTION_CANONICAL_GROUPS.find((g) => g.key === groupKey)?.label ?? "其他";
}

export const QUICK_CUSTOM_EMOJI_GLYPHS: readonly string[] = [
  "🌟", "💎", "👑", "🦋", "🌙", "☀️", "⚡", "❄️",
  "🎵", "🎬", "📷", "🖌️", "🎭", "💌", "🏆", "🔖",
  "🌈", "🍀", "🍒", "☕", "🐾", "🦊", "🐉", "🌸",
];

export const DEFAULT_REACTION_WHEEL_CONFIG: ReactionWheelConfig = {
  innerSlotIds: ["heart", "fire", "style", "comp", "pin", "later"],
  secondRingEnabled: false,
  outerSlotIds: ["color", "dark", "laugh", "touch", "world", "story"],
  innerRadius: 78,
  outerRingOffset: 54,
  slotSize: 44,
  deadzoneRadius: 26,
  longPressDelayMs: 160,
  hapticsEnabled: true,
  showSlotLabels: true,
  useTwitterEmojiFont: true,
};

export const BUILTIN_REACTION_EMOJIS: readonly ReactionEmoji[] = [
  { emojiId: "heart", glyph: "❤️", imageRef: "", label: "喜欢", groupKey: "favorite", builtin: true, sortOrder: 0 },
  { emojiId: "fire", glyph: "🔥", imageRef: "", label: "强烈", groupKey: "favorite", builtin: true, sortOrder: 1 },
  { emojiId: "style", glyph: "🎨", imageRef: "", label: "画风", groupKey: "style", builtin: true, sortOrder: 2 },
  { emojiId: "comp", glyph: "✨", imageRef: "", label: "构图", groupKey: "composition", builtin: true, sortOrder: 3 },
  { emojiId: "color", glyph: "🌸", imageRef: "", label: "色彩", groupKey: "color", builtin: true, sortOrder: 4 },
  { emojiId: "pin", glyph: "📌", imageRef: "", label: "重看", groupKey: "use", builtin: true, sortOrder: 5 },
  { emojiId: "laugh", glyph: "😂", imageRef: "", label: "好笑", groupKey: "mood", builtin: true, sortOrder: 6 },
  { emojiId: "touch", glyph: "😢", imageRef: "", label: "触动", groupKey: "mood", builtin: true, sortOrder: 7 },
  { emojiId: "dark", glyph: "🖤", imageRef: "", label: "暗黑", groupKey: "color", builtin: true, sortOrder: 8 },
  { emojiId: "world", glyph: "🧠", imageRef: "", label: "设定", groupKey: "other", builtin: true, sortOrder: 9 },
  { emojiId: "story", glyph: "📖", imageRef: "", label: "剧情", groupKey: "other", builtin: true, sortOrder: 10 },
  { emojiId: "later", glyph: "⏳", imageRef: "", label: "待定", groupKey: "use", builtin: true, sortOrder: 11 },
];

export const EMPTY_REACTIONS_VIEW: ReactionsView = {
  wheelConfig: DEFAULT_REACTION_WHEEL_CONFIG,
  wheelConfigJson: JSON.stringify(DEFAULT_REACTION_WHEEL_CONFIG),
  autoBookmarkOnReact: false,
  activeSlotCount: 6,
  catalog: BUILTIN_REACTION_EMOJIS,
  recentArtworkIds: [],
  recentArtistIds: [],
  trackedSubjectCount: 0,
  lastUndo: null,
};
