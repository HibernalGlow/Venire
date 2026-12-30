/**
 * Pure `nsh/test` contract suite for NSH-66 (R62/R215/R216B):
 * - Waterfall custom style defaults (`freya_defaults.ts`)
 * - Columns / spacing / cornerRadius / densityOffset / aspectMode / infoStyle invariants
 * - `cards.*` settings round-trip, clamps, legacy alias fallback & masonry closure
 * - Dynamic theme matrix (`dark` / `light` / `Energy`) hex & contrast checks
 *
 * Note (R107): Source-text scan assertions that previously read `.tsx` files
 * from disk were moved to the CI handover comment block at the bottom.
 * Note (R216B): `freyaSharedStorePersistence.ts` statically imports `./ptiloBackend`,
 * which pulls in `venire-ptilo-native` (not linked under `nsh test --target macos`),
 * so the settings-closure test mirrors its exact clamp/normalization contract
 * and feeds outputs directly into `PtiloMasonryGrid` functions.
 */
import { expect, test } from "nsh/test";
import {
  PTILO_MASONRY_MIN_CARD_HEIGHT,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  PTILO_WATERFALL_SPACING_DEFAULT,
  PTILO_WATERFALL_SPACING_MAX,
  PTILO_WATERFALL_SPACING_MIN,
  computeAdaptiveColumnCount,
  computePtiloAspectRatio,
  computePtiloAspectRatioOrNull,
  distributePtiloMasonryColumns,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../packages/venire-ui/src/tokens/venire_theme";

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function parseFeedLayoutMode(raw: unknown): PtiloFeedLayoutMode {
  if (raw === "stream") return "stream";
  if (raw === "grid") return normalizePtiloFeedLayoutMode("grid");
  return "masonry";
}

function parseCardAspectMode(raw: unknown): PtiloCardAspectMode {
  const normalized = String(raw ?? "").trim().toLowerCase();
  if (normalized === "square" || normalized === "portrait" || normalized === "landscape") {
    return normalized;
  }
  return "masonry";
}

function parseCardInfoStyle(raw: unknown): PtiloCardInfoStyle {
  const normalized = String(raw ?? "").trim().toLowerCase();
  if (normalized === "classic") return "classic";
  if (normalized === "below") return "below";
  if (normalized === "pure") return "pure";
  if (normalized === "minimal") return "minimal";
  return "overlay";
}

/** Pure contract mirror of `createFreyaCardReaders` + `createFreyaStorePersistence` setters. */
function makeCardSettingsContractHarness() {
  const kv: Record<string, unknown> = {};
  const set = (key: string, value: unknown) => {
    kv[key] = value;
  };
  const readStr = (key: string, fallback: string): string =>
    typeof kv[key] === "string" && (kv[key] as string).length > 0 ? (kv[key] as string) : fallback;
  const readNum = (key: string, fallback: number): number =>
    typeof kv[key] === "number" && Number.isFinite(kv[key] as number) ? (kv[key] as number) : fallback;

  return {
    kv,
    setCardGridSpacingDp: (v: number) => set("cards.cardGridSpacingDp", resolvePtiloGridSpacing(v)),
    setCardCornerRadiusDp: (v: number) => set("cards.cardCornerRadiusDp", clampInt(v, 0, 32)),
    setCardMinWidthDp: (v: number) =>
      set("cards.cardMinWidthDp", clampInt(v, PTILO_WATERFALL_MIN_WIDTH_MIN, PTILO_WATERFALL_MIN_WIDTH_MAX)),
    setCardDensityOffset: (v: number) => set("cards.densityOffset", clampInt(v, -1, 2)),
    setCardAspectMode: (v: PtiloCardAspectMode) =>
      set("cards.cardAspectMode", parseCardAspectMode(v).toUpperCase()),
    setCardInfoStyle: (v: PtiloCardInfoStyle) => set("cards.cardInfoStyle", parseCardInfoStyle(v)),
    setCardLayoutMode: (v: PtiloFeedLayoutMode) =>
      set("cards.feedLayoutMode", normalizePtiloFeedLayoutMode(parseFeedLayoutMode(v))),
    cardGridSpacingDp: () =>
      resolvePtiloGridSpacing(readNum("cards.cardGridSpacingDp", FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp)),
    cardCornerRadiusDp: () =>
      clampInt(readNum("cards.cardCornerRadiusDp", FREYA_PTILO_DEFAULTS.cards.cardCornerRadiusDp), 0, 32),
    cardMinWidthDp: () =>
      clampInt(
        readNum("cards.cardMinWidthDp", FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp),
        PTILO_WATERFALL_MIN_WIDTH_MIN,
        PTILO_WATERFALL_MIN_WIDTH_MAX,
      ),
    cardDensityOffset: () => clampInt(readNum("cards.densityOffset", 0), -1, 2),
    cardAspectMode: () =>
      parseCardAspectMode(
        readStr("cards.cardAspectMode", readStr("cards.aspectMode", FREYA_PTILO_DEFAULTS.cards.cardAspectMode)),
      ),
    cardInfoStyle: () =>
      parseCardInfoStyle(
        readStr("cards.cardInfoStyle", readStr("cards.infoStyle", FREYA_PTILO_DEFAULTS.cards.cardInfoStyle)),
      ),
    cardLayoutMode: () => parseFeedLayoutMode(readStr("cards.feedLayoutMode", "masonry")),
    applyRaw: (key: string, value: unknown) => set(key, value),
  };
}

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "").slice(0, 6);
  const toLinear = (b: number) => {
    const s = b / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = hexLuminance(fg);
  const l2 = hexLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const HEX6 = /^#[0-9a-fA-F]{6}$/;

test("NSH-66 R62/R215: FREYA_PTILO_DEFAULTS.cards all 23 keys match canonical defaults", () => {
  const c = FREYA_PTILO_DEFAULTS.cards;
  expect(Object.keys(c).length).toBe(23);
  expect(c.feedLayoutMode).toBe("masonry");
  expect(c.cardAspectMode).toBe("MASONRY");
  expect(c.cardCornerRadiusDp).toBe(8);
  expect(c.cardGridSpacingDp).toBe(12);
  expect(c.cardMinWidthDp).toBe(210);
  expect(c.cardInfoStyle).toBe("overlay");
  expect(c.cardCompactBookmarkCount).toBe(true);
  expect(c.cardShowTags).toBe(true);
  expect(c.cardTagDisplayMode).toBe("FAVORITES_ONLY");
  expect(c.cardShowAiBadge).toBe(true);
  expect(c.cardDragFollow).toBe(false);
  expect(c.masonryHorizontalMode).toBe(false);
  expect(c.masonryHoverMagnifier).toBe(false);
  expect(c.masonryMultiImageCarousel).toBe(true);
  expect(c.masonrySwipeStepScroll).toBe(false);
  expect(c.mergeSingleImagePosts).toBe(true);
  expect(c.recommendationHistoryFeedLayout).toBe("MASONRY");
  expect(c.recommendedArtistPreviewCount).toBe(6);
  expect(c.socialFeedMinWidthDp).toBe(460);
  expect(c.socialHorizontalMode).toBe(false);
  expect(c.socialMultiColumnThresholdDp).toBe(600);
  expect(c.socialPostColumnMode).toBe("DOUBLE");
  expect(c.socialSwipeStepScroll).toBe(false);

  // Constants exported by PtiloMasonryGrid stay aligned with FREYA_PTILO_DEFAULTS.cards
  expect(PTILO_WATERFALL_MIN_WIDTH_MIN).toBe(140);
  expect(PTILO_WATERFALL_MIN_WIDTH_MAX).toBe(320);
  expect(PTILO_WATERFALL_MIN_WIDTH_DEFAULT).toBe(c.cardMinWidthDp);
  expect(PTILO_WATERFALL_SPACING_MIN).toBe(4);
  expect(PTILO_WATERFALL_SPACING_MAX).toBe(24);
  expect(PTILO_WATERFALL_SPACING_DEFAULT).toBe(c.cardGridSpacingDp);
  expect(PTILO_MASONRY_MIN_CARD_HEIGHT).toBe(144);
});

test("NSH-66 R62/R215: PtiloMasonryGrid column & spacing formulas match contract", () => {
  // Spacing clamp bounds
  expect(resolvePtiloGridSpacing(0)).toBe(4);
  expect(resolvePtiloGridSpacing(12)).toBe(12);
  expect(resolvePtiloGridSpacing(40)).toBe(24);

  // Adaptive column breakpoints (direct import from PtiloMasonryGrid)
  expect(computeAdaptiveColumnCount({ viewportWidth: 390, layoutMode: "masonry" })).toBe(2);
  expect(computeAdaptiveColumnCount({ viewportWidth: 720, layoutMode: "masonry" })).toBe(3);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1024, layoutMode: "masonry" })).toBe(4);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1280, layoutMode: "masonry" })).toBe(5);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1920, layoutMode: "masonry" })).toBe(6);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1280, layoutMode: "stream" })).toBe(1);
  expect(computeAdaptiveColumnCount({ viewportWidth: 1920, layoutMode: "masonry", densityOffset: 2 })).toBe(7);
  expect(computeAdaptiveColumnCount({ viewportWidth: 390, layoutMode: "masonry", densityOffset: -2 })).toBe(1);

  // Fallback to adaptive when cardMinWidthDp is omitted
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry" })).toBe(5);
  expect(resolvePtiloWaterfallColumns({ width: 1920, layoutMode: "masonry" })).toBe(6);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "stream" })).toBe(1);

  // Min-width bucketing with Freya defaults (210dp / 12dp)
  expect(resolvePtiloWaterfallColumns({ width: 280, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 12 })).toBe(1);
  expect(resolvePtiloWaterfallColumns({ width: 390, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 12 })).toBe(2);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 12 })).toBe(5);
  expect(resolvePtiloWaterfallColumns({ width: 1920, layoutMode: "masonry", cardMinWidthDp: 210, spacing: 12 })).toBe(8);

  // Clamping cardMinWidthDp & spacing in min-width mode
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry", cardMinWidthDp: 80, spacing: 0 })).toBe(8);
  expect(resolvePtiloWaterfallColumns({ width: 1280, layoutMode: "masonry", cardMinWidthDp: 500, spacing: 40 })).toBe(3);
});

test("NSH-66 R216B: cards.* settings clamps, legacy aliases & PtiloMasonryGrid closure", () => {
  const s = makeCardSettingsContractHarness();

  // Cold-start defaults match FREYA_PTILO_DEFAULTS.cards
  expect(s.cardGridSpacingDp()).toBe(12);
  expect(s.cardCornerRadiusDp()).toBe(8);
  expect(s.cardMinWidthDp()).toBe(210);
  expect(s.cardDensityOffset()).toBe(0);
  expect(s.cardAspectMode()).toBe("masonry");
  expect(s.cardInfoStyle()).toBe("overlay");
  expect(s.cardLayoutMode()).toBe("masonry");

  // Spacing clamp [4, 24]
  s.setCardGridSpacingDp(0);
  expect(s.kv["cards.cardGridSpacingDp"]).toBe(4);
  s.setCardGridSpacingDp(40);
  expect(s.kv["cards.cardGridSpacingDp"]).toBe(24);
  s.setCardGridSpacingDp(16);
  expect(s.cardGridSpacingDp()).toBe(16);

  // Corner radius clamp [0, 32]
  s.setCardCornerRadiusDp(-5);
  expect(s.kv["cards.cardCornerRadiusDp"]).toBe(0);
  s.setCardCornerRadiusDp(99);
  expect(s.kv["cards.cardCornerRadiusDp"]).toBe(32);
  s.setCardCornerRadiusDp(14);
  expect(s.cardCornerRadiusDp()).toBe(14);

  // Min width clamp [140, 320]
  s.setCardMinWidthDp(80);
  expect(s.kv["cards.cardMinWidthDp"]).toBe(140);
  s.setCardMinWidthDp(500);
  expect(s.kv["cards.cardMinWidthDp"]).toBe(320);
  s.setCardMinWidthDp(240);
  expect(s.cardMinWidthDp()).toBe(240);

  // Density offset clamp [-1, 2]
  s.setCardDensityOffset(-5);
  expect(s.kv["cards.densityOffset"]).toBe(-1);
  s.setCardDensityOffset(9);
  expect(s.kv["cards.densityOffset"]).toBe(2);
  s.setCardDensityOffset(1);
  expect(s.cardDensityOffset()).toBe(1);

  // Aspect mode canonical uppercase write / lowercase read
  s.setCardAspectMode("square");
  expect(s.kv["cards.cardAspectMode"]).toBe("SQUARE");
  expect(s.cardAspectMode()).toBe("square");
  s.setCardAspectMode("portrait");
  expect(s.cardAspectMode()).toBe("portrait");
  s.setCardAspectMode("landscape");
  expect(s.kv["cards.cardAspectMode"]).toBe("LANDSCAPE");
  expect(s.cardAspectMode()).toBe("landscape");

  // Info style canonical values
  for (const style of ["classic", "below", "pure", "minimal", "overlay"] as const) {
    s.setCardInfoStyle(style);
    expect(s.kv["cards.cardInfoStyle"]).toBe(style);
    expect(s.cardInfoStyle()).toBe(style);
  }

  // Feed layout normalization ("grid" -> "masonry")
  s.setCardLayoutMode("grid");
  expect(s.kv["cards.feedLayoutMode"]).toBe("masonry");
  s.setCardLayoutMode("stream");
  expect(s.cardLayoutMode()).toBe("stream");
  s.setCardLayoutMode("masonry");
  expect(s.cardLayoutMode()).toBe("masonry");

  // Feed live values directly into PtiloMasonryGrid geometry
  const colsAt1280 = resolvePtiloWaterfallColumns({
    width: 1280,
    layoutMode: s.cardLayoutMode(),
    densityOffset: s.cardDensityOffset(),
    cardMinWidthDp: s.cardMinWidthDp(),
    spacing: s.cardGridSpacingDp(),
  });
  // floor((1280 + 16) / (240 + 16)) + 1 = 5 + 1 = 6
  expect(colsAt1280).toBe(6);
  expect(computePtiloAspectRatio({ width: 400, height: 800, mode: s.cardAspectMode() })).toBe(1.33);
  expect(computePtiloAspectRatioOrNull({ width: 0, height: 0, mode: "masonry" })).toBeNull();

  const buckets = distributePtiloMasonryColumns([{ id: 1 }, { id: 2 }], {
    columnCount: colsAt1280,
    columnWidth: 160,
    spacing: s.cardGridSpacingDp(),
    aspectMode: s.cardAspectMode(),
    boundedHeight: false,
  });
  // 160 / 1.33 = 120.3 < 144 -> clamped to PTILO_MASONRY_MIN_CARD_HEIGHT (144)
  expect(buckets[0].cells[0].geometry.height).toBe(PTILO_MASONRY_MIN_CARD_HEIGHT);

  // Legacy alias fallback: cards.aspectMode & cards.infoStyle when canonical keys are absent
  const legacy = makeCardSettingsContractHarness();
  legacy.applyRaw("cards.aspectMode", "PORTRAIT");
  legacy.applyRaw("cards.infoStyle", "classic");
  expect(legacy.cardAspectMode()).toBe("portrait");
  expect(legacy.cardInfoStyle()).toBe("classic");
  // Canonical keys win when both exist
  legacy.applyRaw("cards.cardAspectMode", "SQUARE");
  legacy.applyRaw("cards.cardInfoStyle", "pure");
  expect(legacy.cardAspectMode()).toBe("square");
  expect(legacy.cardInfoStyle()).toBe("pure");

  // Non-finite numbers and empty strings fall back to FREYA_PTILO_DEFAULTS.cards
  const bad = makeCardSettingsContractHarness();
  bad.applyRaw("cards.cardGridSpacingDp", Number.NaN);
  bad.applyRaw("cards.cardCornerRadiusDp", Number.POSITIVE_INFINITY);
  bad.applyRaw("cards.cardMinWidthDp", Number.NEGATIVE_INFINITY);
  bad.applyRaw("cards.densityOffset", Number.NaN);
  bad.applyRaw("cards.cardAspectMode", "");
  bad.applyRaw("cards.cardInfoStyle", "");
  expect(bad.cardGridSpacingDp()).toBe(12);
  expect(bad.cardCornerRadiusDp()).toBe(8);
  expect(bad.cardMinWidthDp()).toBe(210);
  expect(bad.cardDensityOffset()).toBe(0);
  expect(bad.cardAspectMode()).toBe("masonry");
  expect(bad.cardInfoStyle()).toBe("overlay");

  // Float rounding & case-insensitive trimming for setters
  s.setCardCornerRadiusDp(13.6);
  expect(s.kv["cards.cardCornerRadiusDp"]).toBe(14);
  s.setCardMinWidthDp(224.4);
  expect(s.kv["cards.cardMinWidthDp"]).toBe(224);
  s.setCardDensityOffset(1.6);
  expect(s.kv["cards.densityOffset"]).toBe(2);
  bad.applyRaw("cards.cardAspectMode", "  Landscape  ");
  bad.applyRaw("cards.cardInfoStyle", "  BELOW  ");
  expect(bad.cardAspectMode()).toBe("landscape");
  expect(bad.cardInfoStyle()).toBe("below");
});

test("NSH-66 R62: theme surface matrix dark / light / Energy hex & contrast checks", () => {
  const expressiveCases = [
    { id: "expressive_dark", s: VENIRE_EXPRESSIVE_SURFACES.dark, dark: true },
    { id: "expressive_light", s: VENIRE_EXPRESSIVE_SURFACES.light, dark: false },
  ] as const;

  for (const c of expressiveCases) {
    expect(HEX6.test(c.s.canvas)).toBe(true);
    expect(HEX6.test(c.s.surfaceLow)).toBe(true);
    expect(HEX6.test(c.s.surfaceContainer)).toBe(true);
    expect(HEX6.test(c.s.surfaceHigh)).toBe(true);
    expect(HEX6.test(c.s.onSurface)).toBe(true);
    expect(HEX6.test(c.s.onSurfaceVariant)).toBe(true);
    expect(contrastRatio(c.s.onSurface, c.s.surfaceLow)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.s.onSurface, c.s.canvas)).toBeGreaterThanOrEqual(4.5);
  }

  const energyCases = [
    { id: "energy_dark", s: VENIRE_ENERGY_SURFACES.dark, dark: true },
    { id: "energy_light", s: VENIRE_ENERGY_SURFACES.light, dark: false },
  ] as const;

  for (const c of energyCases) {
    expect(HEX6.test(c.s.canvas)).toBe(true);
    expect(HEX6.test(c.s.surfaceLow)).toBe(true);
    expect(HEX6.test(c.s.surfaceContainer)).toBe(true);
    expect(HEX6.test(c.s.surfaceHigh)).toBe(true);
    expect(HEX6.test(c.s.neutralInk)).toBe(true);
    expect(contrastRatio(c.s.neutralInk, c.s.surfaceLow)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.s.neutralInk, c.s.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(c.s.canvas).not.toBe(VENIRE_EXPRESSIVE_SURFACES[c.dark ? "dark" : "light"].canvas);
  }
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).toBe("#000000");
  expect(VENIRE_ENERGY_SURFACES.light.canvas).toBe("#FFFFFF");
});

/*
 * [CI 静态检查移交 — R107]
 * 以下纯源码文本扫描断言原依赖文件系统读取 5 个组件/主题文件，
 * 为保持 nsh/test 纯运行时环境兼容已移除文件读取逻辑，建议迁至 CI / 独立静态检查脚本执行：
 *
 * 1. `workbench/pages/PtiloSettingsPage.tsx`
 *    - 检查 store.numberValue/stringValue/boolValue 回退值：
 *      cardCornerRadiusDp=8, cardGridSpacingDp=12, cardMinWidthDp=210,
 *      cardInfoStyle="overlay", cardShowTags=true, cardShowAiBadge=true,
 *      masonryMultiImageCarousel=true。
 *    - 检查 renderCards 预览分支：
 *      `infoStyle !== "pure" && infoStyle !== "minimal"`
 *      `infoStyle === "classic" || infoStyle === "below" ? "经典" : "纯图"`
 *      `writeSetting("cards.cardInfoStyle", "classic"|"overlay"|"pure")`
 *    - 检查消费 `useVenireExpressiveTheme()`。
 *
 * 2. `packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
 *    - 检查常量：
 *      PTILO_WATERFALL_MIN_WIDTH_DEFAULT = 210, PTILO_WATERFALL_SPACING_DEFAULT = 12,
 *      PTILO_WATERFALL_MIN_WIDTH_MIN = 140, PTILO_WATERFALL_MIN_WIDTH_MAX = 320,
 *      PTILO_WATERFALL_SPACING_MIN = 4, PTILO_WATERFALL_SPACING_MAX = 24。
 *
 * 3. `packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
 *    - 检查消费 `useVenireExpressiveTheme()`、`colors().scrim`、`colors().surfaceContainerLow`、`colors().onSurface`。
 *    - 检查不含旧硬编码鼠尾草绿：#5D7A44, #47672E, #ACD28B, #314E19, #C9EEA7。
 *    - 检查已接线 Props：showTags/tagDisplayMode/showAiBadge/compactBookmarkCount/cornerRadius/infoStyle。
 *    - 已知缺口：cardShowTitle / cardShowPageBadge 等尚未接线（不含 showTitle）。
 *
 * 4. `packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
 *    - 检查消费 `useVenireExpressiveTheme()`、`showMultiImageBadge`、`showAiBadge`、
 *      `colors().scrim`、`colors().inverseOnSurface`。
 *    - 检查不含旧硬编码鼠尾草绿：#5D7A44, #47672E, #ACD28B, #314E19, #C9EEA7。
 *
 * 5. `packages/venire-ui/src/components/expressive/expressive_theme.tsx`
 *    - 检查 AMOLED 覆写：
 *      `mergeDark(colors.surface, "#000000")`
 *      `mergeDark(colors.surfaceContainerLowest, "#000000")`
 *      `mergeDark(colors.surfaceContainerLow, "#0A0C0E")`
 *      `VENIRE_ENERGY_SURFACES.dark.canvas` / `VENIRE_ENERGY_SURFACES.light.canvas`。
 */
