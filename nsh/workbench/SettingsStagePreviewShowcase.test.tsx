import { expect, open, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  resolveVenireThemeSeed,
  VENIRE_PALETTE_PRESETS,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { VENIRE_ENERGY_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import {
  resolveSegmentedListCorners,
  resolveSegmentedListPosition,
} from "../packages/venire-ui/src/components/expressive/VenireSettingsToggleList";
import {
  PTILO_DYNAMIC_STAGE_SECTION_IDS,
  SETTINGS_DYNAMIC_STAGE_REGISTRY,
  SETTINGS_STAGE_VIEW_MODE_ORDER,
  SETTINGS_STAGE_VIEW_MODES,
} from "../packages/venire-ui/src/components/settings/settings_dynamic_stage_contract";
import { resolveSettingsMobileAuthMeta } from "../packages/venire-ui/src/components/settings/PtiloSettingsMobileAuthCard";
import { getSettingsScheme } from "../packages/venire-ui/src/components/settings/settings_tokens";

test("segmented toggle list corner morphing coordinates pressed row and immediate neighbors", () => {
  // Position classification
  expect(resolveSegmentedListPosition(0, 1)).toBe("single");
  expect(resolveSegmentedListPosition(0, 4)).toBe("first");
  expect(resolveSegmentedListPosition(1, 4)).toBe("middle");
  expect(resolveSegmentedListPosition(2, 4)).toBe("middle");
  expect(resolveSegmentedListPosition(3, 4)).toBe("last");

  // Resting corners (outer=16, inner=4)
  expect(resolveSegmentedListCorners({ index: 0, count: 1 })).toEqual({
    topLeft: 16,
    topRight: 16,
    bottomLeft: 16,
    bottomRight: 16,
  });
  expect(resolveSegmentedListCorners({ index: 0, count: 4 })).toEqual({
    topLeft: 16,
    topRight: 16,
    bottomLeft: 4,
    bottomRight: 4,
  });
  expect(resolveSegmentedListCorners({ index: 1, count: 4 })).toEqual({
    topLeft: 4,
    topRight: 4,
    bottomLeft: 4,
    bottomRight: 4,
  });
  expect(resolveSegmentedListCorners({ index: 3, count: 4 })).toEqual({
    topLeft: 4,
    topRight: 4,
    bottomLeft: 16,
    bottomRight: 16,
  });

  // Pressing row index=1: row 1 expands to 16, row 0 bottom morphs to 12, row 2 top morphs to 12, row 3 stays resting
  expect(resolveSegmentedListCorners({ index: 0, count: 4, pressedIndex: 1 })).toEqual({
    topLeft: 16,
    topRight: 16,
    bottomLeft: 12,
    bottomRight: 12,
  });
  expect(resolveSegmentedListCorners({ index: 1, count: 4, pressedIndex: 1 })).toEqual({
    topLeft: 16,
    topRight: 16,
    bottomLeft: 16,
    bottomRight: 16,
  });
  expect(resolveSegmentedListCorners({ index: 2, count: 4, pressedIndex: 1 })).toEqual({
    topLeft: 12,
    topRight: 12,
    bottomLeft: 4,
    bottomRight: 4,
  });
  expect(resolveSegmentedListCorners({ index: 3, count: 4, pressedIndex: 1 })).toEqual({
    topLeft: 4,
    topRight: 4,
    bottomLeft: 16,
    bottomRight: 16,
  });
});

test("dynamic theme seed priority and AMOLED/EnergyUI overrides resolve cleanly", () => {
  expect(
    resolveVenireThemeSeed({
      customSeedColor: "#ff6600",
      preset: "rossiCrimson",
      systemAccent: "#1A73E8",
    }),
  ).toBe("#FF6600");

  expect(
    resolveVenireThemeSeed({
      preset: "fuyunjian",
      systemAccent: "#1A73E8",
    }),
  ).toBe(VENIRE_PALETTE_PRESETS.fuyunjian.seed.toUpperCase());

  expect(
    resolveVenireThemeSeed({
      preset: "system",
      systemAccent: "#1a73e8",
    }),
  ).toBe("#1A73E8");

  expect(
    resolveVenireThemeSeed({
      preset: "system",
      systemAccent: null,
    }),
  ).toBe(VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase());

  const amoledOpts = buildVenireM3ThemeOptions({
    preset: "energy",
    amoledBlack: true,
  });
  expect(amoledOpts.seed).toBe(VENIRE_PALETTE_PRESETS.energy.seed.toUpperCase());
  expect(amoledOpts.colors?.surface).toEqual({
    light: "#FFFFFF",
    dark: "#000000",
  });

  // EnergyUI neutral ink & surfaceContainer overrides stay decoupled from green seed
  const energyOnlyOpts = buildVenireM3ThemeOptions({
    preset: "energy",
    amoledBlack: false,
  });
  expect(energyOnlyOpts.colors?.primary).toBeTruthy();
  expect(energyOnlyOpts.colors?.surfaceContainer).toBeTruthy();
});

test("SettingsStagePreviewShowcase switches 3 stage modes, toggles, and live theme presets", async () => {
  const app = await open("./SettingsStagePreviewShowcase.tsx", {
    platform: "macos",
    width: 1080,
    height: 760,
  });

  // Initial state: callout mode, 4/4 toggles enabled, ptiloSage seed
  await app.waitUntil(() => app.texts().some((t) => t.includes("引线模式")));
  expect(app.texts().some((t) => t.includes("4/4 开启"))).toBe(true);
  expect(app.texts().some((t) => t.includes("苔青绿 · #5D7A44"))).toBe(true);

  // Switch 3 stage modes: callout -> canvas -> list -> callout
  await app.press("id:stage-mode-canvas");
  await app.waitUntil(() => app.texts().some((t) => t.includes("画布模式")));

  await app.press("id:stage-mode-list");
  await app.waitUntil(() => app.texts().some((t) => t.includes("列表模式")));

  await app.press("id:stage-mode-callout");
  await app.waitUntil(() => app.texts().some((t) => t.includes("引线模式")));

  // Toggle rows update live preview badges/copy and count
  await app.press("id:toggle-row-overlay-badge");
  await app.waitUntil(() => app.texts().some((t) => t.includes("3/4 开启")));
  expect(app.texts().includes("3P")).toBe(false);

  await app.press("id:toggle-row-danmaku-filter");
  await app.waitUntil(() => app.texts().some((t) => t.includes("2/4 开启")));
  expect(app.texts().some((t) => t.includes("显示全部弹幕"))).toBe(true);

  await app.press("id:toggle-row-high-refresh");
  await app.waitUntil(() => app.texts().some((t) => t.includes("1/4 开启")));
  expect(app.texts().some((t) => t.includes("60 Hz"))).toBe(true);

  // Dynamic theme palette, brightness, and AMOLED switches
  await app.press("id:stage-preset-fuyunjian");
  await app.waitUntil(() => app.texts().some((t) => t.includes("抚云间 · #4F6D7A")));

  await app.press("id:stage-preset-rossiCrimson");
  await app.waitUntil(() => app.texts().some((t) => t.includes("面具红 · #B3261E")));

  await app.press("id:stage-preset-energy");
  await app.waitUntil(() => app.texts().some((t) => t.includes("EnergyUI · #3186FF")));

  await app.press("id:stage-brightness-toggle");
  await app.waitUntil(() => app.texts().some((t) => t.includes("浅色")));

  await app.press("id:stage-brightness-toggle");
  await app.press("id:stage-amoled-toggle");
  await app.waitUntil(() => app.texts().some((t) => t.includes("深色")));
});

test("settings dynamic stage registry covers 20/20 sections across 3 stage view modes", () => {
  expect(PTILO_DYNAMIC_STAGE_SECTION_IDS.length).toBe(20);
  expect(Object.keys(SETTINGS_DYNAMIC_STAGE_REGISTRY).length).toBe(20);
  expect(SETTINGS_STAGE_VIEW_MODE_ORDER).toEqual(["callout", "canvas", "list"]);

  for (const mode of SETTINGS_STAGE_VIEW_MODE_ORDER) {
    const meta = SETTINGS_STAGE_VIEW_MODES[mode];
    expect(meta.label.length).toBeGreaterThan(0);
    expect(typeof meta.twoColumn).toBe("boolean");
    expect(typeof meta.showsLeaderLines).toBe("boolean");
  }

  for (const id of PTILO_DYNAMIC_STAGE_SECTION_IDS) {
    const spec = SETTINGS_DYNAMIC_STAGE_REGISTRY[id];
    expect(spec.title.length).toBeGreaterThan(0);
    expect(spec.subtitle.length).toBeGreaterThan(0);
  }
});

test("energy dark/light schemes stay decoupled from calm_m3e and dynamic palettes sweep cleanly", () => {
  const energyDark = getSettingsScheme(true, "energy");
  const energyLight = getSettingsScheme(false, "energy");
  const calmDark = getSettingsScheme(true, "calm_m3e");
  const calmLight = getSettingsScheme(false, "calm_m3e");

  expect(energyDark.isEnergy).toBe(true);
  expect(energyDark.isDark).toBe(true);
  expect(energyDark.surface).toBe("#000000");
  expect(energyDark.surface).not.toBe(calmDark.surface);

  expect(energyLight.isEnergy).toBe(true);
  expect(energyLight.isDark).toBe(false);
  expect(energyLight.surface).toBe("#FFFFFF");
  expect(energyLight.surface).not.toBe(calmLight.surface);

  expect(energyDark.onSurface).not.toBe(energyLight.onSurface);
  expect(energyDark.primary).not.toBe(calmDark.primary);
  expect(energyLight.primary).not.toBe(calmLight.primary);

  // Sweep dynamic presets & system accent override
  const presets = ["ptiloSage", "fuyunjian", "rossiCrimson", "energy"] as const;
  for (const preset of presets) {
    const seed = resolveVenireThemeSeed({ preset, systemAccent: "#1A73E8" });
    expect(seed).toBe(VENIRE_PALETTE_PRESETS[preset].seed.toUpperCase());
  }
  expect(resolveVenireThemeSeed({ preset: "system", systemAccent: "#D93025" })).toBe("#D93025");
  expect(
    resolveVenireThemeSeed({
      customSeedColor: "#0066FF",
      preset: "ptiloSage",
      systemAccent: "#D93025",
    }),
  ).toBe("#0066FF");
});

test("mobile Freya auth card metadata distinguishes all 4 states without fake data", () => {
  const uninit = resolveSettingsMobileAuthMeta("backendUninitialized", { isAndroid: true });
  expect(uninit.chipLabel).toBe("未初始化后端");
  expect(uninit.primaryActionLabel).toBe("重试初始化");
  expect(uninit.showsAccountIdentity).toBe(false);
  expect(uninit.showsImportAction).toBe(false);
  expect(uninit.description).toContain("filesDir");

  const unauthedAndroid = resolveSettingsMobileAuthMeta("unauthenticated", { isAndroid: true });
  expect(unauthedAndroid.chipLabel).toBe("未登录");
  expect(unauthedAndroid.primaryActionLabel).toBe("立即登录");
  expect(unauthedAndroid.showsAccountIdentity).toBe(false);
  expect(unauthedAndroid.showsImportAction).toBe(true);
  expect(unauthedAndroid.description).toContain("SAF");

  const expired = resolveSettingsMobileAuthMeta("expired", { isAndroid: true });
  expect(expired.chipLabel).toBe("登录态已失效");
  expect(expired.primaryActionLabel).toBe("重新登录");
  expect(expired.showsAccountIdentity).toBe(false);
  expect(expired.showsImportAction).toBe(true);

  const authed = resolveSettingsMobileAuthMeta("authenticated", {
    isAndroid: true,
    accountLabel: "TestUser",
    accountSubLabel: "UID 12345",
  });
  expect(authed.chipLabel).toBe("已登录");
  expect(authed.title).toBe("TestUser");
  expect(authed.description).toBe("UID 12345");
  expect(authed.showsAccountIdentity).toBe(true);
  expect(authed.showsImportAction).toBe(false);

  // Desktop copy does not claim Android sandbox isolation
  const unauthedDesktop = resolveSettingsMobileAuthMeta("unauthenticated", { isAndroid: false });
  expect(unauthedDesktop.description).not.toContain("Android 沙盒");
});

function settingsChannelToLinear(byte: number): number {
  const s = byte / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function settingsContrastRatio(fgHex: string, bgHex: string): number {
  const lum = (hex: string) => {
    const clean = hex.trim().slice(1);
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return (
      0.2126 * settingsChannelToLinear(r) +
      0.7152 * settingsChannelToLinear(g) +
      0.0722 * settingsChannelToLinear(b)
    );
  };
  const l1 = lum(fgHex);
  const l2 = lum(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test("settings schemes pass WCAG contrast floors and invalid seeds fall back deterministically", () => {
  for (const isDark of [true, false]) {
    for (const mode of ["calm_m3e", "energy"] as const) {
      const scheme = getSettingsScheme(isDark, mode);
      expect(settingsContrastRatio(scheme.onSurface, scheme.surface)).toBeGreaterThanOrEqual(4.5);
      expect(settingsContrastRatio(scheme.onSurfaceVariant, scheme.surface)).toBeGreaterThanOrEqual(4.5);
      expect(settingsContrastRatio(scheme.onPrimary, scheme.primary)).toBeGreaterThanOrEqual(4.5);
      expect(
        settingsContrastRatio(scheme.onPrimaryContainer, scheme.primaryContainer),
      ).toBeGreaterThanOrEqual(4.5);
      expect(settingsContrastRatio(scheme.error, scheme.surface)).toBeGreaterThanOrEqual(3.0);
      expect(
        settingsContrastRatio(scheme.onErrorContainer, scheme.errorContainer),
      ).toBeGreaterThanOrEqual(4.5);
    }
  }

  // R30 unified energy error tokens
  expect(getSettingsScheme(true, "energy").error).toBe("#FF5A52");
  expect(getSettingsScheme(false, "energy").error).toBe("#BA1A1A");

  // Full invalid seed fallback coverage across explicit preset & system dynamic color
  const invalidSeeds = ["", "   ", "not-a-hex", "#12345", "#GGGGGG", "336699"] as const;
  for (const bad of invalidSeeds) {
    expect(
      resolveVenireThemeSeed({
        preset: "rossiCrimson",
        customSeedColor: bad,
        systemAccent: "#1A73E8",
      }),
    ).toBe(VENIRE_PALETTE_PRESETS.rossiCrimson.seed.toUpperCase());
    expect(
      resolveVenireThemeSeed({
        preset: "system",
        customSeedColor: bad,
        systemAccent: "#1a73e8",
      }),
    ).toBe("#1A73E8");
    expect(
      resolveVenireThemeSeed({
        preset: "system",
        customSeedColor: bad,
        systemAccent: bad,
      }),
    ).toBe(VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase());
  }

  // AMOLED dark override stays #000000 for both energy and calm presets
  for (const preset of ["ptiloSage", "fuyunjian", "rossiCrimson", "energy"] as const) {
    const opts = buildVenireM3ThemeOptions({ preset, amoledBlack: true });
    expect(opts.colors?.surface).toBeDefined();
    expect(opts.colors?.surfaceContainerLowest).toBeDefined();
    const surfaceOverride = opts.colors?.surface;
    if (surfaceOverride && typeof surfaceOverride === "object") {
      expect(surfaceOverride.dark).toBe("#000000");
    }
  }
});

test("R42: ThemeProvider fallback guard, invalid custom seeds, and Energy dual-mode parity", () => {
  // 1. Exported provider exists and safe resolver backed by R41 tryResolveM3Theme never throws
  expect(typeof VenireExpressiveThemeProvider).toBe("function");
  for (const preset of ["ptiloSage", "fuyunjian", "rossiCrimson", "energy", "system"] as const) {
    for (const amoledBlack of [false, true]) {
      const opts = buildVenireM3ThemeOptions({ preset, amoledBlack });
      const theme = resolveVenireM3ThemeSafe(opts);
      const dark = resolveVenireThemeColors(theme, "dark");
      const light = resolveVenireThemeColors(theme, "light");
      expect(dark.surface.startsWith("#")).toBe(true);
      expect(light.surface.startsWith("#")).toBe(true);
      expect(settingsContrastRatio(dark.onSurface, dark.surface)).toBeGreaterThanOrEqual(4.5);
      expect(settingsContrastRatio(light.onSurface, light.surface)).toBeGreaterThanOrEqual(4.5);
    }
  }

  // 2. Extended invalid custom seeds fall back deterministically (incl. 3-digit, 8-digit, rgb())
  const extraInvalidSeeds = ["", "   ", "#FFF", "#12345678", "rgb(0,0,0)", "not-a-hex"] as const;
  for (const bad of extraInvalidSeeds) {
    expect(
      resolveVenireThemeSeed({ preset: "energy", customSeedColor: bad, systemAccent: "#1A73E8" }),
    ).toBe(VENIRE_PALETTE_PRESETS.energy.seed.toUpperCase());
    expect(
      resolveVenireThemeSeed({ preset: "system", customSeedColor: bad, systemAccent: bad }),
    ).toBe(VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase());
  }

  // 3. Energy dark/light dual-mode parity & unified error tokens in settings
  const energyDark = getSettingsScheme(true, "energy");
  const energyLight = getSettingsScheme(false, "energy");
  expect(energyDark.surface).toBe(VENIRE_ENERGY_SURFACES.dark.canvas);
  expect(energyLight.surface).toBe(VENIRE_ENERGY_SURFACES.light.canvas);
  expect(energyDark.error).toBe("#FF5A52");
  expect(energyLight.error).toBe("#BA1A1A");
  expect(settingsContrastRatio(energyDark.onSurface, energyDark.surface)).toBeGreaterThanOrEqual(4.5);
  expect(settingsContrastRatio(energyLight.onSurface, energyLight.surface)).toBeGreaterThanOrEqual(4.5);
  expect(settingsContrastRatio(energyDark.error, energyDark.surface)).toBeGreaterThanOrEqual(4.5);
  expect(settingsContrastRatio(energyLight.error, energyLight.surface)).toBeGreaterThanOrEqual(4.5);
});
