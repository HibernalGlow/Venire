import { M3 } from "nsh-m3";
import { expect, open, test } from "nsh/test";
import { resolveVenireThemeColors } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  resolveFreyaThemeConfig,
  THEME_MATRIX_CASES,
} from "./ThemeMatrixShowcase";

test("dynamic color priority via real freyaSharedStore.resolveThemeSeedConfig()", () => {
  // 1. customSeedColor wins over explicit preset, dynamic flag, and systemAccent
  const custom = resolveFreyaThemeConfig({
    customSeedColor: "#ff6600",
    activeThemePresetId: "indigoNight",
    useDynamicColor: true,
    systemAccent: "#1A73E8",
  });
  expect(custom.seed).toBe("#FF6600");
  expect(custom.source).toBe("customSeedColor");

  // 2. explicit non-system preset wins over systemAccent
  const preset = resolveFreyaThemeConfig({
    activeThemePresetId: "rossiCrimson",
    useDynamicColor: false,
    systemAccent: "#1A73E8",
  });
  expect(preset.seed).toBe("#B3261E");
  expect(preset.source).toBe("preset");

  // 3. fallback to ptiloSage (#5D7A44) when dynamic color enabled without systemAccent
  const fallback = resolveFreyaThemeConfig({
    activeThemePresetId: "system",
    useDynamicColor: true,
    systemAccent: null,
  });
  expect(fallback.seed).toBe("#5D7A44");
  expect(fallback.source).toBe("ptiloSage");
});

test("all 6 theme matrix states resolve accurately through freyaSharedStore + M3.theme()", () => {
  expect(THEME_MATRIX_CASES.length).toBe(6);

  // 1. 苔青绿 (ptiloSage, dark)
  const sage = resolveFreyaThemeConfig({
    activeThemePresetId: "ptiloSage",
    themeMode: "dark",
    useDynamicColor: false,
  });
  expect(sage.preset).toBe("ptiloSage");
  expect(sage.seed).toBe("#5D7A44");
  expect(sage.source).toBe("preset");
  expect(sage.isDark).toBe(true);
  expect(sage.amoledBlack).toBe(false);

  // 2. 系统动态蓝 (system + #1A73E8)
  const sysBlue = resolveFreyaThemeConfig({
    activeThemePresetId: "system",
    themeMode: "dark",
    useDynamicColor: true,
    systemAccent: "#1A73E8",
  });
  expect(sysBlue.preset).toBe("system");
  expect(sysBlue.seed).toBe("#1A73E8");
  expect(sysBlue.source).toBe("systemAccent");
  expect(sysBlue.isDark).toBe(true);

  // 3. 系统动态红 (system + #D93025)
  const sysRed = resolveFreyaThemeConfig({
    activeThemePresetId: "system",
    themeMode: "dark",
    useDynamicColor: true,
    systemAccent: "#D93025",
  });
  expect(sysRed.preset).toBe("system");
  expect(sysRed.seed).toBe("#D93025");
  expect(sysRed.source).toBe("systemAccent");
  expect(sysRed.isDark).toBe(true);

  // 4. EnergyUI 深色 (energy, dark)
  const energyDark = resolveFreyaThemeConfig({
    themePackId: "venire_energy",
    themeMode: "dark",
  });
  expect(energyDark.preset).toBe("energy");
  expect(energyDark.isEnergy).toBe(true);
  expect(energyDark.seed).toBe("#3186FF");
  expect(energyDark.isDark).toBe(true);
  expect(energyDark.appearance).toBe("dark");

  // 5. EnergyUI 浅色 (energy, light)
  const energyLight = resolveFreyaThemeConfig({
    themePackId: "venire_energy",
    themeMode: "light",
  });
  expect(energyLight.preset).toBe("energy");
  expect(energyLight.isEnergy).toBe(true);
  expect(energyLight.seed).toBe("#3186FF");
  expect(energyLight.isDark).toBe(false);
  expect(energyLight.appearance).toBe("light");

  // 6. AMOLED 纯黑 (ptiloSage + blackTheme=true)
  const amoled = resolveFreyaThemeConfig({
    activeThemePresetId: "ptiloSage",
    themeMode: "dark",
    blackTheme: true,
  });
  expect(amoled.amoledBlack).toBe(true);
  expect(amoled.options.colors?.surface).toEqual({ dark: "#000000" });
  const amoledColors = resolveVenireThemeColors(M3.theme(amoled.options), "dark");
  expect(amoledColors.surface.toUpperCase()).toBe("#000000");

  // Cross-check all 6 states return non-empty primary/surface tokens
  for (const item of THEME_MATRIX_CASES) {
    const cfg = resolveFreyaThemeConfig({
      themeMode: item.appearance,
      themePackId: item.themePackId ?? "material_3_expressive",
      activeThemePresetId: item.preset,
      useDynamicColor: Boolean(item.useDynamicColor),
      customSeedColor: item.customSeedColor ?? null,
      blackTheme: item.amoledBlack,
      systemAccent: item.simulatedSystemAccent ?? null,
    });
    expect(cfg.source).toBe(item.expectedSource);
    const palette = resolveVenireThemeColors(M3.theme(cfg.options), cfg.appearance);
    expect(palette.primary.length).toBeGreaterThan(0);
    expect(palette.surface.length).toBeGreaterThan(0);
  }
});

test("all 6 theme matrix states are switchable in macOS harness", async () => {
  const app = await open("./App.tsx", { platform: "macos", width: 960, height: 640 });
  for (const item of THEME_MATRIX_CASES) {
    await app.press(`id:theme-switch-${item.id}`);
    await app.waitUntil(() =>
      app.texts().some((t) => t.includes(item.label) && t.includes(`preset=${item.preset}`) && t.includes(`source=${item.expectedSource}`)),
    );
    await app.screenshot(`nsh/theme_${item.id}.png`);
  }
});
