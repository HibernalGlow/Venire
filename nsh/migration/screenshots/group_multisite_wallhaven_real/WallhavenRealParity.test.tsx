import { expect, open, test } from "nsh/test";

test("NSH-23 Wallhaven site home parity (Desktop 1920x1209 & Mobile 585x1209, Dark/Light, Tabs)", async () => {
  // 1. Desktop Dark (960x604 logical -> 1920x1208 @2x Retina, matching 1920x1209 baseline aspect)
  const desktop = await open("./WallhavenRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Wallhaven");
  expect(texts).toContain("Booru");
  // 5 declarative tabs from wallhavenQjsManifest
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).toContain("随机");
  // Wallhaven fallback titles (flat tags, no character/copyright groups)
  expect(texts).toContain("anime landscape sunset");
  expect(texts).toContain("cyberpunk city neon");

  await desktop.screenshot("nsh/wallhaven_desktop_dark_latest.png");

  // Switch to Day ranking tab -> date action + rank badges appear
  await desktop.press("id:site-home-tab-day");
  expect(desktop.texts()).toContain("日期");
  expect(desktop.texts()).toContain("#1");
  await desktop.press("id:site-action-date");
  expect(desktop.texts()).toContain("2026-12-27 ×");
  await desktop.screenshot("nsh/wallhaven_desktop_dark_day_dated.png");

  // Clear date & switch to Light theme
  await desktop.press("id:site-date-chip-clear");
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/wallhaven_desktop_light_day.png");

  // 2. Mobile Dark (293x604 logical -> 586x1208 @2x Retina, matching 585x1209 baseline)
  const mobile = await open("./WallhavenRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Wallhaven");
  expect(mobileTexts).toContain("首页");
  await mobile.screenshot("nsh/wallhaven_mobile_dark_latest.png");
});
