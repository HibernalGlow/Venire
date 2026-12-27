import { expect, open, test } from "nsh/test";

test("NSH-18 Danbooru site home parity (Desktop & Mobile, Dark/Light, Tabs & Date Chip)", async () => {
  // 1. Desktop Expressive Dark (matches FREYA_PTILO_DEFAULTS + siteDockLayouts.danbooru)
  const desktop = await open("./DanbooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Danbooru");
  expect(texts).toContain("Booru");
  // 5 declarative tabs from danbooruQjsManifest
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).toContain("随机");
  // Desktop rail tabs from `~/.freya/` navigation.siteDockLayouts.danbooru
  expect(texts).toContain("首页");
  expect(texts).toContain("搜索");
  expect(texts).toContain("我的");
  expect(texts).toContain("设置");
  // Booru semantic titles (character · copyright)
  expect(texts).toContain("frieren, fern · sousou no frieren");
  expect(texts).toContain("hatsune miku · vocaloid");

  await desktop.screenshot("nsh/danbooru_desktop_dark_latest.png");

  // Switch to Day ranking tab -> date action + rank badges appear
  await desktop.press("id:site-home-tab-day");
  expect(desktop.texts()).toContain("日期");
  expect(desktop.texts()).toContain("#1");
  await desktop.press("id:site-action-date");
  expect(desktop.texts()).toContain("2026-12-27 ×");
  await desktop.screenshot("nsh/danbooru_desktop_dark_day_dated.png");

  // Clear date & switch to Light theme
  await desktop.press("id:site-date-chip-clear");
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/danbooru_desktop_light_day.png");

  // 2. Mobile Expressive Dark (585x1209 ratio -> 390x806 logical)
  const mobile = await open("./DanbooruRealParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Danbooru");
  expect(mobileTexts).toContain("首页");
  expect(mobileTexts).toContain("我的");
  await mobile.screenshot("nsh/danbooru_mobile_dark_latest.png");
});
