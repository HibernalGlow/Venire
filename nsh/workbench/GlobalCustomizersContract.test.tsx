/**
 * V28-BIG-NSH34-39-CUSTOM-R31 / V29-R177-HEL-SPLIT-CUST-RTY:
 * Unified Global Customizers Contract Test Suite — Core Contracts.
 *
 * Verifies all 4 customization contracts side-by-side against a shared
 * in-memory KV store mirroring `~/.freya/`:
 * 1. `top_bar`      (`ptilo_top_bar_config.ts` + `freyaSharedStore.resolveTopBar*`)
 * 2. `dock`         (`DockCustomizerShowcase.tsx`)
 * 3. `shape`        (`ShapeCustomizerShowcase.tsx`)
 * 4. `card_density` (`CardDensityCustomizerShowcase.tsx`)
 *
 * Coverage (part 1): cross-contract key-namespace disjointness, round-trip
 * serialization/deserialization, invalid-value/corrupt-JSON fallback & clamping,
 * and legacy/version compatibility. Reset isolation, re-hydration, snapshot
 * import/export, and R40/R41 boundary assertions live in
 * `GlobalCustomizersContract.extra.test.tsx`.
 */

import { expect, test } from "nsh/test";
import {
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
import { createFreyaSharedStore } from "./src/freyaSharedStore";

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
