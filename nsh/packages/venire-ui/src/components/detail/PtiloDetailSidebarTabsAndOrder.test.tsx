import { expect, test } from "nsh/test";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  PtiloDetailModuleOrderCustomizer,
  PtiloDetailSidebarTabStrip,
  deserializeDetailSidebarOrderConfig,
  isDefaultDetailSidebarOrder,
  moveDetailSidebarModule,
  resolveDetailTabWidth,
  serializeDetailSidebarOrderConfig,
  toggleDetailSidebarModuleVisibility,
} from "./PtiloDetailSidebarTabsAndOrder";

test("resolveDetailTabWidth respects tab style and width bounds", () => {
  expect(resolveDetailTabWidth("coverOnly", 180)).toBe(44);
  expect(resolveDetailTabWidth("compact", 180)).toBe(128);
  expect(resolveDetailTabWidth("labelOnly", 180)).toBe(140);
  expect(resolveDetailTabWidth("standard", 180)).toBe(180);
  expect(resolveDetailTabWidth("standard", 999)).toBe(240);
  expect(resolveDetailTabWidth("standard", 10)).toBe(48);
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
