import { expect, open, test } from "nsh/test";
import { VENIRE_ENERGY_SURFACES, VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import {
  DEFAULT_VENIRE_SHAPE_CONFIG,
  VENIRE_EXPRESSIVE_SHAPES,
  VENIRE_SHAPE_PRESETS,
  resolveSurfaceShapeKind,
} from "../packages/venire-ui/src/components/expressive";
import {
  K_SHAPE_APPLY_AVATARS_KEY,
  K_SHAPE_APPLY_BADGES_KEY,
  K_SHAPE_FIXED_HERO_PRESET_KEY,
  K_SHAPE_MORPH_ENABLED_KEY,
  K_SHAPE_RANDOM_INTERVAL_KEY,
  K_SHAPE_RANDOM_TRIGGER_KEY,
  readShapeConfigFromStore,
  saveShapeConfigToStore,
  type ShapeSharedStoreLike,
} from "./ShapeCustomizerShowcase";

function createMockShapeStore(): ShapeSharedStoreLike & { saved: Record<string, unknown> } {
  const saved: Record<string, unknown> = {};
  return {
    saved,
    boolValue: (key, fallback) => {
      const val = saved[key];
      return typeof val === "boolean" ? val : fallback;
    },
    stringValue: (key, fallback) => {
      const val = saved[key];
      if (val === undefined || val === null) return fallback;
      return typeof val === "string" ? val : String(val);
    },
    intValue: (key, fallback) => {
      const val = saved[key];
      if (typeof val === "number" && Number.isFinite(val)) return Math.round(val);
      return fallback;
    },
    async setSettingValue(key, value) {
      saved[key] = value;
    },
  };
}

test("shape registry (35 shapes), trigger resolution, interval clamp & persistence round-trip", async () => {
  // 1. All 35 official M3E shapes & 6 hero presets present.
  expect(VENIRE_EXPRESSIVE_SHAPES.length).toBe(35);
  expect(new Set(VENIRE_EXPRESSIVE_SHAPES.map((s) => s.shape)).size).toBe(35);
  expect(VENIRE_SHAPE_PRESETS.length).toBe(6);

  // 2. morphEnabled=false disables all surfaces.
  expect(
    resolveSurfaceShapeKind(
      { ...DEFAULT_VENIRE_SHAPE_CONFIG, morphEnabled: false },
      "hero",
    ),
  ).toBe(null);

  // 3. FIXED vs ON_LAUNCH vs PERIODIC trigger resolution.
  const fixedCfg = {
    ...DEFAULT_VENIRE_SHAPE_CONFIG,
    randomTrigger: "FIXED" as const,
    fixedHeroPreset: "SUNNY" as const,
    launchSeed: 3,
    periodicTick: 2,
  };
  expect(resolveSurfaceShapeKind(fixedCfg, "avatar", { salt: 0 })).toBe("sunny");

  const launchCfg = { ...fixedCfg, randomTrigger: "ON_LAUNCH" as const };
  expect(resolveSurfaceShapeKind(launchCfg, "avatar", { salt: 0 })).not.toBe("sunny");

  const periodicA = resolveSurfaceShapeKind(
    { ...fixedCfg, randomTrigger: "PERIODIC" as const, periodicTick: 0 },
    "avatar",
    { salt: 0 },
  );
  const periodicB = resolveSurfaceShapeKind(
    { ...fixedCfg, randomTrigger: "PERIODIC" as const, periodicTick: 1 },
    "avatar",
    { salt: 0 },
  );
  expect(periodicA).not.toBe(periodicB);

  // 4. Persistence round-trip & interval clamping (5..300).
  const store = createMockShapeStore();
  await saveShapeConfigToStore(store, {
    ...DEFAULT_VENIRE_SHAPE_CONFIG,
    morphEnabled: false,
    randomTrigger: "PERIODIC",
    randomIntervalSeconds: 2, // should clamp to 5
    fixedHeroPreset: "CLOVER_4_LEAF",
    applyAvatars: false,
    applyBadges: false,
  });

  expect(store.saved[K_SHAPE_MORPH_ENABLED_KEY]).toBe(false);
  expect(store.saved[K_SHAPE_RANDOM_TRIGGER_KEY]).toBe("PERIODIC");
  expect(store.saved[K_SHAPE_RANDOM_INTERVAL_KEY]).toBe(5);
  expect(store.saved[K_SHAPE_FIXED_HERO_PRESET_KEY]).toBe("CLOVER_4_LEAF");
  expect(store.saved[K_SHAPE_APPLY_AVATARS_KEY]).toBe(false);
  expect(store.saved[K_SHAPE_APPLY_BADGES_KEY]).toBe(false);

  const readBack = readShapeConfigFromStore(store, { launchSeed: 7, periodicTick: 2 });
  expect(readBack.morphEnabled).toBe(false);
  expect(readBack.randomTrigger).toBe("PERIODIC");
  expect(readBack.randomIntervalSeconds).toBe(5);
  expect(readBack.fixedHeroPreset).toBe("CLOVER_4_LEAF");
  expect(readBack.applyAvatars).toBe(false);
  expect(readBack.applyBadges).toBe(false);
  expect(readBack.launchSeed).toBe(7);
  expect(readBack.periodicTick).toBe(2);

  // 5. Reset round-trip back to DEFAULT_VENIRE_SHAPE_CONFIG
  await saveShapeConfigToStore(store, DEFAULT_VENIRE_SHAPE_CONFIG);
  const resetBack = readShapeConfigFromStore(store, { launchSeed: 0, periodicTick: 0 });
  expect(resetBack.morphEnabled).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.morphEnabled);
  expect(resetBack.randomTrigger).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.randomTrigger);
  expect(resetBack.randomIntervalSeconds).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.randomIntervalSeconds);
  expect(resetBack.fixedHeroPreset).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.fixedHeroPreset);
  expect(resetBack.applyAvatars).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.applyAvatars);
  expect(resetBack.applyBadges).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.applyBadges);
});

test("ShapeCustomizerShowcase toggles triggers, morphEnabled, 35-shape selector and saves", async () => {
  const app = await open("./ShapeCustomizerShowcase.tsx", {
    platform: "macos",
    width: 1080,
    height: 920,
  });

  expect(app.texts()).toContain("全局形状定制（NSH-39 R13）");
  expect(app.texts()).toContain("35 形状");
  expect(app.texts()).toContain("启动随机");
  expect(app.texts()).toContain("周期轮换");
  expect(app.texts()).toContain("固定预设");
  expect(app.texts()).toContain("爱心");

  // 1. Switch to FIXED + preset + select heart shape -> save
  await app.press("固定预设");
  await app.press("预设·四叶草");
  await app.press("爱心");
  await app.press("保存应用");
  expect(
    app
      .texts()
      .some(
        (t) =>
          t.includes("trigger:FIXED") &&
          t.includes("preset:CLOVER_4_LEAF") &&
          t.includes("形状:heart"),
      ),
  ).toBe(true);

  // 2. Switch to PERIODIC + 15秒 + toggle morphEnabled off -> save
  await app.press("周期轮换");
  await app.press("15秒");
  await app.press("全局形状开");
  await app.press("保存应用");
  expect(
    app
      .texts()
      .some(
        (t) =>
          t.includes("morph:false") &&
          t.includes("trigger:PERIODIC") &&
          t.includes("interval:15s"),
      ),
  ).toBe(true);

  // 3. Reset draft
  await app.press("重置默认");
  expect(app.texts().some((t) => t.includes("已重置为默认草稿"))).toBe(true);
});

test("shape invalid value fallback and Dark/Light/Energy three-theme tokens", () => {
  const badStore: ShapeSharedStoreLike = {
    boolValue: (_k, fb) => fb,
    stringValue: (k, fb) => {
      if (k === K_SHAPE_RANDOM_TRIGGER_KEY) return "{invalid-json";
      if (k === K_SHAPE_FIXED_HERO_PRESET_KEY) return "UNKNOWN_PRESET";
      return fb;
    },
    intValue: (_k, fb) => fb,
    async setSettingValue() {},
  };
  const recovered = readShapeConfigFromStore(badStore, { launchSeed: 0, periodicTick: 0 });
  expect(recovered.randomTrigger).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.randomTrigger);
  expect(recovered.fixedHeroPreset).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.fixedHeroPreset);
  expect(recovered.morphEnabled).toBe(DEFAULT_VENIRE_SHAPE_CONFIG.morphEnabled);

  expect(VENIRE_EXPRESSIVE_SURFACES.dark.canvas).not.toBe(VENIRE_EXPRESSIVE_SURFACES.light.canvas);
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).not.toBe(VENIRE_ENERGY_SURFACES.light.canvas);
  expect(VENIRE_ENERGY_SURFACES.dark.canvas).not.toBe(VENIRE_EXPRESSIVE_SURFACES.dark.canvas);
});
