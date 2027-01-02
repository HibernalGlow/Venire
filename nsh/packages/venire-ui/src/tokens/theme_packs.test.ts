import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ENERGY_THEME_PACK_ID,
  EXPRESSIVE_THEME_PACK_ID,
  VENIRE_SHELL_LEGACY_SURFACES,
  VENIRE_THEME_PACK_SPECS,
  VENIRE_YOIN_SHAPES_SCALE,
  YOIN_THEME_PACK_ID,
  exportThemePackSnapshot,
  isExpressiveThemeMode,
  lerpOklabHexColor,
  lerpPackHexColor,
  parseVenireThemePackId,
  resolveShellRooms,
  resolveThemePackSeed,
  themePackToUiMode,
  toneBackdropColors,
  uiModeToThemePack,
} from "./theme_packs.ts";

test("parseVenireThemePackId handles canonical ids, aliases, and fallback", () => {
  assert.equal(parseVenireThemePackId("yoin"), YOIN_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("YOIN_EXPRESSIVE"), YOIN_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("tinted_rooms"), YOIN_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("energy"), ENERGY_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("venire_energy"), ENERGY_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("material_3_expressive"), EXPRESSIVE_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("calm_m3e"), EXPRESSIVE_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("expressive"), EXPRESSIVE_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("m3e"), EXPRESSIVE_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId("unknown"), EXPRESSIVE_THEME_PACK_ID);
  assert.equal(parseVenireThemePackId(null), EXPRESSIVE_THEME_PACK_ID);
});

test("ui mode conversions and expressive-family predicate", () => {
  assert.equal(themePackToUiMode(YOIN_THEME_PACK_ID), "yoin");
  assert.equal(themePackToUiMode(ENERGY_THEME_PACK_ID), "energy");
  assert.equal(themePackToUiMode(EXPRESSIVE_THEME_PACK_ID), "calm_m3e");

  assert.equal(uiModeToThemePack("yoin"), YOIN_THEME_PACK_ID);
  assert.equal(uiModeToThemePack("energy"), ENERGY_THEME_PACK_ID);
  assert.equal(uiModeToThemePack("calm_m3e"), EXPRESSIVE_THEME_PACK_ID);

  assert.equal(isExpressiveThemeMode("calm_m3e"), true);
  assert.equal(isExpressiveThemeMode("yoin"), true);
  assert.equal(isExpressiveThemeMode("energy"), false);
});

test("resolveThemePackSeed matches Rust priority and hex validation", () => {
  assert.deepEqual(
    resolveThemePackSeed({
      pack: ENERGY_THEME_PACK_ID,
      preset: "sakuraClay",
      customSeedColor: "#112233",
      systemAccent: "#445566",
      useDynamicColor: true,
    }),
    { seed: "#3186FF", source: "preset", preset: "energy" },
  );

  assert.deepEqual(
    resolveThemePackSeed({
      pack: YOIN_THEME_PACK_ID,
      preset: "fuyunjian",
      customSeedColor: " #ab12cd ",
      systemAccent: "#445566",
    }),
    { seed: "#AB12CD", source: "customSeedColor", preset: "fuyunjian" },
  );

  assert.deepEqual(
    resolveThemePackSeed({
      pack: YOIN_THEME_PACK_ID,
      preset: "sakuraClay",
      systemAccent: "#445566",
    }),
    { seed: "#9C4146", source: "preset", preset: "sakuraClay" },
  );

  assert.deepEqual(
    resolveThemePackSeed({
      pack: YOIN_THEME_PACK_ID,
      preset: "system",
      customSeedColor: "#123",
      systemAccent: "#2288ff",
    }),
    { seed: "#2288FF", source: "systemAccent", preset: "system" },
  );

  assert.deepEqual(
    resolveThemePackSeed({
      pack: YOIN_THEME_PACK_ID,
      preset: "system",
      customSeedColor: "#GGGGGG",
      systemAccent: "#12345678",
    }),
    { seed: "#6750A4", source: "packDefault", preset: "system" },
  );

  assert.deepEqual(
    resolveThemePackSeed({
      pack: EXPRESSIVE_THEME_PACK_ID,
      preset: "system",
    }),
    { seed: "#5D7A44", source: "ptiloSage", preset: "system" },
  );
});

test("resolveShellRooms preserves legacy non-yoin surfaces and enables tinted rooms for yoin", () => {
  assert.equal(lerpPackHexColor("#000000", "#FFFFFF", 0.5), "#808080");
  assert.equal(lerpPackHexColor("#141218", "#4F378B", 0), "#141218");
  assert.equal(lerpPackHexColor("#141218", "#4F378B", 1), "#4F378B");
  assert.equal(lerpPackHexColor("#0d0e15ff", "#4f378bff", 0.42), lerpPackHexColor("#0D0E15", "#4F378B", 0.42));

  assert.deepEqual(resolveShellRooms(EXPRESSIVE_THEME_PACK_ID, null, true), {
    enabled: false,
    roomGap: 0,
    roomRadius: 0,
    windowBg: VENIRE_SHELL_LEGACY_SURFACES.dark.window,
    roomBg: VENIRE_SHELL_LEGACY_SURFACES.dark.content,
    sidebarRoomBg: VENIRE_SHELL_LEGACY_SURFACES.dark.content,
    roomTopTint: VENIRE_SHELL_LEGACY_SURFACES.dark.content,
    roomBackgroundImage: undefined,
  });

  assert.deepEqual(resolveShellRooms(ENERGY_THEME_PACK_ID, null, false), {
    enabled: false,
    roomGap: 0,
    roomRadius: 0,
    windowBg: VENIRE_SHELL_LEGACY_SURFACES.light.window,
    roomBg: VENIRE_SHELL_LEGACY_SURFACES.light.content,
    sidebarRoomBg: VENIRE_SHELL_LEGACY_SURFACES.light.content,
    roomTopTint: VENIRE_SHELL_LEGACY_SURFACES.light.content,
    roomBackgroundImage: undefined,
  });

  const yoinDarkFbTop = lerpOklabHexColor("#000000", "#C7B4F5", 0.42);
  assert.deepEqual(resolveShellRooms(YOIN_THEME_PACK_ID, null, true), {
    enabled: true,
    roomGap: 8,
    roomRadius: 28,
    windowBg: "#1F152A",
    roomBg: "#000000",
    sidebarRoomBg: "#181021",
    roomTopTint: yoinDarkFbTop,
    roomBackgroundImage: `linear-gradient(180deg, ${yoinDarkFbTop} 0%, #000000 48%, #000000 100%)`,
  });

  const yoinLightFbTop = lerpOklabHexColor("#FFF7FF", "#CAB6FF", 0.42);
  assert.deepEqual(resolveShellRooms(YOIN_THEME_PACK_ID, null, false), {
    enabled: true,
    roomGap: 8,
    roomRadius: 28,
    windowBg: "#F7E9FF",
    roomBg: "#FFF7FF",
    sidebarRoomBg: "#FBF0FF",
    roomTopTint: yoinLightFbTop,
    roomBackgroundImage: `linear-gradient(180deg, ${yoinLightFbTop} 0%, #FFF7FF 48%, #FFF7FF 100%)`,
  });

  const liveDarkTop = lerpOklabHexColor("#100E15", "#513B8E", 0.42);
  assert.deepEqual(
    resolveShellRooms(
      YOIN_THEME_PACK_ID,
      {
        surfaceContainer: "#221E2A",
        surfaceContainerLow: "#1B1722",
        surfaceContainerLowest: "#100E15",
        surface: "#FFF8FE",
        primaryContainer: "#513B8E",
      },
      true,
    ),
    {
      enabled: true,
      roomGap: 8,
      roomRadius: 28,
      windowBg: "#221E2A",
      roomBg: "#100E15",
      sidebarRoomBg: "#1B1722",
      roomTopTint: liveDarkTop,
      roomBackgroundImage: `linear-gradient(180deg, ${liveDarkTop} 0%, #100E15 48%, #100E15 100%)`,
    },
  );

  const liveLightTop = lerpOklabHexColor("#FFF8FE", "#E4D7FF", 0.42);
  assert.deepEqual(
    resolveShellRooms(
      YOIN_THEME_PACK_ID,
      {
        surfaceContainer: "#EFE8F6",
        surfaceContainerLow: "#F6F0FA",
        surfaceContainerLowest: "#FFFFFF",
        surface: "#FFF8FE",
        primaryContainer: "#E4D7FF",
      },
      false,
    ),
    {
      enabled: true,
      roomGap: 8,
      roomRadius: 28,
      windowBg: "#EFE8F6",
      roomBg: "#FFF8FE",
      sidebarRoomBg: "#F6F0FA",
      roomTopTint: liveLightTop,
      roomBackgroundImage: `linear-gradient(180deg, ${liveLightTop} 0%, #FFF8FE 48%, #FFF8FE 100%)`,
    },
  );
});

test("lerpOklabHexColor matches Compose Oklab tint and toneBackdropColors lightens accent", () => {
  assert.equal(lerpOklabHexColor("#000000", "#C7B4F5", 0), "#000000");
  assert.equal(lerpOklabHexColor("#000000", "#C7B4F5", 1), "#C7B4F5");
  const darkTint = lerpOklabHexColor("#000000", "#C7B4F5", 0.42);
  const chan = (hex: string, idx: number) => Number.parseInt(hex.slice(idx, idx + 2), 16);
  // Compose androidx.compose.ui.graphics.lerp(#000000, #C7B4F5, 0.42f) -> #3A344A
  assert.ok(Math.abs(chan(darkTint, 1) - 0x3a) <= 1, `R=${darkTint}`);
  assert.ok(Math.abs(chan(darkTint, 3) - 0x34) <= 1, `G=${darkTint}`);
  assert.ok(Math.abs(chan(darkTint, 5) - 0x4a) <= 1, `B=${darkTint}`);

  const toned = toneBackdropColors("#6750A4");
  assert.match(toned.base, /^#[0-9A-F]{6}$/);
  assert.match(toned.accent, /^#[0-9A-F]{6}$/);
  const lum = (hex: string) => chan(hex, 1) + chan(hex, 3) + chan(hex, 5);
  assert.ok(lum(toned.accent) > lum(toned.base), `expected accent ${toned.accent} brighter than base ${toned.base}`);
});

test("yoin shape scale and snapshot parity", () => {
  assert.equal(VENIRE_YOIN_SHAPES_SCALE.largeIncreased, 20);
  assert.equal(VENIRE_YOIN_SHAPES_SCALE.extraLarge, 28);
  assert.equal(VENIRE_YOIN_SHAPES_SCALE.extraLargeIncreased, 32);
  assert.equal(VENIRE_YOIN_SHAPES_SCALE.curve, "continuous");

  const snap = exportThemePackSnapshot("yoin");
  assert.equal(snap.schemaVersion, 1);
  assert.equal(snap.pack, YOIN_THEME_PACK_ID);
  assert.equal(snap.uiMode, "yoin");
  assert.equal(snap.capabilities.schemeVariant, "expressive");
  assert.equal(snap.capabilities.usesTintedRooms, true);
  assert.equal(snap.capabilities.usesOpticalShaders, true);
  assert.equal(snap.capabilities.supportsAmbientAurora, true);
  assert.equal(snap.capabilities.supportsActionGlow, true);
  assert.equal(snap.tokens.roomRadius, 28);
  assert.equal(snap.tokens.roomTopTintAlpha, 0.42);
  assert.equal(snap.tokens.navItemRadius, 999);
  assert.equal(snap.tokens.listGroupOuter, 20);
  assert.equal(VENIRE_THEME_PACK_SPECS[ENERGY_THEME_PACK_ID].tokens.navItemRadius, 14);
});
