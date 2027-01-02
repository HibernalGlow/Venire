import { expect, open, test } from "nsh/test";
import {
  clearTopBarPageOverride,
  DEFAULT_PTILO_TOP_BAR_ACTIONS,
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  hasTopBarPageOverride,
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
  normalizeTopBarRules,
  partitionTopBarRules,
  readBubblePlacementFromStore,
  resolveTopBarZoneForPage,
  saveTopBarCustomizationToStore,
  withTopBarDefault,
  withTopBarPageOverride,
  type PtiloAvailableActionDescriptor,
  type PtiloTopBarCustomization,
  type TopBarSharedStoreLike,
} from "../../../../packages/site-shell/src/shell/ptilo_top_bar_config";

const AVAILABLE_ACTIONS: readonly PtiloAvailableActionDescriptor[] = [
  { id: "bubble", defaultPlacement: "visible", isSlotPlaceholder: true },
  { id: "uiMode", defaultPlacement: "visible" },
  { id: "sync", defaultPlacement: "visible" },
  { id: "settings", defaultPlacement: "visible" },
  { id: "search", defaultPlacement: "hidden" },
  { id: "refresh", defaultPlacement: "hidden" },
];

function createBackingStore(backing: Record<string, unknown>): TopBarSharedStoreLike {
  const hydrateFromBacking = (): PtiloTopBarCustomization => {
    const raw = backing[K_PTILO_TOP_BAR_CUSTOMIZATION_KEY];
    if (!raw || typeof raw !== "object") return EMPTY_PTILO_TOP_BAR_CUSTOMIZATION;
    const obj = raw as Record<string, unknown>;
    return {
      defaultConfig:
        (obj.default as PtiloTopBarCustomization["defaultConfig"]) ??
        DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
      pageOverrides:
        (obj.pages as PtiloTopBarCustomization["pageOverrides"]) ?? {},
    };
  };

  let state = hydrateFromBacking();
  return {
    resolveTopBarCustomization: () => state,
    resolveTopBarConfigForPage: (pageId) => resolveTopBarZoneForPage(state, pageId),
    stringValue: (key, fallback) => {
      const val = backing[key];
      return typeof val === "string" && val.length > 0 ? val : fallback;
    },
    async setSettingValue(key, value) {
      backing[key] = value;
      state = hydrateFromBacking();
    },
  };
}

test("config normalization preserves order, drops stale IDs, appends new actions, and keeps bubble slot out of overflow", () => {
  const normalized = normalizeTopBarRules(
    [
      { id: "removed_legacy", placement: "visible" },
      { id: "bubble", placement: "overflow", shaped: true },
      { id: "settings", placement: "visible", shaped: true },
      { id: "uiMode", placement: "hidden", shaped: false },
    ],
    AVAILABLE_ACTIONS,
  );

  expect(normalized.map((r) => r.id)).toEqual([
    "bubble",
    "settings",
    "uiMode",
    "sync",
    "search",
    "refresh",
  ]);

  const parts = partitionTopBarRules(normalized, AVAILABLE_ACTIONS);
  expect(parts.visible.map((r) => r.id)).toEqual(["bubble", "settings", "sync"]);
  expect(parts.overflow.map((r) => r.id)).toEqual([]);
  expect(parts.hidden.map((r) => r.id)).toEqual(["uiMode", "search", "refresh"]);
});

test("defaults, page overrides, and shared store round-trip persistence", async () => {
  const backing: Record<string, unknown> = {};
  const store1 = createBackingStore(backing);

  const initialRecommend = store1.resolveTopBarConfigForPage("recommend");
  expect(initialRecommend.showSearchBox).toBe(false);
  expect(initialRecommend.tabDisplayMode).toBe("compact");

  let next = withTopBarDefault(EMPTY_PTILO_TOP_BAR_CUSTOMIZATION, {
    ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
    showSearchBox: true,
    tabDisplayMode: "expanded",
    topBarActions: DEFAULT_PTILO_TOP_BAR_ACTIONS.map((r) =>
      r.id === "refresh"
        ? { ...r, placement: "overflow" as const, shaped: true }
        : r.id === "uiMode"
          ? { ...r, placement: "hidden" as const }
          : r,
    ),
  });
  next = withTopBarPageOverride(next, "ranking", {
    ...DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
    mergeHeaderRows: false,
    tabDisplayMode: "selectedOnly",
    topBarActions: DEFAULT_PTILO_TOP_BAR_ACTIONS.map((r) => ({
      ...r,
      shaped: true,
    })),
  });

  expect(hasTopBarPageOverride(next, "ranking")).toBe(true);
  expect(hasTopBarPageOverride(next, "recommend")).toBe(false);

  await saveTopBarCustomizationToStore(store1, next, "inTopBar");

  expect(store1.resolveTopBarConfigForPage("recommend").showSearchBox).toBe(true);
  expect(store1.resolveTopBarConfigForPage("ranking").tabDisplayMode).toBe(
    "selectedOnly",
  );
  expect(readBubblePlacementFromStore(store1)).toBe("inTopBar");
  expect(backing[K_PTILO_TOP_BAR_CUSTOMIZATION_KEY]).toBeTruthy();
  expect(backing[K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY]).toBe("inTopBar");

  // Re-hydrate a second store instance from the same backing snapshot
  const store2 = createBackingStore(backing);
  expect(store2.resolveTopBarConfigForPage("recommend").tabDisplayMode).toBe(
    "expanded",
  );
  const restoredRefresh = store2
    .resolveTopBarConfigForPage("recommend")
    .topBarActions.find((r) => r.id === "refresh");
  expect(restoredRefresh?.placement).toBe("overflow");
  expect(restoredRefresh?.shaped).toBe(true);

  const restoredUiMode = store2
    .resolveTopBarConfigForPage("recommend")
    .topBarActions.find((r) => r.id === "uiMode");
  expect(restoredUiMode?.placement).toBe("hidden");

  const cleared = clearTopBarPageOverride(
    store2.resolveTopBarCustomization(),
    "ranking",
  );
  expect(hasTopBarPageOverride(cleared, "ranking")).toBe(false);
  expect(resolveTopBarZoneForPage(cleared, "ranking").showSearchBox).toBe(true);
});

test("virtual top bar settings page renders desktop (1920x1210) and mobile (586x1210) baselines", async () => {
  const desktop = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  expect(desktop.texts()).toContain("虚拟顶部功能区（全局默认）");
  expect(desktop.texts()).toContain("默认布局与形态");
  await desktop.screenshot("nsh/topcustom_desktop_r240z2.png");

  // Verify interactive writeback updates preview & persists immediately
  await desktop.press("id:topcustom-toggle-search");
  expect(desktop.texts()).toContain("顶栏嵌入搜索框 ✓");
  await desktop.press("id:topcustom-shape-settings");
  await desktop.press("id:topcustom-reset");
  expect(desktop.texts()).toContain("顶栏嵌入搜索框");

  // True mobile viewport (DPR=2 -> 292.5x604.5 logical yields 586x1210 PNG)
  const mobile = await open("./App.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
  });
  await mobile.press("id:topcustom-title");
  expect(mobile.texts()).toContain("默认布局与形态");
  await mobile.screenshot("nsh/topcustom_mobile_r240z2.png");
});
