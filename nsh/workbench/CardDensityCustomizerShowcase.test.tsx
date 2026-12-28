import { expect, open, test } from "nsh/test";
import { VENIRE_ENERGY_SURFACES, VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import {
  resolvePtiloWaterfallColumns,
} from "../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  DEFAULT_CARD_DENSITY_CONFIG,
  K_CARD_ASPECT_MODE_KEY,
  K_CARD_CORNER_RADIUS_KEY,
  K_CARD_DENSITY_OFFSET_KEY,
  K_CARD_GRID_SPACING_KEY,
  K_CARD_INFO_STYLE_KEY,
  K_CARD_LAYOUT_MODE_KEY,
  K_CARD_MIN_WIDTH_KEY,
  readCardDensityFromStore,
  saveCardDensityToStore,
  type CardDensitySharedStoreLike,
} from "./CardDensityCustomizerShowcase";

function createMockDensityStore(): CardDensitySharedStoreLike & {
  saved: Record<string, unknown>;
} {
  const saved: Record<string, unknown> = {};
  return {
    saved,
    stringValue: (key, fallback) => {
      const val = saved[key];
      if (val === undefined || val === null) return fallback;
      return typeof val === "string" ? val : String(val);
    },
    numberValue: (key, fallback) => {
      const val = saved[key];
      if (typeof val === "number" && Number.isFinite(val)) return val;
      return fallback;
    },
    async setSettingValue(key, value) {
      saved[key] = value;
    },
  };
}

test("card density adaptive columns, clamp bounds & persistence round-trip", async () => {
  // 1. Adaptive columns match Flutter computeVenireAdaptiveColumnCount (<520:2, <840:3, <1180:4)
  expect(resolvePtiloWaterfallColumns({ width: 390, layoutMode: "masonry", densityOffset: 0 })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 720, layoutMode: "masonry", densityOffset: 0 })).toBe(3);
  expect(resolvePtiloWaterfallColumns({ width: 1020, layoutMode: "masonry", densityOffset: 0 })).toBe(4);
  expect(resolvePtiloWaterfallColumns({ width: 1020, layoutMode: "stream", densityOffset: 2 })).toBe(1);
  expect(resolvePtiloWaterfallColumns({ width: 720, layoutMode: "masonry", densityOffset: 2 })).toBe(5);

  // 2. Persistence write-back clamps out-of-range values
  const store = createMockDensityStore();
  await saveCardDensityToStore(store, {
    ...DEFAULT_CARD_DENSITY_CONFIG,
    layoutMode: "grid", // normalizes to masonry
    aspectMode: "portrait",
    infoStyle: "below",
    densityOffset: 9, // clamps to 2
    cornerRadiusDp: 40, // clamps to 32
    gridSpacingDp: 2, // clamps to 4
    cardMinWidthDp: 90, // clamps to 140
  });

  expect(store.saved[K_CARD_LAYOUT_MODE_KEY]).toBe("masonry");
  expect(store.saved[K_CARD_ASPECT_MODE_KEY]).toBe("portrait");
  expect(store.saved[K_CARD_INFO_STYLE_KEY]).toBe("below");
  expect(store.saved[K_CARD_DENSITY_OFFSET_KEY]).toBe(2);
  expect(store.saved[K_CARD_CORNER_RADIUS_KEY]).toBe(32);
  expect(store.saved[K_CARD_GRID_SPACING_KEY]).toBe(4);
  expect(store.saved[K_CARD_MIN_WIDTH_KEY]).toBe(140);

  const readBack = readCardDensityFromStore(store);
  expect(readBack.layoutMode).toBe("masonry");
  expect(readBack.aspectMode).toBe("portrait");
  expect(readBack.infoStyle).toBe("below");
  expect(readBack.densityOffset).toBe(2);
  expect(readBack.cornerRadiusDp).toBe(32);
  expect(readBack.gridSpacingDp).toBe(4);
  expect(readBack.cardMinWidthDp).toBe(140);

  // 3. Reset round-trip back to DEFAULT_CARD_DENSITY_CONFIG
  await saveCardDensityToStore(store, DEFAULT_CARD_DENSITY_CONFIG);
  const resetBack = readCardDensityFromStore(store);
  expect(resetBack.layoutMode).toBe(DEFAULT_CARD_DENSITY_CONFIG.layoutMode);
  expect(resetBack.aspectMode).toBe(DEFAULT_CARD_DENSITY_CONFIG.aspectMode);
  expect(resetBack.infoStyle).toBe(DEFAULT_CARD_DENSITY_CONFIG.infoStyle);
  expect(resetBack.densityOffset).toBe(DEFAULT_CARD_DENSITY_CONFIG.densityOffset);
  expect(resetBack.cornerRadiusDp).toBe(DEFAULT_CARD_DENSITY_CONFIG.cornerRadiusDp);
  expect(resetBack.gridSpacingDp).toBe(DEFAULT_CARD_DENSITY_CONFIG.gridSpacingDp);
  expect(resetBack.cardMinWidthDp).toBe(DEFAULT_CARD_DENSITY_CONFIG.cardMinWidthDp);
});

test("CardDensityCustomizerShowcase switches layout, density offset, info style, spacing, radius and saves", async () => {
  const app = await open("./CardDensityCustomizerShowcase.tsx", {
    platform: "macos",
    width: 1080,
    height: 920,
  });

  expect(app.texts()).toContain("卡片密度与瀑布流列数（NSH-39 R14）");
  expect(app.texts()).toContain("当前 3 列");

  // 1. Switch to 1020px viewport + offset +1 -> 5 cols, aspect square, info below, gap 20, radius 28
  await app.press("宽·1020");
  await app.press("列+1");
  await app.press("比例·方图");
  await app.press("信息·底部");
  await app.press("间距20");
  await app.press("圆角28");
  await app.press("保存应用");

  expect(
    app
      .texts()
      .some(
        (t) =>
          t.includes("mode:masonry") &&
          t.includes("aspect:square") &&
          t.includes("info:below") &&
          t.includes("cols:5") &&
          t.includes("gap:20") &&
          t.includes("r:28"),
      ),
  ).toBe(true);

  // 2. Switch to single-column stream -> cols:1
  await app.press("单列流");
  await app.press("信息·极简");
  await app.press("保存应用");
  expect(
    app
      .texts()
      .some(
        (t) =>
          t.includes("mode:stream") &&
          t.includes("info:minimal") &&
          t.includes("cols:1"),
      ),
  ).toBe(true);

  // 3. Reset draft
  await app.press("重置默认");
  expect(app.texts().some((t) => t.includes("已重置为默认草稿"))).toBe(true);
});

test("card density invalid value fallback and Dark/Light/Energy three-theme tokens", () => {
  const badStore: CardDensitySharedStoreLike = {
    stringValue: (k, fb) => {
      if (k === K_CARD_LAYOUT_MODE_KEY) return "{invalid-json";
      if (k === K_CARD_ASPECT_MODE_KEY) return "bad_aspect";
      if (k === K_CARD_INFO_STYLE_KEY) return "bad_style";
      return fb;
    },
    numberValue: (_k, fb) => fb,
    async setSettingValue() {},
  };
  const recovered = readCardDensityFromStore(badStore);
  expect(recovered.layoutMode).toBe(DEFAULT_CARD_DENSITY_CONFIG.layoutMode);
  expect(recovered.aspectMode).toBe(DEFAULT_CARD_DENSITY_CONFIG.aspectMode);
  expect(recovered.infoStyle).toBe(DEFAULT_CARD_DENSITY_CONFIG.infoStyle);
  expect(recovered.densityOffset).toBe(DEFAULT_CARD_DENSITY_CONFIG.densityOffset);

  expect(VENIRE_EXPRESSIVE_SURFACES.dark.canvas).not.toBe(VENIRE_EXPRESSIVE_SURFACES.light.canvas);
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).not.toBe(VENIRE_ENERGY_SURFACES.light.canvas);
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).not.toBe(VENIRE_EXPRESSIVE_SURFACES.dark.canvas);
});
