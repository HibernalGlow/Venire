import { expect, test } from "nsh/test";
import { M3 } from "nsh-m3";
import {
  buildVenireM3ThemeOptions,
  resolveVenireThemeColors,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  contrastRatio,
  deriveCoverTintedSurface,
  guardDarkCalmContainer,
} from "../packages/venire-ui/src/components/expressive";
import { resolveMobileBottomPadding } from "../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  FOLLOWING_RETRY_COOLDOWN_MS,
  K_FOLLOWING_QUICK_BAR_MODE_KEY,
  persistFollowingQuickBarMode,
  PtiloFollowingPage,
} from "./pages/PtiloFollowingPage";
import { DiscoverActionCluster } from "./pages/ptilo_discover_page_shared";
import {
  PTILO_DISCOVER_CHANNELS,
  PTILO_DISCOVER_RANKING_PERIODS,
  PTILO_SHAFT_RANK_CHANNELS,
  DISCOVER_REFRESH_THROTTLE_MS,
  DISCOVER_RETRY_COOLDOWN_MS,
  PtiloDiscoverPage,
} from "./pages/PtiloDiscoverPage";

/**
 * Contract, 3-theme & boundary regression tests for `PtiloDiscoverPage` (`NSH-13` R33):
 * 1. Dark / Light / Energy three-theme matrix + AMOLED + cover-tint calm/WCAG guardrails.
 * 2. Channel / ranking period / Shaft rank board metadata contracts & empty-state props.
 * 3. `safeAreaBottom` avoidance (static inset, reactive getter, fallback >= 104).
 * 4. Zero `numberOfLines` and zero inline `<svg>`.
 */

function resolveDiscoverPalette(input: {
  readonly preset?: "ptiloSage" | "energy" | "system";
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  readonly appearance: "light" | "dark";
}) {
  const options = buildVenireM3ThemeOptions({
    preset: input.preset ?? "ptiloSage",
    customSeedColor: input.customSeedColor ?? null,
    amoledBlack: input.amoledBlack ?? false,
    scheme: "expressive",
  });
  return resolveVenireThemeColors(M3.theme(options), input.appearance);
}

test("PtiloDiscoverPage supports Dark / Light / Energy three themes and calm contrast guards", () => {
  expect(typeof PtiloDiscoverPage).toBe("function");

  const sageDark = resolveDiscoverPalette({ preset: "ptiloSage", appearance: "dark" });
  const sageLight = resolveDiscoverPalette({ preset: "ptiloSage", appearance: "light" });
  const energyDark = resolveDiscoverPalette({ preset: "energy", appearance: "dark" });
  const energyLight = resolveDiscoverPalette({ preset: "energy", appearance: "light" });
  const amoledDark = resolveDiscoverPalette({
    preset: "ptiloSage",
    amoledBlack: true,
    appearance: "dark",
  });

  // Dark vs Light separation
  expect(sageDark.surface).not.toBe(sageLight.surface);
  expect(energyDark.surface).not.toBe(energyLight.surface);

  // EnergyUI differs from sage preset in both appearances
  expect(energyDark.primary).not.toBe(sageDark.primary);
  expect(energyLight.primary).not.toBe(sageLight.primary);

  // AMOLED pure black surface invariant
  expect(amoledDark.surface.toUpperCase()).toBe("#000000");

  // Batch 2 cover tint & calm dark container maintain WCAG readability (>= 4.5)
  const darkCalm = guardDarkCalmContainer("#1C4748", true);
  expect(typeof darkCalm).toBe("string");
  expect(contrastRatio("#F6F8FA", darkCalm)).toBeGreaterThanOrEqual(4.5);

  const darkTint = deriveCoverTintedSurface({
    baseScheme: sageDark,
    coverSeed: "#4F6D7A",
    isDark: true,
  });
  const lightTint = deriveCoverTintedSurface({
    baseScheme: sageLight,
    coverSeed: "#4F6D7A",
    isDark: false,
  });
  expect(darkTint.surface).not.toBe(lightTint.surface);
  expect(contrastRatio(darkTint.onSurface, darkTint.surface)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(lightTint.onSurface, lightTint.surface)).toBeGreaterThanOrEqual(4.5);
});

test("PtiloDiscoverPage channel, ranking period, and Shaft board contracts stay complete", () => {
  expect(PTILO_DISCOVER_CHANNELS.length).toBe(4);
  expect(PTILO_DISCOVER_CHANNELS.map((c) => c.id)).toEqual([
    "recommend",
    "ranking",
    "following",
    "latest",
  ]);

  expect(PTILO_DISCOVER_RANKING_PERIODS.length).toBe(5);
  expect(PTILO_DISCOVER_RANKING_PERIODS.map((p) => p.id)).toEqual([
    "day",
    "week",
    "month",
    "original",
    "rookie",
  ]);

  expect(PTILO_SHAFT_RANK_CHANNELS.length).toBe(10);
  const artistChannels = PTILO_SHAFT_RANK_CHANNELS.filter((ch) => ch.isArtistRank);
  expect(artistChannels.length).toBe(3);

  const source = PtiloDiscoverPage.toString();
  expect(source).toContain("discover-empty-state");
  expect(source).toContain("resolveMobileBottomPadding");
  expect(source).toContain("appearanceOverride");
});

test("PtiloDiscoverPage safeAreaBottom clearance handles static, getter, and fallback insets", () => {
  const fallback = resolveMobileBottomPadding(undefined);
  expect(fallback).toBeGreaterThanOrEqual(104);
  expect(resolveMobileBottomPadding(0)).toBe(fallback);
  expect(resolveMobileBottomPadding(34)).toBeGreaterThan(34);
  expect(resolveMobileBottomPadding(() => 24)).toBeGreaterThan(24);

  const source = PtiloDiscoverPage.toString();
  expect(source).not.toContain("numberOfLines");
  expect(source).not.toContain("<svg");
});

test("PtiloDiscoverPage R36 skeleton, error retry, and refresh throttle contract", () => {
  expect(DISCOVER_REFRESH_THROTTLE_MS).toBeGreaterThanOrEqual(500);
  expect(DISCOVER_REFRESH_THROTTLE_MS).toBeLessThanOrEqual(2000);

  const shouldThrottle = (now: number, lastAt: number, hasError: boolean) =>
    !hasError && now - lastAt < DISCOVER_REFRESH_THROTTLE_MS;
  expect(shouldThrottle(1000, 500, false)).toBe(true);
  expect(shouldThrottle(1000, 500, true)).toBe(false);
  expect(shouldThrottle(1500, 500, false)).toBe(false);

  const src = PtiloDiscoverPage.toString();
  expect(src).toContain("discover-bento-skeleton");
  expect(src).toContain("discover-error-banner");
  expect(src).toContain("handleRefresh");
});

test("PtiloDiscoverPage and PtiloFollowingPage R42 retry cooldown contract", () => {
  expect(DISCOVER_RETRY_COOLDOWN_MS).toBeGreaterThanOrEqual(1000);
  expect(DISCOVER_RETRY_COOLDOWN_MS).toBeGreaterThan(DISCOVER_REFRESH_THROTTLE_MS);
  expect(FOLLOWING_RETRY_COOLDOWN_MS).toBeGreaterThanOrEqual(1000);

  const src = PtiloDiscoverPage.toString();
  expect(src).toContain("discover-error-banner");
  expect(src).toContain("discover-empty-state");
  expect(src).toContain("前往搜索");
});
test("DiscoverActionCluster wires 更多 IconButton to nsh-m3 Menu and callbacks (R62)", () => {
  const clusterSrc = DiscoverActionCluster.toString();
  expect(clusterSrc).toContain("discover-more-btn");
  expect(clusterSrc).toContain("accessibilityLabel");
  expect(clusterSrc).toContain("onOpenChange");
  expect(clusterSrc).toContain("onPress");
  expect(clusterSrc).toContain("onOpenRanking");
  expect(clusterSrc).toContain("onOpenLatest");
  expect(clusterSrc).toContain("onOpenShaft");
  expect(clusterSrc).toContain("onMoreOpenChange");

  const pageSrc = PtiloDiscoverPage.toString();
  expect(pageSrc).toContain("moreMenuOpen");
  expect(pageSrc).toContain("onOpenMore");
  expect(pageSrc).toContain("onOpenRanking");
  expect(pageSrc).toContain("onOpenLatest");
  expect(pageSrc).toContain("onOpenShaft");
});

test("persistFollowingQuickBarMode surfaces errors instead of silent catch (R62)", async () => {
  const calls: Array<[string, unknown]> = [];
  const errors: Array<string | null> = [];

  const ok = await persistFollowingQuickBarMode(
    {
      setSettingValue: async (k, v) => {
        calls.push([k, v]);
      },
    },
    "artistsOnly",
    (msg) => errors.push(msg),
  );
  expect(ok).toBe(true);
  expect(calls).toEqual([[K_FOLLOWING_QUICK_BAR_MODE_KEY, "artistsOnly"]]);
  expect(errors).toEqual([null]);

  const failErrors: Array<string | null> = [];
  const failed = await persistFollowingQuickBarMode(
    {
      setSettingValue: async () => {
        throw new Error("disk full");
      },
    },
    "quickToggles",
    (msg) => failErrors.push(msg),
  );
  expect(failed).toBe(false);
  expect(failErrors[0]).toBe(null);
  expect(failErrors[1]).toContain("保存快捷栏偏好失败");
  expect(failErrors[1]).toContain("disk full");

  const noStore = await persistFollowingQuickBarMode(undefined, "none");
  expect(noStore).toBe(true);

  const followingSrc = PtiloFollowingPage.toString();
  expect(followingSrc).toContain("persistFollowingQuickBarMode");
  expect(followingSrc).toContain("following-quickbar-save-error");
  expect(followingSrc).not.toContain(".catch(() => {})");
});
