/**
 * `~/.freya/` KV read-layer, live backend hydration, write-back setters,
 * workspace session persistence, and Schema v1 customizers export/import.
 *
 * Extracted from `freyaSharedStore.ts` (V29-R71-NEON-SPLIT-FREYA-STORE).
 */

import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import { materializeDirectSiteWorkspace } from "./directSiteCatalog";
import {
  DEFAULT_VENIRE_SHAPE_CONFIG,
  type VenireShapeConfig,
} from "../../packages/venire-ui/src/components/expressive";
import {
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  applyFreyaLanguagePreference,
  isFreyaLanguageKey,
  normalizeLocaleTag,
  readFreyaLanguagePreference,
  setVenireLocale,
  writeFreyaLanguagePreference,
} from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  encodePtiloDetailCustomizerConfig,
  type PtiloDetailCustomizerConfig,
} from "../../packages/venire-ui/src/components/detail/detail_customizer_contract";
import type { PtiloDetailSidebarMode } from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  encodeSettingValue,
  type WorkspaceDefRecord,
  type WorkspaceSessionSnapshot,
} from "./ptiloBackend";
import { workspaceList, restoredWorkspaceId } from "./specialWorkspaces";
import {
  desktopWorkspaces,
  clampInt,
  decodeStringList,
  flattenKv,
  parseBubblePlacement,
  parseCardAspectMode,
  parseCardInfoStyle,
  parseCustomizersImportPayload,
  parseFeedLayoutMode,
  readNested,
  writeNested,
} from "./freyaSharedStoreHelpers";
import type {
  FreyaBackendAdapter,
  FreyaCardDensityPatch,
  FreyaCustomizersExportSnapshot,
  FreyaCustomizersImportResult,
  FreyaHydrateResult,
  FreyaKvReaders,
  FreyaPersistenceDeps,
  FreyaSignalHandle,
  FreyaWorkspaceSwitchResult,
} from "./freyaSharedStoreTypes";

export function createFreyaKvReaders(
  snapshot: FreyaSignalHandle<Record<string, unknown>>,
  kvCache: FreyaSignalHandle<Record<string, string>>,
): FreyaKvReaders {
  const stringValue = (key: string, fallback: string): string => {
    const kv = kvCache()[key];
    if (kv !== undefined && kv.length > 0) return kv;
    const nested = readNested(snapshot(), key);
    if (typeof nested === "string" && nested.length > 0) return nested;
    if (nested !== undefined && nested !== null) return encodeSettingValue(nested);
    return fallback;
  };

  const boolValue = (key: string, fallback: boolean): boolean => {
    const kv = kvCache()[key];
    if (kv !== undefined) {
      if (kv.toLowerCase() === "true") return true;
      if (kv.toLowerCase() === "false") return false;
    }
    const nested = readNested(snapshot(), key);
    if (typeof nested === "boolean") return nested;
    if (typeof nested === "string") {
      if (nested.toLowerCase() === "true") return true;
      if (nested.toLowerCase() === "false") return false;
    }
    return fallback;
  };

  const numberValue = (key: string, fallback: number): number => {
    const kv = kvCache()[key];
    if (kv !== undefined) {
      const n = Number(kv);
      if (Number.isFinite(n)) return n;
    }
    const nested = readNested(snapshot(), key);
    if (typeof nested === "number" && Number.isFinite(nested)) return nested;
    if (typeof nested === "string") {
      const n = Number(nested);
      if (Number.isFinite(n)) return n;
    }
    return fallback;
  };

  const hasKey = (key: string): boolean =>
    key in kvCache() || readNested(snapshot(), key) !== undefined;

  return { stringValue, boolValue, numberValue, hasKey };
}

export function createFreyaCardReaders(readers: FreyaKvReaders) {
  const { stringValue, boolValue, numberValue } = readers;

  const cardCornerRadiusDp = (): number =>
    clampInt(
      numberValue("cards.cardCornerRadiusDp", FREYA_PTILO_DEFAULTS.cards.cardCornerRadiusDp),
      0,
      32,
    );

  const cardGridSpacingDp = (): number =>
    resolvePtiloGridSpacing(
      numberValue("cards.cardGridSpacingDp", FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp),
    );

  const cardLayoutMode = (): PtiloFeedLayoutMode =>
    parseFeedLayoutMode(stringValue("cards.feedLayoutMode", "masonry"));

  const cardAspectMode = (): PtiloCardAspectMode =>
    parseCardAspectMode(
      stringValue(
        "cards.cardAspectMode",
        stringValue("cards.aspectMode", FREYA_PTILO_DEFAULTS.cards.cardAspectMode),
      ),
    );

  const cardInfoStyle = (): PtiloCardInfoStyle =>
    parseCardInfoStyle(
      stringValue(
        "cards.cardInfoStyle",
        stringValue("cards.infoStyle", FREYA_PTILO_DEFAULTS.cards.cardInfoStyle),
      ),
    );

  const cardDensityOffset = (): number =>
    clampInt(numberValue("cards.densityOffset", 0), -1, 2);

  const cardMinWidthDp = (): number =>
    clampInt(
      numberValue("cards.cardMinWidthDp", FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp),
      PTILO_WATERFALL_MIN_WIDTH_MIN,
      PTILO_WATERFALL_MIN_WIDTH_MAX,
    );

  const cardShowTags = (): boolean =>
    boolValue("cards.cardShowTags", FREYA_PTILO_DEFAULTS.cards.cardShowTags);

  const cardTagDisplayMode = (): string =>
    stringValue("cards.cardTagDisplayMode", FREYA_PTILO_DEFAULTS.cards.cardTagDisplayMode);

  const cardShowAiBadge = (): boolean =>
    boolValue("cards.cardShowAiBadge", FREYA_PTILO_DEFAULTS.cards.cardShowAiBadge);

  const cardCompactBookmarkCount = (): boolean =>
    boolValue("cards.cardCompactBookmarkCount", FREYA_PTILO_DEFAULTS.cards.cardCompactBookmarkCount);

  const masonryMultiImageCarousel = (): boolean =>
    boolValue("cards.masonryMultiImageCarousel", FREYA_PTILO_DEFAULTS.cards.masonryMultiImageCarousel);

  const masonryHorizontalMode = (): boolean =>
    boolValue("cards.masonryHorizontalMode", FREYA_PTILO_DEFAULTS.cards.masonryHorizontalMode);

  const masonryHoverMagnifier = (): boolean =>
    boolValue("cards.masonryHoverMagnifier", false);

  const masonrySwipeStepScroll = (): boolean =>
    boolValue("cards.masonrySwipeStepScroll", FREYA_PTILO_DEFAULTS.cards.masonrySwipeStepScroll);

  const socialFeedMinWidthDp = (): number =>
    clampInt(numberValue("cards.socialFeedMinWidthDp", 460), 220, 760);

  const socialMultiColumnThresholdDp = (): number =>
    clampInt(numberValue("cards.socialMultiColumnThresholdDp", 600), 320, 1200);

  const socialPostColumnMode = (): string =>
    stringValue("cards.socialPostColumnMode", "SINGLE").toUpperCase();

  const mergeSingleImagePosts = (): boolean =>
    boolValue("cards.mergeSingleImagePosts", false);

  const socialHorizontalMode = (): boolean =>
    boolValue("cards.socialHorizontalMode", false);

  const socialSwipeStepScroll = (): boolean =>
    boolValue("cards.socialSwipeStepScroll", false);

  const cardDensityConfig = () => ({
    layoutMode: cardLayoutMode(),
    aspectMode: cardAspectMode(),
    infoStyle: cardInfoStyle(),
    densityOffset: cardDensityOffset(),
    cornerRadiusDp: cardCornerRadiusDp(),
    gridSpacingDp: cardGridSpacingDp(),
    cardMinWidthDp: cardMinWidthDp(),
    cardShowTags: cardShowTags(),
    cardTagDisplayMode: cardTagDisplayMode(),
    cardShowAiBadge: cardShowAiBadge(),
    cardCompactBookmarkCount: cardCompactBookmarkCount(),
    masonryMultiImageCarousel: masonryMultiImageCarousel(),
    masonryHorizontalMode: masonryHorizontalMode(),
    masonryHoverMagnifier: masonryHoverMagnifier(),
    masonrySwipeStepScroll: masonrySwipeStepScroll(),
    socialFeedMinWidthDp: socialFeedMinWidthDp(),
    socialMultiColumnThresholdDp: socialMultiColumnThresholdDp(),
    socialPostColumnMode: socialPostColumnMode(),
    mergeSingleImagePosts: mergeSingleImagePosts(),
    socialHorizontalMode: socialHorizontalMode(),
    socialSwipeStepScroll: socialSwipeStepScroll(),
  });

  return {
    cardCornerRadiusDp,
    cardGridSpacingDp,
    cardLayoutMode,
    cardAspectMode,
    cardInfoStyle,
    cardDensityOffset,
    cardMinWidthDp,
    cardShowTags,
    cardTagDisplayMode,
    cardShowAiBadge,
    cardCompactBookmarkCount,
    masonryMultiImageCarousel,
    masonryHorizontalMode,
    masonryHoverMagnifier,
    masonrySwipeStepScroll,
    socialFeedMinWidthDp,
    socialMultiColumnThresholdDp,
    socialPostColumnMode,
    mergeSingleImagePosts,
    socialHorizontalMode,
    socialSwipeStepScroll,
    cardDensityConfig,
  };
}

export function createFreyaStorePersistence(
  adapter: FreyaBackendAdapter,
  deps: FreyaPersistenceDeps,
) {
  const {
    snapshot,
    kvCache,
    hydrated,
    workspaces,
    orderedWorkspaces,
    activeWorkspaceId,
    sessions,
    activeWorkspace,
    stringValue,
    boolValue,
    resolveTopBarCustomization,
    resolveStartupTab,
    shapeConfig,
    cardDensityConfig,
  } = deps;

  const languagePreference = (): string => readFreyaLanguagePreference({ stringValue });

  const resolvedLocale = (): string | null => normalizeLocaleTag(languagePreference());

  const applySnapshot = (raw: Record<string, unknown>) => {
    const clean = { ...raw };
    delete clean.ptiloAccount;
    snapshot.set(clean);
    kvCache.set(flattenKv(clean));
    const pref = readFreyaLanguagePreference({ stringValue });
    if (pref) {
      applyFreyaLanguagePreference(pref);
    }
  };

  let selection = 0;
  let switchWrites = Promise.resolve();
  const acceptLists = (all: readonly WorkspaceDefRecord[], ordered: readonly WorkspaceDefRecord[]) => {
    if (!all.length && !ordered.length) return;
    workspaces.set(workspaceList([...all, ...ordered], desktopWorkspaces()));
    orderedWorkspaces.set(workspaceList(ordered.length ? ordered : all, desktopWorkspaces()));
  };

  const hydrate = async (): Promise<FreyaHydrateResult> => {
    const [settingsRes, workspacesRes] = await Promise.allSettled([
      adapter.exportSettingsSnapshot(false),
      adapter.fetchWorkspaces(),
    ]);

    if (settingsRes.status === "fulfilled" && settingsRes.value) {
      applySnapshot(settingsRes.value);
    }

    if (workspacesRes.status === "fulfilled" && selection === 0) {
      const payload = workspacesRes.value;
      acceptLists(payload.workspaces, payload.orderedWorkspaces);
      activeWorkspaceId.set(restoredWorkspaceId(payload.activeWorkspaceId, workspaces()));
    }

    const active = activeWorkspace();
    let session: WorkspaceSessionSnapshot = {};
    try {
      session = await adapter.fetchWorkspaceSession(active.id);
      sessions.update((prev) => ({ ...prev, [active.id]: session }));
    } catch {
      session = sessions()[active.id] ?? {};
    }

    hydrated.set(true);
    return {
      workspace: active,
      session,
      startupTab: resolveStartupTab(active, session),
    };
  };

  // Optimistic reads stay synchronous. Order overlapping writes to the same
  // key so a slower previous drag sample cannot replace the released value.
  const writing = new Map<string, Promise<void>>();
  const publishSetting = (key: string, value: unknown) => {
    snapshot.update((prev) => writeNested(prev, key, value));
    kvCache.update((prev) => ({ ...prev, [key]: encodeSettingValue(value) }));
    if (isFreyaLanguageKey(key)) {
      setVenireLocale(typeof value === "string" ? value : value == null ? null : String(value));
    }
  };
  const setSettingValue = async (key: string, value: unknown): Promise<void> => {
    // Dialog drafts must remain cancellable after a failed disk write.
    const confirmFirst = key.startsWith("navigation.sidebarGroups.");
    if (!confirmFirst) publishSetting(key, value);
    const previous = writing.get(key);
    const save = () => adapter.saveSetting(key, value);
    const request = previous ? previous.then(save, save) : save();
    writing.set(key, request);
    try {
      await request;
      if (confirmFirst) publishSetting(key, value);
    } finally {
      if (writing.get(key) === request) writing.delete(key);
    }
  };

  const setLanguagePreference = async (raw: string | null): Promise<string | null> =>
    writeFreyaLanguagePreference({ stringValue, setSettingValue }, raw);

  const setDarkMode = async (dark: boolean): Promise<void> => {
    await setSettingValue("appearance.themeMode", dark ? "dark" : "light");
  };

  const setSidebarExpanded = async (expanded: boolean): Promise<void> => {
    await setSettingValue("navigation.sidebarExpanded", expanded);
  };

  const setDetailSidebarMode = async (mode: PtiloDetailSidebarMode): Promise<void> => {
    await Promise.all([
      setSettingValue("detail.sidebarMode", mode),
      setSettingValue("cards.detailPresentationStyle", mode),
    ]);
  };

  const setDetailSidebarWidthDp = async (widthDp: number): Promise<void> => {
    const clamped = clampInt(widthDp, 280, 820);
    await Promise.all([
      setSettingValue("ptiloExtensions.detailSidebarWidthDp", clamped),
      setSettingValue("detail.sidebarWidthDp", clamped),
    ]);
  };

  const setDetailModuleOrderJson = async (
    serializedJson: string,
    moduleIds?: readonly string[],
  ): Promise<void> => {
    const writes: Promise<void>[] = [
      setSettingValue("detail.moduleOrderJson", serializedJson),
    ];
    if (moduleIds && moduleIds.length > 0) {
      writes.push(setSettingValue("detail.moduleOrder", [...moduleIds]));
    }
    await Promise.all(writes);
  };

  const setDetailCustomizerConfig = async (
    config: PtiloDetailCustomizerConfig,
  ): Promise<void> => {
    const encoded = encodePtiloDetailCustomizerConfig(config);
    const writes: Promise<void>[] = [
      setSettingValue("detail.toolbarCustomization", encoded),
      setSettingValue("detail.moduleOrder", [...config.globalZone.moduleOrder]),
    ];
    if (config.imageLoadFrame) {
      writes.push(
        setSettingValue("appearance.detailImageLoadFrameEnabled", config.imageLoadFrame.enabled),
        setSettingValue("appearance.detailImageLoadFrameStyle", config.imageLoadFrame.style),
        setSettingValue("appearance.detailImageLoadFrameCenterIndicator", config.imageLoadFrame.showCenterIndicator),
        setSettingValue("appearance.detailImageLoadFrameIndicatorStyle", config.imageLoadFrame.indicatorStyle),
        setSettingValue("appearance.detailImageLoadFrameShowPercentage", config.imageLoadFrame.showPercentage),
      );
    }
    if (config.imageInteraction) {
      writes.push(
        setSettingValue("appearance.detailImageWheelHorizontalScroll", config.imageInteraction.wheelHorizontalScroll),
        setSettingValue("appearance.detailSwipeSwitchArtwork", config.imageInteraction.swipeSwitchArtwork),
        setSettingValue("detail.swipeSwitchArtwork", config.imageInteraction.swipeSwitchArtwork),
        setSettingValue("appearance.detailCarouselDistancePaging", config.imageInteraction.carouselDistancePaging),
        setSettingValue("appearance.detailCarouselDistanceThresholdPercent", config.imageInteraction.carouselDistanceThresholdPercent),
        setSettingValue("appearance.detailTagsGroupByCategory", config.imageInteraction.tagsGroupByCategory),
      );
    }
    await Promise.all(writes);
  };

  const setDetailSwipeSwitchArtwork = async (enabled: boolean): Promise<void> => {
    await Promise.all([
      setSettingValue("appearance.detailSwipeSwitchArtwork", Boolean(enabled)),
      setSettingValue("detail.swipeSwitchArtwork", Boolean(enabled)),
    ]);
  };

  const setDetailKeepPlaceholder = async (enabled: boolean): Promise<void> => {
    await setSettingValue("detail.keepPlaceholderWhenCollapsed", Boolean(enabled));
  };

  const setShapeConfig = async (
    next: Partial<VenireShapeConfig>,
  ): Promise<void> => {
    const writes: Promise<void>[] = [];
    if (next.morphEnabled !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeMorphEnabled", Boolean(next.morphEnabled)),
      );
    }
    if (next.randomTrigger !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeRandomTrigger", next.randomTrigger),
      );
    }
    if (next.randomIntervalSeconds !== undefined) {
      writes.push(
        setSettingValue(
          "appearance.shapeRandomIntervalSeconds",
          clampInt(next.randomIntervalSeconds, 5, 300),
        ),
      );
    }
    if (next.fixedHeroPreset !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeFixedHeroPreset", next.fixedHeroPreset),
      );
    }
    if (next.applyAvatars !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeApplyAvatars", Boolean(next.applyAvatars)),
      );
    }
    if (next.applyHero !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeApplyHero", Boolean(next.applyHero)),
      );
    }
    if (next.applyEmptyStates !== undefined) {
      writes.push(
        setSettingValue(
          "appearance.shapeApplyEmptyStates",
          Boolean(next.applyEmptyStates),
        ),
      );
    }
    if (next.applyBadges !== undefined) {
      writes.push(
        setSettingValue("appearance.shapeApplyBadges", Boolean(next.applyBadges)),
      );
    }
    if (next.applyMediaAccents !== undefined) {
      writes.push(
        setSettingValue(
          "appearance.shapeApplyMediaAccents",
          Boolean(next.applyMediaAccents),
        ),
      );
    }
    await Promise.all(writes);
  };

  const resetShapeConfig = async (): Promise<void> => {
    await setShapeConfig(DEFAULT_VENIRE_SHAPE_CONFIG);
  };

  const setCardCornerRadiusDp = async (value: number): Promise<void> => {
    await setSettingValue("cards.cardCornerRadiusDp", clampInt(value, 0, 32));
  };

  const setCardGridSpacingDp = async (value: number): Promise<void> => {
    await setSettingValue("cards.cardGridSpacingDp", resolvePtiloGridSpacing(value));
  };

  const setCardLayoutMode = async (mode: PtiloFeedLayoutMode): Promise<void> => {
    await setSettingValue(
      "cards.feedLayoutMode",
      normalizePtiloFeedLayoutMode(parseFeedLayoutMode(mode)),
    );
  };

  const setCardAspectMode = async (mode: PtiloCardAspectMode): Promise<void> => {
    await setSettingValue("cards.cardAspectMode", parseCardAspectMode(mode).toUpperCase());
  };

  const setCardInfoStyle = async (style: PtiloCardInfoStyle): Promise<void> => {
    await setSettingValue("cards.cardInfoStyle", parseCardInfoStyle(style));
  };

  const setCardDensityOffset = async (offset: number): Promise<void> => {
    await setSettingValue("cards.densityOffset", clampInt(offset, -1, 2));
  };

  const setCardMinWidthDp = async (widthDp: number): Promise<void> => {
    await setSettingValue(
      "cards.cardMinWidthDp",
      clampInt(widthDp, PTILO_WATERFALL_MIN_WIDTH_MIN, PTILO_WATERFALL_MIN_WIDTH_MAX),
    );
  };

  const setCardShowTags = async (show: boolean): Promise<void> => {
    await setSettingValue("cards.cardShowTags", Boolean(show));
  };

  const setCardTagDisplayMode = async (mode: string): Promise<void> => {
    await setSettingValue("cards.cardTagDisplayMode", mode.trim().toUpperCase() || "FAVORITES_ONLY");
  };

  const setCardShowAiBadge = async (show: boolean): Promise<void> => {
    await setSettingValue("cards.cardShowAiBadge", Boolean(show));
  };

  const setCardCompactBookmarkCount = async (compact: boolean): Promise<void> => {
    await setSettingValue("cards.cardCompactBookmarkCount", Boolean(compact));
  };

  const setMasonryMultiImageCarousel = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.masonryMultiImageCarousel", Boolean(enabled));
  };

  const setMasonryHorizontalMode = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.masonryHorizontalMode", Boolean(enabled));
  };

  const setMasonryHoverMagnifier = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.masonryHoverMagnifier", Boolean(enabled));
  };

  const setMasonrySwipeStepScroll = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.masonrySwipeStepScroll", Boolean(enabled));
  };

  const setSocialFeedMinWidthDp = async (widthDp: number): Promise<void> => {
    await setSettingValue("cards.socialFeedMinWidthDp", clampInt(widthDp, 220, 760));
  };

  const setSocialMultiColumnThresholdDp = async (thresholdDp: number): Promise<void> => {
    await setSettingValue("cards.socialMultiColumnThresholdDp", clampInt(thresholdDp, 320, 1200));
  };

  const setSocialPostColumnMode = async (mode: string): Promise<void> => {
    await setSettingValue("cards.socialPostColumnMode", mode.trim().toUpperCase() === "DOUBLE" ? "DOUBLE" : "SINGLE");
  };

  const setMergeSingleImagePosts = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.mergeSingleImagePosts", Boolean(enabled));
  };

  const setSocialHorizontalMode = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.socialHorizontalMode", Boolean(enabled));
  };

  const setSocialSwipeStepScroll = async (enabled: boolean): Promise<void> => {
    await setSettingValue("cards.socialSwipeStepScroll", Boolean(enabled));
  };

  const setCardDensityConfig = async (patch: FreyaCardDensityPatch): Promise<void> => {
    const writes: Promise<void>[] = [];
    if (patch.layoutMode !== undefined) writes.push(setCardLayoutMode(patch.layoutMode));
    if (patch.aspectMode !== undefined) writes.push(setCardAspectMode(patch.aspectMode));
    if (patch.infoStyle !== undefined) writes.push(setCardInfoStyle(patch.infoStyle));
    if (patch.densityOffset !== undefined) writes.push(setCardDensityOffset(patch.densityOffset));
    if (patch.cornerRadiusDp !== undefined) writes.push(setCardCornerRadiusDp(patch.cornerRadiusDp));
    if (patch.gridSpacingDp !== undefined) writes.push(setCardGridSpacingDp(patch.gridSpacingDp));
    if (patch.cardMinWidthDp !== undefined) writes.push(setCardMinWidthDp(patch.cardMinWidthDp));
    if (patch.cardShowTags !== undefined) writes.push(setCardShowTags(patch.cardShowTags));
    if (patch.cardTagDisplayMode !== undefined) writes.push(setCardTagDisplayMode(patch.cardTagDisplayMode));
    if (patch.cardShowAiBadge !== undefined) writes.push(setCardShowAiBadge(patch.cardShowAiBadge));
    if (patch.cardCompactBookmarkCount !== undefined) writes.push(setCardCompactBookmarkCount(patch.cardCompactBookmarkCount));
    if (patch.masonryMultiImageCarousel !== undefined) writes.push(setMasonryMultiImageCarousel(patch.masonryMultiImageCarousel));
    if (patch.masonryHorizontalMode !== undefined) writes.push(setMasonryHorizontalMode(patch.masonryHorizontalMode));
    if (patch.masonryHoverMagnifier !== undefined) writes.push(setMasonryHoverMagnifier(patch.masonryHoverMagnifier));
    if (patch.masonrySwipeStepScroll !== undefined) writes.push(setMasonrySwipeStepScroll(patch.masonrySwipeStepScroll));
    if (patch.socialFeedMinWidthDp !== undefined) writes.push(setSocialFeedMinWidthDp(patch.socialFeedMinWidthDp));
    if (patch.socialMultiColumnThresholdDp !== undefined) writes.push(setSocialMultiColumnThresholdDp(patch.socialMultiColumnThresholdDp));
    if (patch.socialPostColumnMode !== undefined) writes.push(setSocialPostColumnMode(patch.socialPostColumnMode));
    if (patch.mergeSingleImagePosts !== undefined) writes.push(setMergeSingleImagePosts(patch.mergeSingleImagePosts));
    if (patch.socialHorizontalMode !== undefined) writes.push(setSocialHorizontalMode(patch.socialHorizontalMode));
    if (patch.socialSwipeStepScroll !== undefined) writes.push(setSocialSwipeStepScroll(patch.socialSwipeStepScroll));
    await Promise.all(writes);
  };

  const saveSession = async (
    workspaceId: string,
    patch: WorkspaceSessionSnapshot,
  ): Promise<void> => {
    const merged: WorkspaceSessionSnapshot = {
      ...(sessions()[workspaceId] ?? {}),
      ...patch,
    };
    sessions.update((prev) => ({ ...prev, [workspaceId]: merged }));
    await adapter.saveWorkspaceSession(workspaceId, merged);
  };

  const switchActiveWorkspace = async (
    targetWorkspaceId: string,
    currentSessionPatch?: WorkspaceSessionSnapshot,
  ): Promise<FreyaWorkspaceSwitchResult> => {
    const prevId = activeWorkspaceId();
    let active = workspaces().find(item => item.id === targetWorkspaceId);
    let materialized = false;
    if (!active) {
      const created = materializeDirectSiteWorkspace(targetWorkspaceId);
      if (created) {
        const existingById = workspaces().find(item => item.id === created.id);
        if (existingById) {
          active = existingById;
        } else {
          active = created;
          materialized = true;
          acceptLists([...workspaces(), created], [...orderedWorkspaces(), created]);
        }
      }
    }
    if (!active) throw new Error("站点已不可用");
    const ticket = ++selection;
    // Switch both panes on the same tick. Serialize writes so a slow RPC cannot
    // persist the previous selection after a newer one.
    activeWorkspaceId.set(active.id);
    switchWrites = switchWrites.then(async () => {
      if (currentSessionPatch && prevId) {
        await saveSession(prevId, currentSessionPatch).catch(() => {});
      }
      if (ticket !== selection) return;
      const payload = await adapter.switchWorkspace(active.id);
      if (ticket === selection && !materialized) {
        acceptLists(payload.workspaces, payload.orderedWorkspaces);
      }
    }).catch(() => {
      // Offline shells retain the requested local workspace.
    });
    await switchWrites;
    let session: WorkspaceSessionSnapshot = {};
    try {
      session = await adapter.fetchWorkspaceSession(active.id);
      sessions.update((prev) => ({ ...prev, [active.id]: session }));
    } catch {
      session = sessions()[active.id] ?? {};
    }

    return {
      workspace: active,
      session,
      targetTab: resolveStartupTab(active, session),
    };
  };

  // --- Versioned Customizers Export / Import (Schema v1) ---

  const exportCustomizersSnapshot = (): FreyaCustomizersExportSnapshot => {
    const custom = resolveTopBarCustomization();
    return {
      schemaVersion: 1 as const,
      topBar: {
        version: 1,
        default: custom.defaultConfig,
        pages: custom.pageOverrides,
      },
      bubblePlacement: parseBubblePlacement(
        stringValue(
          "navigation.mobileBubblePlacement",
          FREYA_PTILO_DEFAULTS.navigation.mobileBubblePlacement,
        ),
      ),
      dock: {
        mobileDockTabOrder: decodeStringList(
          readNested(snapshot(), "navigation.mobileDockTabOrder") ??
            kvCache()["navigation.mobileDockTabOrder"] ??
            [...FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder],
        ),
        mobileDockHiddenTabs: decodeStringList(
          readNested(snapshot(), "navigation.mobileDockHiddenTabs") ??
            kvCache()["navigation.mobileDockHiddenTabs"] ??
            [...FREYA_PTILO_DEFAULTS.navigation.mobileDockHiddenTabs],
        ),
        labelMode: stringValue("navigation.mobileDockLabelMode", "selectedOnly"),
        collapsed: boolValue("navigation.mobileDockCollapsed", false),
        showHub: boolValue("navigation.mobileDockShowHub", true),
      },
      shape: shapeConfig(),
      cards: cardDensityConfig(),
    };
  };

  const importCustomizersSnapshot = async (
    raw: unknown,
  ): Promise<FreyaCustomizersImportResult> => {
    const { migratedFromVersion, updates } = parseCustomizersImportPayload(raw);
    const appliedKeys: string[] = [];
    for (const u of updates) {
      await setSettingValue(u.key, u.value);
      appliedKeys.push(u.key);
    }
    return { migratedFromVersion, appliedKeys };
  };

  return {
    languagePreference,
    resolvedLocale,
    applySnapshot,
    hydrate,
    setSettingValue,
    setLanguagePreference,
    setDarkMode,
    setSidebarExpanded,
    setDetailSidebarMode,
    setDetailSidebarWidthDp,
    setDetailModuleOrderJson,
    setDetailCustomizerConfig,
    setDetailSwipeSwitchArtwork,
    setDetailKeepPlaceholder,
    setShapeConfig,
    resetShapeConfig,
    setCardCornerRadiusDp,
    setCardGridSpacingDp,
    setCardLayoutMode,
    setCardAspectMode,
    setCardInfoStyle,
    setCardDensityOffset,
    setCardMinWidthDp,
    setCardShowTags,
    setCardTagDisplayMode,
    setCardShowAiBadge,
    setCardCompactBookmarkCount,
    setMasonryMultiImageCarousel,
    setMasonryHorizontalMode,
    setMasonryHoverMagnifier,
    setMasonrySwipeStepScroll,
    setSocialFeedMinWidthDp,
    setSocialMultiColumnThresholdDp,
    setSocialPostColumnMode,
    setMergeSingleImagePosts,
    setSocialHorizontalMode,
    setSocialSwipeStepScroll,
    setCardDensityConfig,
    exportCustomizersSnapshot,
    importCustomizersSnapshot,
    saveSession,
    switchActiveWorkspace,
  };
}
