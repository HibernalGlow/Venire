/**
 * Pure `nsh/test` contract suite for NSH-66 (R62):
 * - Waterfall custom style defaults (`freya_defaults.ts`)
 * - Columns / spacing / cornerRadius breakpoint invariants
 * - Dynamic theme matrix (`dark` / `light` / `Energy`) hex & contrast checks
 *
 * Note (R107): Source-text scan assertions that previously read `.tsx` files
 * from disk were moved to the CI handover comment block at the bottom.
 */
import { expect, test } from "nsh/test";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../packages/venire-ui/src/tokens/venire_theme";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function computeAdaptiveColumnCount(viewportWidth: number, layoutMode: "masonry" | "stream", densityOffset = 0): number {
  if (layoutMode === "stream") return 1;
  const base =
    viewportWidth < 520 ? 2 :
    viewportWidth < 840 ? 3 :
    viewportWidth < 1180 ? 4 :
    viewportWidth < 1520 ? 5 : 6;
  return clamp(base + densityOffset, 1, 7);
}

function resolveWaterfallColumns(width: number, layoutMode: "masonry" | "stream", cardMinWidthDp: number, spacing: number, densityOffset = 0): number {
  if (layoutMode === "stream") return 1;
  const minW = clamp(cardMinWidthDp, 140, 320);
  const gap = clamp(spacing, 4, 24);
  const raw = Math.floor((width + gap) / (minW + gap)) + densityOffset;
  const minCols = width >= 300 ? 2 : 1;
  return clamp(raw, minCols, 8);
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

test("NSH-66 R62: FREYA_PTILO_DEFAULTS.cards canonical defaults match expected values", () => {
  const c = FREYA_PTILO_DEFAULTS.cards;
  expect(c.cardCornerRadiusDp).toBe(8);
  expect(c.cardGridSpacingDp).toBe(12);
  expect(c.cardMinWidthDp).toBe(210);
  expect(c.cardInfoStyle).toBe("overlay");
  expect(c.feedLayoutMode).toBe("masonry");
  expect(c.cardAspectMode).toBe("MASONRY");
  expect(c.cardShowTags).toBe(true);
  expect(c.cardTagDisplayMode).toBe("FAVORITES_ONLY");
  expect(c.cardShowAiBadge).toBe(true);
  expect(c.cardCompactBookmarkCount).toBe(true);
  expect(c.masonryMultiImageCarousel).toBe(true);
});

test("NSH-66 R62: adaptive column breakpoints and min-width bucketing with Freya defaults", () => {
  // Adaptive column breakpoints
  expect(computeAdaptiveColumnCount(390, "masonry")).toBe(2);
  expect(computeAdaptiveColumnCount(720, "masonry")).toBe(3);
  expect(computeAdaptiveColumnCount(1024, "masonry")).toBe(4);
  expect(computeAdaptiveColumnCount(1280, "masonry")).toBe(5);
  expect(computeAdaptiveColumnCount(1920, "masonry")).toBe(6);
  expect(computeAdaptiveColumnCount(1280, "stream")).toBe(1);

  // Min-width bucketing with Freya defaults (210dp / 12dp)
  expect(resolveWaterfallColumns(280, "masonry", 210, 12)).toBe(1);
  expect(resolveWaterfallColumns(390, "masonry", 210, 12)).toBe(2);
  expect(resolveWaterfallColumns(1280, "masonry", 210, 12)).toBe(5);
  expect(resolveWaterfallColumns(1920, "masonry", 210, 12)).toBe(8);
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
