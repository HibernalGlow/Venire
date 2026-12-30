import { expect, open, test } from "nsh/test";

test("NSH-18 Danbooru site home parity (Desktop 1920x1208 & Dark/Light/Energy)", async () => {
  const desktop = await open("./DanbooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Danbooru");
  expect(texts).toContain("Booru");
  expect(texts).toContain("Expressive");
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).toContain("随机");
  expect(texts).toContain("首页");
  expect(texts).toContain("搜索");
  expect(texts).toContain("我的");
  expect(texts).toContain("设置");
  expect(texts).toContain("frieren, fern · sousou no frieren");
  expect(texts).toContain("hatsune miku · vocaloid");
  expect(texts).toContain("raiden shogun · genshin impact");

  await desktop.screenshot("nsh/danbooru_desktop_dark_latest.png");

  // Rating filter interactions: G / Q / E (empty state) -> reset
  await desktop.press("id:site-rating-chip-G");
  expect(desktop.texts()).toContain("frieren, fern · sousou no frieren");
  expect(desktop.texts()).not.toContain("hatsune miku · vocaloid");

  await desktop.press("id:site-rating-chip-Q");
  expect(desktop.texts()).toContain("raiden shogun · genshin impact");
  expect(desktop.texts()).not.toContain("frieren, fern · sousou no frieren");

  await desktop.press("id:site-rating-chip-E");
  expect(desktop.texts()).toContain("暂无匹配作品");
  await desktop.press("id:site-empty-reset");
  expect(desktop.texts()).toContain("frieren, fern · sousou no frieren");
  expect(desktop.texts()).toContain("hatsune miku · vocaloid");

  // Pagination controls
  expect(desktop.texts()).toContain("第 1 / 3 页");
  await desktop.press("id:site-page-next");
  expect(desktop.texts()).toContain("第 2 / 3 页");
  await desktop.press("id:site-page-prev");
  expect(desktop.texts()).toContain("第 1 / 3 页");

  // Error state and retry recovery
  await desktop.press("id:toggle-error");
  expect(desktop.texts()).toContain("加载失败");
  expect(desktop.texts()).toContain("Danbooru API 请求超时 (504)");
  await desktop.press("id:site-error-retry");
  expect(desktop.texts()).not.toContain("加载失败");
  expect(desktop.texts()).toContain("frieren, fern · sousou no frieren");

  // Day ranking tab + date chip
  await desktop.press("id:site-home-tab-day");
  expect(desktop.texts()).toContain("日期");
  expect(desktop.texts()).toContain("#1");
  await desktop.press("id:site-action-date");
  expect(desktop.texts()).toContain("2026-12-27 ×");
  await desktop.screenshot("nsh/danbooru_desktop_dark_day_dated.png");

  // Clear date & exercise remaining tabs
  await desktop.press("id:site-date-chip-clear");
  expect(desktop.texts()).not.toContain("2026-12-27 ×");

  await desktop.press("id:site-home-tab-week");
  expect(desktop.texts()).toContain("#1");
  await desktop.press("id:site-home-tab-month");
  expect(desktop.texts()).toContain("#1");
  await desktop.press("id:site-home-tab-random");
  expect(desktop.texts()).toContain("frieren, fern · sousou no frieren");
  await desktop.screenshot("nsh/danbooru_desktop_dark_random.png");

  // Light theme Day
  await desktop.press("id:site-home-tab-day");
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/danbooru_desktop_light_day.png");

  // Energy Light & Dark
  await desktop.press("id:toggle-theme-mode");
  expect(desktop.texts()).toContain("Energy");
  await desktop.press("id:site-home-tab-latest");
  await desktop.screenshot("nsh/danbooru_desktop_energy_light_latest.png");
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("Danbooru");
  expect(desktop.texts()).toContain("Energy");
  await desktop.screenshot("nsh/danbooru_desktop_energy_dark_latest.png");
});

test("NSH-18 Danbooru site home parity (Mobile 586x1208 & Dark/Energy Light)", async () => {
  // 585x1209 ratio -> 293x604 logical (@2x Retina = 586x1208)
  const mobile = await open("./DanbooruRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Danbooru");
  expect(mobileTexts).toContain("首页");
  expect(mobileTexts).toContain("我的");
  expect(mobileTexts).toContain("第 1 / 3 页");
  await mobile.screenshot("nsh/danbooru_mobile_dark_latest.png");

  await mobile.press("id:site-home-tab-day");
  expect(mobile.texts()).toContain("#1");
  await mobile.press("id:site-rating-chip-S");
  expect(mobile.texts()).toContain("hatsune miku · vocaloid");
  await mobile.press("id:toggle-theme-mode");
  expect(mobile.texts()).toContain("Energy");
  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/danbooru_mobile_energy_light_latest.png");
});
