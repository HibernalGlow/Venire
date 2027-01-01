/**
 * Thin Crux Rust bridge for Waterfall / Social Feed Density, Card Tag Display,
 * and Per-Destination Timeline Grouping (`core/venire_state_core::domain::feed_density`).
 *
 * Architectural contract (ADR-0028):
 * - All clamping, tier classification, reset semantics, and Freya KV patch generation
 *   execute inside Crux Rust (`StateFacade.dispatch({ domain: "feed_density", ... })`).
 * - This TS module holds only a reactive projection signal + applies returned
 *   `persist_feed_density_settings` / `persist_feed_timeline_config` host effects
 *   to `FreyaSharedStore` (`~/.freya/`).
 */

declare function require(id: "nsh"): unknown;

interface SignalBox<T> {
  (): T;
  set(value: T): void;
  update(fn: (prev: T) => T): void;
}

function createSignal<T>(initial: T): SignalBox<T> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nshMod = require("nsh") as { signal?: <V>(v: V) => SignalBox<V> };
    if (typeof nshMod?.signal === "function") {
      return nshMod.signal(initial);
    }
  } catch {
    // Headless Bun test runtime without NSH native signal host.
  }
  let current = initial;
  const getter = (() => current) as SignalBox<T>;
  getter.set = (next: T) => {
    current = next;
  };
  getter.update = (fn: (prev: T) => T) => {
    current = fn(current);
  };
  return getter;
}

import type {
  CardAspectMode,
  CardInfoStyle,
  CardTagDisplayMode,
  DensityTier,
  FeedDensityViewModel,
  FeedLayoutMode,
  SocialArrangement,
  TimelineConfig,
  TimelinePreset,
} from "../../packages/venire-ui/src/components/discover/feedDensityTypes";

export type {
  CardAspectMode,
  CardInfoStyle,
  CardTagDisplayMode,
  DensityTier,
  FeedDensityViewModel,
  FeedLayoutMode,
  SocialArrangement,
  TimelineConfig,
  TimelinePreset,
};

export interface FeedDensityStateFacadePort {
  dispatch(eventJson: string): string;
  getDomain?(key: string): string;
  getViewModel(): string;
}

export interface FeedDensityStorePort {
  stringValue(key: string, fallback: string): string;
  boolValue(key: string, fallback: boolean): boolean;
  numberValue(key: string, fallback: number): number;
  setSettingValue(key: string, value: unknown): Promise<void>;
}

export interface FeedDensityCruxOptions {
  readonly destination?: string;
  readonly facade?: FeedDensityStateFacadePort | null;
  readonly initialTimeline?: TimelineConfig | null;
  readonly onPersistTimeline?: (destination: string, config: TimelineConfig) => void | Promise<void>;
}

interface CruxDispatchResponse {
  readonly ok: boolean;
  readonly changed: boolean;
  readonly revision: number;
  readonly effects?: readonly Record<string, unknown>[];
  readonly error?: string;
}

interface CruxViewModelEnvelope {
  readonly revision: number;
  readonly data?: {
    readonly feed_density?: FeedDensityViewModel;
  };
}

let registeredFacade: FeedDensityStateFacadePort | null = null;

export function registerFeedDensityStateFacade(facade: FeedDensityStateFacadePort | null): void {
  registeredFacade = facade;
}

export function getRegisteredFeedDensityStateFacade(): FeedDensityStateFacadePort | null {
  return registeredFacade;
}

export const DEFAULT_TIMELINE_CONFIG: TimelineConfig = {
  enabled: false,
  axis: "publishedAt",
  granularity: "smartRelative",
  order: "descending",
  subGroup: "none",
  subGroupLayout: "inheritFeed",
  collapseAfter: null,
  intraSort: "preserveOrder",
};

export const DEFAULT_FEED_DENSITY_VIEW: FeedDensityViewModel = {
  layout_mode: "masonry",
  destination_layouts: {},
  masonry_min_width_dp: 210,
  masonry_tier: "medium",
  grid_spacing_dp: 12,
  corner_radius_dp: 8,
  density_offset: 0,
  aspect_mode: "masonry",
  info_style: "overlay",
  masonry_multi_image_carousel: true,
  card_drag_follow: true,
  masonry_horizontal_mode: false,
  masonry_magnifier: false,
  masonry_step_paging: false,
  masonry_weighted_wall: false,
  social_feed_min_width_dp: 460,
  social_tier: "medium",
  social_multi_column_threshold_dp: 600,
  social_arrangement: "single",
  social_horizontal_mode: false,
  social_step_paging: false,
  card_tag_display_mode: "off",
  card_show_tags: false,
  timelines: {},
};

function parseJsonSafe<T>(raw: string): T | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function classifyMasonryTier(w: number): DensityTier {
  if (w <= 170) return "compact";
  if (w <= 240) return "medium";
  return "loose";
}

function classifySocialTier(w: number): DensityTier {
  if (w <= 380) return "compact";
  if (w <= 540) return "medium";
  return "loose";
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function parseAspectLoose(raw: string): CardAspectMode {
  const s = raw.trim().toLowerCase();
  if (s === "square" || s === "1:1") return "square";
  if (s === "portrait" || s === "3:4") return "portrait";
  if (s === "landscape" || s === "4:3") return "landscape";
  return "masonry";
}

function parseInfoStyleLoose(raw: string): CardInfoStyle {
  const s = raw.trim().toLowerCase();
  if (s === "below" || s === "classic") return "below";
  if (s === "minimal" || s === "pure") return "minimal";
  return "overlay";
}

function parseTagModeLoose(raw: string, showFallback: boolean): CardTagDisplayMode {
  const s = raw.trim().toUpperCase();
  if (s === "ALL" || s === "ALWAYS") return "all";
  if (s === "FAVORITES_ONLY" || s === "FAVORITES" || s === "BOOKMARKED") return "favorites_only";
  if (s === "OFF") return "off";
  return showFallback ? "all" : "off";
}

function timelineFromPreset(preset: TimelinePreset): TimelineConfig {
  switch (preset) {
    case "dailyFollow":
      return {
        enabled: true,
        axis: "publishedAt",
        granularity: "smartRelative",
        order: "descending",
        subGroup: "artist",
        subGroupLayout: "inheritFeed",
        collapseAfter: 6,
        intraSort: "timeDesc",
      };
    case "artistChronicle":
      return {
        enabled: true,
        axis: "publishedAt",
        granularity: "month",
        order: "descending",
        subGroup: "none",
        subGroupLayout: "inheritFeed",
        collapseAfter: null,
        intraSort: "timeDesc",
      };
    case "monthlyHighlights":
      return {
        enabled: true,
        axis: "publishedAt",
        granularity: "month",
        order: "descending",
        subGroup: "none",
        subGroupLayout: "inheritFeed",
        collapseAfter: null,
        intraSort: "popularityDesc",
      };
    case "off":
    default:
      return { ...DEFAULT_TIMELINE_CONFIG };
  }
}

function readHydrationFromStore(
  store: FeedDensityStorePort,
  destination?: string,
  initialTimeline?: TimelineConfig | null,
): Record<string, unknown> {
  const timelines: Record<string, TimelineConfig> = {};
  if (destination && initialTimeline) {
    timelines[destination] = initialTimeline;
  }
  return {
    layout_mode: store.stringValue("cards.feedLayoutMode", "masonry"),
    masonry_min_width_dp: Math.round(store.numberValue("cards.cardMinWidthDp", 210)),
    grid_spacing_dp: Math.round(store.numberValue("cards.cardGridSpacingDp", 12)),
    corner_radius_dp: Math.round(store.numberValue("cards.cardCornerRadiusDp", 8)),
    density_offset: Math.round(store.numberValue("cards.densityOffset", 0)),
    aspect_mode: store.stringValue("cards.cardAspectMode", "MASONRY"),
    info_style: store.stringValue("cards.cardInfoStyle", "overlay"),
    masonry_multi_image_carousel: store.boolValue("cards.masonryMultiImageCarousel", true),
    card_drag_follow: store.boolValue("cards.cardDragFollow", true),
    masonry_horizontal_mode: store.boolValue("cards.masonryHorizontalMode", false),
    masonry_magnifier: store.boolValue("cards.masonryHoverMagnifier", false),
    masonry_step_paging: store.boolValue("cards.masonrySwipeStepScroll", false),
    masonry_weighted_wall: store.boolValue("cards.masonryWeightedWall", false),
    social_feed_min_width_dp: Math.round(store.numberValue("cards.socialFeedMinWidthDp", 460)),
    social_multi_column_threshold_dp: Math.round(
      store.numberValue("cards.socialMultiColumnThresholdDp", 600),
    ),
    social_post_column_mode: store.stringValue("cards.socialPostColumnMode", "SINGLE"),
    merge_single_image_posts: store.boolValue("cards.mergeSingleImagePosts", false),
    social_horizontal_mode: store.boolValue("cards.socialHorizontalMode", false),
    social_step_paging: store.boolValue("cards.socialSwipeStepScroll", false),
    card_tag_display_mode: store.stringValue("cards.cardTagDisplayMode", "OFF"),
    card_show_tags: store.boolValue("cards.cardShowTags", false),
    ...(Object.keys(timelines).length > 0 ? { timelines } : {}),
  };
}

function readFallbackViewFromStore(
  store: FeedDensityStorePort,
  destination?: string,
  initialTimeline?: TimelineConfig | null,
): FeedDensityViewModel {
  const mw = clamp(store.numberValue("cards.cardMinWidthDp", 210), 140, 320);
  const sw = clamp(store.numberValue("cards.socialFeedMinWidthDp", 460), 220, 760);
  const merge = store.boolValue("cards.mergeSingleImagePosts", false);
  const colMode = store.stringValue("cards.socialPostColumnMode", "SINGLE").toUpperCase();
  const socialArrangement: SocialArrangement = merge
    ? "merged"
    : colMode === "DOUBLE"
      ? "double"
      : "single";
  const tagMode = parseTagModeLoose(
    store.stringValue("cards.cardTagDisplayMode", ""),
    store.boolValue("cards.cardShowTags", false),
  );
  const layoutRaw = store.stringValue("cards.feedLayoutMode", "masonry").toLowerCase();
  const layoutMode: FeedLayoutMode =
    layoutRaw === "stream" || layoutRaw === "social" || layoutRaw === "feed" || layoutRaw === "list"
      ? "stream"
      : "masonry";
  const timelines: Record<string, TimelineConfig> = {};
  if (destination && initialTimeline) timelines[destination] = initialTimeline;
  return {
    layout_mode: layoutMode,
    destination_layouts: destination ? { [destination]: layoutMode } : {},
    masonry_min_width_dp: mw,
    masonry_tier: classifyMasonryTier(mw),
    grid_spacing_dp: clamp(store.numberValue("cards.cardGridSpacingDp", 12), 4, 24),
    corner_radius_dp: clamp(store.numberValue("cards.cardCornerRadiusDp", 8), 0, 32),
    density_offset: clamp(store.numberValue("cards.densityOffset", 0), -1, 2),
    aspect_mode: parseAspectLoose(store.stringValue("cards.cardAspectMode", "MASONRY")),
    info_style: parseInfoStyleLoose(store.stringValue("cards.cardInfoStyle", "overlay")),
    masonry_multi_image_carousel: store.boolValue("cards.masonryMultiImageCarousel", true),
    card_drag_follow: store.boolValue("cards.cardDragFollow", true),
    masonry_horizontal_mode: store.boolValue("cards.masonryHorizontalMode", false),
    masonry_magnifier: store.boolValue("cards.masonryHoverMagnifier", false),
    masonry_step_paging: store.boolValue("cards.masonrySwipeStepScroll", false),
    masonry_weighted_wall: store.boolValue("cards.masonryWeightedWall", false),
    social_feed_min_width_dp: sw,
    social_tier: classifySocialTier(sw),
    social_multi_column_threshold_dp: clamp(
      store.numberValue("cards.socialMultiColumnThresholdDp", 600),
      320,
      1200,
    ),
    social_arrangement: socialArrangement,
    social_horizontal_mode: store.boolValue("cards.socialHorizontalMode", false),
    social_step_paging: store.boolValue("cards.socialSwipeStepScroll", false),
    card_tag_display_mode: tagMode,
    card_show_tags: tagMode !== "off",
    timelines,
  };
}

export function createFeedDensityCruxController(
  store: FeedDensityStorePort,
  options: FeedDensityCruxOptions = {},
) {
  const destination = options.destination?.trim() || undefined;
  const resolveFacade = (): FeedDensityStateFacadePort | null =>
    options.facade !== undefined ? options.facade : registeredFacade;

  const view = createSignal<FeedDensityViewModel>(
    readFallbackViewFromStore(store, destination, options.initialTimeline),
  );
  const lastRevision = createSignal(0);
  const cruxActive = createSignal(false);

  const syncFromFacade = (): boolean => {
    const facade = resolveFacade();
    if (!facade) return false;
    try {
      const env = parseJsonSafe<CruxViewModelEnvelope>(facade.getDomain?.("feed_density") ?? facade.getViewModel());
      if (env?.data?.feed_density) {
        view.set(env.data.feed_density);
        lastRevision.set(env.revision);
        cruxActive.set(true);
        return true;
      }
    } catch {
      cruxActive.set(false);
    }
    return false;
  };

  const applyHostEffects = (effects: readonly Record<string, unknown>[] | undefined): void => {
    if (!Array.isArray(effects) || effects.length === 0) return;
    for (const eff of effects) {
      if (eff.op === "persist_feed_density_settings" && eff.entries && typeof eff.entries === "object") {
        for (const [k, v] of Object.entries(eff.entries as Record<string, unknown>)) {
          void store.setSettingValue(k, v).catch(() => {});
        }
      } else if (
        eff.op === "persist_feed_timeline_config" &&
        typeof eff.destination === "string" &&
        typeof eff.config_json === "string"
      ) {
        const parsed = parseJsonSafe<TimelineConfig>(eff.config_json);
        if (parsed) {
          void options.onPersistTimeline?.(eff.destination, parsed);
        }
      }
    }
  };

  const dispatchCrux = (payload: Record<string, unknown>): boolean => {
    const facade = resolveFacade();
    if (!facade) return false;
    try {
      const res = parseJsonSafe<CruxDispatchResponse>(
        facade.dispatch(JSON.stringify({ domain: "feed_density", payload })),
      );
      if (res && res.ok) {
        cruxActive.set(true);
        lastRevision.set(res.revision);
        applyHostEffects(res.effects);
        syncFromFacade();
        return true;
      }
    } catch {
      cruxActive.set(false);
    }
    return false;
  };

  const hydrateFromStore = (timelineOverride?: TimelineConfig | null): void => {
    const tl = timelineOverride ?? options.initialTimeline;
    const settings = readHydrationFromStore(store, destination, tl);
    if (!dispatchCrux({ type: "hydrate", settings })) {
      view.set(readFallbackViewFromStore(store, destination, tl));
    }
  };

  // Initial hydration on creation
  hydrateFromStore();

  const fallbackPersist = (
    patch: Partial<FeedDensityViewModel>,
    kv: Record<string, unknown>,
    timelineDest?: { dest: string; config: TimelineConfig },
  ) => {
    view.update((prev) => ({
      ...prev,
      ...patch,
      timelines: timelineDest
        ? { ...prev.timelines, [timelineDest.dest]: timelineDest.config }
        : prev.timelines,
    }));
    for (const [k, v] of Object.entries(kv)) {
      void store.setSettingValue(k, v).catch(() => {});
    }
    if (timelineDest) {
      void options.onPersistTimeline?.(timelineDest.dest, timelineDest.config);
    }
  };

  const setLayoutMode = (mode: FeedLayoutMode, dest = destination): void => {
    if (dispatchCrux({ type: "set_layout_mode", destination: dest ?? null, mode })) return;
    fallbackPersist(
      {
        layout_mode: mode,
        destination_layouts: dest
          ? { ...view().destination_layouts, [dest]: mode }
          : view().destination_layouts,
      },
      { "cards.feedLayoutMode": mode },
    );
  };

  const toggleLayoutMode = (dest = destination): void => {
    const current = dest ? (view().destination_layouts[dest] ?? view().layout_mode) : view().layout_mode;
    setLayoutMode(current === "stream" ? "masonry" : "stream", dest);
  };

  const setMasonryMinWidthDp = (widthDp: number): void => {
    const clamped = clamp(widthDp, 140, 320);
    if (dispatchCrux({ type: "set_masonry_min_width_dp", width_dp: clamped })) return;
    fallbackPersist(
      { masonry_min_width_dp: clamped, masonry_tier: classifyMasonryTier(clamped) },
      { "cards.cardMinWidthDp": clamped },
    );
  };

  const setGridSpacingDp = (spacingDp: number): void => {
    const clamped = clamp(spacingDp, 4, 24);
    if (dispatchCrux({ type: "set_grid_spacing_dp", spacing_dp: clamped })) return;
    fallbackPersist({ grid_spacing_dp: clamped }, { "cards.cardGridSpacingDp": clamped });
  };

  const setAspectMode = (mode: CardAspectMode): void => {
    if (dispatchCrux({ type: "set_aspect_mode", mode })) return;
    fallbackPersist({ aspect_mode: mode }, { "cards.cardAspectMode": mode.toUpperCase() });
  };

  const setInfoStyle = (style: CardInfoStyle): void => {
    if (dispatchCrux({ type: "set_info_style", style })) return;
    fallbackPersist({ info_style: style }, { "cards.cardInfoStyle": style });
  };

  const setDensityOffset = (offset: number): void => {
    const clamped = clamp(offset, -1, 2);
    if (dispatchCrux({ type: "set_density_offset", offset: clamped })) return;
    fallbackPersist({ density_offset: clamped }, { "cards.densityOffset": clamped });
  };

  const setMasonryMultiImageCarousel = (enabled: boolean): void => {
    if (dispatchCrux({ type: "set_masonry_multi_image_carousel", enabled })) return;
    fallbackPersist(
      { masonry_multi_image_carousel: enabled },
      { "cards.masonryMultiImageCarousel": enabled },
    );
  };

  const setCardDragFollow = (enabled: boolean): void => {
    if (dispatchCrux({ type: "set_card_drag_follow", enabled })) return;
    fallbackPersist({ card_drag_follow: enabled }, { "cards.cardDragFollow": enabled });
  };

  const setMasonryHorizontalMode = (enabled: boolean): void => {
    if (dispatchCrux({ type: "set_masonry_horizontal_mode", enabled })) return;
    fallbackPersist(
      { masonry_horizontal_mode: enabled },
      { "cards.masonryHorizontalMode": enabled },
    );
  };

  const setMasonryMagnifier = (enabled: boolean): void => {
    if (dispatchCrux({ type: "set_masonry_magnifier", enabled })) return;
    fallbackPersist({ masonry_magnifier: enabled }, { "cards.masonryHoverMagnifier": enabled });
  };

  const setMasonryStepPaging = (enabled: boolean): void => {
    if (dispatchCrux({ type: "set_masonry_step_paging", enabled })) return;
    fallbackPersist({ masonry_step_paging: enabled }, { "cards.masonrySwipeStepScroll": enabled });
  };

  const setMasonryWeightedWall = (enabled: boolean): void => {
    if (dispatchCrux({ type: "set_masonry_weighted_wall", enabled })) return;
    fallbackPersist({ masonry_weighted_wall: enabled }, { "cards.masonryWeightedWall": enabled });
  };

  const setSocialFeedMinWidthDp = (widthDp: number): void => {
    const clamped = clamp(widthDp, 220, 760);
    if (dispatchCrux({ type: "set_social_feed_min_width_dp", width_dp: clamped })) return;
    fallbackPersist(
      { social_feed_min_width_dp: clamped, social_tier: classifySocialTier(clamped) },
      { "cards.socialFeedMinWidthDp": clamped },
    );
  };

  const setSocialMultiColumnThresholdDp = (thresholdDp: number): void => {
    const clamped = clamp(thresholdDp, 320, 1200);
    if (dispatchCrux({ type: "set_social_multi_column_threshold_dp", threshold_dp: clamped })) return;
    fallbackPersist(
      { social_multi_column_threshold_dp: clamped },
      { "cards.socialMultiColumnThresholdDp": clamped },
    );
  };

  const setSocialArrangement = (arrangement: SocialArrangement): void => {
    if (dispatchCrux({ type: "set_social_arrangement", arrangement })) return;
    const kv: Record<string, unknown> = {
      "cards.mergeSingleImagePosts": arrangement === "merged",
    };
    if (arrangement !== "merged") {
      kv["cards.socialPostColumnMode"] = arrangement === "double" ? "DOUBLE" : "SINGLE";
    }
    fallbackPersist({ social_arrangement: arrangement }, kv);
  };

  const setSocialHorizontalMode = (enabled: boolean): void => {
    if (dispatchCrux({ type: "set_social_horizontal_mode", enabled })) return;
    fallbackPersist({ social_horizontal_mode: enabled }, { "cards.socialHorizontalMode": enabled });
  };

  const setSocialStepPaging = (enabled: boolean): void => {
    if (dispatchCrux({ type: "set_social_step_paging", enabled })) return;
    fallbackPersist({ social_step_paging: enabled }, { "cards.socialSwipeStepScroll": enabled });
  };

  const setCardTagDisplayMode = (mode: CardTagDisplayMode): void => {
    if (dispatchCrux({ type: "set_card_tag_display_mode", mode })) return;
    const storageVal =
      mode === "all" ? "ALL" : mode === "favorites_only" ? "FAVORITES_ONLY" : "OFF";
    fallbackPersist(
      { card_tag_display_mode: mode, card_show_tags: mode !== "off" },
      { "cards.cardTagDisplayMode": storageVal, "cards.cardShowTags": mode !== "off" },
    );
  };

  const setTimelineConfig = (config: TimelineConfig, dest = destination): void => {
    if (!dest) return;
    if (dispatchCrux({ type: "set_timeline_config", destination: dest, config })) return;
    fallbackPersist({}, {}, { dest, config });
  };

  const applyTimelinePreset = (preset: TimelinePreset, dest = destination): void => {
    if (!dest) return;
    if (dispatchCrux({ type: "apply_timeline_preset", destination: dest, preset })) return;
    fallbackPersist({}, {}, { dest, config: timelineFromPreset(preset) });
  };

  const reset = (resetTimeline = true): void => {
    if (
      dispatchCrux({
        type: "reset",
        destination: destination ?? null,
        reset_timeline: resetTimeline,
      })
    ) {
      return;
    }
    const resetKv: Record<string, unknown> = {
      "cards.cardAspectMode": "MASONRY",
      "cards.cardMinWidthDp": 210,
      "cards.cardGridSpacingDp": 12,
      "cards.densityOffset": 0,
      "cards.masonryMultiImageCarousel": true,
      "cards.cardDragFollow": true,
      "cards.masonrySwipeStepScroll": false,
      "cards.socialSwipeStepScroll": false,
      "cards.socialFeedMinWidthDp": 460,
      "cards.socialMultiColumnThresholdDp": 600,
      "cards.socialPostColumnMode": "SINGLE",
      "cards.mergeSingleImagePosts": false,
      "cards.cardTagDisplayMode": "OFF",
      "cards.cardShowTags": false,
      "cards.masonryHorizontalMode": false,
      "cards.masonryHoverMagnifier": false,
      "cards.socialHorizontalMode": false,
      "cards.masonryWeightedWall": false,
    };
    fallbackPersist(
      {
        ...DEFAULT_FEED_DENSITY_VIEW,
        layout_mode: view().layout_mode,
        destination_layouts: view().destination_layouts,
        info_style: view().info_style,
      },
      resetKv,
      resetTimeline && destination
        ? { dest: destination, config: { ...DEFAULT_TIMELINE_CONFIG } }
        : undefined,
    );
  };

  const effectiveLayoutMode = (dest = destination): FeedLayoutMode => {
    const v = view();
    if (dest && v.destination_layouts[dest]) return v.destination_layouts[dest];
    return v.layout_mode;
  };

  const timelineConfig = (dest = destination): TimelineConfig => {
    const v = view();
    if (dest && v.timelines[dest]) return v.timelines[dest];
    return DEFAULT_TIMELINE_CONFIG;
  };

  return {
    view,
    lastRevision,
    cruxActive,
    hydrateFromStore,
    syncFromFacade,
    effectiveLayoutMode,
    timelineConfig,
    setLayoutMode,
    toggleLayoutMode,
    setMasonryMinWidthDp,
    setGridSpacingDp,
    setAspectMode,
    setInfoStyle,
    setDensityOffset,
    setMasonryMultiImageCarousel,
    setCardDragFollow,
    setMasonryHorizontalMode,
    setMasonryMagnifier,
    setMasonryStepPaging,
    setMasonryWeightedWall,
    setSocialFeedMinWidthDp,
    setSocialMultiColumnThresholdDp,
    setSocialArrangement,
    setSocialHorizontalMode,
    setSocialStepPaging,
    setCardTagDisplayMode,
    setTimelineConfig,
    applyTimelinePreset,
    reset,
  };
}

export type FeedDensityCruxController = ReturnType<typeof createFeedDensityCruxController>;

export function bindFeedDensityPanelProps(ctrl: FeedDensityCruxController) {
  return {
    view: ctrl.view,
    effectiveLayoutMode: () => ctrl.effectiveLayoutMode(),
    timelineConfig: () => ctrl.timelineConfig(),
    onSetLayoutMode: (mode: FeedLayoutMode) => ctrl.setLayoutMode(mode),
    onSetMasonryMinWidthDp: (w: number) => ctrl.setMasonryMinWidthDp(w),
    onSetGridSpacingDp: (s: number) => ctrl.setGridSpacingDp(s),
    onSetAspectMode: (m: CardAspectMode) => ctrl.setAspectMode(m),
    onSetInfoStyle: (s: CardInfoStyle) => ctrl.setInfoStyle(s),
    onSetMasonryMultiImageCarousel: (v: boolean) => ctrl.setMasonryMultiImageCarousel(v),
    onSetCardDragFollow: (v: boolean) => ctrl.setCardDragFollow(v),
    onSetMasonryHorizontalMode: (v: boolean) => ctrl.setMasonryHorizontalMode(v),
    onSetMasonryMagnifier: (v: boolean) => ctrl.setMasonryMagnifier(v),
    onSetMasonryStepPaging: (v: boolean) => ctrl.setMasonryStepPaging(v),
    onSetMasonryWeightedWall: (v: boolean) => ctrl.setMasonryWeightedWall(v),
    onSetSocialFeedMinWidthDp: (w: number) => ctrl.setSocialFeedMinWidthDp(w),
    onSetSocialMultiColumnThresholdDp: (t: number) => ctrl.setSocialMultiColumnThresholdDp(t),
    onSetSocialArrangement: (a: SocialArrangement) => ctrl.setSocialArrangement(a),
    onSetSocialHorizontalMode: (v: boolean) => ctrl.setSocialHorizontalMode(v),
    onSetSocialStepPaging: (v: boolean) => ctrl.setSocialStepPaging(v),
    onSetCardTagDisplayMode: (m: CardTagDisplayMode) => ctrl.setCardTagDisplayMode(m),
    onSetTimelineConfig: (cfg: TimelineConfig) => ctrl.setTimelineConfig(cfg),
    onApplyTimelinePreset: (p: TimelinePreset) => ctrl.applyTimelinePreset(p),
    onReset: () => ctrl.reset(true),
  };
}

export function bindLayoutDensitySheetProps(ctrl: FeedDensityCruxController) {
  return {
    view: ctrl.view,
    effectiveLayoutMode: () => ctrl.effectiveLayoutMode(),
    onSetLayoutMode: (mode: FeedLayoutMode) => ctrl.setLayoutMode(mode),
    onSetInfoStyle: (style: CardInfoStyle) => ctrl.setInfoStyle(style),
    onSetAspectMode: (mode: CardAspectMode) => ctrl.setAspectMode(mode),
    onSetDensityOffset: (offset: number) => ctrl.setDensityOffset(offset),
    onSetMasonryMultiImageCarousel: (enabled: boolean) => ctrl.setMasonryMultiImageCarousel(enabled),
    onSetCardDragFollow: (enabled: boolean) => ctrl.setCardDragFollow(enabled),
  };
}
