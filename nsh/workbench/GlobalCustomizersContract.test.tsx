/**
 * V28-BIG-NSH34-39-CUSTOM-R31: Unified Global Customizers Contract Test Suite.
 *
 * Verifies all 4 customization contracts side-by-side against a shared
 * in-memory KV store mirroring `~/.freya/`:
 * 1. `top_bar`      (`ptilo_top_bar_config.ts` + `freyaSharedStore.resolveTopBar*`)
 * 2. `dock`         (`DockCustomizerShowcase.tsx`)
 * 3. `shape`        (`ShapeCustomizerShowcase.tsx`)
 * 4. `card_density` (`CardDensityCustomizerShowcase.tsx`)
 *
 * Coverage: serialization/deserialization round-trip, invalid-value/corrupt-JSON
 * fallback & clamping, legacy/version compatibility, one-click reset isolation,
 * and cross-contract key-namespace disjointness.
 */

import { expect, test } from "nsh/test";
import {
  clearTopBarPageOverride,
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  hasTopBarPageOverride,
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
  moveTopBarRule,
  parseHeaderItemPlacement,
  parseMobileBubblePlacement,
  parseTopBarTabMode,
  partitionTopBarRules,
  readBubblePlacementFromStore,
  resolveTopBarZoneForPage,
  sanitizeTopBarCustomization,
  saveTopBarCustomizationToStore,
  serializeTopBarCustomization,
  setTopBarRulePlacement,
  withTopBarDefault,
  withTopBarPageOverride,
  type PtiloAvailableActionDescriptor,
  type PtiloHeaderItemPlacement,
  type PtiloTopBarCustomization,
  type TopBarSharedStoreLike,
} from "../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  DEFAULT_DOCK_CONFIG,
  K_DOCK_COLLAPSED_KEY,
  K_DOCK_LABEL_MODE_KEY,
  K_DOCK_SHOW_HUB_KEY,
  K_MOBILE_DOCK_HIDDEN_TABS_KEY,
  K_MOBILE_DOCK_TAB_ORDER_KEY,
  moveDockSlot,
  readDockCustomizationFromStore,
  resolveVisibleDockDestinations,
  saveDockCustomizationToStore,
  toggleDockSlotHidden,
  type DockCustomizationConfig,
  type DockSharedStoreLike,
} from "./DockCustomizerShowcase";
import {
  DEFAULT_VENIRE_SHAPE_CONFIG,
  type VenireShapeConfig,
} from "../packages/venire-ui/src/components/expressive";
import {
  K_SHAPE_APPLY_AVATARS_KEY,
  K_SHAPE_APPLY_BADGES_KEY,
  K_SHAPE_APPLY_EMPTY_STATES_KEY,
  K_SHAPE_APPLY_HERO_KEY,
  K_SHAPE_APPLY_MEDIA_ACCENTS_KEY,
  K_SHAPE_FIXED_HERO_PRESET_KEY,
  K_SHAPE_MORPH_ENABLED_KEY,
  K_SHAPE_RANDOM_INTERVAL_KEY,
  K_SHAPE_RANDOM_TRIGGER_KEY,
  readShapeConfigFromStore,
  saveShapeConfigToStore,
  type ShapeSharedStoreLike,
} from "./ShapeCustomizerShowcase";
import {
  DEFAULT_CARD_DENSITY_CONFIG,
  K_CARD_ASPECT_MODE_KEY,
  K_CARD_CORNER_RADIUS_KEY,
  K_CARD_DENSITY_OFFSET_KEY,
  K_CARD_GRID_SPACING_KEY,
  K_CARD_INFO_STYLE_KEY,
  K_CARD_LAYOUT_MODE_KEY,
  K_CARD_MIN_WIDTH_KEY,
  clampCardDensityConfig,
  readCardDensityFromStore,
  saveCardDensityToStore,
  type CardDensityConfig,
  type CardDensitySharedStoreLike,
} from "./CardDensityCustomizerShowcase";
import {
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  PTILO_WATERFALL_SPACING_MAX,
  PTILO_WATERFALL_SPACING_MIN,
} from "../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { FREYA_PTILO_DEFAULTS } from "../packages/venire-ui/src/tokens/freya_defaults";
import { createFreyaSharedStore } from "./src/freyaSharedStore";
import {
  buildGlobalAppearanceResetEntries,
  buildSiteLayoutResetPatch,
} from "./src/freyaStoreResets";

type UnifiedStore = TopBarSharedStoreLike &
  DockSharedStoreLike &
  ShapeSharedStoreLike &
  CardDensitySharedStoreLike & {
    readonly raw: Record<string, unknown>;
    writeCount: () => number;
  };

function createUnifiedStore(initial: Record<string, unknown> = {}): UnifiedStore {
  const raw: Record<string, unknown> = { ...initial };
  let writes = 0;
  let topBarState: PtiloTopBarCustomization = EMPTY_PTILO_TOP_BAR_CUSTOMIZATION;

  return {
    raw,
    writeCount: () => writes,
    resolveTopBarCustomization: () => topBarState,
    resolveTopBarConfigForPage: (pageId) =>
      resolveTopBarZoneForPage(topBarState, pageId),
    stringValue: (key, fallback) => {
      const val = raw[key];
      if (val === undefined || val === null) return fallback;
      if (typeof val === "string") return val;
      if (typeof val === "boolean") return val ? "true" : "false";
      return JSON.stringify(val);
    },
    boolValue: (key, fallback) => {
      const val = raw[key];
      if (typeof val === "boolean") return val;
      if (val === "true") return true;
      if (val === "false") return false;
      return fallback;
    },
    intValue: (key, fallback) => {
      const val = raw[key];
      if (typeof val === "number" && Number.isFinite(val)) {
        return Math.round(val);
      }
      return fallback;
    },
    numberValue: (key, fallback) => {
      const val = raw[key];
      if (typeof val === "number" && Number.isFinite(val)) return val;
      return fallback;
    },
    async setSettingValue(key, value) {
      writes += 1;
      raw[key] = value;
      if (key === K_PTILO_TOP_BAR_CUSTOMIZATION_KEY) {
        topBarState = sanitizeTopBarCustomization(value);
      }
    },
  };
}

test("all 4 customizer key namespaces are strictly disjoint", () => {
  const groups: Readonly<Record<string, readonly string[]>> = {
    top_bar: [
      K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
      K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
    ],
    dock: [
      K_MOBILE_DOCK_TAB_ORDER_KEY,
      K_MOBILE_DOCK_HIDDEN_TABS_KEY,
      K_DOCK_LABEL_MODE_KEY,
      K_DOCK_COLLAPSED_KEY,
      K_DOCK_SHOW_HUB_KEY,
    ],
    shape: [
      K_SHAPE_MORPH_ENABLED_KEY,
      K_SHAPE_RANDOM_TRIGGER_KEY,
      K_SHAPE_RANDOM_INTERVAL_KEY,
      K_SHAPE_FIXED_HERO_PRESET_KEY,
      K_SHAPE_APPLY_AVATARS_KEY,
      K_SHAPE_APPLY_HERO_KEY,
      K_SHAPE_APPLY_EMPTY_STATES_KEY,
      K_SHAPE_APPLY_BADGES_KEY,
      K_SHAPE_APPLY_MEDIA_ACCENTS_KEY,
    ],
    card_density: [
      K_CARD_LAYOUT_MODE_KEY,
      K_CARD_ASPECT_MODE_KEY,
      K_CARD_INFO_STYLE_KEY,
      K_CARD_DENSITY_OFFSET_KEY,
      K_CARD_CORNER_RADIUS_KEY,
      K_CARD_GRID_SPACING_KEY,
      K_CARD_MIN_WIDTH_KEY,
    ],
  };

  const seen = new Map<string, string>();
  for (const [group, keys] of Object.entries(groups)) {
    for (const key of keys) {
      expect(seen.has(key)).toBe(false);
      seen.set(key, group);
    }
  }
  expect(seen.size).toBe(23);
});

test("unified round-trip serialization & deserialization across top_bar, dock, shape, card_density", async () => {
  const store = createUnifiedStore();

  // 1. top_bar
  const topBarCustom = withTopBarPageOverride(
    withTopBarDefault(EMPTY_PTILO_TOP_BAR_CUSTOMIZATION, {
      ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
      showSearchBox: true,
      mergeHeaderRows: false,
      tabDisplayMode: "expanded",
    }),
    "discover",
    {
      showSearchBox: false,
      mergeHeaderRows: true,
      tabDisplayMode: "selectedOnly",
      topBarActions: [
        { id: "bubble", placement: "visible", shaped: false },
        { id: "sync", placement: "overflow", shaped: true },
        { id: "settings", placement: "hidden", shaped: false },
      ],
      pageActions: [],
    },
  );
  await saveTopBarCustomizationToStore(store, topBarCustom, "inTopBar");

  // 2. dock
  const dockCustom: DockCustomizationConfig = {
    order: ["discover", "recommend", "library", "ranking", "me"],
    hiddenIds: ["me"],
    labelMode: "always",
    collapsed: true,
    showHub: false,
  };
  await saveDockCustomizationToStore(store, dockCustom);

  // 3. shape
  const shapeCustom: VenireShapeConfig = {
    ...DEFAULT_VENIRE_SHAPE_CONFIG,
    morphEnabled: false,
    randomTrigger: "FIXED",
    randomIntervalSeconds: 60,
    applyAvatars: false,
    applyBadges: false,
  };
  await saveShapeConfigToStore(store, shapeCustom);

  // 4. card_density
  const densityCustom: CardDensityConfig = {
    layoutMode: "stream",
    aspectMode: "portrait",
    infoStyle: "below",
    densityOffset: 1,
    cornerRadiusDp: 20,
    gridSpacingDp: 8,
    cardMinWidthDp: 220,
  };
  await saveCardDensityToStore(store, densityCustom);

  // Read back all 4 contracts from the same store snapshot.
  const readTopBar = store.resolveTopBarCustomization();
  expect(serializeTopBarCustomization(readTopBar).version).toBe(1);
  expect(readTopBar.defaultConfig.showSearchBox).toBe(true);
  expect(readTopBar.defaultConfig.mergeHeaderRows).toBe(false);
  expect(readTopBar.defaultConfig.tabDisplayMode).toBe("expanded");
  expect(hasTopBarPageOverride(readTopBar, "discover")).toBe(true);
  expect(readTopBar.pageOverrides.discover.tabDisplayMode).toBe("selectedOnly");
  expect(readBubblePlacementFromStore(store)).toBe("inTopBar");

  expect(readDockCustomizationFromStore(store)).toEqual(dockCustom);

  const readShape = readShapeConfigFromStore(store);
  expect(readShape.morphEnabled).toBe(false);
  expect(readShape.randomTrigger).toBe("FIXED");
  expect(readShape.randomIntervalSeconds).toBe(60);
  expect(readShape.applyAvatars).toBe(false);
  expect(readShape.applyBadges).toBe(false);

  expect(readCardDensityFromStore(store)).toEqual(densityCustom);

  // Verify full alignment with `freyaSharedStore` across top_bar, shape, and cards.*.
  const freya = createFreyaSharedStore();
  freya.applySnapshot(store.raw);
  expect(freya.resolveTopBarConfigForPage("discover").tabDisplayMode).toBe(
    "selectedOnly",
  );
  expect(freya.resolveTopBarConfigForPage("recommend").showSearchBox).toBe(true);
  expect(freya.shapeMorphEnabled()).toBe(false);
  expect(freya.shapeRandomTrigger()).toBe("FIXED");
  expect(freya.shapeRandomIntervalSeconds()).toBe(60);
  expect(freya.shapeConfig().applyAvatars).toBe(false);
  expect(freya.shapeConfig().applyBadges).toBe(false);
  expect(freya.cardLayoutMode()).toBe("stream");
  expect(freya.cardAspectMode()).toBe("portrait");
  expect(freya.cardInfoStyle()).toBe("below");
  expect(freya.cardDensityOffset()).toBe(1);
  expect(freya.cardCornerRadiusDp()).toBe(20);
  expect(freya.cardGridSpacingDp()).toBe(8);
  expect(freya.cardMinWidthDp()).toBe(220);
  expect(freya.cardDensityConfig()).toEqual(densityCustom);
});

test("invalid JSON, illegal enum values, and out-of-range clamping fall back safely", async () => {
  // top_bar illegal payloads & invariants
  expect(sanitizeTopBarCustomization(null)).toEqual(
    EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  );
  expect(sanitizeTopBarCustomization("{corrupted")).toEqual(
    EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  );
  expect(parseTopBarTabMode("unknown_mode")).toBe("compact");
  expect(parseHeaderItemPlacement("floating")).toBe("visible");
  expect(parseMobileBubblePlacement("nowhere")).toBe("floatingAboveDock");

  const avail: PtiloAvailableActionDescriptor[] = [
    { id: "bubble", defaultPlacement: "visible", isSlotPlaceholder: true },
    { id: "sync", defaultPlacement: "visible" },
  ];
  const guarded = setTopBarRulePlacement(
    [
      { id: "bubble", placement: "visible", shaped: false },
      { id: "sync", placement: "visible", shaped: false },
    ],
    "bubble",
    "overflow" as PtiloHeaderItemPlacement,
    avail,
  );
  expect(partitionTopBarRules(guarded, avail).overflow).toEqual([]);
  expect(moveTopBarRule(guarded, -1, 5)).toEqual(guarded);

  // dock corrupted JSON & invalid mode / minimum 1 visible slot invariant
  const badDockStore = createUnifiedStore({
    [K_MOBILE_DOCK_TAB_ORDER_KEY]: "{not-valid-json",
    [K_MOBILE_DOCK_HIDDEN_TABS_KEY]: "[broken",
    [K_DOCK_LABEL_MODE_KEY]: "invalid_label_mode",
    [K_DOCK_COLLAPSED_KEY]: "maybe",
    [K_DOCK_SHOW_HUB_KEY]: "invalid_bool",
  });
  const dockFallback = readDockCustomizationFromStore(badDockStore);
  expect(dockFallback.order).toEqual(DEFAULT_DOCK_CONFIG.order);
  expect(dockFallback.hiddenIds).toEqual([]);
  expect(dockFallback.labelMode).toBe("selectedOnly");
  expect(dockFallback.collapsed).toBe(false);
  expect(dockFallback.showHub).toBe(true);

  const singleSlot = toggleDockSlotHidden(
    {
      ...DEFAULT_DOCK_CONFIG,
      hiddenIds: ["discover", "ranking", "library", "me"],
    },
    "recommend",
  );
  expect(resolveVisibleDockDestinations(singleSlot).length).toBe(1);
  expect(moveDockSlot(DEFAULT_DOCK_CONFIG, "recommend", -1)).toEqual(
    DEFAULT_DOCK_CONFIG,
  );

  // shape invalid trigger / preset / interval clamping [5..300]
  const badShapeStore = createUnifiedStore({
    [K_SHAPE_MORPH_ENABLED_KEY]: "not-a-bool",
    [K_SHAPE_RANDOM_TRIGGER_KEY]: "NEVER",
    [K_SHAPE_RANDOM_INTERVAL_KEY]: -10,
    [K_SHAPE_FIXED_HERO_PRESET_KEY]: "nonexistentPreset",
  });
  const shapeLow = readShapeConfigFromStore(badShapeStore);
  expect(shapeLow.morphEnabled).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.morphEnabled);
  expect(shapeLow.randomTrigger).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.randomTrigger);
  expect(shapeLow.randomIntervalSeconds).toBe(5);
  expect(shapeLow.fixedHeroPreset).toBe(
    DEFAULT_VENIRE_SHAPE_CONFIG.fixedHeroPreset,
  );

  await saveShapeConfigToStore(badShapeStore, {
    ...DEFAULT_VENIRE_SHAPE_CONFIG,
    randomIntervalSeconds: 9999,
  });
  expect(readShapeConfigFromStore(badShapeStore).randomIntervalSeconds).toBe(300);

  // card_density legacy "grid" compat + clamping + illegal enum fallbacks
  const legacyDensityStore = createUnifiedStore({
    [K_CARD_LAYOUT_MODE_KEY]: "grid",
    [K_CARD_ASPECT_MODE_KEY]: "panorama",
    [K_CARD_INFO_STYLE_KEY]: "hover_only",
    [K_CARD_DENSITY_OFFSET_KEY]: 99,
    [K_CARD_CORNER_RADIUS_KEY]: -5,
    [K_CARD_GRID_SPACING_KEY]: 999,
    [K_CARD_MIN_WIDTH_KEY]: 10,
  });
  const legacyDensity = readCardDensityFromStore(legacyDensityStore);
  expect(legacyDensity.layoutMode).toBe("masonry");
  expect(legacyDensity.aspectMode).toBe("masonry");
  expect(legacyDensity.infoStyle).toBe("overlay");
  expect(legacyDensity.densityOffset).toBe(2);
  expect(legacyDensity.cornerRadiusDp).toBe(0);
  expect(legacyDensity.gridSpacingDp).toBe(PTILO_WATERFALL_SPACING_MAX);
  expect(legacyDensity.cardMinWidthDp).toBe(PTILO_WATERFALL_MIN_WIDTH_MIN);

  const clampedHigh = clampCardDensityConfig({
    ...DEFAULT_CARD_DENSITY_CONFIG,
    densityOffset: -9,
    cornerRadiusDp: 120,
    gridSpacingDp: -4,
    cardMinWidthDp: 999,
  });
  expect(clampedHigh.densityOffset).toBe(-1);
  expect(clampedHigh.cornerRadiusDp).toBe(32);
  expect(clampedHigh.gridSpacingDp).toBe(PTILO_WATERFALL_SPACING_MIN);
  expect(clampedHigh.cardMinWidthDp).toBe(PTILO_WATERFALL_MIN_WIDTH_MAX);
});

test("version compatibility: legacy payloads without version & extra unknown keys preserve valid fields", () => {
  const legacyTopBar = sanitizeTopBarCustomization({
    extraFutureField: true,
    default: {
      showSearchBox: true,
      mergeHeaderRows: false,
      tabDisplayMode: "expanded",
      unknownToggle: "ignored",
      topBarActions: [{ id: "sync", placement: "overflow", shaped: true }],
    },
    pages: {
      "": { showSearchBox: true },
      broken: 123,
      ranking: { tabDisplayMode: "selectedOnly" },
    },
  });
  expect(legacyTopBar.defaultConfig.showSearchBox).toBe(true);
  expect(legacyTopBar.defaultConfig.mergeHeaderRows).toBe(false);
  expect(legacyTopBar.defaultConfig.tabDisplayMode).toBe("expanded");
  expect(legacyTopBar.defaultConfig.topBarActions).toEqual([
    { id: "sync", placement: "overflow", shaped: true },
  ]);
  expect(Object.keys(legacyTopBar.pageOverrides)).toEqual(["ranking"]);
  expect(legacyTopBar.pageOverrides.ranking.tabDisplayMode).toBe("selectedOnly");
  expect(serializeTopBarCustomization(legacyTopBar).version).toBe(1);
});

test("one-click reset restores defaults per contract without disturbing sibling contracts", async () => {
  const store = createUnifiedStore();

  // Dirty all 4 contracts first.
  const dirtyTopBar = withTopBarPageOverride(
    EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
    "discover",
    {
      ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
      showSearchBox: true,
      mergeHeaderRows: false,
    },
  );
  await saveTopBarCustomizationToStore(store, dirtyTopBar, "inTopBar");
  await saveDockCustomizationToStore(store, {
    ...DEFAULT_DOCK_CONFIG,
    labelMode: "iconOnly",
    collapsed: true,
    showHub: false,
  });
  await saveShapeConfigToStore(store, {
    ...DEFAULT_VENIRE_SHAPE_CONFIG,
    morphEnabled: false,
    randomIntervalSeconds: 120,
  });
  await saveCardDensityToStore(store, {
    ...DEFAULT_CARD_DENSITY_CONFIG,
    layoutMode: "stream",
    cornerRadiusDp: 28,
  });

  // Reset top_bar discover override + bubble only.
  await saveTopBarCustomizationToStore(
    store,
    clearTopBarPageOverride(dirtyTopBar, "discover"),
    "floatingAboveDock",
  );
  expect(hasTopBarPageOverride(store.resolveTopBarCustomization(), "discover")).toBe(
    false,
  );
  expect(readBubblePlacementFromStore(store)).toBe("floatingAboveDock");
  // Siblings remain untouched.
  expect(readDockCustomizationFromStore(store).collapsed).toBe(true);
  expect(readShapeConfigFromStore(store).morphEnabled).toBe(false);
  expect(readCardDensityFromStore(store).layoutMode).toBe("stream");

  // Reset remaining 3 contracts to their exact defaults.
  await saveDockCustomizationToStore(store, DEFAULT_DOCK_CONFIG);
  await saveShapeConfigToStore(store, DEFAULT_VENIRE_SHAPE_CONFIG);
  await saveCardDensityToStore(store, DEFAULT_CARD_DENSITY_CONFIG);

  expect(readDockCustomizationFromStore(store)).toEqual(DEFAULT_DOCK_CONFIG);
  const resetShape = readShapeConfigFromStore(store);
  expect(resetShape.morphEnabled).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.morphEnabled);
  expect(resetShape.randomTrigger).toBe(
    DEFAULT_VENIRE_SHAPE_CONFIG.randomTrigger,
  );
  expect(resetShape.randomIntervalSeconds).toBe(
    DEFAULT_VENIRE_SHAPE_CONFIG.randomIntervalSeconds,
  );
  expect(resetShape.fixedHeroPreset).toBe(
    DEFAULT_VENIRE_SHAPE_CONFIG.fixedHeroPreset,
  );
  expect(readCardDensityFromStore(store)).toEqual(DEFAULT_CARD_DENSITY_CONFIG);
});

test("re-hydration round-trip across two freyaSharedStore instances with mobile wulfperl hidden", async () => {
  const sharedKv = new Map<string, unknown>();
  const seedSnapshot: Record<string, unknown> = {
    navigation: {
      mobileDockTabOrder: ["recommend", "wulfperl", "discover", "ranking", "me"],
      mobileDockHiddenTabs: [],
    },
  };
  const makeAdapter = () => ({
    async exportSettingsSnapshot() {
      return { ...seedSnapshot };
    },
    async fetchSetting(key: string) {
      return sharedKv.has(key) ? String(sharedKv.get(key)) : null;
    },
    async saveSetting(key: string, value: unknown) {
      sharedKv.set(key, value);
      const parts = key.split(".");
      let cur: Record<string, unknown> = seedSnapshot;
      for (let i = 0; i < parts.length - 1; i++) {
        const k = parts[i];
        const next = cur[k];
        if (!next || typeof next !== "object" || Array.isArray(next)) {
          cur[k] = {};
        }
        cur = cur[k] as Record<string, unknown>;
      }
      cur[parts[parts.length - 1]] = value;
    },
    async fetchWorkspaces() {
      return {
        workspaces: [],
        orderedWorkspaces: [],
        activeWorkspaceId: "ptilo",
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async switchWorkspace(workspaceId: string) {
      return {
        workspaces: [],
        orderedWorkspaces: [],
        activeWorkspaceId: workspaceId,
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async fetchWorkspaceSession() {
      return {};
    },
    async saveWorkspaceSession() {},
  });

  // Instance A writes all 4 contracts through the shared backend.
  const storeA = createFreyaSharedStore(makeAdapter());
  await storeA.hydrate();
  await saveTopBarCustomizationToStore(
    storeA,
    withTopBarPageOverride(
      EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
      "discover",
      {
        ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
        showSearchBox: true,
        tabDisplayMode: "expanded",
      },
    ),
    "inTopBar",
  );
  await storeA.setShapeConfig({
    morphEnabled: false,
    randomTrigger: "FIXED",
    randomIntervalSeconds: 90,
  });
  await storeA.setCardDensityConfig({
    layoutMode: "stream",
    aspectMode: "landscape",
    infoStyle: "minimal",
    densityOffset: -1,
    cornerRadiusDp: 18,
    gridSpacingDp: 16,
    cardMinWidthDp: 240,
  });

  // Fresh Instance B re-hydrates from the persisted snapshot.
  const storeB = createFreyaSharedStore(makeAdapter());
  await storeB.hydrate();

  expect(storeB.resolveTopBarConfigForPage("discover").showSearchBox).toBe(true);
  expect(storeB.resolveTopBarConfigForPage("discover").tabDisplayMode).toBe("expanded");
  expect(storeB.shapeMorphEnabled()).toBe(false);
  expect(storeB.shapeRandomTrigger()).toBe("FIXED");
  expect(storeB.shapeRandomIntervalSeconds()).toBe(90);
  expect(storeB.cardDensityConfig()).toEqual({
    layoutMode: "stream",
    aspectMode: "landscape",
    infoStyle: "minimal",
    densityOffset: -1,
    cornerRadiusDp: 18,
    gridSpacingDp: 16,
    cardMinWidthDp: 240,
  });
  // Mobile dock strictly hides wulfperl by default after re-hydration.
  const mobileIds = storeB.resolveMobileDockTabs().map((t) => t.id);
  expect(mobileIds.includes("wulfperl")).toBe(false);
  expect(mobileIds).toEqual(["recommend", "discover", "ranking", "me"]);
});

test("exportCustomizersSnapshot & importCustomizersSnapshot support v1 JSON round-trip, legacy v0 migration, clamping & account stripping", async () => {
  const storeA = createFreyaSharedStore();
  await storeA.setSettingValue("navigation.topBarCustomization", {
    version: 1,
    default: {
      showSearchBox: true,
      mergeHeaderRows: false,
      tabDisplayMode: "expanded",
      topBarActions: [],
      pageActions: [],
    },
    pages: {
      discover: {
        showSearchBox: false,
        mergeHeaderRows: true,
        tabDisplayMode: "selectedOnly",
        topBarActions: [],
        pageActions: [],
      },
    },
  });
  await storeA.setSettingValue("navigation.mobileBubblePlacement", "inTopBar");
  await storeA.setSettingValue("navigation.mobileDockTabOrder", [
    "recommend",
    "wulfperl",
    "discover",
    "me",
  ]);
  await storeA.setShapeConfig({
    morphEnabled: false,
    randomTrigger: "PERIODIC",
    randomIntervalSeconds: 45,
  });
  await storeA.setCardDensityConfig({
    layoutMode: "stream",
    aspectMode: "portrait",
    infoStyle: "below",
    densityOffset: 1,
    cornerRadiusDp: 16,
    gridSpacingDp: 10,
    cardMinWidthDp: 200,
  });

  const exportedJson = JSON.stringify(storeA.exportCustomizersSnapshot());
  const parsed = JSON.parse(exportedJson) as Record<string, unknown>;
  expect(parsed.schemaVersion).toBe(1);

  const storeB = createFreyaSharedStore();
  const res = await storeB.importCustomizersSnapshot(exportedJson);
  expect(res.migratedFromVersion).toBe(1);
  expect(res.appliedKeys.length).toBeGreaterThanOrEqual(10);
  expect(storeB.resolveTopBarConfigForPage("discover").tabDisplayMode).toBe("selectedOnly");
  expect(storeB.shapeMorphEnabled()).toBe(false);
  expect(storeB.shapeRandomIntervalSeconds()).toBe(45);
  expect(storeB.cardDensityConfig()).toEqual({
    layoutMode: "stream",
    aspectMode: "portrait",
    infoStyle: "below",
    densityOffset: 1,
    cornerRadiusDp: 16,
    gridSpacingDp: 10,
    cardMinWidthDp: 200,
  });
  expect(storeB.resolveMobileDockTabs().some((t) => t.id === "wulfperl")).toBe(false);

  // Legacy v0 payload (no schemaVersion, grid layout, missing sections, out-of-range numbers, injected ptiloAccount)
  const storeLegacy = createFreyaSharedStore();
  const legacyRes = await storeLegacy.importCustomizersSnapshot({
    ptiloAccount: { token: "must-be-stripped" },
    shape: { randomIntervalSeconds: 9999 },
    cards: {
      feedLayoutMode: "grid",
      densityOffset: 99,
      cardCornerRadiusDp: -4,
      cardGridSpacingDp: 999,
      cardMinWidthDp: 10,
    },
  });
  expect(legacyRes.migratedFromVersion).toBe(0);
  expect("ptiloAccount" in storeLegacy.snapshot()).toBe(false);
  expect(storeLegacy.shapeRandomIntervalSeconds()).toBe(300);
  expect(storeLegacy.cardLayoutMode()).toBe("masonry");
  expect(storeLegacy.cardDensityOffset()).toBe(2);
  expect(storeLegacy.cardCornerRadiusDp()).toBe(0);
  expect(storeLegacy.cardGridSpacingDp()).toBe(PTILO_WATERFALL_SPACING_MAX);
  expect(storeLegacy.cardMinWidthDp()).toBe(PTILO_WATERFALL_MIN_WIDTH_MIN);

  // Malformed JSON / null / non-object safely no-ops
  expect(await storeLegacy.importCustomizersSnapshot("{broken-json")).toEqual({
    migratedFromVersion: 0,
    appliedKeys: [],
  });
  expect(await storeLegacy.importCustomizersSnapshot(null)).toEqual({
    migratedFromVersion: 0,
    appliedKeys: [],
  });
});

test("R40 pure reset helpers: single-site layout reset & global appearance reset round-trip", async () => {
  // 1. Pure buildSiteLayoutResetPatch: isolated removal, no-op guards & non-mutation
  const originalLayouts: Record<string, unknown> = {
    wallhaven: {
      dockTabOrder: ["search", "discover"],
      mobileDockTabOrder: ["search", "wulfperl", "discover"],
    },
    danbooru: {
      dockTabOrder: ["recommend", "search"],
      mobileDockTabOrder: ["recommend", "search"],
    },
    ptiloAccount: { token: "must-be-stripped" },
  };
  const resetWh = buildSiteLayoutResetPatch(originalLayouts, "wallhaven");
  expect(resetWh.changed).toBe(true);
  expect(resetWh.clearedWorkspaceId).toBe("wallhaven");
  expect("wallhaven" in resetWh.siteDockLayouts).toBe(false);
  expect("danbooru" in resetWh.siteDockLayouts).toBe(true);
  expect("ptiloAccount" in resetWh.siteDockLayouts).toBe(false);
  // Original input object is not mutated
  expect("wallhaven" in originalLayouts).toBe(true);

  // Safe no-ops: blank, "ptilo", unknown site, malformed JSON
  expect(buildSiteLayoutResetPatch(originalLayouts, "").changed).toBe(false);
  expect(buildSiteLayoutResetPatch(originalLayouts, "ptilo").changed).toBe(false);
  expect(buildSiteLayoutResetPatch(originalLayouts, "unknown").changed).toBe(false);
  expect(buildSiteLayoutResetPatch("{broken", "wallhaven")).toEqual({
    changed: false,
    clearedWorkspaceId: null,
    siteDockLayouts: {},
  });

  // 2. Round-trip via freyaSharedStore: dirty appearance + cards + siteDockLayouts
  const store = createFreyaSharedStore();
  store.applySnapshot({
    appearance: {
      themeMode: "light",
      themePackId: "venire_energy",
      useDynamicColor: true,
      activeThemePresetId: "rossiCrimson",
      customSeedColor: "#112233",
      blackTheme: true,
      shapeMorphEnabled: false,
      shapeRandomTrigger: "FIXED",
      shapeRandomIntervalSeconds: 180,
      shapeApplyHero: false,
    },
    cards: {
      feedLayoutMode: "stream",
      densityOffset: 2,
      cardCornerRadiusDp: 24,
    },
    navigation: {
      mobileDockTabOrder: ["recommend", "wulfperl", "discover", "me"],
      siteDockLayouts: originalLayouts,
    },
  });

  // Reset single-site layout for wallhaven only
  const patch = buildSiteLayoutResetPatch(
    store.snapshot().navigation &&
      (store.snapshot().navigation as Record<string, unknown>).siteDockLayouts,
    "wallhaven",
  );
  await store.setSettingValue("navigation.siteDockLayouts", patch.siteDockLayouts);
  const afterSiteReset = (store.snapshot().navigation as Record<string, unknown>)
    .siteDockLayouts as Record<string, unknown>;
  expect("wallhaven" in afterSiteReset).toBe(false);
  expect("danbooru" in afterSiteReset).toBe(true);
  // Global appearance & cards untouched by single-site layout reset
  expect(store.isDark()).toBe(false);
  expect(store.cardLayoutMode()).toBe("stream");
  expect(store.resolveMobileDockTabs().some((t) => t.id === "wulfperl")).toBe(false);

  // Reset global appearance only (theme + 9 shape* keys)
  const appearanceEntries = buildGlobalAppearanceResetEntries();
  expect(appearanceEntries.length).toBe(15);
  for (const entry of appearanceEntries) {
    expect(entry.key.startsWith("appearance.")).toBe(true);
    await store.setSettingValue(entry.key, entry.value);
  }
  expect(store.isDark()).toBe(true);
  expect(store.uiThemeStyle()).toBe("calm_m3e");
  expect(store.useDynamicColor()).toBe(false);
  expect(store.themePreset()).toBe("system");
  expect(store.customSeedColor()).toBeNull();
  expect(store.amoledBlack()).toBe(false);
  expect(store.shapeMorphEnabled()).toBe(true);
  expect(store.shapeRandomTrigger()).toBe("ON_LAUNCH");
  expect(store.shapeRandomIntervalSeconds()).toBe(30);
  expect(store.shapeConfig().applyHero).toBe(true);
  // Sibling cards.* and danbooru site layout stay untouched; mobile wulfperl stays hidden
  expect(store.cardLayoutMode()).toBe("stream");
  expect(store.cardDensityOffset()).toBe(2);
  expect("danbooru" in ((store.snapshot().navigation as Record<string, unknown>).siteDockLayouts as Record<string, unknown>)).toBe(true);
  expect(store.resolveMobileDockTabs().some((t) => t.id === "wulfperl")).toBe(false);
});

test("R41 boundary assertions: site vs global reset isolation & default palette/radius/spacing sanity (no NaN/negative)", async () => {
  // 1. Single-site reset boundaries: case-insensitive ptilo, JSON-string entries, junk filtering, last-site empty
  const mixedLayouts: Record<string, unknown> = {
    wallhaven: JSON.stringify({ dockTabOrder: ["search", "discover"] }),
    danbooru: { dockTabOrder: ["recommend", "search"] },
    badNull: null,
    badNum: 42,
    badArr: ["recommend"],
    badStr: "{broken",
  };
  expect(buildSiteLayoutResetPatch(mixedLayouts, "  PTILO  ").changed).toBe(false);
  expect(buildSiteLayoutResetPatch(mixedLayouts, "   ").changed).toBe(false);

  const step1 = buildSiteLayoutResetPatch(mixedLayouts, "wallhaven");
  expect(step1.changed).toBe(true);
  expect(step1.clearedWorkspaceId).toBe("wallhaven");
  expect(Object.keys(step1.siteDockLayouts)).toEqual(["danbooru"]);

  const step2 = buildSiteLayoutResetPatch(step1.siteDockLayouts, "danbooru");
  expect(step2.changed).toBe(true);
  expect(step2.clearedWorkspaceId).toBe("danbooru");
  expect(step2.siteDockLayouts).toEqual({});

  // 2. Global appearance reset entries: deterministic, unique, strictly scoped to appearance.*
  const entriesA = buildGlobalAppearanceResetEntries();
  const entriesB = buildGlobalAppearanceResetEntries();
  expect(entriesA).toEqual(entriesB);
  const keySet = new Set(entriesA.map((e) => e.key));
  expect(keySet.size).toBe(entriesA.length);
  for (const key of keySet) {
    expect(key.startsWith("appearance.")).toBe(true);
    expect(key.includes("ptiloAccount")).toBe(false);
  }

  // Applying global reset keeps empty siteDockLayouts & mobile wulfperl hidden
  const store = createFreyaSharedStore();
  await store.setSettingValue("navigation.siteDockLayouts", step2.siteDockLayouts);
  await store.setSettingValue("navigation.mobileDockTabOrder", ["recommend", "wulfperl", "me"]);
  for (const entry of entriesA) {
    await store.setSettingValue(entry.key, entry.value);
  }
  expect(
    (store.snapshot().navigation as Record<string, unknown>).siteDockLayouts,
  ).toEqual({});
  expect(store.resolveMobileDockTabs().some((t) => t.id === "wulfperl")).toBe(false);

  // 3. Default numeric constants: finite, non-NaN, non-negative / within contract bounds
  const assertFiniteRange = (val: number, min: number, max: number) => {
    expect(Number.isFinite(val)).toBe(true);
    expect(Number.isNaN(val)).toBe(false);
    expect(val >= min && val <= max).toBe(true);
  };

  assertFiniteRange(DEFAULT_CARD_DENSITY_CONFIG.cornerRadiusDp, 0, 32);
  assertFiniteRange(
    DEFAULT_CARD_DENSITY_CONFIG.gridSpacingDp,
    PTILO_WATERFALL_SPACING_MIN,
    PTILO_WATERFALL_SPACING_MAX,
  );
  assertFiniteRange(
    DEFAULT_CARD_DENSITY_CONFIG.cardMinWidthDp,
    PTILO_WATERFALL_MIN_WIDTH_MIN,
    PTILO_WATERFALL_MIN_WIDTH_MAX,
  );
  assertFiniteRange(DEFAULT_CARD_DENSITY_CONFIG.densityOffset, -1, 2);
  assertFiniteRange(DEFAULT_VENIRE_SHAPE_CONFIG.randomIntervalSeconds, 5, 300);

  assertFiniteRange(FREYA_PTILO_DEFAULTS.cards.cardCornerRadiusDp, 0, 32);
  assertFiniteRange(FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp, 0, 64);
  assertFiniteRange(FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp, 1, 640);
  assertFiniteRange(FREYA_PTILO_DEFAULTS.detail.sidebarWidthDp, 1, 1200);

  // 4. All default theme preset seeds are valid 6-digit hex strings
  const hexRe = /^#[0-9A-F]{6}$/;
  for (const presetId of [
    "ptiloSage",
    "fuyunjian",
    "rossiCrimson",
    "emeraldMist",
    "sakuraClay",
    "indigoNight",
    "energy",
    "system",
  ]) {
    const s = createFreyaSharedStore();
    s.applySnapshot({
      appearance: {
        themePackId: presetId === "energy" ? "venire_energy" : "material_3_expressive",
        useDynamicColor: false,
        activeThemePresetId: presetId,
        customSeedColor: "",
      },
    });
    const resolved = s.resolveThemeSeedConfig();
    expect(hexRe.test(resolved.seed)).toBe(true);
  }
});
