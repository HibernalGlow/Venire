import { expect, open, test } from "nsh/test";
import { VENIRE_ENERGY_SURFACES, VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import { shouldShowDockLabel } from "../packages/venire-ui/src/components/expressive";
import {
  MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX,
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  MOBILE_DOCK_ORB_SIZE_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
} from "../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  DEFAULT_DOCK_CONFIG,
  K_DOCK_COLLAPSED_KEY,
  K_DOCK_LABEL_MODE_KEY,
  K_MOBILE_DOCK_HIDDEN_TABS_KEY,
  K_MOBILE_DOCK_TAB_ORDER_KEY,
  moveDockSlot,
  readDockCustomizationFromStore,
  resolveVisibleDockDestinations,
  saveDockCustomizationToStore,
  toggleDockSlotHidden,
  type DockSharedStoreLike,
} from "./DockCustomizerShowcase";

function createMockDockStore(): DockSharedStoreLike & { saved: Record<string, unknown> } {
  const saved: Record<string, unknown> = {};
  return {
    saved,
    stringValue: (key, fallback) => {
      const val = saved[key];
      if (val === undefined || val === null) return fallback;
      if (typeof val === "string") return val;
      if (typeof val === "boolean") return val ? "true" : "false";
      return JSON.stringify(val);
    },
    async setSettingValue(key, value) {
      saved[key] = value;
    },
  };
}

test("dock labelMode 3 states + visibility/reorder + persistence round-trip", async () => {
  // 1. Verify 3 label modes.
  expect(shouldShowDockLabel("selectedOnly", true)).toBe(true);
  expect(shouldShowDockLabel("selectedOnly", false)).toBe(false);
  expect(shouldShowDockLabel("always", true)).toBe(true);
  expect(shouldShowDockLabel("always", false)).toBe(true);
  expect(shouldShowDockLabel("iconOnly", true)).toBe(false);
  expect(shouldShowDockLabel("iconOnly", false)).toBe(false);

  // 2. Reorder + hide + keep at least 1 visible guard.
  const reordered = moveDockSlot(DEFAULT_DOCK_CONFIG, "discover", -1);
  expect(reordered.order[0]).toBe("discover");
  expect(reordered.order[1]).toBe("recommend");

  const hiddenTwo = toggleDockSlotHidden(
    toggleDockSlotHidden(reordered, "ranking"),
    "me",
  );
  const visible = resolveVisibleDockDestinations(hiddenTwo);
  expect(visible.map((d) => d.id)).toEqual(["discover", "recommend", "library"]);

  let singleLeft = DEFAULT_DOCK_CONFIG;
  for (const id of ["discover", "ranking", "library", "me", "recommend"]) {
    singleLeft = toggleDockSlotHidden(singleLeft, id);
  }
  expect(resolveVisibleDockDestinations(singleLeft).length).toBe(1);

  // 3. Persistence write-back & read-back matching freyaSharedStore keys.
  const store = createMockDockStore();
  const next = {
    ...hiddenTwo,
    labelMode: "iconOnly" as const,
    collapsed: true,
    showHub: false,
  };
  await saveDockCustomizationToStore(store, next);

  expect(store.saved[K_MOBILE_DOCK_TAB_ORDER_KEY]).toEqual(next.order);
  expect(store.saved[K_MOBILE_DOCK_HIDDEN_TABS_KEY]).toEqual(next.hiddenIds);
  expect(store.saved[K_DOCK_LABEL_MODE_KEY]).toBe("iconOnly");
  expect(store.saved[K_DOCK_COLLAPSED_KEY]).toBe(true);

  const readBack = readDockCustomizationFromStore(store);
  expect(readBack.labelMode).toBe("iconOnly");
  expect(readBack.collapsed).toBe(true);
  expect(readBack.showHub).toBe(false);
  expect(readBack.hiddenIds).toEqual(["ranking", "me"]);

  // 4. Reset round-trip back to DEFAULT_DOCK_CONFIG
  await saveDockCustomizationToStore(store, DEFAULT_DOCK_CONFIG);
  const resetBack = readDockCustomizationFromStore(store);
  expect(resetBack.labelMode).toBe(DEFAULT_DOCK_CONFIG.labelMode);
  expect(resetBack.collapsed).toBe(DEFAULT_DOCK_CONFIG.collapsed);
  expect(resetBack.showHub).toBe(DEFAULT_DOCK_CONFIG.showHub);
  expect(resetBack.hiddenIds).toEqual(DEFAULT_DOCK_CONFIG.hiddenIds);
  expect(resetBack.order).toEqual(DEFAULT_DOCK_CONFIG.order);
});

test("DockCustomizerShowcase switches labelMode, collapsed, visibility and saves", async () => {
  const app = await open("./DockCustomizerShowcase.tsx", {
    platform: "macos",
    width: 1080,
    height: 920,
  });

  expect(app.texts()).toContain("Dock 与导航定制（NSH-39 R8）");
  expect(app.texts()).toContain("仅选中");
  expect(app.texts()).toContain("常驻文字");
  expect(app.texts()).toContain("纯图标");

  // 1. labelMode = always
  await app.press("常驻文字");
  await app.press("保存应用");
  expect(app.texts().some((t) => t.includes("mode:always") && t.includes("collapsed:false") && t.includes("可见:5"))).toBe(true);

  // 2. labelMode = iconOnly + collapsed = true
  await app.press("纯图标");
  await app.press("折叠态");
  await app.press("保存应用");
  expect(app.texts().some((t) => t.includes("mode:iconOnly") && t.includes("collapsed:true") && t.includes("可见:5"))).toBe(true);

  // 3. Slot visibility toggle: hide one slot -> verify 可见:4 -> restore -> verify 可见:5
  await app.press("显示中 >> nth=4");
  await app.press("保存应用");
  expect(app.texts().some((t) => t.includes("已隐藏") && t.includes("可见:4")) || app.texts().some((t) => t.includes("可见:4"))).toBe(true);

  await app.press("已隐藏");
  await app.press("仅选中");
  await app.press("折叠态 ✓");
  await app.press("保存应用");
  expect(app.texts().some((t) => t.includes("mode:selectedOnly") && t.includes("collapsed:false") && t.includes("可见:5"))).toBe(true);

  await app.press("重置默认");
  expect(app.texts().some((t) => t.includes("已重置为默认草稿"))).toBe(true);
});

test("dock 4-Tab slice and bottom clearance footprint <= 104px", () => {
  // 4-Tab mobile config (hide 5th slot `me`) preserves order & max 4 visible tabs.
  const fourTabConfig = { ...DEFAULT_DOCK_CONFIG, hiddenIds: ["me"] };
  const fourTabs = resolveVisibleDockDestinations(fourTabConfig, undefined, 4);
  expect(fourTabs.map((d) => d.id)).toEqual(["recommend", "discover", "ranking", "library"]);

  // Height & bottom clearance budget assertions (<= 104px).
  const defaultClearance = MOBILE_DOCK_OUTER_HEIGHT_PX + MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX;
  expect(MOBILE_DOCK_OUTER_HEIGHT_PX).toBe(64);
  expect(MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX).toBe(52);
  expect(MOBILE_DOCK_ORB_SIZE_PX).toBe(56);
  expect(defaultClearance).toBeLessThanOrEqual(MOBILE_DOCK_MAX_CLEARANCE_PX);
  expect(MOBILE_DOCK_MAX_CLEARANCE_PX).toBe(104);
  expect(MOBILE_DOCK_ORB_SIZE_PX + MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX).toBeLessThanOrEqual(
    MOBILE_DOCK_MAX_CLEARANCE_PX,
  );
});

test("dock invalid JSON fallback and Dark/Light/Energy three-theme tokens", () => {
  const badStore: DockSharedStoreLike = {
    stringValue: (key, fb) => {
      if (key === K_MOBILE_DOCK_TAB_ORDER_KEY) return "{not-valid-json";
      if (key === K_MOBILE_DOCK_HIDDEN_TABS_KEY) return "[broken";
      if (key === K_DOCK_LABEL_MODE_KEY) return "unknown_mode";
      return fb;
    },
    async setSettingValue() {},
  };
  const recovered = readDockCustomizationFromStore(badStore);
  expect(recovered.order).toEqual(DEFAULT_DOCK_CONFIG.order);
  expect(recovered.hiddenIds).toEqual([]);
  expect(recovered.labelMode).toBe("selectedOnly");

  expect(VENIRE_EXPRESSIVE_SURFACES.dark.canvas).not.toBe(VENIRE_EXPRESSIVE_SURFACES.light.canvas);
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).not.toBe(VENIRE_ENERGY_SURFACES.light.canvas);
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).not.toBe(VENIRE_EXPRESSIVE_SURFACES.dark.canvas);
});
