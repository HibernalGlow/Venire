import { expect, open, test } from "nsh/test";

test("NSH-7 PtiloSpotlightArticleCard desktop parity 1920x1209 (Expressive Dark/Light + Energy Dark + hover lift)", async () => {
  const desktop = await open("./SpotlightParityDesktop.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  const texts = desktop.texts();
  expect(texts).toContain("theme:dark");
  expect(texts).toContain("preset:expressive");
  expect(texts).toContain("插画");
  expect(texts).toContain("轻盈飘落的纯白——雪之插画特辑——");
  expect(texts).toContain("满满的可爱元素♡ -粉色主题插画特辑-");
  expect(texts).toContain("2026-12-27");

  await desktop.screenshot("nsh/spotlight_desktop_dark.png");

  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("theme:light");
  await desktop.screenshot("nsh/spotlight_desktop_light.png");

  // Energy dark variant
  await desktop.press("id:toggle-theme");
  await desktop.press("id:toggle-preset");
  expect(desktop.texts()).toContain("preset:energy");
  await desktop.screenshot("nsh/spotlight_desktop_energy_dark.png");

  // Hover lift motion step
  await desktop.press("id:step-motion");
  await desktop.press("id:step-motion");
  await desktop.screenshot("nsh/spotlight_desktop_hover_t80.png");
});

test("NSH-7 PtiloSpotlightArticleCard mobile parity 585x1209 (Expressive Dark/Light)", async () => {
  const mobile = await open("./SpotlightParityMobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });

  const texts = mobile.texts();
  expect(texts).toContain("theme:dark");
  expect(texts).toContain("插画");
  expect(texts).toContain("轻盈飘落的纯白——雪之插画特辑——");
  expect(texts).toContain("2026-12-27");

  await mobile.screenshot("nsh/spotlight_mobile_dark.png");

  await mobile.press("id:toggle-theme");
  expect(mobile.texts()).toContain("theme:light");
  await mobile.screenshot("nsh/spotlight_mobile_light.png");
});
