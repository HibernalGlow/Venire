/**
 * Pure TypeScript strongly-typed contract for Ptilo Image Detail customization.
 *
 * Aligns 1:1 with Flutter Dart source of truth:
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_toolbar_config.dart`
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_module_order_editor.dart`
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_live_settings_sheet.dart`
 *
 * Integrates cleanly via type-only imports with:
 * - `../expressive/VenireControlDial` (`VenireControlDialBindings`, `VenireControlDialPlacement`, `VenireControlDialBarDisplayMode`)
 * - `../expressive/VenireNonModalSideDrawer` (`VenireNonModalSideDrawerVariant`)
 *
 * Zero runtime JSX or NSH widget imports — safe for direct consumption in stores,
 * tests, and desktop/mobile detail page hosts.
 */

import { flutterZones, readPlacement, type ZonePlacement } from "./detail_zone";
import type {
  VenireControlDialBarDisplayMode,
  VenireControlDialBindings,
  VenireControlDialPlacement,
} from "../expressive/VenireControlDial";
import type { VenireNonModalSideDrawerVariant } from "../expressive/VenireNonModalSideDrawer";

// ---------------------------------------------------------------------------
// 1. Canonical `~/.freya/` persistence keys
// ---------------------------------------------------------------------------

/**
 * Keys persisted under `~/.freya/` (matching `ptilo_detail_toolbar_config.dart`
 * where `kPtiloDetailCustomizationKey = 'detail.toolbarCustomization'`).
 */
export const PTILO_DETAIL_FREYA_KEYS = {
  /** Primary JSON blob matching Dart `kPtiloDetailCustomizationKey`. */
  toolbarCustomization: "detail.toolbarCustomization",
  /** Independent desktop layout mode. */
  desktopLayoutMode: "detail.layout.desktopMode",
  /** Independent mobile layout mode. */
  mobileLayoutMode: "detail.layout.mobileMode",
  /** Serialized `VenireControlDialBindings<PtiloDetailDialActionId>`. */
  controlDialBindings: "detail.controlDial.bindings",
  /** Serialized `PtiloDetailSideDrawerConfig` (desktop non-modal inspector/comments). */
  sideDrawerConfig: "detail.sideDrawer.config",
  /** Optional per-context zone overrides map (`Record<PtiloDetailContextId, PtiloDetailZoneConfig>`). */
  contextZones: "detail.toolbarCustomization.zones",
  /** Image loading frame & progress indicator keys (exact match with `ptilo_side_detail_settings.dart`). */
  imageLoadFrameEnabled: "appearance.detailImageLoadFrameEnabled",
  imageLoadFrameStyle: "appearance.detailImageLoadFrameStyle",
  imageLoadFrameCenterIndicator: "appearance.detailImageLoadFrameCenterIndicator",
  imageLoadFrameIndicatorStyle: "appearance.detailImageLoadFrameIndicatorStyle",
  imageLoadFrameShowPercentage: "appearance.detailImageLoadFrameShowPercentage",
  /** Image interaction & tag grouping keys (exact match with `ptilo_side_detail_settings.dart`). */
  imageWheelHorizontalScroll: "appearance.detailImageWheelHorizontalScroll",
  swipeSwitchArtwork: "appearance.detailSwipeSwitchArtwork",
  carouselDistancePaging: "appearance.detailCarouselDistancePaging",
  carouselDistanceThresholdPercent: "appearance.detailCarouselDistanceThresholdPercent",
  tagsGroupByCategory: "appearance.detailTagsGroupByCategory",
} as const;

export type PtiloDetailFreyaKey =
  (typeof PTILO_DETAIL_FREYA_KEYS)[keyof typeof PTILO_DETAIL_FREYA_KEYS];

// ---------------------------------------------------------------------------
// 2. Canonical IDs & enums (1:1 with `ptilo_detail_toolbar_config.dart`)
// ---------------------------------------------------------------------------

export const PTILO_DETAIL_CONTEXT_IDS = [
  "recommend",
  "following",
  "quickReview",
  "artist",
  "discover",
  "search",
  "ranking",
  "library",
  "other",
] as const;

export type PtiloDetailContextId = (typeof PTILO_DETAIL_CONTEXT_IDS)[number];

export const PTILO_DETAIL_TOOLBAR_ACTION_IDS = [
  "pin",
  "bubble",
  "layout",
  "danmaku",
  "close",
  "customize",
] as const;

export type PtiloDetailToolbarActionId =
  (typeof PTILO_DETAIL_TOOLBAR_ACTION_IDS)[number];

export const PTILO_DETAIL_TABS_MODES = [
  "inline",
  "hover",
  "belowImage",
  "module",
] as const;

export type PtiloDetailTabsMode = (typeof PTILO_DETAIL_TABS_MODES)[number];

export const PTILO_DETAIL_TABS_STYLES = [
  "auto",
  "selectedOnly",
  "standard",
  "compact",
  "coverOnly",
  "labelOnly",
] as const;

export type PtiloDetailTabsStyle = (typeof PTILO_DETAIL_TABS_STYLES)[number];

/** Minimum container width (px) at which `auto` tab style expands the active tab label. */
export const PTILO_DETAIL_TABS_AUTO_EXPAND_WIDTH = 360;

export function resolveAdaptiveDetailTabStyle(
  style: PtiloDetailTabsStyle,
  containerWidthPx: number,
): Exclude<PtiloDetailTabsStyle, "auto"> {
  if (style !== "auto") return style;
  return Number.isFinite(containerWidthPx) && containerWidthPx >= PTILO_DETAIL_TABS_AUTO_EXPAND_WIDTH
    ? "selectedOnly"
    : "coverOnly";
}

export const PTILO_DETAIL_MODULE_IDS = [
  "tabs",
  "identity",
  "tags",
  "comments",
  "artistMore",
  "related",
  "stats",
] as const;

export type PtiloDetailModuleId = (typeof PTILO_DETAIL_MODULE_IDS)[number];

/** Default module order without standalone `tabs` module (matches Dart `defaultOrder`). */
export const PTILO_DETAIL_DEFAULT_MODULE_ORDER: readonly PtiloDetailModuleId[] = [
  "identity",
  "tags",
  "comments",
  "artistMore",
  "related",
  "stats",
];

/** Default module order when `tabsMode === "module"` (matches Dart `withTabs`). */
export const PTILO_DETAIL_DEFAULT_MODULE_ORDER_WITH_TABS: readonly PtiloDetailModuleId[] = [
  "tabs",
  ...PTILO_DETAIL_DEFAULT_MODULE_ORDER,
];

// ---------------------------------------------------------------------------
// 3. Independent Desktop / Mobile layout modes
// ---------------------------------------------------------------------------

/** Desktop layout modes matching `flutter_latest/ptilo/desktop/detail-*.png`. */
export const PTILO_DETAIL_DESKTOP_LAYOUT_MODES = [
  "center",
  "dockedLeft",
  "dockedRight",
  "floatingLeft",
  "floatingRight",
  "expanded",
] as const;

export type PtiloDetailDesktopLayoutMode =
  (typeof PTILO_DETAIL_DESKTOP_LAYOUT_MODES)[number];

/** Mobile layout modes (independent from desktop preference). */
export const PTILO_DETAIL_MOBILE_LAYOUT_MODES = [
  "singleColumn",
  "compactSheet",
  "immersive",
] as const;

export type PtiloDetailMobileLayoutMode =
  (typeof PTILO_DETAIL_MOBILE_LAYOUT_MODES)[number];

export interface PtiloDetailLayoutConfig {
  readonly desktopMode: PtiloDetailDesktopLayoutMode;
  readonly mobileMode: PtiloDetailMobileLayoutMode;
  /** Breakpoint width (px) at or above which desktop layout activates. */
  readonly wideBreakpointPx: number;
  /** Whether mobile collapses `artistMore` and `related` behind expandable headers. */
  readonly mobileCollapseSecondarySections: boolean;
}

// ---------------------------------------------------------------------------
// 4. Toolbar action visibility/order & Zone config
// ---------------------------------------------------------------------------

export interface PtiloDetailToolbarActionRule {
  readonly id: PtiloDetailToolbarActionId;
  readonly visible: boolean;
  /** When true, prefers collapsing into the `⋮` overflow menu on narrow widths. */
  readonly overflowOnly?: boolean;
  readonly shaped?: boolean;
}

export interface PtiloDetailZoneConfig extends ZonePlacement {
  readonly toolbarActions: readonly PtiloDetailToolbarActionRule[];
  readonly moduleOrder: readonly PtiloDetailModuleId[];
  readonly tabsMode: PtiloDetailTabsMode;
  readonly tabsStyle: PtiloDetailTabsStyle;
  /** Clamped to `[120, 280]`, default `176` (matches Dart `PtiloDetailZoneConfig`). */
  readonly tabsMaxWidth: number;
  /** Whether to show per-tab close buttons; defaults to false. */
  readonly tabsShowCloseButton?: boolean;
  /** Hidden module IDs (excluded from render while preserving relative `moduleOrder`). */
  readonly hiddenModules: readonly PtiloDetailModuleId[];
}

export const PTILO_DETAIL_TABS_WIDTH_BOUNDS = {
  default: 176,
  min: 120,
  max: 280,
} as const;

// ---------------------------------------------------------------------------
// 5. Control Dial & Non-Modal Side Drawer contracts
// ---------------------------------------------------------------------------

/** Actions bindable to `VenireControlDial` on the image detail page. */
export const PTILO_DETAIL_DIAL_ACTION_IDS = [
  "bookmark",
  "follow",
  "download",
  "keep",
  "watchLater",
  "translate",
  "reader",
  "comments",
  "customize",
  "toggleLayout",
  "openExternal",
  "share",
] as const;

export type PtiloDetailDialActionId =
  (typeof PTILO_DETAIL_DIAL_ACTION_IDS)[number];

/** Strongly-typed detail binding contract for `VenireControlDial`. */
export type PtiloDetailControlDialBindings =
  VenireControlDialBindings<PtiloDetailDialActionId>;

/** Re-exported placement/display helpers for downstream consumers. */
export type {
  VenireControlDialBarDisplayMode,
  VenireControlDialPlacement,
  VenireNonModalSideDrawerVariant,
};

/** Configuration for desktop `VenireNonModalSideDrawer` (customize / full comments). */
export interface PtiloDetailSideDrawerConfig {
  readonly variant: VenireNonModalSideDrawerVariant;
  /** Requested width in px; clamped to `220..clamp(maxContainerWidth * 0.52, 220, 440)`. */
  readonly width: number;
  /** Outer container reference width used for clamping. */
  readonly maxContainerWidth: number;
  readonly dismissOnContentTap: boolean;
  /** Active drawer panel when open. */
  readonly defaultPanel: "customize" | "comments";
}

export const PTILO_DETAIL_SIDE_DRAWER_BOUNDS = {
  defaultInspectorWidth: 340,
  defaultLandscapeSplitWidth: 320,
  minWidth: 220,
  maxWidth: 440,
  defaultMaxContainerWidth: 1280,
} as const;

// ---------------------------------------------------------------------------
// 6. Top-level Customizer Contract & Safe Defaults
// ---------------------------------------------------------------------------

export const PTILO_IMAGE_LOAD_INDICATOR_STYLES = [
  "circular_wavy",
  "circular",
  "wavy",
  "morph",
  "percent",
  "wavy_ring",
] as const;

export type PtiloImageLoadIndicatorStyle =
  (typeof PTILO_IMAGE_LOAD_INDICATOR_STYLES)[number];

export const PTILO_IMAGE_LOAD_FRAME_STYLES = [
  "auto",
  "energy",
  "expressive",
  "static",
] as const;

export type PtiloImageLoadFrameStyle =
  (typeof PTILO_IMAGE_LOAD_FRAME_STYLES)[number];

export interface PtiloImageLoadFrameConfig {
  readonly enabled: boolean;
  readonly style: PtiloImageLoadFrameStyle;
  readonly showCenterIndicator: boolean;
  readonly indicatorStyle: PtiloImageLoadIndicatorStyle;
  readonly showPercentage: boolean;
}

export interface PtiloDetailImageInteractionConfig {
  readonly wheelHorizontalScroll: boolean;
  readonly swipeSwitchArtwork: boolean;
  readonly carouselDistancePaging: boolean;
  readonly carouselDistanceThresholdPercent: number;
  readonly tagsGroupByCategory: boolean;
  readonly danmakuEnabled: boolean;
}

export const PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME: PtiloImageLoadFrameConfig = {
  enabled: true,
  style: "auto",
  showCenterIndicator: true,
  indicatorStyle: "circular_wavy",
  showPercentage: true,
};

export const PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION: PtiloDetailImageInteractionConfig = {
  // Flutter's legacy store fallback and global reset both enable this.
  wheelHorizontalScroll: true,
  swipeSwitchArtwork: false,
  carouselDistancePaging: false,
  carouselDistanceThresholdPercent: 35,
  tagsGroupByCategory: true,
  danmakuEnabled: false,
};

export interface PtiloDetailCustomizerConfig {
  readonly schemaVersion: 1;
  readonly layout: PtiloDetailLayoutConfig;
  readonly globalZone: PtiloDetailZoneConfig;
  /** Optional per-context overrides merged on top of `globalZone`. */
  readonly contextOverrides: Readonly<
    Partial<Record<PtiloDetailContextId, PtiloDetailZoneConfig>>
  >;
  readonly controlDial: PtiloDetailControlDialBindings;
  readonly sideDrawer: PtiloDetailSideDrawerConfig;
  readonly imageLoadFrame?: PtiloImageLoadFrameConfig;
  readonly imageInteraction?: PtiloDetailImageInteractionConfig;
}

export const PTILO_DETAIL_DEFAULT_TOOLBAR_ACTIONS: readonly PtiloDetailToolbarActionRule[] =
  [
    // Matches PtiloDetailZoneConfig.defaultToolbarActions.
    { id: "pin", visible: true },
    { id: "bubble", visible: true },
    { id: "layout", visible: true },
    { id: "danmaku", visible: true, overflowOnly: true },
    { id: "close", visible: true, overflowOnly: true },
    { id: "customize", visible: true, overflowOnly: true },
  ];

export const PTILO_DETAIL_DEFAULT_ZONE_CONFIG: PtiloDetailZoneConfig = {
  presentationStyle: "sidePanel",
  sidebarSide: "right",
  sidebarPinned: true,
  sidebarWidth: 420,
  autoAdaptForNarrowWidth: true,
  narrowWidthFallbackStyle: "floatingCenter",
  compactButtons: false,
  showDragHandle: true,
  showDragOut: false,
  toolbarActions: PTILO_DETAIL_DEFAULT_TOOLBAR_ACTIONS,
  moduleOrder: PTILO_DETAIL_DEFAULT_MODULE_ORDER,
  tabsMode: "inline",
  tabsStyle: "standard",
  tabsMaxWidth: PTILO_DETAIL_TABS_WIDTH_BOUNDS.default,
  tabsShowCloseButton: false,
  hiddenModules: [],
};

export const PTILO_DETAIL_DEFAULT_DIAL_BINDINGS: PtiloDetailControlDialBindings = {
  placement: "auto",
  tapAction: "bookmark",
  radialActions: ["bookmark", "download", "translate", "comments", "customize"],
  radius: 92,
  buttonSize: 52,
  longPressDelayMs: 140,
  hapticsEnabled: true,
  barDisplayMode: "selectedLabel",
};

export const PTILO_DETAIL_DEFAULT_SIDE_DRAWER_CONFIG: PtiloDetailSideDrawerConfig =
  {
    variant: "desktopInspector",
    width: PTILO_DETAIL_SIDE_DRAWER_BOUNDS.defaultInspectorWidth,
    maxContainerWidth: PTILO_DETAIL_SIDE_DRAWER_BOUNDS.defaultMaxContainerWidth,
    dismissOnContentTap: false,
    defaultPanel: "customize",
  };

export const PTILO_DETAIL_DEFAULT_LAYOUT_CONFIG: PtiloDetailLayoutConfig = {
  desktopMode: "center",
  mobileMode: "singleColumn",
  wideBreakpointPx: 900,
  mobileCollapseSecondarySections: true,
};

const PTILO_DETAIL_MODULE_TABS_ZONE_DEFAULT: PtiloDetailZoneConfig = {
  ...PTILO_DETAIL_DEFAULT_ZONE_CONFIG,
  moduleOrder: PTILO_DETAIL_DEFAULT_MODULE_ORDER_WITH_TABS,
  tabsMode: "module",
};

export const PTILO_DETAIL_CUSTOMIZER_DEFAULTS: PtiloDetailCustomizerConfig = {
  schemaVersion: 1,
  layout: PTILO_DETAIL_DEFAULT_LAYOUT_CONFIG,
  globalZone: PTILO_DETAIL_DEFAULT_ZONE_CONFIG,
  // Matches ~/.freya/ per-context preferences: multi-tab record module enabled in artist & search only.
  contextOverrides: {
    artist: PTILO_DETAIL_MODULE_TABS_ZONE_DEFAULT,
    search: PTILO_DETAIL_MODULE_TABS_ZONE_DEFAULT,
  },
  controlDial: PTILO_DETAIL_DEFAULT_DIAL_BINDINGS,
  sideDrawer: PTILO_DETAIL_DEFAULT_SIDE_DRAWER_CONFIG,
  imageLoadFrame: PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME,
  imageInteraction: PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION,
};

// ---------------------------------------------------------------------------
// 7. Pure normalization & serialization helpers
// ---------------------------------------------------------------------------

const DESKTOP_MODE_SET = new Set<string>(PTILO_DETAIL_DESKTOP_LAYOUT_MODES);
const MOBILE_MODE_SET = new Set<string>(PTILO_DETAIL_MOBILE_LAYOUT_MODES);
const TOOLBAR_ID_SET = new Set<string>(PTILO_DETAIL_TOOLBAR_ACTION_IDS);
const MODULE_ID_SET = new Set<string>(PTILO_DETAIL_MODULE_IDS);
const TABS_MODE_SET = new Set<string>(PTILO_DETAIL_TABS_MODES);
const TABS_STYLE_SET = new Set<string>(PTILO_DETAIL_TABS_STYLES);
const DIAL_ACTION_SET = new Set<string>(PTILO_DETAIL_DIAL_ACTION_IDS);
const DIAL_PLACEMENT_SET = new Set<string>([
  "auto",
  "dial_bottom_right",
  "dial_bottom_left",
  "bar_bottom_center",
  "bar_bottom_left",
  "bar_bottom_right",
]);
const DIAL_BAR_MODE_SET = new Set<string>([
  "expanded",
  "iconOnly",
  "selectedLabel",
]);

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Single source of truth for desktop `VenireNonModalSideDrawer` width clamping:
 * `clamp(requestedWidth, 220, clamp(maxContainerWidth * 0.52, 220, 440))`.
 */
export function clampPtiloDetailSideDrawerWidth(
  requestedWidth: number,
  maxContainerWidth: number,
): number {
  const safeContainer = Math.round(clamp(maxContainerWidth, 480, 3840));
  const maxAllowed = clamp(
    safeContainer * 0.52,
    PTILO_DETAIL_SIDE_DRAWER_BOUNDS.minWidth,
    PTILO_DETAIL_SIDE_DRAWER_BOUNDS.maxWidth,
  );
  return Math.round(
    clamp(requestedWidth, PTILO_DETAIL_SIDE_DRAWER_BOUNDS.minWidth, maxAllowed),
  );
}

export interface PtiloDetailToolbarReflowResult {
  readonly primary: readonly PtiloDetailToolbarActionRule[];
  readonly overflow: readonly PtiloDetailToolbarActionRule[];
}

/**
 * Splits visible toolbar actions into inline `primary` vs `overflow` buckets
 * based on container width and `overflowOnly` flags so narrow toolbars reflow
 * without clipping core actions (`customize`, `close`).
 */
export function resolvePtiloDetailToolbarOverflow(
  actions: readonly PtiloDetailToolbarActionRule[],
  containerWidthPx: number,
  isWide: boolean,
): PtiloDetailToolbarReflowResult {
  const visible = actions.filter((rule) => rule.visible);
  const safeWidth = Number.isFinite(containerWidthPx)
    ? containerWidthPx
    : isWide
      ? 1280
      : 390;
  const maxPrimary = isWide
    ? safeWidth >= 1100
      ? 6
      : 5
    : safeWidth >= 420
      ? 4
      : 3;

  const primary: PtiloDetailToolbarActionRule[] = [];
  const overflow: PtiloDetailToolbarActionRule[] = [];

  for (const rule of visible) {
    const pinnedCore = rule.id === "close" || rule.id === "customize";
    if (!isWide && rule.overflowOnly && !pinnedCore) {
      overflow.push(rule);
    } else {
      primary.push(rule);
    }
  }

  while (primary.length > maxPrimary) {
    const candidateIdx = primary.findIndex(
      (rule) => rule.id !== "close" && rule.id !== "customize",
    );
    const removeIdx = candidateIdx >= 0 ? candidateIdx : 0;
    const [moved] = primary.splice(removeIdx, 1);
    overflow.unshift(moved);
  }

  return { primary, overflow };
}

/**
 * Normalizes a zone config: deduplicates toolbar actions (appending any missing
 * canonical IDs), clamps `tabsMaxWidth` to `[120, 280]`, and ensures `moduleOrder`
 * contains all canonical module IDs appropriate for `tabsMode`.
 */
export function normalizePtiloDetailZoneConfig(
  raw?: Partial<PtiloDetailZoneConfig> | null,
): PtiloDetailZoneConfig {
  const tabsMode: PtiloDetailTabsMode =
    raw?.tabsMode && TABS_MODE_SET.has(raw.tabsMode)
      ? raw.tabsMode
      : PTILO_DETAIL_DEFAULT_ZONE_CONFIG.tabsMode;

  const tabsStyle: PtiloDetailTabsStyle =
    raw?.tabsStyle && TABS_STYLE_SET.has(raw.tabsStyle)
      ? raw.tabsStyle
      : PTILO_DETAIL_DEFAULT_ZONE_CONFIG.tabsStyle;

  const tabsMaxWidth = Math.round(
    clamp(
      raw?.tabsMaxWidth ?? PTILO_DETAIL_TABS_WIDTH_BOUNDS.default,
      PTILO_DETAIL_TABS_WIDTH_BOUNDS.min,
      PTILO_DETAIL_TABS_WIDTH_BOUNDS.max,
    ),
  );

  const seenActions = new Set<PtiloDetailToolbarActionId>();
  const toolbarActions: PtiloDetailToolbarActionRule[] = [];
  for (const item of raw?.toolbarActions ?? PTILO_DETAIL_DEFAULT_TOOLBAR_ACTIONS) {
    if (TOOLBAR_ID_SET.has(item.id) && !seenActions.has(item.id)) {
      seenActions.add(item.id);
      toolbarActions.push({
        id: item.id,
        visible: Boolean(item.visible),
        shaped: item.shaped,
        ...(item.overflowOnly !== undefined ? { overflowOnly: Boolean(item.overflowOnly) } : {}),
      });
    }
  }
  for (const def of PTILO_DETAIL_DEFAULT_TOOLBAR_ACTIONS) {
    if (!seenActions.has(def.id)) {
      seenActions.add(def.id);
      toolbarActions.push({ ...def });
    }
  }

  const baseOrder =
    tabsMode === "module"
      ? PTILO_DETAIL_DEFAULT_MODULE_ORDER_WITH_TABS
      : PTILO_DETAIL_DEFAULT_MODULE_ORDER;
  const seenModules = new Set<PtiloDetailModuleId>();
  const moduleOrder: PtiloDetailModuleId[] = [];
  for (const id of raw?.moduleOrder ?? baseOrder) {
    if (
      MODULE_ID_SET.has(id) &&
      !seenModules.has(id)
    ) {
      seenModules.add(id);
      moduleOrder.push(id);
    }
  }
  if (tabsMode === "module" && !seenModules.has("tabs")) { moduleOrder.unshift("tabs"); seenModules.add("tabs"); }
  for (const id of baseOrder) {
    if (!seenModules.has(id)) {
      seenModules.add(id);
      moduleOrder.push(id);
    }
  }

  const hiddenModules: PtiloDetailModuleId[] = [];
  const seenHidden = new Set<PtiloDetailModuleId>();
  for (const id of raw?.hiddenModules ?? []) {
    if (MODULE_ID_SET.has(id) && !seenHidden.has(id)) {
      seenHidden.add(id);
      hiddenModules.push(id);
    }
  }

  return {
    ...readPlacement(raw),
    toolbarActions,
    moduleOrder,
    tabsMode,
    tabsStyle,
    tabsMaxWidth,
    tabsShowCloseButton: Boolean(raw?.tabsShowCloseButton ?? false),
    hiddenModules,
  };
}

/** Resolves effective zone config for a given navigation context ID. */
export function resolvePtiloDetailZone(
  config: PtiloDetailCustomizerConfig,
  contextId: PtiloDetailContextId = "other",
): PtiloDetailZoneConfig {
  const override = config.contextOverrides[contextId];
  return override ? normalizePtiloDetailZoneConfig(override) : normalizePtiloDetailZoneConfig(config.globalZone);
}

/**
 * Normalizes a full customizer config, clamping all numeric bounds and falling
 * back cleanly to safe defaults on invalid or missing fields.
 */
export function normalizePtiloDetailCustomizerConfig(
  raw?: Partial<PtiloDetailCustomizerConfig> | null,
): PtiloDetailCustomizerConfig {
  const layoutRaw = raw?.layout;
  const layout: PtiloDetailLayoutConfig = {
    desktopMode:
      layoutRaw?.desktopMode && DESKTOP_MODE_SET.has(layoutRaw.desktopMode)
        ? layoutRaw.desktopMode
        : PTILO_DETAIL_DEFAULT_LAYOUT_CONFIG.desktopMode,
    mobileMode:
      layoutRaw?.mobileMode && MOBILE_MODE_SET.has(layoutRaw.mobileMode)
        ? layoutRaw.mobileMode
        : PTILO_DETAIL_DEFAULT_LAYOUT_CONFIG.mobileMode,
    wideBreakpointPx: Math.round(
      clamp(
        layoutRaw?.wideBreakpointPx ??
          PTILO_DETAIL_DEFAULT_LAYOUT_CONFIG.wideBreakpointPx,
        640,
        1600,
      ),
    ),
    mobileCollapseSecondarySections:
      layoutRaw?.mobileCollapseSecondarySections ??
      PTILO_DETAIL_DEFAULT_LAYOUT_CONFIG.mobileCollapseSecondarySections,
  };

  const drawerRaw = raw?.sideDrawer;
  const variant: VenireNonModalSideDrawerVariant =
    drawerRaw?.variant === "landscapeSplit" || drawerRaw?.variant === "desktopInspector"
      ? drawerRaw.variant
      : PTILO_DETAIL_DEFAULT_SIDE_DRAWER_CONFIG.variant;
  const maxContainerWidth = Math.round(
    clamp(
      drawerRaw?.maxContainerWidth ??
        PTILO_DETAIL_SIDE_DRAWER_BOUNDS.defaultMaxContainerWidth,
      480,
      3840,
    ),
  );
  const maxDrawerAllowed = clamp(
    maxContainerWidth * 0.52,
    PTILO_DETAIL_SIDE_DRAWER_BOUNDS.minWidth,
    PTILO_DETAIL_SIDE_DRAWER_BOUNDS.maxWidth,
  );
  const fallbackDrawerWidth =
    variant === "desktopInspector"
      ? PTILO_DETAIL_SIDE_DRAWER_BOUNDS.defaultInspectorWidth
      : PTILO_DETAIL_SIDE_DRAWER_BOUNDS.defaultLandscapeSplitWidth;
  const sideDrawer: PtiloDetailSideDrawerConfig = {
    variant,
    width: Math.round(
      clamp(
        drawerRaw?.width ?? fallbackDrawerWidth,
        PTILO_DETAIL_SIDE_DRAWER_BOUNDS.minWidth,
        maxDrawerAllowed,
      ),
    ),
    maxContainerWidth,
    dismissOnContentTap:
      drawerRaw?.dismissOnContentTap ??
      PTILO_DETAIL_DEFAULT_SIDE_DRAWER_CONFIG.dismissOnContentTap,
    defaultPanel:
      drawerRaw?.defaultPanel === "comments" || drawerRaw?.defaultPanel === "customize"
        ? drawerRaw.defaultPanel
        : PTILO_DETAIL_DEFAULT_SIDE_DRAWER_CONFIG.defaultPanel,
  };

  const dialRaw = raw?.controlDial;
  const radialRaw = (dialRaw?.radialActions ?? PTILO_DETAIL_DEFAULT_DIAL_BINDINGS.radialActions)
    .filter((id): id is PtiloDetailDialActionId => DIAL_ACTION_SET.has(id))
    .slice(0, 8);
  const controlDial: PtiloDetailControlDialBindings = {
    placement:
      dialRaw?.placement && DIAL_PLACEMENT_SET.has(dialRaw.placement)
        ? dialRaw.placement
        : PTILO_DETAIL_DEFAULT_DIAL_BINDINGS.placement,
    tapAction:
      dialRaw?.tapAction && DIAL_ACTION_SET.has(dialRaw.tapAction)
        ? dialRaw.tapAction
        : PTILO_DETAIL_DEFAULT_DIAL_BINDINGS.tapAction,
    radialActions:
      radialRaw.length > 0
        ? radialRaw
        : PTILO_DETAIL_DEFAULT_DIAL_BINDINGS.radialActions,
    radius: clamp(dialRaw?.radius ?? 92, 72, 128),
    buttonSize: clamp(dialRaw?.buttonSize ?? 52, 42, 64),
    longPressDelayMs: Math.round(clamp(dialRaw?.longPressDelayMs ?? 140, 60, 400)),
    hapticsEnabled:
      dialRaw?.hapticsEnabled ?? PTILO_DETAIL_DEFAULT_DIAL_BINDINGS.hapticsEnabled,
    barDisplayMode:
      dialRaw?.barDisplayMode && DIAL_BAR_MODE_SET.has(dialRaw.barDisplayMode)
        ? dialRaw.barDisplayMode
        : PTILO_DETAIL_DEFAULT_DIAL_BINDINGS.barDisplayMode,
  };

  const contextOverrides: Partial<Record<PtiloDetailContextId, PtiloDetailZoneConfig>> = {};
  if (raw?.contextOverrides) {
    for (const ctx of PTILO_DETAIL_CONTEXT_IDS) {
      const entry = raw.contextOverrides[ctx];
      if (entry) {
        contextOverrides[ctx] = normalizePtiloDetailZoneConfig(entry);
      }
    }
  }

  const frameRaw = raw?.imageLoadFrame;
  const indicatorStyle: PtiloImageLoadIndicatorStyle =
    frameRaw?.indicatorStyle &&
    (PTILO_IMAGE_LOAD_INDICATOR_STYLES as readonly string[]).includes(frameRaw.indicatorStyle)
      ? frameRaw.indicatorStyle
      : PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME.indicatorStyle;
  const frameStyle: PtiloImageLoadFrameStyle =
    frameRaw?.style &&
    (PTILO_IMAGE_LOAD_FRAME_STYLES as readonly string[]).includes(frameRaw.style)
      ? frameRaw.style
      : PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME.style;
  const imageLoadFrame: PtiloImageLoadFrameConfig = {
    enabled: frameRaw?.enabled ?? PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME.enabled,
    style: frameStyle,
    showCenterIndicator:
      frameRaw?.showCenterIndicator ?? PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME.showCenterIndicator,
    indicatorStyle,
    showPercentage:
      frameRaw?.showPercentage ?? PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME.showPercentage,
  };

  const interRaw = raw?.imageInteraction;
  const imageInteraction: PtiloDetailImageInteractionConfig = {
    wheelHorizontalScroll:
      interRaw?.wheelHorizontalScroll ?? PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION.wheelHorizontalScroll,
    swipeSwitchArtwork:
      interRaw?.swipeSwitchArtwork ?? PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION.swipeSwitchArtwork,
    carouselDistancePaging:
      interRaw?.carouselDistancePaging ?? PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION.carouselDistancePaging,
    carouselDistanceThresholdPercent: Math.round(
      clamp(
        interRaw?.carouselDistanceThresholdPercent ??
          PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION.carouselDistanceThresholdPercent,
        10,
        100,
      ),
    ),
    tagsGroupByCategory:
      interRaw?.tagsGroupByCategory ?? PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION.tagsGroupByCategory,
    danmakuEnabled:
      interRaw?.danmakuEnabled ?? PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION.danmakuEnabled,
  };

  return {
    schemaVersion: 1,
    layout,
    globalZone: normalizePtiloDetailZoneConfig(raw?.globalZone),
    contextOverrides,
    controlDial,
    sideDrawer,
    imageLoadFrame,
    imageInteraction,
  };
}

/** Encodes the contract to a plain JSON-serializable object for `~/.freya/`. */
export function encodePtiloDetailCustomizerConfig(
  config: PtiloDetailCustomizerConfig,
): Record<string, unknown> {
  const normalized = normalizePtiloDetailCustomizerConfig(config);
  return {
    ...flutterZones(normalized),
    schemaVersion: normalized.schemaVersion,
    layout: { ...normalized.layout },
    globalZone: {
      ...normalized.globalZone,
      toolbarActions: normalized.globalZone.toolbarActions.map((r) => ({ ...r })),
      moduleOrder: [...normalized.globalZone.moduleOrder],
      hiddenModules: [...normalized.globalZone.hiddenModules],
    },
    contextOverrides: { ...normalized.contextOverrides },
    controlDial: {
      ...normalized.controlDial,
      radialActions: [...normalized.controlDial.radialActions],
    },
    sideDrawer: { ...normalized.sideDrawer },
    imageLoadFrame: { ...(normalized.imageLoadFrame ?? PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME) },
    imageInteraction: { ...(normalized.imageInteraction ?? PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION) },
  };
}

function bridgeFlutterZoneJson(raw: unknown): Partial<PtiloDetailZoneConfig> | undefined {
  if (!isRecord(raw)) return undefined;
  const rawActions = Array.isArray(raw.toolbarActions) ? raw.toolbarActions : undefined;
  const toolbarActions = rawActions
    ?.filter(isRecord)
    .map((entry) => ({
      id: entry.id as PtiloDetailToolbarActionId, shaped: entry.shaped === true,
      visible: entry.visible !== undefined ? Boolean(entry.visible) : entry.placement !== "hidden",
      overflowOnly: entry.overflowOnly !== undefined ? Boolean(entry.overflowOnly) : entry.placement === "overflow",
    }));
  return {
    ...readPlacement(raw),
    ...(toolbarActions ? { toolbarActions } : {}),
    ...(Array.isArray(raw.moduleOrder) ? { moduleOrder: raw.moduleOrder as PtiloDetailModuleId[] } : {}),
    ...(typeof raw.tabsMode === "string" ? { tabsMode: raw.tabsMode as PtiloDetailTabsMode } : {}),
    ...(typeof raw.tabsStyle === "string" ? { tabsStyle: raw.tabsStyle as PtiloDetailTabsStyle } : {}),
    ...(typeof raw.tabsMaxWidth === "number" ? { tabsMaxWidth: raw.tabsMaxWidth } : {}),
    ...(typeof raw.tabsShowCloseButton === "boolean" ? { tabsShowCloseButton: raw.tabsShowCloseButton } : {}),
    ...(Array.isArray(raw.hiddenModules) ? { hiddenModules: raw.hiddenModules as PtiloDetailModuleId[] } : {}),
  };
}

/** Safely decodes unknown JSON from `~/.freya/` (both NSH and Flutter Dart formats) with fallback to defaults. */
export function decodePtiloDetailCustomizerConfig(
  json: unknown,
): PtiloDetailCustomizerConfig {
  if (!isRecord(json)) return PTILO_DETAIL_CUSTOMIZER_DEFAULTS;
  if ("default" in json || "contexts" in json) {
    const contextsRaw = isRecord(json.contexts) ? json.contexts : {};
    const contextOverrides: Partial<Record<PtiloDetailContextId, PtiloDetailZoneConfig>> = {};
    for (const ctx of PTILO_DETAIL_CONTEXT_IDS) {
      const bridged = bridgeFlutterZoneJson(contextsRaw[ctx]);
      if (bridged) contextOverrides[ctx] = normalizePtiloDetailZoneConfig(bridged);
    }
    return normalizePtiloDetailCustomizerConfig({
      ...json, globalZone: normalizePtiloDetailZoneConfig(bridgeFlutterZoneJson(json.default)),
      contextOverrides,
    });
  }
  return normalizePtiloDetailCustomizerConfig(
    json as Partial<PtiloDetailCustomizerConfig>,
  );
}

// ---------------------------------------------------------------------------
// 8. Keyboard shortcuts, multi-page bounds & zoom/rotation a11y (NSH-4 R34)
// ---------------------------------------------------------------------------

export interface PtiloDetailShortcutHint {
  readonly id:
    | "prevPage"
    | "nextPage"
    | "zoomIn"
    | "zoomOut"
    | "resetZoom"
    | "rotate"
    | "bookmark"
    | "comments"
    | "close";
  readonly keys: string;
  readonly label: string;
}

export const PTILO_DETAIL_KEYBOARD_SHORTCUTS: readonly PtiloDetailShortcutHint[] = [
  { id: "prevPage", keys: "←", label: "上一页" },
  { id: "nextPage", keys: "→", label: "下一页" },
  { id: "zoomIn", keys: "+", label: "放大图片" },
  { id: "zoomOut", keys: "-", label: "缩小图片" },
  { id: "resetZoom", keys: "0", label: "重置缩放" },
  { id: "rotate", keys: "R", label: "顺时针旋转 90°" },
  { id: "bookmark", keys: "B", label: "切换收藏" },
  { id: "comments", keys: "C", label: "打开评论" },
  { id: "close", keys: "Esc", label: "收起面板或关闭详情" },
];

export const PTILO_DETAIL_ZOOM_BOUNDS = {
  min: 0.5,
  max: 4.0,
  default: 1.0,
} as const;

export function clampPtiloDetailPageIndex(index: number, pageCount: number): number {
  const safeCount = Number.isFinite(pageCount) ? Math.max(0, Math.floor(pageCount)) : 0;
  if (safeCount === 0) return 0;
  const safeIdx = Number.isFinite(index) ? Math.trunc(index) : 0;
  return Math.max(0, Math.min(safeIdx, safeCount - 1));
}

export function stepPtiloDetailPageIndex(
  currentIndex: number,
  delta: number,
  pageCount: number,
): number {
  const safeDelta = Number.isFinite(delta) ? Math.trunc(delta) : 0;
  return clampPtiloDetailPageIndex(
    clampPtiloDetailPageIndex(currentIndex, pageCount) + safeDelta,
    pageCount,
  );
}

export const PTILO_DETAIL_NARROW_COLLAPSE_BREAKPOINT = 720;

export function clampPtiloDetailZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return PTILO_DETAIL_ZOOM_BOUNDS.default;
  return Math.round(clamp(zoom, PTILO_DETAIL_ZOOM_BOUNDS.min, PTILO_DETAIL_ZOOM_BOUNDS.max) * 100) / 100;
}

export function resolvePtiloDetailDoubleTapZoom(
  currentZoom: number,
  targetZoom = 2.0,
): number {
  const safeCurrent = clampPtiloDetailZoom(currentZoom);
  if (safeCurrent > PTILO_DETAIL_ZOOM_BOUNDS.default + 0.01) {
    return PTILO_DETAIL_ZOOM_BOUNDS.default;
  }
  return clampPtiloDetailZoom(targetZoom);
}

export function shouldAutoCollapsePtiloDetailDrawer(
  viewportWidth: number,
  wideLayout: boolean,
): boolean {
  if (!wideLayout || !Number.isFinite(viewportWidth)) return true;
  return viewportWidth < PTILO_DETAIL_NARROW_COLLAPSE_BREAKPOINT;
}

export function stepPtiloDetailRotation(currentDeg: number, deltaDeg = 90): number {
  const cur = Number.isFinite(currentDeg) ? currentDeg : 0;
  const delta = Number.isFinite(deltaDeg) ? deltaDeg : 0;
  const raw = (cur + delta) % 360;
  return raw < 0 ? raw + 360 : raw;
}

export function formatPtiloDetailMediaA11yLabel(params: {
  readonly title: string;
  readonly pageIndex: number;
  readonly pageCount: number;
  readonly zoom?: number;
  readonly rotationDeg?: number;
}): string {
  const safeCount = Number.isFinite(params.pageCount) ? Math.max(1, Math.floor(params.pageCount)) : 1;
  const safePage = clampPtiloDetailPageIndex(params.pageIndex, safeCount) + 1;
  const zoomPct = Math.round(clampPtiloDetailZoom(params.zoom ?? 1) * 100);
  const rot = stepPtiloDetailRotation(params.rotationDeg ?? 0, 0);
  const rotPart = rot !== 0 ? `，旋转 ${rot}°` : "";
  return `${params.title}，第 ${safePage} 页，共 ${safeCount} 页，缩放 ${zoomPct}%${rotPart}`;
}

// ---------------------------------------------------------------------------
// 9. Motion / reducedMotion & long-image browsing helpers (NSH-4 R36)
// ---------------------------------------------------------------------------

export interface PtiloDetailMotionConfig {
  readonly reducedMotion: boolean;
  readonly drawerDurationMs: number;
  readonly toolbarDurationMs: number;
  readonly pageScrollAnimated: boolean;
}

export function resolvePtiloDetailMotionConfig(
  reducedMotion: boolean,
): PtiloDetailMotionConfig {
  if (reducedMotion) {
    return {
      reducedMotion: true,
      drawerDurationMs: 0,
      toolbarDurationMs: 0,
      pageScrollAnimated: false,
    };
  }
  return {
    reducedMotion: false,
    drawerDurationMs: 260,
    toolbarDurationMs: 180,
    pageScrollAnimated: true,
  };
}

export function isPtiloDetailLongImage(width: number, height: number): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return false;
  }
  return height / width >= 2.2;
}
