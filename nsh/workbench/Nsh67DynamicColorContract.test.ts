/**
 * V29-R84 -> R86 / NSH-67 Slice 1 — Standalone Pure `nsh/test` Contract Suite.
 *
 * Follows up on `nsh/migration/handoffs/20261229-r82_hel-nsh66-67-audit.md`:
 * - Removes all `node:*` imports (`node:assert/strict`, `node:fs`, `node:path`, `node:test`, `node:url`)
 *   and switches strictly to `nsh/test` (`expect`, `test`) so `nsh test` builds cleanly on host.
 * - Locks down `getDetailScheme` palette/mode/brightness matrix
 * - Locks down `applyDetailAmoledOverride` pure-black surface override & immutability
 * - Locks down `detailSchemeFromExpressiveColors` projection, errorContainer fallback, and 3rd-arg AMOLED default
 * - Locks down `detailParseHex`, `detailHexAlpha`, `detailAlphaBlend` color math helpers
 * - Locks down `resolveDetailBentoStyle` across all 7 Bento variants (including AMOLED surface propagation)
 * - Locks down `getDetailThumbnailFallbackTints` & `detailHeartBounceScale` pure contracts
 * - Locks down `expressive_theme` seed fallback priority, `buildVenireM3ThemeOptions` AMOLED dark overrides,
 *   and `resolveVenireM3ThemeSafe` / `resolveVenireThemeColors` fallback resolution
 *
 * Note: Former `node:fs` source-text audits (reading `expressive_theme.tsx` and scanning
 * `detail/` + `detail_real/` via `fs.readdirSync`) were replaced/removed because the `nsh test`
 * runtime has no `node:fs` / `node:path` / `node:url` modules. Zero source modifications,
 * zero `vendor/` edits, zero hotspot edits.
 *
 * Run with: `nsh test Nsh67DynamicColorContract.test.ts`
 */

import { expect, test } from "nsh/test";

import {
  VENIRE_DETAIL_SCHEME_CALM_DARK,
  VENIRE_DETAIL_SCHEME_CALM_LIGHT,
  VENIRE_DETAIL_SCHEME_DARK,
  VENIRE_DETAIL_SCHEME_LIGHT,
  VENIRE_DETAIL_SCHEME_SAGE_DARK,
  VENIRE_DETAIL_SCHEME_SAGE_LIGHT,
  applyDetailAmoledOverride,
  detailAlphaBlend,
  detailHeartBounceScale,
  detailHexAlpha,
  detailParseHex,
  detailSchemeFromExpressiveColors,
  getDetailScheme,
  getDetailThumbnailFallbackTints,
  resolveDetailBentoStyle,
  type DetailBentoVariant,
  type ExpressiveThemeColorSource,
  type VenireDetailScheme,
} from "../packages/venire-ui/src/components/detail/detail_tokens";
import {
  VENIRE_PALETTE_PRESETS,
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  resolveVenireThemeSeed,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";

function makeColorSource(
  overrides: Partial<ExpressiveThemeColorSource> = {},
): ExpressiveThemeColorSource {
  return {
    primary: "#3E5BA9",
    onPrimary: "#FFFFFF",
    primaryContainer: "#DCE1FF",
    onPrimaryContainer: "#00164E",
    secondary: "#595E72",
    onSecondary: "#FFFFFF",
    secondaryContainer: "#DEE1F9",
    onSecondaryContainer: "#161B2C",
    tertiary: "#75546F",
    onTertiary: "#FFFFFF",
    tertiaryContainer: "#FFD7F5",
    onTertiaryContainer: "#2C1229",
    surface: "#121318",
    surfaceContainerLowest: "#0D0E13",
    surfaceContainerLow: "#1A1B21",
    surfaceContainer: "#1E1F25",
    surfaceContainerHigh: "#292A2F",
    surfaceContainerHighest: "#34343A",
    onSurface: "#E3E1E9",
    onSurfaceVariant: "#C6C6D0",
    outline: "#8F909A",
    outlineVariant: "#45464F",
    error: "#FFB4AB",
    onError: "#690005",
    ...overrides,
  };
}

test("NSH-67 Slice1 #1: getDetailScheme matrix respects palette precedence and brightness", () => {
  expect(getDetailScheme(true)).toBe(VENIRE_DETAIL_SCHEME_DARK);
  expect(getDetailScheme(false)).toBe(VENIRE_DETAIL_SCHEME_LIGHT);
  expect(getDetailScheme(true, "energy", "default")).toBe(VENIRE_DETAIL_SCHEME_DARK);
  expect(getDetailScheme(false, "energy", "default")).toBe(VENIRE_DETAIL_SCHEME_LIGHT);
  expect(getDetailScheme(true, "calm_m3e", "default")).toBe(VENIRE_DETAIL_SCHEME_CALM_DARK);
  expect(getDetailScheme(false, "calm_m3e", "default")).toBe(VENIRE_DETAIL_SCHEME_CALM_LIGHT);

  // `palette: "ptilo_sage"` overrides `themeMode` ("energy" or "calm_m3e").
  expect(getDetailScheme(true, "energy", "ptilo_sage")).toBe(VENIRE_DETAIL_SCHEME_SAGE_DARK);
  expect(getDetailScheme(false, "energy", "ptilo_sage")).toBe(VENIRE_DETAIL_SCHEME_SAGE_LIGHT);
  expect(getDetailScheme(true, "calm_m3e", "ptilo_sage")).toBe(VENIRE_DETAIL_SCHEME_SAGE_DARK);
  expect(getDetailScheme(false, "calm_m3e", "ptilo_sage")).toBe(VENIRE_DETAIL_SCHEME_SAGE_LIGHT);

  expect(VENIRE_DETAIL_SCHEME_DARK.isDark).toBe(true);
  expect(VENIRE_DETAIL_SCHEME_LIGHT.isDark).toBe(false);
  expect(VENIRE_DETAIL_SCHEME_DARK.surface).not.toBe(VENIRE_DETAIL_SCHEME_LIGHT.surface);
  expect(VENIRE_DETAIL_SCHEME_DARK.onSurface).not.toBe(VENIRE_DETAIL_SCHEME_LIGHT.onSurface);
});

test("NSH-67 Slice1 #2: applyDetailAmoledOverride is pure, idempotent, and dark-only", () => {
  const dark = getDetailScheme(true, "calm_m3e", "default");
  const light = getDetailScheme(false, "calm_m3e", "default");
  const snapshotBefore = { ...dark };

  const amoled = applyDetailAmoledOverride(dark, true, true);
  expect(amoled.surface).toBe("#000000");
  expect(amoled.surfaceContainerLowest).toBe("#000000");
  expect(amoled.surfaceContainerLow).toBe("#0A0C0E");

  // Non-target surface tiers & semantic roles are preserved verbatim.
  expect(amoled.surfaceContainer).toBe(dark.surfaceContainer);
  expect(amoled.surfaceContainerHigh).toBe(dark.surfaceContainerHigh);
  expect(amoled.surfaceContainerHighest).toBe(dark.surfaceContainerHighest);
  expect(amoled.primary).toBe(dark.primary);
  expect(amoled.onPrimary).toBe(dark.onPrimary);
  expect(amoled.secondary).toBe(dark.secondary);
  expect(amoled.tertiary).toBe(dark.tertiary);
  expect(amoled.error).toBe(dark.error);
  expect(amoled.onSurface).toBe(dark.onSurface);
  expect(amoled.onSurfaceVariant).toBe(dark.onSurfaceVariant);
  expect(amoled.outline).toBe(dark.outline);
  expect(amoled.outlineVariant).toBe(dark.outlineVariant);

  // Immutability & idempotence.
  expect(dark).toEqual(snapshotBefore);
  expect(applyDetailAmoledOverride(amoled, true, true)).toEqual(amoled);

  // No-op branches return the exact same reference.
  expect(applyDetailAmoledOverride(dark, true, false)).toBe(dark);
  expect(applyDetailAmoledOverride(light, false, true)).toBe(light);
  expect(applyDetailAmoledOverride(light, false, false)).toBe(light);
});

test("NSH-67 Slice1 #3: detailSchemeFromExpressiveColors projection, fallbacks, and AMOLED override", () => {
  const srcWithoutErrorContainers = makeColorSource();
  const darkProjected = detailSchemeFromExpressiveColors(srcWithoutErrorContainers, true);
  const lightProjected = detailSchemeFromExpressiveColors(srcWithoutErrorContainers, false);

  expect(darkProjected.isDark).toBe(true);
  expect(darkProjected.primary).toBe("#3E5BA9");
  expect(darkProjected.surface).toBe("#121318");
  expect(darkProjected.surfaceContainerLowest).toBe("#0D0E13");
  expect(darkProjected.surfaceContainerLow).toBe("#1A1B21");
  // Default `amoledBlack = false` leaves dark surfaces untouched.
  expect(darkProjected.surface).not.toBe("#000000");

  // Missing errorContainer / onErrorContainer use deterministic fallbacks per brightness.
  expect(darkProjected.errorContainer).toBe(
    detailAlphaBlend(srcWithoutErrorContainers.error, 0.24, srcWithoutErrorContainers.surfaceContainerHigh),
  );
  expect(darkProjected.onErrorContainer).toBe(srcWithoutErrorContainers.error);
  expect(lightProjected.errorContainer).toBe(
    detailAlphaBlend(srcWithoutErrorContainers.error, 0.14, srcWithoutErrorContainers.surfaceContainerHigh),
  );
  expect(lightProjected.onErrorContainer).toBe(srcWithoutErrorContainers.onSurface);

  // Explicit errorContainer / onErrorContainer win over fallbacks.
  const srcExplicit = makeColorSource({
    errorContainer: "#93000A",
    onErrorContainer: "#FFDAD6",
  });
  const explicit = detailSchemeFromExpressiveColors(srcExplicit, true, true);
  expect(explicit.errorContainer).toBe("#93000A");
  expect(explicit.onErrorContainer).toBe("#FFDAD6");
  expect(explicit.surface).toBe("#000000");
  expect(explicit.surfaceContainerLowest).toBe("#000000");
  expect(explicit.surfaceContainerLow).toBe("#0A0C0E");

  // Light mode ignores `amoledBlack = true`.
  const lightAmoled = detailSchemeFromExpressiveColors(srcExplicit, false, true);
  expect(lightAmoled.surface).toBe(srcExplicit.surface);
  expect(lightAmoled.surfaceContainerLowest).toBe(srcExplicit.surfaceContainerLowest);
  expect(lightAmoled.surfaceContainerLow).toBe(srcExplicit.surfaceContainerLow);
});

test("NSH-67 Slice1 #4: color math helpers handle shorthand, invalid inputs, and clamping", () => {
  expect(detailParseHex("#3E5BA9")).toEqual([62, 91, 169]);
  expect(detailParseHex("  #0fa  ")).toEqual([0, 255, 170]);
  expect(detailParseHex("not-a-hex")).toEqual([0, 0, 0]);

  expect(detailHexAlpha("#FFFFFF", -1)).toBe("rgba(255, 255, 255, 0.0000)");
  expect(detailHexAlpha("#FFFFFF", 0.5)).toBe("rgba(255, 255, 255, 0.5000)");
  expect(detailHexAlpha("#000000", 2)).toBe("rgba(0, 0, 0, 1.0000)");

  expect(detailAlphaBlend("#FFFFFF", 0, "#000000")).toBe("#000000");
  expect(detailAlphaBlend("#FFFFFF", 1, "#000000")).toBe("#FFFFFF");
  expect(detailAlphaBlend("#FFFFFF", 0.5, "#000000")).toBe("#808080");
  expect(detailAlphaBlend("#112233", 5, "#AABBCC")).toBe("#112233");
  expect(detailAlphaBlend("#112233", -5, "#AABBCC")).toBe("#AABBCC");
});

test("NSH-67 Slice1 #5: resolveDetailBentoStyle covers all 7 variants and reacts to AMOLED scheme", () => {
  const scheme: VenireDetailScheme = detailSchemeFromExpressiveColors(makeColorSource(), true, true);
  const variants: DetailBentoVariant[] = [
    "standard",
    "hero",
    "tags",
    "stats",
    "comments",
    "gallery",
    "extension",
  ];
  for (const variant of variants) {
    const style = resolveDetailBentoStyle(variant, scheme, 18);
    expect(style.bg.length).toBeGreaterThan(0);
    expect(style.borderColor.startsWith("rgba(")).toBe(true);
    expect(style.radii.borderTopLeftRadius).toBeGreaterThan(0);
  }

  expect(resolveDetailBentoStyle("standard", scheme, 18).radii).toEqual({
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  });
  // `stats` and `comments` bind `bg` to `surfaceContainerLow` -> `#0A0C0E` under AMOLED.
  expect(resolveDetailBentoStyle("stats", scheme).bg).toBe("#0A0C0E");
  expect(resolveDetailBentoStyle("comments", scheme).bg).toBe("#0A0C0E");
  expect(resolveDetailBentoStyle("gallery", scheme).bg).toBe(
    detailHexAlpha(scheme.surfaceContainerHigh, 0.72),
  );
  expect(resolveDetailBentoStyle("extension", scheme).bg).toBe(
    detailAlphaBlend(scheme.secondaryContainer, 0.24, scheme.surfaceContainer),
  );
});

test("NSH-67 Slice1 #6: thumbnail fallback tints & heart bounce curve contracts", () => {
  const dark = getDetailScheme(true, "calm_m3e", "default");
  const light = getDetailScheme(false, "calm_m3e", "default");

  expect(getDetailThumbnailFallbackTints(dark)).toEqual([
    dark.surfaceContainerHigh,
    dark.primaryContainer,
    dark.secondaryContainer,
    dark.tertiaryContainer,
  ]);
  expect(getDetailThumbnailFallbackTints(dark)).not.toEqual(
    getDetailThumbnailFallbackTints(light),
  );

  expect(detailHeartBounceScale(-1)).toBe(1.0);
  expect(detailHeartBounceScale(0)).toBe(1.0);
  expect(Math.abs(detailHeartBounceScale(0.2) - 0.8)).toBeLessThan(1e-9);
  expect(Math.abs(detailHeartBounceScale(0.6) - 1.24)).toBeLessThan(1e-9);
  expect(detailHeartBounceScale(1)).toBe(1.0);
  expect(detailHeartBounceScale(2)).toBe(1.0);
});

test("NSH-67 Slice1 #7: expressive_theme seed fallback & AMOLED dark override runtime contract", () => {
  expect(VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase()).toBe("#5D7A44");
  expect(resolveVenireThemeSeed({ preset: "system", systemAccent: null })).toBe("#5D7A44");
  expect(resolveVenireThemeSeed({ preset: "system", systemAccent: "#4f6d7a" })).toBe("#4F6D7A");
  expect(resolveVenireThemeSeed({ preset: "energy", customSeedColor: "#3e5ba9" })).toBe("#3E5BA9");

  const amoledOpts = buildVenireM3ThemeOptions({ preset: "ptiloSage", amoledBlack: true });
  expect(amoledOpts.colors?.surface).toEqual({ dark: "#000000" });
  expect(amoledOpts.colors?.surfaceContainerLowest).toEqual({ dark: "#000000" });
  expect(amoledOpts.colors?.surfaceContainerLow).toEqual({ dark: "#0A0C0E" });

  const resolvedTheme = resolveVenireM3ThemeSafe(amoledOpts);
  const darkColors = resolveVenireThemeColors(resolvedTheme, "dark");
  expect(darkColors.surface).toBe("#000000");
  expect(darkColors.surfaceContainerLowest).toBe("#000000");
  expect(darkColors.surfaceContainerLow).toBe("#0A0C0E");
});
