import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
} from "../expressive/expressive_theme";
import {
  applyDetailAmoledOverride,
  detailSchemeFromExpressiveColors,
  getDetailThumbnailFallbackTints,
} from "./detail_tokens";
import { VenireDetailIdentityActionCard } from "./VenireDetailIdentityActionCard";
import { PtiloDetailTagGroups } from "./PtiloDetailTagGroups";
import { PtiloDetailCommentsPane } from "./PtiloDetailCommentsAndSwipe";
import { VenireDetailThumbnailDockPill } from "./VenireDetailThumbnailDockPill";
import {
  Tree_PtiloDiscoverSegments_build,
  Tree_PtiloStandaloneActionPill_build,
} from "./ptilo_action_controls";
import {
  PtiloRealDetailArtistWorksCard,
  PtiloRealDetailHeroCarousel,
  PtiloRealDetailRelatedWorksCard,
} from "../detail_real/PtiloRealDetailPreviewCards";
import { PtiloRealDetailWorkspace } from "../detail_real/PtiloRealDetailWorkspace";
import { PtiloRealDetailTagsCard } from "../detail_real/PtiloRealDetailTagsCard";
import { PtiloRealDetailTopToolbar } from "../detail_real/PtiloRealDetailTopToolbar";
import { PtiloRealDetailIdentityCard } from "../detail_real/PtiloRealDetailIdentityCard";
import {
  PtiloRealDetailCommentsCard,
  PtiloRealDetailStatsCard,
} from "../detail_real/PtiloRealDetailCommentsAndStats";
import {
  VenireDetailBentoSectionHeader,
  VenireDetailBentoSurface,
  VenireDetailCollapsePill,
} from "./VenireDetailBentoSurface";
import { DanmakuOverlay } from "./bento_detail_media_parity";
import { PtiloImageDetailPage } from "./PtiloImageDetailPage";

function snapshotScheme(
  preset: "ptiloSage" | "energy" | "system",
  appearance: "light" | "dark",
  amoledBlack = false,
  customSeedColor: string | null = null,
) {
  const opts = buildVenireM3ThemeOptions({
    preset,
    amoledBlack,
    customSeedColor,
  });
  const theme = resolveVenireM3ThemeSafe(opts);
  const colors = resolveVenireThemeColors(theme, appearance);
  return detailSchemeFromExpressiveColors(colors, appearance === "dark", amoledBlack);
}

test("detail theme snapshot: ptiloSage dark vs light surfaces and primary roles differ cleanly", () => {
  const dark = snapshotScheme("ptiloSage", "dark", false);
  const light = snapshotScheme("ptiloSage", "light", false);

  expect(dark.isDark).toBe(true);
  expect(light.isDark).toBe(false);
  expect(dark.surface).not.toBe(light.surface);
  expect(dark.onSurface).not.toBe(light.onSurface);
  expect(dark.primary).toBeTruthy();
  expect(light.primary).toBeTruthy();
});

test("detail theme snapshot: energy dark vs light uses neutral grayscale surfaces", () => {
  const dark = snapshotScheme("energy", "dark", false);
  const light = snapshotScheme("energy", "light", false);

  expect(dark.surface).not.toBe(light.surface);
  expect(dark.surfaceContainerLow).not.toBe(light.surfaceContainerLow);
  expect(dark.outlineVariant).not.toBe(light.outlineVariant);
  expect(dark.primary).toBe(dark.onSurface);
});

test("detail theme snapshot: AMOLED pure black overrides dark surfaces to #000000 / #0A0C0E", () => {
  const sageAmoled = snapshotScheme("ptiloSage", "dark", true);
  const energyAmoled = snapshotScheme("energy", "dark", true);
  const lightAmoled = snapshotScheme("ptiloSage", "light", true);

  // Dark AMOLED guarantees pure black canvas & lowest surface
  expect(sageAmoled.surface).toBe("#000000");
  expect(sageAmoled.surfaceContainerLowest).toBe("#000000");
  expect(sageAmoled.surfaceContainerLow).toBe("#0A0C0E");

  expect(energyAmoled.surface).toBe("#000000");
  expect(energyAmoled.surfaceContainerLowest).toBe("#000000");
  expect(energyAmoled.surfaceContainerLow).toBe("#0A0C0E");

  // Light mode must NOT turn pure black even when amoledBlack=true
  expect(lightAmoled.surface).not.toBe("#000000");
  expect(lightAmoled.surfaceContainerLowest).not.toBe("#000000");
});

test("detail theme snapshot: custom dynamic seed propagates to detailSchemeFromExpressiveColors", () => {
  const base = snapshotScheme("ptiloSage", "dark", false);
  const custom = snapshotScheme("system", "dark", false, "#3E5BA9");

  expect(custom.primary).not.toBe(base.primary);
});

test("applyDetailAmoledOverride preserves non-surface semantic tokens", () => {
  const dark = snapshotScheme("ptiloSage", "dark", false);
  const amoled = applyDetailAmoledOverride(dark, true, true);

  expect(amoled.surface).toBe("#000000");
  expect(amoled.surfaceContainerLowest).toBe("#000000");
  expect(amoled.surfaceContainerLow).toBe("#0A0C0E");
  expect(amoled.primary).toBe(dark.primary);
  expect(amoled.onSurface).toBe(dark.onSurface);
  expect(amoled.outlineVariant).toBe(dark.outlineVariant);

  const unchanged = applyDetailAmoledOverride(dark, true, false);
  expect(unchanged).toEqual(dark);
});

test("getDetailThumbnailFallbackTints derives solely from live scheme tokens", () => {
  const dark = snapshotScheme("ptiloSage", "dark", false);
  const light = snapshotScheme("ptiloSage", "light", false);
  expect(getDetailThumbnailFallbackTints(dark)).toEqual([
    dark.surfaceContainerHigh,
    dark.primaryContainer,
    dark.secondaryContainer,
    dark.tertiaryContainer,
  ]);
  expect(getDetailThumbnailFallbackTints(dark)).not.toEqual(
    getDetailThumbnailFallbackTints(light),
  );
});

test("mediaScrim and onMediaScrim derive dynamically across themes and AMOLED", () => {
  const dark = snapshotScheme("ptiloSage", "dark", false);
  const light = snapshotScheme("ptiloSage", "light", false);
  const amoled = snapshotScheme("ptiloSage", "dark", true);

  expect(dark.mediaScrim).toMatch(/^rgba\(/);
  expect(light.mediaScrim).toMatch(/^rgba\(/);
  expect(dark.onMediaScrim).toBe(dark.onSurface);
  expect(light.onMediaScrim).toBe(light.surfaceContainerLowest);
  expect(amoled.mediaScrim).toBe("rgba(0, 0, 0, 0.7800)");
});

test("all core detail submodules and detail_real components are exported without hardcoded hex", () => {
  const fns = [
    VenireDetailIdentityActionCard,
    VenireDetailBentoSurface,
    VenireDetailBentoSectionHeader,
    VenireDetailCollapsePill,
    DanmakuOverlay,
    PtiloImageDetailPage,
    PtiloDetailTagGroups,
    PtiloDetailCommentsPane,
    VenireDetailThumbnailDockPill,
    Tree_PtiloStandaloneActionPill_build,
    Tree_PtiloDiscoverSegments_build,
    PtiloRealDetailWorkspace,
    PtiloRealDetailIdentityCard,
    PtiloRealDetailTagsCard,
    PtiloRealDetailTopToolbar,
    PtiloRealDetailCommentsCard,
    PtiloRealDetailStatsCard,
    PtiloRealDetailHeroCarousel,
    PtiloRealDetailArtistWorksCard,
    PtiloRealDetailRelatedWorksCard,
  ];
  for (const fn of fns) {
    expect(typeof fn).toBe("function");
    const src = fn.toString();
    expect(src).not.toMatch(/#[0-9a-fA-F]{6}/);
  }
});
