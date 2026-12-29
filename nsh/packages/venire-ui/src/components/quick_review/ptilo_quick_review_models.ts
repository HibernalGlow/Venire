/**
 * Pure models and rules for `quick_review/`
 * (`vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart`,
 * `ptilo_quick_review_presentation.dart`, and
 * `flutter/packages/venire_design_system/lib/src/ui/venire_control_dial.dart`).
 */

/** Canonical KV keys matching original Flutter / Rust SQLite `ptilo_settings_kv`. */
export const QUICK_REVIEW_STORAGE_KEYS = {
  controlConfig: "quickReview.controlConfig",
  presentation: "quickReview.presentation",
  legacyLayout: "quickReview.layout",
  legacyUseStackMode: "ptiloExtensions.quickReviewUseStackMode",
  autoAdvance: "ptiloExtensions.completeBatchAdvances",
  autoEnterReview: "quickReview.autoEnterReview",
} as const;

/** Legacy SharedPreferences fallback keys (`ptilo_quick_review_control_dial.dart:192-195`). */
export const QUICK_REVIEW_LEGACY_PREFS_KEYS = {
  controlConfig: "ptilo.quick_review.control_config.v1",
  autoAdvance: "ptilo.quick_review.auto_advance.v1",
  autoEnterReview: "ptilo.quick_review.auto_enter_review.v1",
  feedLayout: "ptilo.quick_review.feed_layout.v1",
} as const;

/** Canonical JSON field names in `quickReview.controlConfig` (`VenireControlDialBindings.toJson`). */
export const QUICK_REVIEW_CONTROL_CONFIG_KEYS = [
  "placement",
  "tap",
  "radialActions",
  "radius",
  "buttonSize",
  "longPressDelayMs",
  "hapticsEnabled",
  "barDisplayMode",
] as const;

/** Legacy 4-slot JSON field names (`PtiloQuickReviewControlConfig.toJson` / `fromJson`). */
export const QUICK_REVIEW_CONTROL_CONFIG_LEGACY_KEYS = [
  "horizontal",
  "diagonal",
  "up",
  "extra",
] as const;

export const QUICK_REVIEW_MIN_RADIAL_SLOTS = 1;
export const QUICK_REVIEW_MAX_RADIAL_SLOTS = 8;

export type QuickReviewPresentationMode = "stack" | "masonry" | "grid" | "social";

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
  readonly defaultShortcut?: string;
}

export const QUICK_REVIEW_DIAL_ACTIONS: readonly QuickReviewDialActionDef[] = [
  { storageKey: "complete_batch", label: "完成本批", defaultShortcut: "Enter" },
  { storageKey: "next_batch", label: "下一批", defaultShortcut: "ArrowRight" },
  { storageKey: "previous_batch", label: "上一批", defaultShortcut: "ArrowLeft" },
  { storageKey: "open_bubbles", label: "打开气泡", defaultShortcut: "b" },
  { storageKey: "end_batch", label: "结束批次", defaultShortcut: "Escape" },
  { storageKey: "toggle_layout", label: "切换布局", defaultShortcut: "l" },
  { storageKey: "open_settings", label: "回顾设置", defaultShortcut: "," },
  { storageKey: "open_emoji_reaction", label: "Emoji 评价", defaultShortcut: "e" },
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

/**
 * 1:1 port of `VenireControlDialPlacement`.
 * Legacy short aliases (`bottom_bar`, `left_dial`, `right_dial`) are accepted on parse.
 */
export type QuickReviewDialPlacement =
  | "auto"
  | "dial_bottom_right"
  | "dial_bottom_left"
  | "bar_bottom_center"
  | "bar_bottom_left"
  | "bar_bottom_right";

export type QuickReviewDialPlacementShort = Exclude<QuickReviewDialPlacement, "auto">;

export const QUICK_REVIEW_PLACEMENT_OPTIONS: readonly {
  readonly id: QuickReviewDialPlacement;
  readonly label: string;
  readonly shortLabel: string;
}[] = [
  { id: "auto", label: "自动（移动左下轮盘 / 桌面展开条）", shortLabel: "自动" },
  { id: "dial_bottom_right", label: "右下角轮盘", shortLabel: "右下轮盘" },
  { id: "dial_bottom_left", label: "左下角轮盘", shortLabel: "左下轮盘" },
  { id: "bar_bottom_center", label: "底部展开条", shortLabel: "底部展开" },
  { id: "bar_bottom_left", label: "左下紧凑条", shortLabel: "左下紧凑" },
  { id: "bar_bottom_right", label: "右下紧凑条", shortLabel: "右下紧凑" },
];

export type QuickReviewBarDisplayMode = "expanded" | "iconOnly" | "selectedLabel";

export const QUICK_REVIEW_BAR_DISPLAY_MODES: readonly {
  readonly id: QuickReviewBarDisplayMode;
  readonly label: string;
}[] = [
  { id: "expanded", label: "图标加文字" },
  { id: "iconOnly", label: "只显示图标" },
  { id: "selectedLabel", label: "仅选中展开" },
];

export function normalizeQuickReviewDialPlacement(
  raw: unknown,
  fallback: QuickReviewDialPlacement = "auto",
): QuickReviewDialPlacement {
  switch (raw) {
    case "auto":
    case "dial_bottom_right":
    case "dial_bottom_left":
    case "bar_bottom_center":
    case "bar_bottom_left":
    case "bar_bottom_right":
      return raw;
    // Legacy aliases from earlier NSH drafts
    case "right_dial":
      return "dial_bottom_right";
    case "left_dial":
      return "dial_bottom_left";
    case "bottom_bar":
      return "bar_bottom_center";
    default:
      return fallback;
  }
}

export function resolveQuickReviewDialPlacement(
  placement: QuickReviewDialPlacement,
  isPhone: boolean,
): QuickReviewDialPlacementShort {
  if (placement === "auto") {
    return isPhone ? "dial_bottom_left" : "bar_bottom_center";
  }
  return placement;
}

export function isQuickReviewDialMode(
  placement: QuickReviewDialPlacement,
  isPhone: boolean,
): boolean {
  const resolved = resolveQuickReviewDialPlacement(placement, isPhone);
  return resolved === "dial_bottom_right" || resolved === "dial_bottom_left";
}

export function isQuickReviewRightAnchored(
  placement: QuickReviewDialPlacement,
  isPhone: boolean,
): boolean {
  const resolved = resolveQuickReviewDialPlacement(placement, isPhone);
  return resolved === "dial_bottom_right" || resolved === "bar_bottom_right";
}

export interface QuickReviewDialVisibleSlot {
  readonly slot: string;
  readonly action: QuickReviewDialActionId;
  /** Original index in `config.radialActions`, or `-1` for the center `tap` slot. */
  readonly originalIndex: number;
}

export interface QuickReviewDialResolvedLayout {
  readonly placement: QuickReviewDialPlacementShort;
  readonly isDial: boolean;
  readonly isRight: boolean;
  readonly justifyContent: "flex-start" | "center" | "flex-end";
  readonly showIconOnly: boolean;
  readonly visibleRadial: readonly QuickReviewDialVisibleSlot[];
  readonly slots: readonly QuickReviewDialVisibleSlot[];
}

/**
 * Single-source slot & layout resolver shared by
 * `Tree_PtiloQuickReviewControlDial_build` and `PtiloQuickReviewControlDialAdapter`.
 * Reverses radial petals when right-anchored in dial mode and filters out `"none"` slots.
 */
export function resolveQuickReviewDialLayout(
  config: PtiloQuickReviewControlConfig,
  isPhone: boolean,
): QuickReviewDialResolvedLayout {
  const placement = resolveQuickReviewDialPlacement(config.placement, isPhone);
  const isDial = isQuickReviewDialMode(config.placement, isPhone);
  const isRight = isQuickReviewRightAnchored(config.placement, isPhone);
  const indexedRadial = config.radialActions.map((action, originalIndex) => ({
    action,
    originalIndex,
  }));
  const orderedRadial = isDial && isRight ? [...indexedRadial].reverse() : indexedRadial;
  const visibleRadial: QuickReviewDialVisibleSlot[] = orderedRadial
    .map((item, idx) => ({
      slot: `radial-${idx}`,
      action: item.action,
      originalIndex: item.originalIndex,
    }))
    .filter((item) => item.action !== "none");
  const slots: QuickReviewDialVisibleSlot[] = [
    ...(config.tapAction !== "none"
      ? [{ slot: "tap", action: config.tapAction, originalIndex: -1 }]
      : []),
    ...visibleRadial,
  ];
  const justifyContent = isRight
    ? "flex-end"
    : placement === "bar_bottom_center"
      ? "center"
      : "flex-start";
  const showIconOnly = !isDial && config.barDisplayMode === "iconOnly";
  return { placement, isDial, isRight, justifyContent, showIconOnly, visibleRadial, slots };
}

/**
 * 1:1 port of `computeVenireDialInwardAngles(int count)` from `venire_control_dial.dart`.
 * 0° is horizontal inward, 90° is straight up, >90° crosses past vertical.
 */
export function computeQuickReviewDialInwardAngles(count: number): readonly number[] {
  if (count <= 0) return [];
  switch (count) {
    case 1:
      return [45.0];
    case 2:
      return [15.0, 75.0];
    case 3:
      return [0.0, 45.0, 90.0];
    case 4:
      return [0.0, 45.0, 90.0, 115.0];
    default: {
      const out: number[] = [];
      for (let i = 0; i < count; i++) {
        out.push(-10.0 + (130.0 * i) / (count - 1));
      }
      return out;
    }
  }
}

export interface PtiloQuickReviewControlConfig {
  readonly placement: QuickReviewDialPlacement;
  readonly tapAction: QuickReviewDialActionId;
  /** Dynamic 1..8 radial petal actions ordered inward horizontal -> diagonal -> up -> extra. */
  readonly radialActions: readonly QuickReviewDialActionId[];
  /** Legacy 4-slot views kept synchronized for older Flutter builds. */
  readonly horizontalAction: QuickReviewDialActionId;
  readonly diagonalAction: QuickReviewDialActionId;
  readonly upAction: QuickReviewDialActionId;
  readonly extraAction: QuickReviewDialActionId;
  readonly radius: number;
  readonly buttonSize: number;
  readonly longPressDelayMs: number;
  readonly hapticsEnabled: boolean;
  readonly barDisplayMode: QuickReviewBarDisplayMode;
}

function buildConfigWithRadial(
  base: Omit<
    PtiloQuickReviewControlConfig,
    "radialActions" | "horizontalAction" | "diagonalAction" | "upAction" | "extraAction"
  >,
  radial: readonly QuickReviewDialActionId[],
): PtiloQuickReviewControlConfig {
  const clamped =
    radial.length > 0
      ? radial.slice(0, QUICK_REVIEW_MAX_RADIAL_SLOTS)
      : ([base.tapAction] as readonly QuickReviewDialActionId[]);
  return {
    ...base,
    radialActions: clamped,
    horizontalAction: clamped[0] ?? "none",
    diagonalAction: clamped[1] ?? "none",
    upAction: clamped[2] ?? "none",
    extraAction: clamped[3] ?? "none",
  };
}

export const DEFAULT_QUICK_REVIEW_CONTROL_CONFIG: PtiloQuickReviewControlConfig =
  buildConfigWithRadial(
    {
      placement: "auto",
      tapAction: "complete_batch",
      radius: 92.0,
      buttonSize: 52.0,
      longPressDelayMs: 140,
      hapticsEnabled: true,
      barDisplayMode: "selectedLabel",
    },
    ["next_batch", "open_bubbles", "previous_batch", "end_batch"],
  );

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeBarDisplayMode(
  raw: unknown,
  fallback: QuickReviewBarDisplayMode,
): QuickReviewBarDisplayMode {
  if (raw === "expanded" || raw === "iconOnly" || raw === "selectedLabel") return raw;
  return fallback;
}

/**
 * 1:1 port of `PtiloQuickReviewControlConfig.fromJson` + `VenireControlDialBindings.fromJson`.
 * Accepts both canonical `radialActions` array and legacy 4-slot keys (`horizontal`, `diagonal`,
 * `up`, `extra`, `longPress`).
 */
export function parseQuickReviewControlConfig(
  raw: Record<string, unknown> | string | null | undefined,
): PtiloQuickReviewControlConfig {
  const d = DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  if (!raw) return d;

  let map: Record<string, unknown> | null = null;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        map = parsed as Record<string, unknown>;
      }
    } catch {
      return d;
    }
  } else if (typeof raw === "object" && !Array.isArray(raw)) {
    map = raw;
  }
  if (!map) return d;

  const placement = normalizeQuickReviewDialPlacement(map.placement, d.placement);
  const tapAction = quickReviewDialActionFromStorage(map.tap as string | undefined, d.tapAction);

  let radial: QuickReviewDialActionId[];
  if (Array.isArray(map.radialActions) && map.radialActions.length > 0) {
    radial = map.radialActions
      .slice(0, QUICK_REVIEW_MAX_RADIAL_SLOTS)
      .map((entry) =>
        quickReviewDialActionFromStorage(
          typeof entry === "string" ? entry : String(entry ?? ""),
          "none",
        ),
      );
  } else if (
    "horizontal" in map ||
    "diagonal" in map ||
    "up" in map ||
    "extra" in map ||
    "longPress" in map
  ) {
    radial = [
      quickReviewDialActionFromStorage(map.horizontal as string | undefined, d.horizontalAction),
      quickReviewDialActionFromStorage(map.diagonal as string | undefined, d.diagonalAction),
      quickReviewDialActionFromStorage(map.up as string | undefined, d.upAction),
      quickReviewDialActionFromStorage(
        (map.extra ?? map.longPress) as string | undefined,
        d.extraAction,
      ),
    ];
  } else {
    radial = [...d.radialActions];
  }

  return buildConfigWithRadial(
    {
      placement,
      tapAction,
      radius: clampNum(map.radius, d.radius, 72.0, 128.0),
      buttonSize: clampNum(map.buttonSize, d.buttonSize, 42.0, 64.0),
      longPressDelayMs: Math.trunc(clampNum(map.longPressDelayMs, d.longPressDelayMs, 60, 400)),
      hapticsEnabled:
        typeof map.hapticsEnabled === "boolean" ? map.hapticsEnabled : d.hapticsEnabled,
      barDisplayMode: normalizeBarDisplayMode(map.barDisplayMode, d.barDisplayMode),
    },
    radial,
  );
}

/**
 * Serializes `PtiloQuickReviewControlConfig` into the exact JSON shape stored in
 * Rust SQLite `ptilo_settings_kv['quickReview.controlConfig']`.
 * Emits legacy 4-slot keys (`horizontal`, `diagonal`, `up`, `extra`) by default so
 * older Flutter builds remain fully compatible.
 */
export function serializeQuickReviewControlConfig(
  config: PtiloQuickReviewControlConfig,
  options?: { readonly includeLegacySlots?: boolean },
): Record<string, unknown> {
  const includeLegacy = options?.includeLegacySlots ?? true;
  const out: Record<string, unknown> = {
    placement: config.placement,
    tap: config.tapAction,
    radialActions: [...config.radialActions],
    radius: config.radius,
    buttonSize: config.buttonSize,
    longPressDelayMs: config.longPressDelayMs,
    hapticsEnabled: config.hapticsEnabled,
    barDisplayMode: config.barDisplayMode,
  };
  if (includeLegacy) {
    out.horizontal = config.radialActions[0] ?? "none";
    out.diagonal = config.radialActions[1] ?? "none";
    out.up = config.radialActions[2] ?? "none";
    out.extra = config.radialActions[3] ?? "none";
  }
  return out;
}

export const QUICK_REVIEW_SENSITIVITY_PRESETS: readonly {
  readonly id: "sensitive" | "balanced" | "careful";
  readonly label: string;
  readonly longPressDelayMs: number;
}[] = [
  { id: "sensitive", label: "灵敏 (90ms)", longPressDelayMs: 90 },
  { id: "balanced", label: "标准 (140ms)", longPressDelayMs: 140 },
  { id: "careful", label: "防误触 (240ms)", longPressDelayMs: 240 },
];

export type QuickReviewSensitivityPresetId = "sensitive" | "balanced" | "careful" | "custom";

export function resolveQuickReviewSensitivityPreset(
  longPressDelayMs: number,
): QuickReviewSensitivityPresetId {
  const hit = QUICK_REVIEW_SENSITIVITY_PRESETS.find(
    (p) => p.longPressDelayMs === Math.round(longPressDelayMs),
  );
  return hit ? hit.id : "custom";
}

export function applyQuickReviewSensitivityPreset(
  config: PtiloQuickReviewControlConfig,
  presetId: "sensitive" | "balanced" | "careful",
): PtiloQuickReviewControlConfig {
  const preset = QUICK_REVIEW_SENSITIVITY_PRESETS.find((p) => p.id === presetId);
  if (!preset) return config;
  return { ...config, longPressDelayMs: preset.longPressDelayMs };
}

export function computeDialSensitivityLabel(longPressDelayMs: number): string {
  const ms = Math.round(longPressDelayMs);
  if (ms <= 100) return `灵敏 · ${ms}ms`;
  if (ms <= 180) return `标准 · ${ms}ms`;
  return `防误触 · ${ms}ms`;
}

export interface QuickReviewDialTuningPatch {
  readonly radius?: number;
  readonly buttonSize?: number;
  readonly longPressDelayMs?: number;
  readonly hapticsEnabled?: boolean;
}

export function updateDialTuning(
  config: PtiloQuickReviewControlConfig,
  patch: QuickReviewDialTuningPatch,
): PtiloQuickReviewControlConfig {
  return {
    ...config,
    radius:
      patch.radius !== undefined
        ? clampNum(patch.radius, config.radius, 72.0, 128.0)
        : config.radius,
    buttonSize:
      patch.buttonSize !== undefined
        ? clampNum(patch.buttonSize, config.buttonSize, 42.0, 64.0)
        : config.buttonSize,
    longPressDelayMs:
      patch.longPressDelayMs !== undefined
        ? Math.round(clampNum(patch.longPressDelayMs, config.longPressDelayMs, 60, 400))
        : config.longPressDelayMs,
    hapticsEnabled:
      patch.hapticsEnabled !== undefined ? patch.hapticsEnabled : config.hapticsEnabled,
  };
}

/** Pure helpers for customizing radial dial slots (bind, add, remove, reorder, hide/show). */
export function updateDialRadialSlot(
  config: PtiloQuickReviewControlConfig,
  index: number,
  action: QuickReviewDialActionId,
): PtiloQuickReviewControlConfig {
  if (index < 0 || index >= config.radialActions.length) return config;
  const next = [...config.radialActions];
  next[index] = action;
  return buildConfigWithRadial(config, next);
}

export function addDialRadialSlot(
  config: PtiloQuickReviewControlConfig,
  preferredAction?: QuickReviewDialActionId,
): PtiloQuickReviewControlConfig {
  if (config.radialActions.length >= QUICK_REVIEW_MAX_RADIAL_SLOTS) return config;
  let picked = preferredAction;
  if (!picked) {
    const used = new Set<QuickReviewDialActionId>([config.tapAction, ...config.radialActions]);
    picked =
      QUICK_REVIEW_DIAL_ACTIONS.find((a) => a.storageKey !== "none" && !used.has(a.storageKey))
        ?.storageKey ?? "open_settings";
  }
  return buildConfigWithRadial(config, [...config.radialActions, picked]);
}

export function removeDialRadialSlot(
  config: PtiloQuickReviewControlConfig,
  index: number,
): PtiloQuickReviewControlConfig {
  if (config.radialActions.length <= QUICK_REVIEW_MIN_RADIAL_SLOTS) return config;
  if (index < 0 || index >= config.radialActions.length) return config;
  const next = config.radialActions.filter((_, i) => i !== index);
  return buildConfigWithRadial(config, next);
}

export function moveDialRadialSlot(
  config: PtiloQuickReviewControlConfig,
  index: number,
  delta: number,
): PtiloQuickReviewControlConfig {
  const target = index + delta;
  if (index < 0 || index >= config.radialActions.length) return config;
  if (target < 0 || target >= config.radialActions.length) return config;
  const next = [...config.radialActions];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return buildConfigWithRadial(config, next);
}

export function moveDialSlotMemory(
  memory: Readonly<Record<number, QuickReviewDialActionId>>,
  length: number,
  index: number,
  delta: number,
): Record<number, QuickReviewDialActionId> {
  const target = index + delta;
  if (index < 0 || index >= length || target < 0 || target >= length) {
    return { ...memory };
  }
  const arr: (QuickReviewDialActionId | undefined)[] = Array.from(
    { length },
    (_, i) => memory[i],
  );
  const [moved] = arr.splice(index, 1);
  arr.splice(target, 0, moved);
  const out: Record<number, QuickReviewDialActionId> = {};
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    if (item !== undefined) out[i] = item;
  }
  return out;
}

export function setDialCenterTapAction(
  config: PtiloQuickReviewControlConfig,
  action: QuickReviewDialActionId,
): PtiloQuickReviewControlConfig {
  return { ...config, tapAction: action };
}

export function toggleDialSlotVisibility(
  config: PtiloQuickReviewControlConfig,
  index: number,
  restoreAction: QuickReviewDialActionId = "open_settings",
): PtiloQuickReviewControlConfig {
  const current = config.radialActions[index];
  if (!current) return config;
  return updateDialRadialSlot(config, index, current === "none" ? restoreAction : "none");
}

/** Resolve keyboard shortcut key to bound dial action (only matches active non-none actions). */
export function resolveQuickReviewKeyboardAction(
  key: string,
  config: PtiloQuickReviewControlConfig,
): QuickReviewDialActionId | null {
  const normalized = key.length === 1 ? key.toLowerCase() : key;
  const activeSet = new Set<QuickReviewDialActionId>([
    config.tapAction,
    ...config.radialActions,
  ]);
  for (const def of QUICK_REVIEW_DIAL_ACTIONS) {
    if (def.storageKey === "none") continue;
    if (def.defaultShortcut === normalized && activeSet.has(def.storageKey)) {
      return def.storageKey;
    }
  }
  return null;
}

/**
 * 1:1 port of `ptiloQuickReviewPresentation` (`ptilo_quick_review_presentation.dart`).
 */
export function resolveQuickReviewPresentation(
  readString: (key: string) => string,
  readBool: (key: string, fallback: boolean) => boolean,
  fallback: QuickReviewPresentationMode = "masonry",
): QuickReviewPresentationMode {
  const canonical = readString(QUICK_REVIEW_STORAGE_KEYS.presentation);
  if (
    canonical === "stack" ||
    canonical === "masonry" ||
    canonical === "grid" ||
    canonical === "social"
  ) {
    return canonical;
  }
  const legacy = readString(QUICK_REVIEW_STORAGE_KEYS.legacyLayout).toLowerCase();
  if (legacy === "stack") return "stack";
  if (legacy === "feed" || legacy === "social") return "social";
  if (legacy === "grid" || legacy === "masonry") return "masonry";
  if (readBool(QUICK_REVIEW_STORAGE_KEYS.legacyUseStackMode, false)) return "stack";
  return fallback;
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
