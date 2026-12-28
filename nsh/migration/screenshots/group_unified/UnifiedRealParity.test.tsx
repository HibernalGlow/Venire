import { expect, open, test } from "nsh/test";

test("NSH-31 R26 Unified nsh-m3@0.3.3 showcase (sources, dedupe, score, pagination, empty, error, mobile)", async () => {
  // 1. Desktop Dark (960x604 logical @ 2x = 1920x1208)
  const desktop = await open("./UnifiedRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Unified");
  expect(texts).toContain("多源");
  expect(texts).toContain("全部启用");
  expect(texts).toContain("MD5 去重: 开");
  // 6 sample items with 1 MD5 duplicate -> 5 unique items -> 2 pages
  expect(texts).toContain("5 项");
  expect(texts).toContain("第 1 / 2 页");
  await desktop.screenshot("nsh/unified_r26_desktop_dark_latest.png");

  // 2. Toggle MD5 dedupe off -> 6 items
  await desktop.press("id:unified-md5-dedupe-chip");
  expect(desktop.texts()).toContain("MD5 去重: 关");
  expect(desktop.texts()).toContain("6 项");
  await desktop.press("id:unified-md5-dedupe-chip");
  expect(desktop.texts()).toContain("5 项");

  // 3. Cross-site switching Chip: Danbooru -> Gelbooru -> All
  await desktop.press("id:unified-source-chip-danbooru");
  expect(desktop.texts()).toContain("rainy study · danbooru");
  expect(desktop.texts()).toContain("1 项");
  await desktop.press("id:unified-source-chip-gelbooru");
  expect(desktop.texts()).toContain("night station · gelbooru");
  await desktop.press("id:unified-source-chip-all_prisma");
  expect(desktop.texts()).toContain("5 项");

  // 4. Score ranking tab -> rank #1 badge
  await desktop.press("id:unified-tab-score");
  expect(desktop.texts()).toContain("#1");
  await desktop.screenshot("nsh/unified_r26_desktop_dark_score.png");

  // 5. Pagination -> page 2 -> back to page 1
  await desktop.press("id:unified-page-next");
  expect(desktop.texts()).toContain("第 2 / 2 页");
  await desktop.press("id:unified-page-prev");
  expect(desktop.texts()).toContain("第 1 / 2 页");

  // 6. Empty state -> reset button
  await desktop.press("id:unified-source-chip-empty_demo");
  expect(desktop.texts()).toContain("暂无匹配作品");
  await desktop.screenshot("nsh/unified_r26_desktop_dark_empty.png");
  await desktop.press("id:unified-empty-reset-btn");
  expect(desktop.texts()).toContain("5 项");

  // 7. Error state -> retry button
  await desktop.press("id:toggle-error");
  expect(desktop.texts()).toContain("多源聚合拉取失败");
  await desktop.screenshot("nsh/unified_r26_desktop_dark_error.png");
  await desktop.press("id:unified-error-retry-btn");
  expect(desktop.texts()).toContain("5 项");

  // 8. Light theme screenshot
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/unified_r26_desktop_light_latest.png");

  // 9. Mobile compact layout (293x604 logical @ 2x = 586x1208)
  const mobile = await open("./UnifiedRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Unified");
  expect(mobileTexts).toContain("全部启用");
  expect(mobileTexts).toContain("第 1 / 2 页");
  await mobile.screenshot("nsh/unified_r26_mobile_dark_latest.png");
});
