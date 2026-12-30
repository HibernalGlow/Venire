import { expect, open, test } from "nsh/test";

test("NSH-19 Yande.re full parity (Desktop 1920x1209 & Mobile 585x1209 @2x, Dark/Light, Rating Filter, Tag Chip, Empty/Error & Date Chip)", async () => {
  // 1. Desktop Expressive Dark (logical 960x604 @2x = 1920x1208/1209)
  const desktop = await open("./YandereRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Yande.re");
  expect(texts).toContain("Booru");
  // 5 declarative tabs from yandereQjsManifest (latest/day/week/month + random)
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).toContain("随机");
  // Rating filter controls
  expect(texts).toContain("全部");
  expect(texts).toContain("S");
  expect(texts).toContain("Q");
  expect(texts).toContain("E");
  // Booru semantic titles (all ratings visible by default)
  expect(texts).toContain("azusa nakano, yui hirasawa · k on");
  expect(texts).toContain("hatsune miku · vocaloid");
  expect(texts).toContain("frieren · sousou no frieren");
  expect(texts).toContain("original");
  expect(texts).toContain("瀑布");

  await desktop.screenshot("nsh/yandere_desktop_dark_latest.png");

  // Rating filter assertions: S -> only safe items
  await desktop.press("id:rating-filter-S");
  const sTexts = desktop.texts();
  expect(sTexts).toContain("azusa nakano, yui hirasawa · k on");
  expect(sTexts).toContain("hatsune miku · vocaloid");
  expect(sTexts).not.toContain("frieren · sousou no frieren");
  expect(sTexts).not.toContain("original");

  // Rating filter assertions: Q -> only questionable item
  await desktop.press("id:rating-filter-Q");
  const qTexts = desktop.texts();
  expect(qTexts).toContain("frieren · sousou no frieren");
  expect(qTexts).not.toContain("azusa nakano, yui hirasawa · k on");

  // Rating filter assertions: E -> only explicit item
  await desktop.press("id:rating-filter-E");
  const eTexts = desktop.texts();
  expect(eTexts).toContain("original");
  expect(eTexts).not.toContain("hatsune miku · vocaloid");

  // Restore ALL ratings
  await desktop.press("id:rating-filter-ALL");
  expect(desktop.texts()).toContain("azusa nakano, yui hirasawa · k on");

  // Tag chip filter + clear
  await desktop.press("id:yandere-tag-1184001-highres");
  expect(desktop.texts()).toContain("#highres ×");
  expect(desktop.texts()).toContain("frieren · sousou no frieren");
  expect(desktop.texts()).not.toContain("original");
  await desktop.press("id:site-tag-chip-clear");
  expect(desktop.texts()).toContain("original");

  // Switch to Day ranking tab -> date action + rank badges appear
  await desktop.press("id:site-home-tab-day");
  expect(desktop.texts()).toContain("日期");
  expect(desktop.texts()).toContain("#1");
  await desktop.press("id:site-action-date");
  expect(desktop.texts()).toContain("2026-12-27 ×");
  await desktop.screenshot("nsh/yandere_desktop_dark_day_dated.png");

  // Empty state & reset
  await desktop.press("id:toggle-empty");
  expect(desktop.texts()).toContain("暂无符合条件的 Yande.re 作品");
  expect(desktop.texts()).toContain("重置筛选");
  await desktop.screenshot("nsh/yandere_desktop_dark_empty.png");
  await desktop.press("id:yandere-empty-reset");
  expect(desktop.texts()).toContain("azusa nakano, yui hirasawa · k on");

  // Error state & retry
  await desktop.press("id:toggle-error");
  expect(desktop.texts()).toContain("Yande.re 图源加载失败");
  expect(desktop.texts()).toContain("重试加载");
  await desktop.screenshot("nsh/yandere_desktop_dark_error.png");
  await desktop.press("id:yandere-error-retry");
  expect(desktop.texts()).toContain("azusa nakano, yui hirasawa · k on");

  // Toggle masonry -> grid layout & verify label switch
  await desktop.press("id:toggle-layout");
  expect(desktop.texts()).toContain("网格");

  // Clear date & switch to Light theme
  await desktop.press("id:site-date-chip-clear");
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/yandere_desktop_light_day.png");

  // 2. Mobile Expressive Dark (logical 293x604 @2x matching 585x1209)
  const mobile = await open("./YandereRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Yande.re");
  expect(mobileTexts).toContain("首页");
  expect(mobileTexts).toContain("我的");
  expect(mobileTexts).toContain("S");
  expect(mobileTexts).toContain("Q");
  expect(mobileTexts).toContain("E");
  await mobile.screenshot("nsh/yandere_mobile_dark_latest.png");

  // Mobile rating filter assertion
  await mobile.press("id:rating-filter-Q");
  expect(mobile.texts()).toContain("frieren · sousou no frieren");
  expect(mobile.texts()).not.toContain("original");
  await mobile.press("id:rating-filter-ALL");

  // Mobile Light mode smoke check
  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/yandere_mobile_light_latest.png");
});
