import { tr } from "../packages/venire-ui/src/i18n/nsh_i18n";
import { expect, open, test } from "nsh/test";
import { M3 } from "nsh-m3";
import {
  buildVenireM3ThemeOptions,
  resolveVenireThemeColors,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  contrastRatio,
  deriveCoverTintedSurface,
  guardDarkCalmContainer,
  parseHexRgb,
  withHexAlpha,
} from "../packages/venire-ui/src/components/expressive";
import { resolveMobileBottomPadding } from "../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  FOLLOWING_RETRY_COOLDOWN_MS,
  K_FOLLOWING_QUICK_BAR_MODE_KEY,
  persistFollowingQuickBarMode,
} from "./pages/PtiloFollowingPage";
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
 * 4. Live loading, retry, channel menu, media lens and board integration.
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
  expect(/^#000000(FF)?$/i.test(amoledDark.surface)).toBe(true);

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

  // 8-digit CSS `#RRGGBBAA` colors returned by `M3.theme()` must parse RGB from prefix,
  // never shifting trailing `FF` alpha into the blue channel.
  expect(parseHexRgb("#231917FF")).toEqual({ r: 0x23, g: 0x19, b: 0x17 });
  expect(withHexAlpha("#231917FF", 0.84)).toBe("rgba(35,25,23,0.840)");
  const warmDark = resolveDiscoverPalette({ customSeedColor: "#9C4146", appearance: "dark" });
  const warmMonthly = parseHexRgb(guardDarkCalmContainer(warmDark.secondaryContainer, true))!;
  expect(warmMonthly.r).toBeGreaterThan(warmMonthly.b);
  const warmHero = deriveCoverTintedSurface({
    baseScheme: warmDark,
    coverSeed: warmDark.primary,
    isDark: true,
  });
  const warmHeroRgb = parseHexRgb(warmHero.surface)!;
  expect(warmHeroRgb.r).toBeGreaterThan(warmHeroRgb.b);
});

test("PtiloDiscoverPage channel, ranking period, and Shaft board contracts stay complete", async () => {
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

  const app = await open("./DiscoverShowcase.tsx", {width: 1100, height: 1260});
  await app.waitFor("id:discover-empty-state");
  await app.press("id:discover-empty-search");
  expect(app.texts("id:test-action")).toEqual(["search"]);
  await app.press("id:test-works");
  await app.waitFor("id:discover_slot_hottest");
  await app.press("id:discover-lens-chip-novel");
  await app.waitFor("id:discover-filtered-empty-state");
  await app.press("id:discover-lens-chip-all");
  await app.press("id:discover-channel-chip-ranking");
  await app.waitFor("id:discover-subchannel-back");
  await app.press("id:discover-subchannel-back");
  await app.waitFor("id:discover_slot_hottest");
});

test("PtiloDiscoverPage safeAreaBottom clearance handles static, getter, and fallback insets", () => {
  const fallback = resolveMobileBottomPadding(undefined);
  expect(fallback).toBeGreaterThanOrEqual(104);
  expect(resolveMobileBottomPadding(0)).toBe(fallback);
  expect(resolveMobileBottomPadding(34)).toBeGreaterThan(34);
  expect(resolveMobileBottomPadding(() => 24)).toBeGreaterThan(24);


});

test("Discover swaps skeleton and empty state and throttles refresh", async () => {
  expect(DISCOVER_REFRESH_THROTTLE_MS).toBeGreaterThanOrEqual(500);
  expect(DISCOVER_REFRESH_THROTTLE_MS).toBeLessThanOrEqual(2000);
  const app = await open("./DiscoverShowcase.tsx", {width: 1080, height: 900, clock: {time: 100000}});
  await app.press("id:test-loading");
  await app.waitFor("id:discover-bento-skeleton");
  expect(app.count("id:discover-empty-state")).toBe(0);
  await app.press("id:test-empty");
  await app.waitFor("id:discover-empty-refresh");
  await app.press("id:discover-empty-refresh");
  await app.press("id:discover-empty-refresh");
  expect(app.texts("id:test-refresh-count")).toEqual(["1"]);
  await app.clock!.runFor(DISCOVER_REFRESH_THROTTLE_MS + 1);
  await app.press("id:discover-empty-refresh");
  expect(app.texts("id:test-refresh-count")).toEqual(["2"]);
});

test("Discover retry observes cooldown independent of refresh", async () => {
  expect(DISCOVER_RETRY_COOLDOWN_MS).toBeGreaterThanOrEqual(1000);
  expect(DISCOVER_RETRY_COOLDOWN_MS).toBeGreaterThan(DISCOVER_REFRESH_THROTTLE_MS);
  expect(FOLLOWING_RETRY_COOLDOWN_MS).toBeGreaterThanOrEqual(1000);
  const app = await open("./DiscoverShowcase.tsx", {width: 1080, height: 900, clock: {time: 100000}});
  await app.press("id:discover-empty-refresh");
  await app.press("id:test-error");
  await app.waitFor("id:discover-error-banner");
  await app.press("id:discover-retry");
  await app.press("id:discover-retry");
  expect(app.texts("id:test-refresh-count")).toEqual(["2"]);
  await app.clock!.runFor(DISCOVER_RETRY_COOLDOWN_MS + 1);
  await app.press("id:discover-retry");
  expect(app.texts("id:test-refresh-count")).toEqual(["3"]);
});

test("Discover more menu opens the widget editor", async () => {
  const app = await open("./DiscoverShowcase.tsx", {width: 1080, height: 1100});
  await app.press("id:discover-more-btn");
  await app.waitFor("id:discover-menu-edit");
  expect(app.texts("id:test-action")).toEqual(["more"]);
  for (const action of ["ranking", "latest", "shaft"]) {
    expect(app.shows("id:discover-menu-" + action)).toBe(true);
  }
  await app.wait(400);
  await app.press("id:discover-menu-edit");
  await app.waitFor("id:widget-drag-hottest");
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
  expect(failErrors[1]).toBe(tr("following.quick_bar_save_failed", {detail: "disk full"}));
  expect(failErrors[1]).toContain("disk full");

  const noStore = await persistFollowingQuickBarMode(undefined, "none");
  expect(noStore).toBe(true);

});
