import { expect, open, test } from "nsh/test";
import { resolveChromePalette } from "../packages/venire-ui/src/components/chrome/chrome_tokens";
import {
  clearTopBarPageOverride,
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  hasTopBarPageOverride,
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
  moveTopBarRule,
  normalizeTopBarRules,
  parseHeaderItemPlacement,
  parseMobileBubblePlacement,
  parseTopBarTabMode,
  partitionTopBarRules,
  readBubblePlacementFromStore,
  resolveTopBarZoneForPage,
  sanitizeTopBarCustomization,
  sanitizeTopBarZoneConfig,
  saveTopBarCustomizationToStore,
  serializeTopBarCustomization,
  setTopBarRulePlacement,
  withTopBarDefault,
  withTopBarPageOverride,
  type PtiloAvailableActionDescriptor,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
  type PtiloTopBarCustomization,
  type TopBarSharedStoreLike,
} from "../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  NON_DEFAULT_MOBILE_MINIMAL_ZONE,
  NON_DEFAULT_SHAPED_CONNECTED_ZONE,
  NON_DEFAULT_SPLIT_OVERFLOW_ZONE,
} from "./TopBarMultiStateShowcase";

function createMockStore(): TopBarSharedStoreLike & {
  saved: Record<string, unknown>;
} {
  const saved: Record<string, unknown> = {};
  let current: PtiloTopBarCustomization = EMPTY_PTILO_TOP_BAR_CUSTOMIZATION;
  return {
    saved,
    resolveTopBarCustomization: () => current,
    resolveTopBarConfigForPage: (pageId) => resolveTopBarZoneForPage(current, pageId),
    stringValue: (key, fallback) =>
      typeof saved[key] === "string" ? (saved[key] as string) : fallback,
    async setSettingValue(key, value) {
      saved[key] = value;
      if (key === K_PTILO_TOP_BAR_CUSTOMIZATION_KEY) {
        current = sanitizeTopBarCustomization(value);
      }
    },
  };
}

test("top bar config round-trip persistence + bubble overflow guard + 3 non-default states", async () => {
  const available: PtiloAvailableActionDescriptor[] = [
    { id: "bubble", defaultPlacement: "visible", isSlotPlaceholder: true },
    { id: "uiMode", defaultPlacement: "visible" },
    { id: "sync", defaultPlacement: "visible" },
    { id: "settings", defaultPlacement: "visible" },
    { id: "search", defaultPlacement: "hidden" },
    { id: "quickReview", defaultPlacement: "hidden" },
    { id: "refresh", defaultPlacement: "hidden" },
  ];

  // Bubble slot must NEVER enter overflow even if persisted as overflow.
  const normalized = normalizeTopBarRules(
    [{ id: "bubble", placement: "overflow", shaped: true }],
    available,
  );
  const partitioned = partitionTopBarRules(normalized, available);
  expect(partitioned.visible.some((r) => r.id === "bubble")).toBe(true);
  expect(partitioned.overflow.some((r) => r.id === "bubble")).toBe(false);

  // Verify 3 distinct non-default states.
  expect(NON_DEFAULT_SPLIT_OVERFLOW_ZONE.mergeHeaderRows).toBe(false);
  expect(NON_DEFAULT_SPLIT_OVERFLOW_ZONE.showSearchBox).toBe(true);
  expect(NON_DEFAULT_SPLIT_OVERFLOW_ZONE.tabDisplayMode).toBe("expanded");

  const shapedCount = NON_DEFAULT_SHAPED_CONNECTED_ZONE.topBarActions.filter(
    (r) => r.shaped,
  ).length;
  expect(shapedCount).toBe(3);
  expect(NON_DEFAULT_SHAPED_CONNECTED_ZONE.tabDisplayMode).toBe("selectedOnly");

  const mobileHiddenCount = NON_DEFAULT_MOBILE_MINIMAL_ZONE.topBarActions.filter(
    (r) => r.placement === "hidden",
  ).length;
  expect(mobileHiddenCount).toBe(5);

  // Save -> read back -> clear override -> save round-trip.
  const store = createMockStore();
  const custom = withTopBarPageOverride(
    EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
    "discover",
    NON_DEFAULT_SHAPED_CONNECTED_ZONE,
  );
  await saveTopBarCustomizationToStore(store, custom, "inTopBar");

  expect(readBubblePlacementFromStore(store)).toBe("inTopBar");
  expect(store.saved[K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY]).toBe("inTopBar");
  expect(hasTopBarPageOverride(store.resolveTopBarCustomization(), "discover")).toBe(true);
  expect(
    serializeTopBarCustomization(store.resolveTopBarCustomization()).version,
  ).toBe(1);

  const cleared = clearTopBarPageOverride(custom, "discover");
  await saveTopBarCustomizationToStore(store, cleared, "floatingAboveDock");
  expect(hasTopBarPageOverride(store.resolveTopBarCustomization(), "discover")).toBe(false);
  expect(readBubblePlacementFromStore(store)).toBe("floatingAboveDock");
});

test("TopBarMultiStateShowcase renders default + 3 non-default states and interactive editor", async () => {
  const app = await open("./TopBarMultiStateShowcase.tsx", {
    platform: "macos",
    width: 1120,
    height: 980,
  });

  const texts = app.texts();
  expect(texts).toContain("顶部功能区多态配置验收（NSH-34 / NSH-39）");
  expect(texts).toContain("默认态");
  expect(texts).toContain("非默认 1");
  expect(texts).toContain("非默认 2");
  expect(texts).toContain("非默认 3");
  expect(texts).toContain("「发现」已独立覆盖");

  // Toggle Energy theme on and back.
  await app.press("切 Energy");
  expect(app.texts()).toContain("Energy 开");
  await app.press("Energy 开");

  // Toggle draft bubble placement & save.
  await app.press("悬浮");
  await app.press("保存应用");
  expect(app.texts().some((t) => t.includes("已保存(2次写回)"))).toBe(true);

  // Reset discover override via panel reset button.
  await app.press("跟随默认");
  await app.press("保存应用");
  expect(app.texts().some((t) => t.includes("discover:跟随默认"))).toBe(true);

  try {
    await app.screenshot(
      "../migration/screenshots/nsh_latest/ptilo_topbar_multistate_nsh39.png",
    );
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
});

test("moveTopBarRule & setTopBarRulePlacement enforce ordering and slot invariants", () => {
  const available: PtiloAvailableActionDescriptor[] = [
    { id: "bubble", defaultPlacement: "visible", isSlotPlaceholder: true },
    { id: "sync", defaultPlacement: "visible" },
    { id: "settings", defaultPlacement: "visible" },
  ];
  const initial: PtiloHeaderItemRule[] = [
    { id: "bubble", placement: "visible", shaped: false },
    { id: "sync", placement: "visible", shaped: true },
    { id: "settings", placement: "hidden", shaped: false },
  ];

  // Valid swap down & up without mutating original array.
  const movedDown = moveTopBarRule(initial, 0, 2);
  expect(movedDown.map((r) => r.id)).toEqual(["sync", "settings", "bubble"]);
  expect(initial.map((r) => r.id)).toEqual(["bubble", "sync", "settings"]);

  // Invalid bounds / non-integer / NaN / no-op return cloned unchanged order.
  expect(moveTopBarRule(initial, -1, 1).map((r) => r.id)).toEqual(["bubble", "sync", "settings"]);
  expect(moveTopBarRule(initial, 0, 99).map((r) => r.id)).toEqual(["bubble", "sync", "settings"]);
  expect(moveTopBarRule(initial, 1.5, 0).map((r) => r.id)).toEqual(["bubble", "sync", "settings"]);
  expect(moveTopBarRule(initial, Number.NaN, 1).map((r) => r.id)).toEqual(["bubble", "sync", "settings"]);
  expect(moveTopBarRule(initial, 1, 1).map((r) => r.id)).toEqual(["bubble", "sync", "settings"]);

  // Slot placeholder clamps overflow -> visible, allows hidden.
  const clamped = setTopBarRulePlacement(initial, "bubble", "overflow", available);
  expect(clamped[0].placement).toBe("visible");
  const hiddenSlot = setTopBarRulePlacement(initial, "bubble", "hidden", available);
  expect(hiddenSlot[0].placement).toBe("hidden");

  // Regular action allows overflow, unknown placement falls back to visible.
  const regularOverflow = setTopBarRulePlacement(initial, "sync", "overflow", available);
  expect(regularOverflow[1].placement).toBe("overflow");
  const illegalPlacement = setTopBarRulePlacement(
    initial,
    "sync",
    "bogus" as PtiloHeaderItemPlacement,
    available,
  );
  expect(illegalPlacement[1].placement).toBe("visible");
});

test("top bar parsers & sanitizers recover cleanly from illegal persisted configs", () => {
  expect(parseTopBarTabMode("expanded")).toBe("expanded");
  expect(parseTopBarTabMode("selectedOnly")).toBe("selectedOnly");
  expect(parseTopBarTabMode("invalid", "compact")).toBe("compact");
  expect(parseTopBarTabMode(null)).toBe("compact");

  expect(parseHeaderItemPlacement("overflow")).toBe("overflow");
  expect(parseHeaderItemPlacement("hidden")).toBe("hidden");
  expect(parseHeaderItemPlacement(42, "hidden")).toBe("hidden");
  expect(parseHeaderItemPlacement("sideways")).toBe("visible");

  expect(parseMobileBubblePlacement("invalid_value")).toBe("floatingAboveDock");
  expect(parseMobileBubblePlacement(null)).toBe("floatingAboveDock");
  expect(parseMobileBubblePlacement("inTopBar")).toBe("inTopBar");
  expect(parseMobileBubblePlacement("inBottomDock")).toBe("inBottomDock");

  // Corrupted zone config falls back cleanly on every field.
  const badZone = sanitizeTopBarZoneConfig({
    showSearchBox: "yes",
    mergeHeaderRows: 1,
    tabDisplayMode: "mega",
    topBarActions: [
      null,
      { id: "", placement: "visible" },
      { id: "sync", placement: "nowhere", shaped: "true" },
      { id: "sync", placement: "hidden", shaped: true },
      { id: "settings", placement: "overflow", shaped: true },
    ],
    pageActions: "not-an-array",
  });
  expect(badZone.showSearchBox).toBe(DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG.showSearchBox);
  expect(badZone.mergeHeaderRows).toBe(DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG.mergeHeaderRows);
  expect(badZone.tabDisplayMode).toBe(DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG.tabDisplayMode);
  expect(badZone.topBarActions).toEqual([
    { id: "sync", placement: "visible", shaped: false },
    { id: "settings", placement: "overflow", shaped: true },
  ]);
  expect(badZone.pageActions).toEqual([]);

  // Corrupted customization payloads recover to safe structures.
  expect(sanitizeTopBarCustomization(null)).toEqual(EMPTY_PTILO_TOP_BAR_CUSTOMIZATION);
  expect(sanitizeTopBarCustomization("broken")).toEqual(EMPTY_PTILO_TOP_BAR_CUSTOMIZATION);
  const partialCustom = sanitizeTopBarCustomization({
    default: { showSearchBox: true, mergeHeaderRows: false, tabDisplayMode: "expanded" },
    pages: {
      "": { showSearchBox: true },
      broken: "not-an-object",
      discover: { showSearchBox: false, tabDisplayMode: "invalid" },
    },
  });
  expect(partialCustom.defaultConfig.showSearchBox).toBe(true);
  expect(partialCustom.defaultConfig.mergeHeaderRows).toBe(false);
  expect(Object.keys(partialCustom.pageOverrides)).toEqual(["discover"]);
  expect(partialCustom.pageOverrides.discover.showSearchBox).toBe(false);
  expect(partialCustom.pageOverrides.discover.tabDisplayMode).toBe("expanded");
});

test("top bar editor boundary: dedupe/stale/append ordering, placement guard, reset & fallback", () => {
  const available: PtiloAvailableActionDescriptor[] = [
    { id: "bubble", defaultPlacement: "visible", isSlotPlaceholder: true },
    { id: "uiMode", defaultPlacement: "visible" },
    { id: "sync", defaultPlacement: "visible" },
    { id: "settings", defaultPlacement: "visible" },
    { id: "search", defaultPlacement: "hidden" },
    { id: "refresh", defaultPlacement: "hidden" },
  ];

  // Stale ID dropped, duplicate deduplicated (first wins), user ordering preserved,
  // illegal placement falls back to defaultPlacement, new IDs appended.
  const normalized = normalizeTopBarRules(
    [
      { id: "stale_removed", placement: "visible", shaped: true },
      { id: "sync", placement: "overflow", shaped: true },
      { id: "sync", placement: "hidden", shaped: false },
      { id: "bubble", placement: "hidden", shaped: false },
      { id: "search", placement: "invalid" as PtiloHeaderItemPlacement },
    ],
    available,
  );
  expect(normalized.map((r) => r.id)).toEqual([
    "sync",
    "bubble",
    "search",
    "uiMode",
    "settings",
    "refresh",
  ]);
  expect(normalized[0]).toEqual({ id: "sync", placement: "overflow", shaped: true });
  expect(normalized[1]).toEqual({ id: "bubble", placement: "hidden", shaped: false });
  expect(normalized[2]).toEqual({ id: "search", placement: "hidden", shaped: false });
  expect(normalized[5]).toEqual({ id: "refresh", placement: "hidden", shaped: false });

  // Slot placeholder may be hidden, never pushed into overflow.
  const partitioned = partitionTopBarRules(normalized, available);
  expect(partitioned.visible.map((r) => r.id)).toEqual(["uiMode", "settings"]);
  expect(partitioned.overflow.map((r) => r.id)).toEqual(["sync"]);
  expect(partitioned.hidden.map((r) => r.id)).toEqual(["bubble", "search", "refresh"]);

  // Clearing non-existent page override is a no-op (preserves reference).
  const baseWithOverride = withTopBarPageOverride(
    EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
    "discover",
    NON_DEFAULT_SHAPED_CONNECTED_ZONE,
  );
  expect(clearTopBarPageOverride(baseWithOverride, "recommend")).toBe(baseWithOverride);

  // Resetting global default preserves per-page overrides and keeps serialization schema v1.
  const customDefault = withTopBarDefault(
    baseWithOverride,
    NON_DEFAULT_SPLIT_OVERFLOW_ZONE,
  );
  const resetDefault = withTopBarDefault(
    customDefault,
    DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  );
  expect(resetDefault.defaultConfig).toEqual(DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG);
  expect(hasTopBarPageOverride(resetDefault, "discover")).toBe(true);
  const serialized = serializeTopBarCustomization(resetDefault);
  expect(serialized.version).toBe(1);
  expect(
    (serialized.default as { mergeHeaderRows: boolean }).mergeHeaderRows,
  ).toBe(true);
  expect(
    Object.keys(serialized.pages as Record<string, unknown>),
  ).toEqual(["discover"]);
});

test("top bar Dark/Light/Energy three-theme tokens stay distinct", () => {
  const calmDark = resolveChromePalette(true, "calm_m3e");
  const calmLight = resolveChromePalette(false, "calm_m3e");
  const energyDark = resolveChromePalette(true, "energy");
  const energyLight = resolveChromePalette(false, "energy");

  expect(calmDark.surface).not.toBe(calmLight.surface);
  expect(energyDark.surface).not.toBe(energyLight.surface);
  expect(energyDark.surface).not.toBe(calmDark.surface);
  expect(energyDark.primary).not.toBe(calmDark.primary);
});
