/**
 * Headless contract tests for:
 * - Shared theme-pack base (`VenireThemeRegistry`, peer M3E & EnergyUI packs, custom extensibility)
 * - `EnergyThemePack` canonical palette locking, neutral-ink resting controls, and WCAG AA contrast
 * - `ExpressiveThemePack` seed resolution priority
 * - All 7 ported Energy WGSL shaders (signature, struct Uniforms, zero GLSL remnants, no reversed smoothstep)
 * - `VenireShaderSurface` graceful fallback in headless mode
 */

import { Text } from "nsh";
import { expect, open, test } from "nsh/test";
import {
  ENERGY_THEME_PACK,
  ENERGY_THEME_PACK_ID,
  EXPRESSIVE_THEME_PACK,
  EXPRESSIVE_THEME_PACK_ID,
  VENIRE_ENERGY_THEME,
  VenireShaderSurface,
  VenireThemeRegistry,
  buildStaticFallbackCssVars,
  canRenderVenireShader,
  contrastRatio,
  type VenireThemePack,
} from "../packages/venire-ui/src/components/theme";
import {
  ENERGY_WGSL_SHADER_MAP,
  hexToRgbaVec4,
} from "../packages/venire-ui/src/components/energy/shaders";

test("VenireThemeRegistry registers M3E and EnergyUI as peers and accepts custom packs", () => {
  expect(VenireThemeRegistry.I.has(EXPRESSIVE_THEME_PACK_ID)).toBe(true);
  expect(VenireThemeRegistry.I.has(ENERGY_THEME_PACK_ID)).toBe(true);
  expect(VenireThemeRegistry.I.resolve(EXPRESSIVE_THEME_PACK_ID).id).toBe(
    EXPRESSIVE_THEME_PACK_ID,
  );
  expect(VenireThemeRegistry.I.resolve(ENERGY_THEME_PACK_ID).id).toBe(
    ENERGY_THEME_PACK_ID,
  );
  expect(VenireThemeRegistry.I.resolve("non_existent_pack").id).toBe(
    EXPRESSIVE_THEME_PACK_ID,
  );

  const customPackId = "test_custom_theme_pack";
  const customPack: VenireThemePack = {
    id: customPackId,
    displayName: "Custom Test Pack",
    description: "Custom theme pack verifying shared base extensibility",
    capabilities: {
      acceptsDynamicColor: true,
      acceptsCustomSeed: true,
      usesOpticalShaders: false,
      supportsMultiHueNav: false,
      neutralRestingChrome: false,
      supportsAmoledBlack: true,
    },
    tokens: {
      styleId: customPackId,
      islandRadius: 24,
      cardRadius: 16,
      stackCardRadius: 20,
      islandSurfaceAlpha: 0.9,
      enableHoverBounce: false,
    },
    buildThemeOptions: () => ({ seed: "#123456" }),
  };

  VenireThemeRegistry.I.register(customPack);
  try {
    expect(VenireThemeRegistry.I.has(customPackId)).toBe(true);
    expect(VenireThemeRegistry.I.resolve(customPackId).displayName).toBe("Custom Test Pack");
    expect(VenireThemeRegistry.I.resolve(customPackId).buildThemeOptions().seed).toBe("#123456");
  } finally {
    VenireThemeRegistry.I.unregister(customPackId);
  }
  expect(VenireThemeRegistry.I.has(customPackId)).toBe(false);
});

test("EnergyThemePack locks canonical palette, ignores dynamic/custom seeds, and passes WCAG AA", () => {
  expect(ENERGY_THEME_PACK.capabilities).toEqual({
    acceptsDynamicColor: false,
    acceptsCustomSeed: false,
    usesOpticalShaders: true,
    supportsMultiHueNav: true,
    neutralRestingChrome: true,
    supportsAmoledBlack: true,
  });

  const opts = ENERGY_THEME_PACK.buildThemeOptions({
    preset: "rossiCrimson",
    customSeedColor: "#FF00FF",
    systemAccent: "#00FF00",
    amoledBlack: true,
  });
  expect(opts.seed).toBe("#3186FF");

  for (const mode of ["dark", "light"] as const) {
    const vars = buildStaticFallbackCssVars(opts, mode);
    const data = VENIRE_ENERGY_THEME[mode];
    expect(vars["m3-surface"]).toBe(data.surface);
    expect(vars["m3-on-surface"]).toBe(data.onSurface);
    expect(vars["m3-primary"]).not.toBe("#FF00FF");
    expect(vars["m3-primary"]).not.toBe("#00FF00");
    expect(contrastRatio(vars["m3-primary"], vars["m3-on-primary"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(vars["m3-on-surface"], vars["m3-surface"])).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(vars["m3-on-surface-variant"], vars["m3-surface"]),
    ).toBeGreaterThanOrEqual(4.5);
  }
});

test("ExpressiveThemePack respects customSeedColor > preset > systemAccent > ptiloSage", () => {
  expect(EXPRESSIVE_THEME_PACK.capabilities.acceptsDynamicColor).toBe(true);
  expect(EXPRESSIVE_THEME_PACK.capabilities.acceptsCustomSeed).toBe(true);
  expect(EXPRESSIVE_THEME_PACK.capabilities.usesOpticalShaders).toBe(false);

  expect(
    EXPRESSIVE_THEME_PACK.buildThemeOptions({
      preset: "rossiCrimson",
      customSeedColor: "#abcdef",
      systemAccent: "#112233",
    }).seed,
  ).toBe("#ABCDEF");

  expect(
    EXPRESSIVE_THEME_PACK.buildThemeOptions({
      preset: "rossiCrimson",
      systemAccent: "#112233",
    }).seed,
  ).toBe("#B3261E");

  expect(
    EXPRESSIVE_THEME_PACK.buildThemeOptions({
      preset: "system",
      systemAccent: "#112233",
    }).seed,
  ).toBe("#112233");

  expect(
    EXPRESSIVE_THEME_PACK.buildThemeOptions({
      preset: "system",
      systemAccent: null,
    }).seed,
  ).toBe("#5D7A44");
});

test("All 7 Energy WGSL shaders follow NSH contract without GLSL remnants or reversed smoothstep", () => {
  const entries = Object.entries(ENERGY_WGSL_SHADER_MAP);
  expect(entries.length).toBe(7);

  const forbidden = [
    "FlutterFragCoord",
    "gl_FragColor",
    "#version",
    "#include",
    "uniform vec",
    "vec2(",
    "vec3(",
    "vec4(",
    "atan(",
    "mod(",
  ];

  const smoothstepLiteralRe = /smoothstep\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,/g;

  for (const [name, src] of entries) {
    expect(src.includes("struct Uniforms"), `${name} missing struct Uniforms`).toBe(true);
    expect(src.includes("fn shade(uv: vec2f) -> vec4f"), `${name} missing fn shade`).toBe(true);
    for (const token of forbidden) {
      expect(src.includes(token), `${name} contains GLSL remnant: ${token}`).toBe(false);
    }
    let m: RegExpExecArray | null;
    while ((m = smoothstepLiteralRe.exec(src)) !== null) {
      const edge0 = Number(m[1]);
      const edge1 = Number(m[2]);
      expect(edge0 < edge1, `${name} has reversed smoothstep(${edge0}, ${edge1})`).toBe(true);
    }
  }

  expect(hexToRgbaVec4("#FF0080")).toEqual([1, 0, 128 / 255, 1]);
  expect(canRenderVenireShader(true, true, false)).toBe(true);
  expect(canRenderVenireShader(false, true, false)).toBe(false);
  expect(canRenderVenireShader(true, false, false)).toBe(false);
  expect(canRenderVenireShader(true, true, true)).toBe(false);
});

test("VenireShaderSurface renders fallback cleanly in headless test mode", async () => {
  const app = await open(() => (
    <VenireShaderSurface
      source={ENERGY_WGSL_SHADER_MAP.energyRibbon}
      uniforms={{ intensity: 1, recede: 0, focused: 0, time_offset: 0 }}
      fallback={() => <Text>shader-fallback-active</Text>}
    />
  ));
  await app.waitFor("shader-fallback-active");
});
