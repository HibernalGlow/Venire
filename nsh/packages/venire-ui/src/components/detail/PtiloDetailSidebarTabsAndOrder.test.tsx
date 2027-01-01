import { expect, test } from "nsh/test";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  PtiloDetailModuleOrderCustomizer,
  PtiloDetailSidebarTabStrip,
  deserializeDetailSidebarOrderConfig,
  isDefaultDetailSidebarOrder,
  closeDetailTab,
  moveDetailSidebarModule,
  openOrActivateDetailTab,
  reorderDetailTab,
  resolveOrderedVisibleModules,
  resolveDetailTabWidth,
  serializeDetailSidebarOrderConfig,
  toggleDetailSidebarModuleVisibility,
} from "./PtiloDetailSidebarTabsAndOrder";

test("resolveDetailTabWidth respects tab style and width bounds", () => {
  expect(resolveDetailTabWidth("coverOnly", 180)).toBe(44);
  expect(resolveDetailTabWidth("compact", 176)).toBe(128);
  expect(resolveDetailTabWidth("labelOnly", 176)).toBe(140);
  expect(resolveDetailTabWidth("standard", 180)).toBe(180);
  expect(resolveDetailTabWidth("standard", 999)).toBe(280);
  expect(resolveDetailTabWidth("standard", 10)).toBe(120);
});

test("moveDetailSidebarModule reorders cleanly and guards out-of-range moves", () => {
  const moved = moveDetailSidebarModule(DEFAULT_DETAIL_SIDEBAR_MODULES, 2, 0);
  expect(moved[0].id).toBe("tags");
  expect(moved[1].id).toBe("tabs");
  expect(moved[2].id).toBe("identity");

  const unchangedLow = moveDetailSidebarModule(DEFAULT_DETAIL_SIDEBAR_MODULES, 0, -1);
  expect(unchangedLow.map((m) => m.id)).toEqual(DEFAULT_DETAIL_SIDEBAR_MODULES.map((m) => m.id));

  const unchangedHigh = moveDetailSidebarModule(
    DEFAULT_DETAIL_SIDEBAR_MODULES,
    DEFAULT_DETAIL_SIDEBAR_MODULES.length - 1,
    DEFAULT_DETAIL_SIDEBAR_MODULES.length,
  );
  expect(unchangedHigh.map((m) => m.id)).toEqual(DEFAULT_DETAIL_SIDEBAR_MODULES.map((m) => m.id));
});

test("toggleDetailSidebarModuleVisibility toggles and supports explicit value", () => {
  const hidden = toggleDetailSidebarModuleVisibility(DEFAULT_DETAIL_SIDEBAR_MODULES, "comments");
  expect(hidden.find((m) => m.id === "comments")?.visible).toBe(false);
  expect(isDefaultDetailSidebarOrder(hidden)).toBe(false);

  const restored = toggleDetailSidebarModuleVisibility(hidden, "comments", true);
  expect(restored.find((m) => m.id === "comments")?.visible).toBe(true);
  expect(isDefaultDetailSidebarOrder(restored)).toBe(true);
});

test("serialize and deserialize config round-trips cleanly for ~/.freya/ persistence", () => {
  const customized = toggleDetailSidebarModuleVisibility(
    moveDetailSidebarModule(DEFAULT_DETAIL_SIDEBAR_MODULES, 3, 1),
    "stats",
    false,
  );
  const raw = serializeDetailSidebarOrderConfig(customized);
  const parsed = deserializeDetailSidebarOrderConfig(raw);
  expect(parsed.map((m) => m.id)).toEqual(customized.map((m) => m.id));
  expect(parsed.find((m) => m.id === "stats")?.visible).toBe(false);

  // Corrupt or empty JSON falls back safely to defaults
  expect(deserializeDetailSidebarOrderConfig("not-json").map((m) => m.id)).toEqual(
    DEFAULT_DETAIL_SIDEBAR_MODULES.map((m) => m.id),
  );
  expect(deserializeDetailSidebarOrderConfig(null).map((m) => m.id)).toEqual(
    DEFAULT_DETAIL_SIDEBAR_MODULES.map((m) => m.id),
  );
});

test("component exports stay valid without numberOfLines or inline svg", () => {
  expect(typeof PtiloDetailSidebarTabStrip).toBe("function");
  expect(typeof PtiloDetailModuleOrderCustomizer).toBe("function");
  const combined =
    PtiloDetailSidebarTabStrip.toString() + PtiloDetailModuleOrderCustomizer.toString();
  expect(combined).not.toContain("numberOfLines");
  expect(combined).not.toContain("<svg");
});

test("openOrActivateDetailTab deduplicates, enforces LRU cap, and closeDetailTab picks nearest neighbor", () => {
  let state = openOrActivateDetailTab([], { id: "a", title: "Alpha", subtitle: "1P" }, 3);
  state = openOrActivateDetailTab(state.tabs, { id: "b", title: "Beta", subtitle: "4P" }, 3);
  state = openOrActivateDetailTab(state.tabs, { id: "c", title: "Gamma", subtitle: "8P" }, 3);
  expect(state.tabs.map((t) => t.id)).toEqual(["a", "b", "c"]);
  expect(state.activeTabId).toBe("c");

  // Deduplicate existing tab and update subtitle
  state = openOrActivateDetailTab(state.tabs, { id: "b", title: "Beta Updated", subtitle: "5P" }, 3);
  expect(state.tabs.map((t) => t.id)).toEqual(["a", "b", "c"]);
  expect(state.activeTabId).toBe("b");
  expect(state.tabs[1].title).toBe("Beta Updated");

  // LRU eviction when exceeding maxTabs=3
  state = openOrActivateDetailTab(state.tabs, { id: "d", title: "Delta" }, 3);
  expect(state.tabs.map((t) => t.id)).toEqual(["b", "c", "d"]);
  expect(state.activeTabId).toBe("d");

  // Reorder tabs safely
  const reordered = reorderDetailTab(state.tabs, 2, 0);
  expect(reordered.map((t) => t.id)).toEqual(["d", "b", "c"]);
  expect(reorderDetailTab(reordered, 0, -1).map((t) => t.id)).toEqual(["d", "b", "c"]);

  // Close active middle tab -> falls back to next/nearest neighbor
  const closedMid = closeDetailTab(reordered, "b", "b");
  expect(closedMid.tabs.map((t) => t.id)).toEqual(["d", "c"]);
  expect(closedMid.activeTabId).toBe("c");

  // Close all remaining tabs -> activeTabId becomes null
  const closed1 = closeDetailTab(closedMid.tabs, closedMid.activeTabId, "c");
  expect(closed1.activeTabId).toBe("d");
  const closedAll = closeDetailTab(closed1.tabs, closed1.activeTabId, "d");
  expect(closedAll.tabs).toEqual([]);
  expect(closedAll.activeTabId).toBe(null);
});

test("resolveOrderedVisibleModules filters hidden entries while preserving custom order", () => {
  const reordered = moveDetailSidebarModule(DEFAULT_DETAIL_SIDEBAR_MODULES, 4, 0);
  const withHidden = toggleDetailSidebarModuleVisibility(reordered, "comments", false);
  const visible = resolveOrderedVisibleModules(withHidden);
  expect(visible[0].id).toBe("artistMore");
  expect(visible.some((m) => m.id === "comments")).toBe(false);
  expect(visible.length).toBe(DEFAULT_DETAIL_SIDEBAR_MODULES.length - 1);
});
