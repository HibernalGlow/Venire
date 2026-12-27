import { expect, open, test } from "nsh/test";
import {
  computeAdaptiveColumnCount,
  computePtiloAspectRatio,
  computePtiloAspectRatioOrNull,
  distributePtiloMasonryColumns,
  nextPtiloFeedLayoutMode,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardAspectMode,
} from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";

test("masonry aspect ratio matches Flutter damped algorithm", () => {
  const mode: PtiloCardAspectMode = "masonry";
  expect(computePtiloAspectRatio({ width: 900, height: 900, mode })).toBe(1);
  expect(computePtiloAspectRatio({ width: 700, height: 1200, mode })).toBe(0.6);
  expect(computePtiloAspectRatio({ width: 400, height: 1200, mode })).toBe(0.6);
  expect(computePtiloAspectRatio({ width: 2400, height: 900, mode })).toBe(1.25);
  expect(computePtiloAspectRatio({ width: 1600, height: 900, mode })).toBeCloseTo(1.248);
  expect(computePtiloAspectRatio({ width: 0, height: 0, mode })).toBe(0.85);
  expect(computePtiloAspectRatio({ width: 800, height: 600, mode: "square" })).toBe(1);
  expect(computePtiloAspectRatio({ width: 800, height: 600, mode: "portrait" })).toBe(0.75);
  expect(computePtiloAspectRatio({ width: 800, height: 600, mode: "landscape" })).toBe(1.33);
  expect(computePtiloAspectRatioOrNull({ width: 0, height: 0, mode })).toBe(null);
  expect(computePtiloAspectRatioOrNull({ width: 0, height: 0, mode: "square" })).toBe(1);
});

test("adaptive and waterfall column counts match Flutter", () => {
  expect(computeAdaptiveColumnCount({ viewportWidth: 400, layoutMode: "grid" })).toBe(2);
  expect(computeAdaptiveColumnCount({ viewportWidth: 600, layoutMode: "masonry" })).toBe(3);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1000, layoutMode: "grid" })).toBe(4);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1600, layoutMode: "masonry" })).toBe(6);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1000, layoutMode: "stream" })).toBe(1);
  expect(resolvePtiloWaterfallColumns({ width: 585, layoutMode: "masonry" })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 1180, layoutMode: "masonry" })).toBe(5);
  expect(resolvePtiloWaterfallColumns({ width: 1920, layoutMode: "masonry" })).toBe(8);
  expect(resolvePtiloWaterfallColumns({ width: 585, layoutMode: "stream" })).toBe(1);
  expect(resolvePtiloWaterfallColumns({ width: 1180, layoutMode: "masonry", densityOffset: -1 })).toBe(4);
  expect(resolvePtiloGridSpacing(2)).toBe(4);
  expect(resolvePtiloGridSpacing(40)).toBe(24);
  expect(normalizePtiloFeedLayoutMode("grid")).toBe("masonry");
  expect(nextPtiloFeedLayoutMode("masonry")).toBe("stream");
});

test("shortest-column bucketing preserves every item exactly once", () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const cols = distributePtiloMasonryColumns(items, {
    columnCount: 3,
    columnWidth: 200,
    spacing: 12,
    getItemSize: (v) => ({ width: v % 3 === 0 ? 1600 : 700, height: v % 3 === 0 ? 900 : 1200 }),
  });
  expect(cols.length).toBe(3);
  const seen = cols.flatMap((c) => c.cells.map((cell) => cell.item)).sort((a, b) => a - b);
  expect(seen.join(",")).toBe(items.join(","));
  const maxHeight = Math.max(...cols.map((c) => c.height));
  const minHeight = Math.min(...cols.map((c) => c.height));
  expect(maxHeight - minHeight < 400).toBe(true);
});

test("masonry grid renders desktop and mobile harness views", async () => {
  const desktop = await open("./App.tsx", { platform: "macos", width: 1220, height: 1210 });
  expect(desktop.texts()).toContain("Ptilo Masonry Grid · 宽度 1220 · 列数 5");
  expect(desktop.texts()).toContain("列 5 · 比例 0.85");
  expect(desktop.texts()).toContain("晨雾 · 宽幅");
  expect(desktop.texts()).toContain("未知画幅");
  await desktop.screenshot("nsh/masonry_desktop.png");

  const mobile = await open("./Mobile.tsx", { platform: "macos", width: 625, height: 1210 });
  expect(mobile.texts()).toContain("Ptilo Masonry Grid · 宽度 625 · 列数 2");
  expect(mobile.texts()).toContain("夜樱 · 竖幅");
  expect(mobile.texts().some((t) => t.startsWith("列 3"))).toBe(false);
  await mobile.screenshot("nsh/masonry_mobile.png");
});
