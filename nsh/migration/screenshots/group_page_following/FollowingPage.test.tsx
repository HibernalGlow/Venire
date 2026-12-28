import { expect, open, test } from "nsh/test";

test("PtiloFollowingPage renders desktop (1920x1209) and mobile (585x1209) layouts and interactive filters", async () => {
  const desktop = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });

  const texts = desktop.texts();
  expect(texts).toContain("关注动态");
  expect(texts).toContain("推荐画师");
  expect(texts).toContain("按画师分组");
  expect(texts).toContain("仅看未收藏");
  expect(texts).toContain("隐藏 AI");
  expect(texts).toContain("今天");
  expect(texts).toContain("佐藤空気");
  await desktop.screenshot("nsh/following_desktop.png");

  // Toggle artist filter rail
  await desktop.press("id:following-rail-artist-1001");
  expect(desktop.texts()).toContain("佐藤空気");

  // Reset to all artists
  await desktop.press("id:following-rail-all");

  // Open advanced filter sheet and verify restrict tabs
  await desktop.press("id:following-filter-button");
  expect(desktop.texts()).toContain("筛选关注动态");
  expect(desktop.texts()).toContain("公开关注");
  expect(desktop.texts()).toContain("悄悄关注");
  await desktop.press("id:following-filter-close-btn");

  // Toggle layout mode masonry <-> stream
  await desktop.press("id:following-layout-mode-toggle");
  expect(desktop.texts()).toContain("社交信息流");
  await desktop.press("id:following-layout-mode-toggle");

  // Mobile viewport (DPR=2 -> 292.5x604.5 yields 585x1209)
  const mobile = await open("./App.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
  });
  expect(mobile.texts()).toContain("关注动态");
  expect(mobile.texts()).toContain("推荐画师");
  await mobile.screenshot("nsh/following_mobile.png");
});
