import { expect, test } from "bun:test";
import {
  VENIRE_PALETTE_PRESET_ORDER,
  VENIRE_PALETTE_PRESETS,
  applyAmoledOverrides,
  normalizeHex,
  resolveVenireThemeSeed,
} from "../packages/venire-ui/src/components/theme/theme_base";

test("theme_base presets match Rust core/venire_state_core/src/domain/theme_pack.rs", () => {
  expect(VENIRE_PALETTE_PRESET_ORDER).toEqual([
    "ptiloSage",
    "fuyunjian",
    "rossiCrimson",
    "emeraldMist",
    "sakuraClay",
    "indigoNight",
    "energy",
    "system",
  ]);
  expect(VENIRE_PALETTE_PRESETS.ptiloSage.seed).toBe("#5D7A44");
  expect(VENIRE_PALETTE_PRESETS.fuyunjian.seed).toBe("#4F6D7A");
  expect(VENIRE_PALETTE_PRESETS.rossiCrimson.seed).toBe("#B3261E");
  expect(VENIRE_PALETTE_PRESETS.emeraldMist.seed).toBe("#2E6F5E");
  expect(VENIRE_PALETTE_PRESETS.sakuraClay.seed).toBe("#9C4146");
  expect(VENIRE_PALETTE_PRESETS.indigoNight.seed).toBe("#3E5BA9");
  expect(VENIRE_PALETTE_PRESETS.energy.seed).toBe("#3186FF");
});

test("resolveVenireThemeSeed follows custom > preset > systemAccent > ptiloSage priority", () => {
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: " #7b5ea7 ",
      systemAccent: "#2288ff",
    }),
  ).toBe("#7B5EA7");
  expect(
    resolveVenireThemeSeed({
      preset: "rossiCrimson",
      customSeedColor: null,
      systemAccent: "#2288ff",
    }),
  ).toBe("#B3261E");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: "#123",
      systemAccent: "#2288ff",
    }),
  ).toBe("#2288FF");
  expect(
    resolveVenireThemeSeed({
      preset: "system",
      customSeedColor: null,
      systemAccent: "#ZZZZZZ",
    }),
  ).toBe("#5D7A44");
  expect(normalizeHex("#3186ff")).toBe("#3186FF");
  expect(normalizeHex("#12345678")).toBeNull();
});

test("applyAmoledOverrides forces pure black dark surfaces without mutating light mode", () => {
  const base = {
    surface: { light: "#FFFFFF", dark: "#151619" },
    background: { light: "#FFFFFF", dark: "#151619" },
    surfaceContainerLowest: { light: "#FFFFFF", dark: "#0D0E10" },
    surfaceContainerLow: { light: "#F7F8FA", dark: "#1A1C1F" },
  };
  const amoled = applyAmoledOverrides(base, true);
  expect(amoled.surface).toEqual({ light: "#FFFFFF", dark: "#000000" });
  expect(amoled.background).toEqual({ light: "#FFFFFF", dark: "#000000" });
  expect(amoled.surfaceContainerLowest).toEqual({ light: "#FFFFFF", dark: "#000000" });
  expect(amoled.surfaceContainerLow).toEqual({ light: "#F7F8FA", dark: "#0A0C0E" });
  expect(applyAmoledOverrides(base, false)).toBe(base);
});
