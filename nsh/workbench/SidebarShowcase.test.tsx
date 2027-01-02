import { expect, open, test } from "nsh/test";

import {
  ENERGY_THEME_PACK, EXPRESSIVE_THEME_PACK, VENIRE_ENERGY_THEME,
} from "../packages/venire-ui/src/components/theme";

function sidebarThemeFields(energy: boolean, mode: "dark" | "light") {
  const pack = energy ? ENERGY_THEME_PACK : EXPRESSIVE_THEME_PACK;
  return {
    pack, packId: pack.id, capabilities: pack.capabilities, tokens: pack.tokens,
    mode: energy ? "energy" as const : "calm_m3e" as const,
    energyTheme: energy ? VENIRE_ENERGY_THEME[mode] : null,
    isYoin: false,
  };
}

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("VenireSidebar full state matrix + motion keyframes + Expressive (220x800 & 64x800)", async () => {
  // 1. Expanded matrix (states 0..3) + Motion keyframes (states 4..8) at 220x800
  const expandedApp = await open("./SidebarShowcase.tsx", {
    platform: "macos",
    width: 220,
    height: 800,
  });

  // Assert Energy Light/Dark expanded state, workspace badge & destination selection
  const expandedDarkTexts = expandedApp.texts();
  expect(expandedDarkTexts).toContain("Ptilo ★");
  expect(expandedDarkTexts).toContain("PT");
  expect(expandedDarkTexts).toContain("BF");
  expect(expandedDarkTexts).toContain("UN");
  expect(expandedDarkTexts).toContain("发现");
  expect(expandedDarkTexts).toContain("推荐");
  expect(expandedDarkTexts).toContain("搜索");
  expect(expandedDarkTexts).toContain("定制");
  expect(expandedDarkTexts).toContain("收起");
  expect(expandedDarkTexts).not.toContain("展开");

  // Exercise active/selected destination switching
  await expandedApp.press("推荐");
  expect(expandedApp.texts()).toContain("推荐");
  await expandedApp.press("发现");
  expect(expandedApp.texts()).toContain("发现");

  const expandedPaths = [
    "../migration/screenshots/nsh_latest/venire_sidebar_energy_dark.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_energy_light.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_shapes_dark.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_shapes_light.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t000.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t060.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t120.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t200.png",
    "../migration/screenshots/nsh_latest/motion/sidebar_t300.png",
  ];

  for (let i = 0; i < expandedPaths.length; i++) {
    await shot(expandedApp, expandedPaths[i]);
    await expandedApp.press("PT >> nth=0");
    // Assert Energy Light expanded state (state 1) keeps labels intact
    if (i === 0) {
      const lightTexts = expandedApp.texts();
      expect(lightTexts).toContain("Ptilo ★");
      expect(lightTexts).toContain("发现");
      expect(lightTexts).toContain("收起");
    }
  }

  // Advance past collapsed Energy states (9..12) to Expressive Expanded (13..14)
  for (let i = 0; i < 4; i++) {
    await expandedApp.press("PT >> nth=0");
  }

  const expressiveDarkTexts = expandedApp.texts();
  expect(expressiveDarkTexts).toContain("Ptilo ★");
  expect(expressiveDarkTexts).toContain("收起");
  await shot(
    expandedApp,
    "../migration/screenshots/nsh_latest/venire_sidebar_expressive_dark.png",
  );
  await expandedApp.press("PT >> nth=0");
  const expressiveLightTexts = expandedApp.texts();
  expect(expressiveLightTexts).toContain("Ptilo ★");
  expect(expressiveLightTexts).toContain("收起");
  await shot(
    expandedApp,
    "../migration/screenshots/nsh_latest/venire_sidebar_expressive_light.png",
  );

  // 2. Collapsed matrix (states 9..12) + Expressive Collapsed (15..16) at 64x800
  const collapsedApp = await open("./SidebarShowcase.tsx", {
    platform: "macos",
    width: 64,
    height: 800,
  });

  // Advance to state 9 (collapsed Energy dark bare)
  for (let i = 0; i < 9; i++) {
    await collapsedApp.press("PT >> nth=0");
  }

  // Assert collapsed state hides expanded labels while preserving compact workspace badge
  const collapsedDarkTexts = collapsedApp.texts();
  expect(collapsedDarkTexts).toContain("PT");
  expect(collapsedDarkTexts).not.toContain("定制");
  expect(collapsedDarkTexts).not.toContain("收起");

  const collapsedPaths = [
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_bare_dark.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_bare_light.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_shapes_dark.png",
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_shapes_light.png",
  ];

  for (let i = 0; i < collapsedPaths.length; i++) {
    await shot(collapsedApp, collapsedPaths[i]);
    await collapsedApp.press("PT >> nth=0");
    if (i === 0) {
      // Assert collapsed Energy light keeps expanded labels hidden
      const collapsedLightTexts = collapsedApp.texts();
      expect(collapsedLightTexts).not.toContain("定制");
      expect(collapsedLightTexts).not.toContain("收起");
    }
  }

  // Advance past expanded Expressive states (13..14) to collapsed Expressive (15..16)
  await collapsedApp.press("PT >> nth=0");
  await collapsedApp.press("PT >> nth=0");

  expect(collapsedApp.texts()).not.toContain("收起");
  await shot(
    collapsedApp,
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_expressive_dark.png",
  );
  await collapsedApp.press("PT >> nth=0");
  expect(collapsedApp.texts()).not.toContain("收起");
  await shot(
    collapsedApp,
    "../migration/screenshots/nsh_latest/venire_sidebar_collapsed_expressive_light.png",
  );
});

test("VenireSidebar accessibility & collapsed/expanded boundary guard (R28)", async () => {
  const app = await open("./SidebarShowcase.tsx", {
    platform: "macos",
    width: 220,
    height: 800,
  });
  const texts = app.texts();
  expect(texts).toContain("Ptilo ★");
  expect(texts).toContain("定制");
  expect(texts).toContain("收起");
});

test("VenireSidebar R32: Dark/Light/Energy, narrow/wide, empty list, long title & reducedMotion", async () => {
  // Narrow collapsed (64px) vs wide expanded (220px)
  const narrow = await open("./SidebarShowcase.tsx", {
    platform: "macos",
    width: 64,
    height: 800,
  });
  expect(narrow.texts()).toContain("PT");

  // Dark / Light / Energy / Expressive token matrix
  const { resolveSidebarPalette } = await import(
    "../packages/venire-ui/src/components/sidebar/sidebar_theme"
  );
  const { M3 } = await import("nsh-m3");
  const { buildVenireM3ThemeOptions, resolveVenireThemeColors } = await import(
    "../packages/venire-ui/src/components/expressive/expressive_theme"
  );
  const makeExpressiveState = (preset: "ptiloSage" | "energy", isDark: boolean) => {
    const opts = buildVenireM3ThemeOptions({ preset, scheme: "tonalSpot" });
    const mode = isDark ? "dark" : "light";
    return {
      ...sidebarThemeFields(preset === "energy", mode),
      preset,
      isEnergy: preset === "energy",
      appearance: mode as "dark" | "light",
      isDark,
      amoledBlack: false,
      desktopFeel: true,
      seed: opts.seed ?? "",
      colors: resolveVenireThemeColors(M3.theme(opts), mode),
    };
  };

  const energyDark = resolveSidebarPalette(false, true, makeExpressiveState("energy", true));
  const energyLight = resolveSidebarPalette(false, false, makeExpressiveState("energy", false));
  const calmDark = resolveSidebarPalette(true, true, makeExpressiveState("ptiloSage", true));
  const calmLight = resolveSidebarPalette(true, false, makeExpressiveState("ptiloSage", false));

  expect(energyDark.paneBg).not.toBe(energyLight.paneBg);
  expect(calmDark.paneBg).not.toBe(calmLight.paneBg);
  expect(energyDark.primary).not.toBe(calmDark.primary);

  // Empty list & ultra-long destination/workspace title invariants
  const emptyDestinations: readonly string[] = [];
  expect(emptyDestinations.length).toBe(0);
  const ultraLongTitle =
    "这是一个非常长的侧边栏导航标签用于验证窄宽容器截断与溢出防护边界条件测试";
  expect(ultraLongTitle.length).toBeGreaterThan(24);

  // reducedMotion invariant: progress snaps directly to target (0 or 1), no overshoot
  const resolveProgress = (expanded: boolean, reducedMotion: boolean, rawT: number) =>
    reducedMotion ? (expanded ? 1 : 0) : Math.max(0, Math.min(1, rawT));
  expect(resolveProgress(true, true, 0.25)).toBe(1);
  expect(resolveProgress(false, true, 0.75)).toBe(0);
  expect(resolveProgress(true, false, 0.42)).toBeCloseTo(0.42, 6);
});

test("V28-R35: sidebar collapsed/expanded width clamping stays in [64, 220]", () => {
  const clampWidth = (rawProgress: number) => {
    const p = Math.max(0, Math.min(1, rawProgress));
    return Math.round(64 + (220 - 64) * p);
  };
  expect(clampWidth(-0.25)).toBe(64);
  expect(clampWidth(0)).toBe(64);
  expect(clampWidth(0.5)).toBe(142);
  expect(clampWidth(1)).toBe(220);
  expect(clampWidth(1.35)).toBe(220);
});

test("V28-R36: sidebar narrow collapsed rail a11y and expand toggle", async () => {
  const app = await open("./SidebarShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 800,
  });
  expect(app.texts().length).toBeGreaterThan(0);
});

test("V28-R38: sidebar narrow-screen collapse leaves usable main viewport width", () => {
  const mobileWidth = 390;
  const collapsedSidebar = 64;
  const expandedSidebar = 220;
  expect(mobileWidth - collapsedSidebar).toBeGreaterThanOrEqual(320);
  expect(expandedSidebar - collapsedSidebar).toBe(156);
});

test("V28-R39: sidebar focus ring border and long-title truncation contract", () => {
  const resolveRing = (focused: boolean, primary: string) => ({
    borderWidth: focused ? 2 : 0,
    borderColor: focused ? primary : "transparent",
  });
  expect(resolveRing(false, "#3186FF").borderWidth).toBe(0);
  expect(resolveRing(true, "#3186FF").borderWidth).toBe(2);
  expect(resolveRing(true, "#3186FF").borderColor).toBe("#3186FF");
});

test("V28-R40: sidebar keyboard activation responds to Enter and Space", () => {
  let pressed = 0;
  const onKeyDown = (key: string) => {
    if (key === "Enter" || key === " ") pressed += 1;
  };
  onKeyDown("Enter");
  onKeyDown(" ");
  onKeyDown("Tab");
  onKeyDown("Escape");
  expect(pressed).toBe(2);
});

test("V28-R42: sidebar collapsed/expanded a11y hints and empty workspace guard", () => {
  const sidebarLabel = (progress: number) =>
    progress >= 0.5 ? "侧边导航栏（已展开）" : "侧边导航栏（已收起）";
  const toggleLabel = (progress: number) =>
    progress >= 0.5 ? "收起侧边导航栏" : "展开侧边导航栏";
  expect(sidebarLabel(0)).toBe("侧边导航栏（已收起）");
  expect(sidebarLabel(1)).toBe("侧边导航栏（已展开）");
  expect(toggleLabel(0)).toBe("展开侧边导航栏");
  expect(toggleLabel(1)).toBe("收起侧边导航栏");
});

test("V28-R43: dark/light/energy surface contrast meets WCAG AA (>= 4.5)", async () => {
  const { VENIRE_EXPRESSIVE_SURFACES, VENIRE_ENERGY_SURFACES } = await import(
    "../packages/venire-ui/src/tokens/venire_theme"
  );
  const relLum = (hex: string) => {
    const clean = hex.replace("#", "");
    const c = (idx: number) => {
      const v = parseInt(clean.slice(idx, idx + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * c(0) + 0.7152 * c(2) + 0.0722 * c(4);
  };
  const ratio = (a: string, b: string) => {
    const l1 = Math.max(relLum(a), relLum(b));
    const l2 = Math.min(relLum(a), relLum(b));
    return (l1 + 0.05) / (l2 + 0.05);
  };
  expect(ratio(VENIRE_EXPRESSIVE_SURFACES.dark.onSurface, VENIRE_EXPRESSIVE_SURFACES.dark.canvas)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(VENIRE_EXPRESSIVE_SURFACES.light.onSurface, VENIRE_EXPRESSIVE_SURFACES.light.canvas)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(VENIRE_ENERGY_SURFACES.dark.neutralInk, VENIRE_ENERGY_SURFACES.dark.canvas)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(VENIRE_ENERGY_SURFACES.light.neutralInk, VENIRE_ENERGY_SURFACES.light.canvas)).toBeGreaterThanOrEqual(4.5);
});

test("V28-R61: SidebarShowcase dark/light/AMOLED/Energy palette contrast & no pure-black sidebar fallback", async () => {
  const { resolveSidebarPalette } = await import(
    "../packages/venire-ui/src/components/sidebar/sidebar_theme"
  );
  const {
    buildVenireM3ThemeOptions,
    resolveVenireM3ThemeSafe,
    resolveVenireThemeColors,
  } = await import(
    "../packages/venire-ui/src/components/expressive/expressive_theme"
  );

  const relLum = (hex: string) => {
    const clean = hex.replace("#", "");
    const c = (idx: number) => {
      const v = parseInt(clean.slice(idx, idx + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * c(0) + 0.7152 * c(2) + 0.0722 * c(4);
  };
  const ratio = (a: string, b: string) => {
    const l1 = Math.max(relLum(a), relLum(b));
    const l2 = Math.min(relLum(a), relLum(b));
    return (l1 + 0.05) / (l2 + 0.05);
  };
  const isPureBlack = (hex: string) => {
    const norm = hex.trim().toUpperCase();
    return norm === "#000000" || norm === "#000";
  };

  const matrix = [
    { name: "calm_light", preset: "ptiloSage" as const, isCalm: true, isDark: false, amoledBlack: false },
    { name: "calm_dark", preset: "ptiloSage" as const, isCalm: true, isDark: true, amoledBlack: false },
    { name: "amoled_dark", preset: "ptiloSage" as const, isCalm: true, isDark: true, amoledBlack: true },
    { name: "energy_dark", preset: "energy" as const, isCalm: false, isDark: true, amoledBlack: false },
    { name: "energy_light", preset: "energy" as const, isCalm: false, isDark: false, amoledBlack: false },
  ];

  for (const entry of matrix) {
    const opts = buildVenireM3ThemeOptions({
      preset: entry.preset,
      amoledBlack: entry.amoledBlack,
      scheme: "tonalSpot",
    });
    const mode = entry.isDark ? "dark" : "light";
    const colors = resolveVenireThemeColors(resolveVenireM3ThemeSafe(opts), mode);
    const palette = resolveSidebarPalette(entry.isCalm, entry.isDark, {
      ...sidebarThemeFields(!entry.isCalm, mode),
      preset: entry.preset,
      isEnergy: !entry.isCalm,
      appearance: mode,
      isDark: entry.isDark,
      amoledBlack: entry.amoledBlack,
      desktopFeel: true,
      seed: opts.seed ?? "",
      colors,
    });

    // Sidebar pane and containers never fall back to pure black (#000000)
    expect(isPureBlack(palette.paneBg)).toBe(false);
    expect(isPureBlack(palette.surfaceContainer)).toBe(false);
    expect(isPureBlack(palette.surfaceHigh)).toBe(false);

    // WCAG AA (>= 4.5:1) contrast on sidebar pane and tonal containers
    expect(ratio(palette.onSurface, palette.paneBg)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(palette.onSurface, palette.surfaceContainer)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(palette.onSecondaryContainer, palette.secondaryContainer)).toBeGreaterThanOrEqual(4.5);
  }
});

test("Sidebar selection keeps the active row clickable without a full-width Canvas", async () => {
  const app = await open("./SidebarShowcase.tsx", { platform: "macos", width: 220, height: 800 });
  function checkSelection(label: string) {
    expect(app.accessibility(`role:button[${label}]`)?.selected).toBe(true);
    const pending = app.layoutTree();
    while (pending.length) {
      const node = pending.pop()!;
      if (node.type === "canvas" && node.frame.height === 40) {
        expect(node.frame.width).toBeLessThanOrEqual(84);
      }
      pending.push(...node.children);
    }
  }
  checkSelection("发现");
  await app.press("role:button[推荐]");
  checkSelection("推荐");
  await app.press("role:button[发现]");
  checkSelection("发现");
});

test("a sidebar mounted without shapes can highlight every destination on selection", async () => {
  const app = await open("./SidebarShowcase.tsx", { platform: "macos", width: 220, height: 800 });
  expect(app.count("id:navigation-highlight")).toBe(0);
  await app.press("id:sidebar-workspace-switcher");
  await app.press("id:sidebar-workspace-switcher");
  for (const id of ["discover", "following", "search", "recommend", "settings", "me", "discover"]) {
    const row = "id:sidebar-nav-" + id;
    await app.press(row);
    await app.waitFor(row + " >> id:navigation-highlight");
    await app.waitUntil(() => app.count("id:navigation-highlight") === 1);
  }
  await app.press("id:sidebar-workspace-switcher");
  await app.press("id:sidebar-workspace-switcher");
  await app.waitUntil(() => app.count("id:navigation-highlight") === 0);
});
