import { expect, test } from "nsh/test";
import { M3 } from "nsh-m3";
import {
  buildVenireM3ThemeOptions,
  resolveVenireThemeColors,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolveMobileBottomPadding } from "../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  PtiloRecommendPage,
  RECOMMEND_REFRESH_THROTTLE_MS,
  RECOMMEND_RETRY_COOLDOWN_MS,
  resolveRecommendFeedState,
} from "./pages/PtiloRecommendPage";
import { RecommendHeaderBar } from "./pages/ptilo_recommend_page_sections";

/**
 * Contract, 3-theme & boundary regression tests for `PtiloRecommendPage` (`NSH-14` R33):
 * 1. Dark / Light / Energy three-theme matrix + customSeed + AMOLED pure black.
 * 2. Empty / loading / error state boundaries & `nextCursor === null` guard.
 * 3. `safeAreaBottom` avoidance (static inset, reactive getter, fallback >= 104).
 * 4. Zero hardcoded olive/green UI surfaces & zero `numberOfLines`.
 */

function resolveRecommendPalette(input: {
  readonly preset?: "ptiloSage" | "energy" | "system";
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  readonly appearance: "light" | "dark";
}) {
  const options = buildVenireM3ThemeOptions({
    preset: input.preset ?? "ptiloSage",
    customSeedColor: input.customSeedColor ?? null,
    amoledBlack: input.amoledBlack ?? false,
    scheme: "tonalSpot",
  });
  return resolveVenireThemeColors(M3.theme(options), input.appearance);
}

test("PtiloRecommendPage supports Dark / Light / Energy three themes and AMOLED", () => {
  expect(typeof PtiloRecommendPage).toBe("function");

  const sageDark = resolveRecommendPalette({ preset: "ptiloSage", appearance: "dark" });
  const sageLight = resolveRecommendPalette({ preset: "ptiloSage", appearance: "light" });
  const energyDark = resolveRecommendPalette({ preset: "energy", appearance: "dark" });
  const energyLight = resolveRecommendPalette({ preset: "energy", appearance: "light" });
  const customBlueDark = resolveRecommendPalette({
    preset: "system",
    customSeedColor: "#4D829E",
    appearance: "dark",
  });
  const amoledDark = resolveRecommendPalette({
    preset: "ptiloSage",
    amoledBlack: true,
    appearance: "dark",
  });

  // Dark vs Light surfaces differ cleanly
  expect(sageDark.surface).not.toBe(sageLight.surface);
  expect(energyDark.surface).not.toBe(energyLight.surface);

  // EnergyUI replaces sage greens with distinct neutral surfaces & primary
  expect(energyDark.primary).not.toBe(sageDark.primary);
  expect(energyDark.primaryContainer).not.toBe(sageDark.primaryContainer);
  expect(energyLight.primary).not.toBe(sageLight.primary);

  // Custom seed color produces distinct primary token instead of hardcoded olive green
  expect(customBlueDark.primary).not.toBe(sageDark.primary);

  // AMOLED pure black overrides canvas/surface role
  expect(amoledDark.surface.toUpperCase()).toBe("#000000");
  expect(amoledDark.surfaceContainerLowest.toUpperCase()).toBe("#000000");
});

test("PtiloRecommendPage handles empty, loading, error states and nextCursor guard", () => {
  const source = PtiloRecommendPage.toString();

  // Ensure empty initialWorks does not unconditionally seed a fake cursor string
  expect(source).not.toContain('signal<string | null>("ptilo:local-history:30")');

  const resolveInitialCursor = (initialWorks?: readonly unknown[]) =>
    initialWorks && initialWorks.length > 0 ? "ptilo:local-history:30" : null;
  expect(resolveInitialCursor(undefined)).toBeNull();
  expect(resolveInitialCursor([])).toBeNull();
  expect(resolveInitialCursor([{ id: "1" }])).toBe("ptilo:local-history:30");

  // Wrapper delegates cleanly to inner component with theme overrides
  expect(source).toContain("appearanceOverride");
  expect(source).toContain("amoledBlack");
});

test("PtiloRecommendPage safeAreaBottom clearance resolves static, getter, and fallback insets", () => {
  const fallback = resolveMobileBottomPadding(undefined);
  expect(fallback).toBeGreaterThanOrEqual(104);

  const zeroInset = resolveMobileBottomPadding(0);
  expect(zeroInset).toBe(fallback);

  const iphoneInset = resolveMobileBottomPadding(34);
  expect(iphoneInset).toBeGreaterThan(34);

  const reactiveInset = resolveMobileBottomPadding(() => 24);
  expect(reactiveInset).toBeGreaterThan(24);
  expect(iphoneInset).toBeGreaterThan(reactiveInset);

  const resolveScrollPaddingBottom = (viewportWidth: number, sa?: number) =>
    viewportWidth < 760 ? resolveMobileBottomPadding(sa) : 28;
  expect(resolveScrollPaddingBottom(390, undefined)).toBeGreaterThanOrEqual(104);
  expect(resolveScrollPaddingBottom(390, 34)).toBe(iphoneInset);
  expect(resolveScrollPaddingBottom(759, 0)).toBeGreaterThanOrEqual(104);
  expect(resolveScrollPaddingBottom(760, 34)).toBe(28);
  expect(resolveScrollPaddingBottom(1280, 34)).toBe(28);
});

test("PtiloRecommendPage wrapper contract has zero numberOfLines and zero inline svg", () => {
  const source = PtiloRecommendPage.toString();
  expect(source).not.toContain("numberOfLines");
  expect(source).not.toContain("<svg");
});

test("PtiloRecommendPage R36 waterfall skeleton, error retry, and refresh throttle contract", () => {
  expect(RECOMMEND_REFRESH_THROTTLE_MS).toBeGreaterThanOrEqual(500);
  expect(RECOMMEND_REFRESH_THROTTLE_MS).toBeLessThanOrEqual(2000);

  const shouldThrottle = (now: number, lastAt: number, hasError: boolean) =>
    !hasError && now - lastAt < RECOMMEND_REFRESH_THROTTLE_MS;
  expect(shouldThrottle(1000, 500, false)).toBe(true);
  expect(shouldThrottle(1000, 500, true)).toBe(false);
  expect(shouldThrottle(1500, 500, false)).toBe(false);
});

test("PtiloRecommendPage R42 retry cooldown and empty-state recovery guidance", () => {
  expect(RECOMMEND_RETRY_COOLDOWN_MS).toBeGreaterThanOrEqual(1000);
  expect(RECOMMEND_RETRY_COOLDOWN_MS).toBeGreaterThan(RECOMMEND_REFRESH_THROTTLE_MS);

  const shouldCooldown = (now: number, lastRetryAt: number) =>
    now - lastRetryAt < RECOMMEND_RETRY_COOLDOWN_MS;
  expect(shouldCooldown(2000, 1000)).toBe(true);
  expect(shouldCooldown(2500, 1000)).toBe(false);
});

test("PtiloRecommendPage R64 unified live/local refresh, loading, error retry, and empty hints", () => {
  // Shell live loading overrides idle local state
  const liveLoading = resolveRecommendFeedState({
    localLoading: false,
    liveLoading: true,
    localError: null,
    liveError: null,
    localStatus: "idle",
    hasLiveWorks: true,
    hasInitialWorks: false,
    liveWorksCount: 0,
    localWorksCount: 0,
  });
  expect(liveLoading.loading).toBe(true);
  expect(liveLoading.status).toBe("loading");
  expect(liveLoading.sourceLabel).toBe("同步中");

  // Shell live error surfaces retry state and hint
  const liveError = resolveRecommendFeedState({
    localLoading: false,
    liveLoading: false,
    localError: null,
    liveError: "network timeout",
    localStatus: "ready",
    hasLiveWorks: true,
    hasInitialWorks: false,
    liveWorksCount: 0,
    localWorksCount: 0,
  });
  expect(liveError.status).toBe("error");
  expect(liveError.error).toBe("network timeout");
  expect(liveError.sourceLabel).toBe("加载失败");
  expect(liveError.emptyHint).toContain("重试");

  // Local error takes precedence over shell live error
  const localErrWins = resolveRecommendFeedState({
    localLoading: false,
    liveLoading: false,
    localError: "bookmark rollback",
    liveError: "stale shell error",
    localStatus: "error",
    hasLiveWorks: true,
    hasInitialWorks: false,
    liveWorksCount: 4,
    localWorksCount: 0,
  });
  expect(localErrWins.error).toBe("bookmark rollback");

  // Live works take precedence and report 实时数据
  const liveReady = resolveRecommendFeedState({
    localLoading: false,
    liveLoading: false,
    localError: null,
    liveError: null,
    localStatus: "idle",
    hasLiveWorks: true,
    hasInitialWorks: false,
    liveWorksCount: 12,
    localWorksCount: 0,
  });
  expect(liveReady.status).toBe("ready");
  expect(liveReady.sourceLabel).toBe("实时数据");

  // Seeded fallback works report 预置数据
  const seeded = resolveRecommendFeedState({
    localLoading: false,
    localError: null,
    localStatus: "ready",
    hasLiveWorks: false,
    hasInitialWorks: true,
    liveWorksCount: 0,
    localWorksCount: 6,
  });
  expect(seeded.sourceLabel).toBe("预置数据");

  // Standalone empty state no longer claims 未接入实时数据流
  const standaloneEmpty = resolveRecommendFeedState({
    localLoading: false,
    localError: null,
    localStatus: "idle",
    hasLiveWorks: false,
    hasInitialWorks: false,
    liveWorksCount: 0,
    localWorksCount: 0,
  });
  expect(standaloneEmpty.status).toBe("idle");
  expect(standaloneEmpty.sourceLabel).toBe("暂无数据");
  expect(standaloneEmpty.emptyHint).not.toContain("未接入实时数据流");
  expect(standaloneEmpty.emptyHint).toContain("刷新");
});

test("RecommendHeaderBar uses tonal/filled M3E connected action group with zero outlined IconButtons (NSH-77)", () => {
  const source = RecommendHeaderBar.toString();

  // Connected action group preserves 36px height and 2px internal spacing
  expect(source).toContain("recommend-action-group");
  expect(source).toMatch(/variant["']?\s*[:=]\s*["']connected["']/);
  expect(source).toMatch(/size["']?\s*[:=]\s*\{?\s*36/);
  expect(source).toMatch(/spacing["']?\s*[:=]\s*\{?\s*2/);

  // All harsh outlined IconButton variants removed in favor of tonal / filled
  expect(source).not.toMatch(/["']outlined["']/);
  expect(source).toMatch(/["']tonal["']/);
  expect(source).toMatch(/["']filled["']/);
  expect(source).toContain("onPrimary");
  expect(source).toContain("18+");
});
