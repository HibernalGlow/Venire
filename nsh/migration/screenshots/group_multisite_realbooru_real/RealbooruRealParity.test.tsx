import { expect, open, test } from "nsh/test";

test("NSH-25 Realbooru desktop/mobile parity, 2-tab contract, 3 themes, pagination, empty/error recovery", async () => {
  // 1. Desktop Expressive Dark (960x604 logical @ 2x = 1920x1208 -> 1920x1209 target)
  const desktop = await open("./RealbooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Realbooru");
  expect(texts).toContain("Booru");
  expect(texts).toContain("Expressive");
  // Exactly 2 declarative tabs from realbooruQjsManifest: latest + score
  expect(texts).toContain("最新");
  expect(texts).toContain("最高分");
  expect(texts).not.toContain("日榜");
  expect(texts).not.toContain("周榜");
  expect(texts).not.toContain("月榜");
  expect(texts).not.toContain("随机");
  expect(texts).not.toContain("日期");

  // Semantic Booru titles
  expect(texts).toContain("portrait study · photography");
  expect(texts).toContain("city rain · street photo");
  expect(texts).toContain("editorial");
  expect(texts).toContain("第 1 / 3 页");

  await desktop.screenshot("nsh/realbooru_desktop_dark_latest.png");

  // Switch to Score ranking tab -> rank badges appear, still no date picker
  await desktop.press("id:site-home-tab-score");
  const scoreTexts = desktop.texts();
  expect(scoreTexts).toContain("#1");
  expect(scoreTexts).not.toContain("日期");
  await desktop.screenshot("nsh/realbooru_desktop_dark_score.png");

  // Pagination: next / prev & boundary clamping
  await desktop.press("id:site-page-next");
  expect(desktop.texts()).toContain("第 2 / 3 页");
  await desktop.press("id:site-page-prev");
  expect(desktop.texts()).toContain("第 1 / 3 页");

  // Rating filter empty state (Q has 0 sample items) -> reset recovers cards
  await desktop.press("id:site-rating-chip-Q");
  const emptyTexts = desktop.texts();
  expect(emptyTexts).toContain("暂无匹配作品");
  expect(emptyTexts).toContain("重置筛选");
  await desktop.press("id:site-empty-reset");
  expect(desktop.texts()).toContain("portrait study · photography");

  // Error state -> retry recovers feed
  await desktop.press("id:trigger-error");
  const errTexts = desktop.texts();
  expect(errTexts).toContain("加载失败");
  expect(errTexts).toContain("Realbooru 接口连接超时");
  await desktop.press("id:site-error-retry");
  expect(desktop.texts()).toContain("portrait study · photography");

  // Light theme
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("Expressive");
  await desktop.screenshot("nsh/realbooru_desktop_light_score.png");

  // Energy theme
  await desktop.press("id:toggle-energy");
  expect(desktop.texts()).toContain("Energy");
  await desktop.screenshot("nsh/realbooru_desktop_light_energy.png");

  // Switch back to Dark Energy & verify
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("Energy");
  await desktop.screenshot("nsh/realbooru_desktop_dark_energy.png");

  // 2. Mobile Expressive Dark (585x1209 @ 1.5x -> 390x806 logical)
  const mobile = await open("./RealbooruRealParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Realbooru");
  expect(mobileTexts).toContain("最新");
  expect(mobileTexts).toContain("最高分");
  expect(mobileTexts).toContain("第 1 / 3 页");
  await mobile.screenshot("nsh/realbooru_mobile_dark_latest.png");

  // Mobile Energy theme check
  await mobile.press("id:toggle-energy");
  expect(mobile.texts()).toContain("Energy");
  await mobile.screenshot("nsh/realbooru_mobile_dark_energy.png");
});

test("NSH-25 Realbooru HIDDEN title mode does not leak fallbackTitle", async () => {
  const win = await open("./RealbooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });
  expect(win.texts()).toContain("portrait study · photography");
  await win.press("id:toggle-title-mode");
  const hiddenTexts = win.texts();
  expect(hiddenTexts).not.toContain("portrait study · photography");
  expect(hiddenTexts).not.toContain("LEAK_GUARD_FALLBACK_1001");
  expect(hiddenTexts).not.toContain("LEAK_GUARD_FALLBACK_1002");
});
