import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_SITE_THEME_CONFIGS,
  decodeSiteThemeMap,
  resolveSiteThemeConfig,
} from "./site_themes.ts";
import {
  YOIN_DEFAULT_VIOLET_SEED,
  YOIN_SPEC2025_VIOLET_ROLES,
  generateYoinColorRoles,
} from "./yoin_role_generator.ts";

const HEX6 = /^#[0-9A-F]{6}$/;

test("default site theme configs match requested defaults", () => {
  assert.equal(DEFAULT_SITE_THEME_CONFIGS.pixiv?.seed, "#5D7A44");
  assert.equal(DEFAULT_SITE_THEME_CONFIGS.telegram?.seed, "#229ED9");
  assert.equal(DEFAULT_SITE_THEME_CONFIGS.x?.seed, "#111111");
  assert.equal(DEFAULT_SITE_THEME_CONFIGS.rossi?.seed, "#B3261E");

  assert.equal(resolveSiteThemeConfig("ptilo")?.seed, "#5D7A44");
  assert.equal(resolveSiteThemeConfig("tg")?.seed, "#229ED9");
  assert.equal(resolveSiteThemeConfig("twitter")?.seed, "#111111");
  assert.equal(resolveSiteThemeConfig("rossi:eh")?.seed, "#B3261E");
});

test("decodeSiteThemeMap normalizes aliases and merges overrides", () => {
  const map = decodeSiteThemeMap(
    JSON.stringify({
      twitter: { seed: "#0f1419", themePackId: "yoin_expressive" },
      bad: "not-an-object",
    }),
  );
  assert.deepEqual(map.x, { seed: "#0F1419", themePackId: "yoin_expressive" });
  assert.equal(resolveSiteThemeConfig("x", map)?.seed, "#0F1419");
  assert.equal(resolveSiteThemeConfig("x", map)?.preset, "xBlack");
});

test("generateYoinColorRoles preserves exact SPEC_2025 violet table", () => {
  assert.deepEqual(
    generateYoinColorRoles(YOIN_DEFAULT_VIOLET_SEED),
    YOIN_SPEC2025_VIOLET_ROLES,
  );
});

test("generateYoinColorRoles generates valid dual palettes with all 35 SPEC_2025 roles", () => {
  for (const [site, cfg] of Object.entries(DEFAULT_SITE_THEME_CONFIGS)) {
    const roles = generateYoinColorRoles(cfg.seed!);
    assert.equal(Object.keys(roles).length, 35, `${site} should expose all 35 ExpressiveRoles`);
    assert.equal(roles.surfaceContainerLowest.dark, "#000000", `${site} dark floor`);
    assert.equal(roles.surfaceContainerLowest.light, "#FFFFFF", `${site} light floor`);
    for (const [role, pair] of Object.entries(roles)) {
      assert.match(pair.light, HEX6, `${site}.${role}.light`);
      assert.match(pair.dark, HEX6, `${site}.${role}.dark`);
    }
  }

  // X (#111111) should remain crisp monochrome neutral.
  const xRoles = generateYoinColorRoles("#111111");
  assert.equal(xRoles.primary.light, "#14161A");
  assert.equal(xRoles.primary.dark, "#E6E8ED");
  assert.notEqual(
    generateYoinColorRoles("#5D7A44").primary.dark,
    generateYoinColorRoles("#B3261E").primary.dark,
  );
  assert.notEqual(
    generateYoinColorRoles("#229ED9").primary.dark,
    generateYoinColorRoles("#5D7A44").primary.dark,
  );
});
