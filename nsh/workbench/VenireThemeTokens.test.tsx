/**
 * `[V28-BIG-NSH37-ENERGY-TOKENS-R38]`
 * Dedicated unit tests for `nsh/packages/venire-ui/src/tokens/venire_theme.ts`:
 *   - `VENIRE_DESKTOP_FEEL` contract invariants
 *   - `VENIRE_CALM_SEEDS` & `VENIRE_ENERGY_HUE_PAIRS` valid hex & distinctness
 *   - `VENIRE_ENERGY_SURFACES` (dark & light) WCAG 2.1 contrast & zero sage green leaks
 *   - `VENIRE_EXPRESSIVE_SURFACES` (dark & light) WCAG 2.1 contrast
 */

import { expect, test } from "nsh/test";
import {
  VENIRE_CALM_SEEDS,
  VENIRE_DESKTOP_FEEL,
  VENIRE_ENERGY_HUE_PAIRS,
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../packages/venire-ui/src/tokens/venire_theme";

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;
const SAGE_HEXES = new Set(["#5D7A44", "#47672E", "#ACD28B", "#314E19", "#C9EEA7"]);

function toLinear(byte: number): number {
  const s = byte / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const clean = hex.trim().slice(1);
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = luminance(fgHex);
  const l2 = luminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test("VENIRE_DESKTOP_FEEL preserves desktop interaction contract invariants", () => {
  expect(VENIRE_DESKTOP_FEEL.hoverAlpha).toBe(0.08);
  expect(VENIRE_DESKTOP_FEEL.pressAlpha).toBe(0.12);
  expect(VENIRE_DESKTOP_FEEL.rippleEnabled).toBe(false);
  expect(VENIRE_DESKTOP_FEEL.hoverBounceEnabled).toBe(false);
  expect(VENIRE_DESKTOP_FEEL.bottomSheetDisallowed).toBe(true);
  expect(VENIRE_DESKTOP_FEEL.springOvershoot).toBe(false);
});

test("VENIRE_CALM_SEEDS and VENIRE_ENERGY_HUE_PAIRS contain valid distinct #RRGGBB hex", () => {
  expect(HEX6_RE.test(VENIRE_CALM_SEEDS.fuyunjian)).toBe(true);
  expect(HEX6_RE.test(VENIRE_CALM_SEEDS.ptiloSage)).toBe(true);
  expect(HEX6_RE.test(VENIRE_CALM_SEEDS.energyBlue)).toBe(true);
  expect(VENIRE_CALM_SEEDS.fuyunjian).not.toBe(VENIRE_CALM_SEEDS.ptiloSage);
  expect(VENIRE_CALM_SEEDS.energyBlue).not.toBe(VENIRE_CALM_SEEDS.ptiloSage);

  for (const pair of Object.values(VENIRE_ENERGY_HUE_PAIRS)) {
    for (const value of Object.values(pair)) {
      expect(HEX6_RE.test(value)).toBe(true);
    }
  }
  expect(VENIRE_ENERGY_HUE_PAIRS.red.core).toBe("#FF443B");
});

test("VENIRE_ENERGY_SURFACES pass WCAG AA contrast in dark/light with zero sage green leaks", () => {
  for (const mode of ["dark", "light"] as const) {
    const s = VENIRE_ENERGY_SURFACES[mode];
    for (const value of Object.values(s)) {
      expect(HEX6_RE.test(value)).toBe(true);
      expect(SAGE_HEXES.has(value.toUpperCase())).toBe(false);
    }

    expect(contrastRatio(s.neutralInk, s.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.neutralInk, s.surfaceLow)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.neutralInk, s.surfaceContainer)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.neutralInk, s.surfaceHigh)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.neutralInk, s.neutralTonal)).toBeGreaterThanOrEqual(4.5);
  }

  expect(VENIRE_ENERGY_SURFACES.dark.canvas).toBe("#000000");
  expect(VENIRE_ENERGY_SURFACES.light.canvas).toBe("#FFFFFF");
});

test("VENIRE_EXPRESSIVE_SURFACES pass WCAG AA contrast in dark/light", () => {
  for (const mode of ["dark", "light"] as const) {
    const s = VENIRE_EXPRESSIVE_SURFACES[mode];
    expect(contrastRatio(s.onSurface, s.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.onSurfaceVariant, s.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.onPrimary, s.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.onPrimaryContainer, s.primaryContainer)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.onSecondaryContainer, s.secondaryContainer)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(s.error, s.canvas)).toBeGreaterThanOrEqual(3.0);
  }
});
