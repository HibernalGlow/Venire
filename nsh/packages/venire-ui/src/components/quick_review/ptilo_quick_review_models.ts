/**
 * Pure models and rules for `quick_review/`
 * (`vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart`
 * and `ptilo_quick_review_chrome.dart`).
 */

export type QuickReviewDialActionId =
  | "complete_batch"
  | "next_batch"
  | "previous_batch"
  | "open_bubbles"
  | "end_batch"
  | "toggle_layout"
  | "open_settings"
  | "open_emoji_reaction"
  | "none";

export interface QuickReviewDialActionDef {
  readonly storageKey: QuickReviewDialActionId;
  readonly label: string;
}

export const QUICK_REVIEW_DIAL_ACTIONS: readonly QuickReviewDialActionDef[] = [
  { storageKey: "complete_batch", label: "完成本批" },
  { storageKey: "next_batch", label: "下一批" },
  { storageKey: "previous_batch", label: "上一批" },
  { storageKey: "open_bubbles", label: "打开气泡" },
  { storageKey: "end_batch", label: "结束批次" },
  { storageKey: "toggle_layout", label: "切换布局" },
  { storageKey: "open_settings", label: "回顾设置" },
  { storageKey: "open_emoji_reaction", label: "Emoji 评价" },
  { storageKey: "none", label: "无操作" },
];

export function quickReviewDialActionFromStorage(
  raw: string | null | undefined,
  fallback: QuickReviewDialActionId,
): QuickReviewDialActionId {
  const hit = QUICK_REVIEW_DIAL_ACTIONS.find((a) => a.storageKey === raw);
  return hit ? hit.storageKey : fallback;
}

export function quickReviewDialActionLabel(action: QuickReviewDialActionId): string {
  return QUICK_REVIEW_DIAL_ACTIONS.find((a) => a.storageKey === action)?.label ?? action;
}

export type QuickReviewDialPlacement = "auto" | "bottom_bar" | "left_dial" | "right_dial";

export function resolveQuickReviewDialPlacement(
  placement: QuickReviewDialPlacement,
  isPhone: boolean,
): Exclude<QuickReviewDialPlacement, "auto"> {
  if (placement === "auto") return isPhone ? "right_dial" : "bottom_bar";
  return placement;
}

export interface PtiloQuickReviewControlConfig {
  readonly placement: QuickReviewDialPlacement;
  readonly tapAction: QuickReviewDialActionId;
  readonly horizontalAction: QuickReviewDialActionId;
  readonly diagonalAction: QuickReviewDialActionId;
  readonly upAction: QuickReviewDialActionId;
  readonly extraAction: QuickReviewDialActionId;
  readonly radius: number;
  readonly buttonSize: number;
  readonly longPressDelayMs: number;
  readonly hapticsEnabled: boolean;
}

export const DEFAULT_QUICK_REVIEW_CONTROL_CONFIG: PtiloQuickReviewControlConfig = {
  placement: "auto",
  tapAction: "complete_batch",
  horizontalAction: "next_batch",
  diagonalAction: "open_bubbles",
  upAction: "previous_batch",
  extraAction: "end_batch",
  radius: 92.0,
  buttonSize: 52.0,
  longPressDelayMs: 140,
  hapticsEnabled: true,
};

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
  return Math.max(min, Math.min(max, n));
}

/** 1:1 port of `PtiloQuickReviewControlConfig.fromJson`. */
export function parseQuickReviewControlConfig(
  raw: Record<string, unknown> | null | undefined,
): PtiloQuickReviewControlConfig {
  const d = DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  if (!raw) return d;
  const p = raw.placement;
  const placement: QuickReviewDialPlacement =
    p === "bottom_bar" || p === "left_dial" || p === "right_dial" || p === "auto"
      ? p
      : d.placement;
  return {
    placement,
    tapAction: quickReviewDialActionFromStorage(raw.tap as string | undefined, d.tapAction),
    horizontalAction: quickReviewDialActionFromStorage(
      raw.horizontal as string | undefined,
      d.horizontalAction,
    ),
    diagonalAction: quickReviewDialActionFromStorage(
      raw.diagonal as string | undefined,
      d.diagonalAction,
    ),
    upAction: quickReviewDialActionFromStorage(raw.up as string | undefined, d.upAction),
    extraAction: quickReviewDialActionFromStorage(
      (raw.extra ?? raw.longPress) as string | undefined,
      d.extraAction,
    ),
    radius: clampNum(raw.radius, d.radius, 72.0, 128.0),
    buttonSize: clampNum(raw.buttonSize, d.buttonSize, 42.0, 64.0),
    longPressDelayMs: Math.round(clampNum(raw.longPressDelayMs, d.longPressDelayMs, 60, 400)),
    hapticsEnabled:
      typeof raw.hapticsEnabled === "boolean" ? raw.hapticsEnabled : d.hapticsEnabled,
  };
}

export interface QuickReviewDialAvailabilityInput {
  readonly enabled: boolean;
  readonly hasActiveBatch: boolean;
  readonly canGoPreviousBatch: boolean;
}

/** 1:1 port of `PtiloQuickReviewControlDial._isActionAvailable` (L396-412). */
export function isQuickReviewDialActionAvailable(
  action: QuickReviewDialActionId,
  state: QuickReviewDialAvailabilityInput,
): boolean {
  if (action === "none") return false;
  if (
    !state.enabled &&
    action !== "open_bubbles" &&
    action !== "open_settings" &&
    action !== "toggle_layout"
  ) {
    return false;
  }
  switch (action) {
    case "previous_batch":
      return state.hasActiveBatch && state.canGoPreviousBatch;
    case "complete_batch":
    case "next_batch":
    case "end_batch":
    case "open_emoji_reaction":
      return state.hasActiveBatch;
    default:
      return true;
  }
}

export interface QuickReviewHeaderState {
  readonly hasActiveBatch: boolean;
  readonly reviewedCount: number;
  readonly totalItemCount: number;
  readonly batchIndex: number;
  readonly batchHistoryCount: number;
  readonly busy: boolean;
  readonly hasAccount: boolean;
  readonly sourceLabel?: string | null;
  readonly mediaLabel: string;
  readonly preferenceSourceLabel: string;
}

export interface QuickReviewStartCardState {
  readonly mediaLabel: string;
  readonly sourceLabel?: string | null;
  readonly preferenceSourceLabel: string;
  readonly batchSize: number;
  readonly filterRead: boolean;
  readonly includePartialImages: boolean;
  readonly hasAccount: boolean;
  readonly canGoPreviousBatch: boolean;
  readonly enabled: boolean;
  readonly error?: string | null;
}
