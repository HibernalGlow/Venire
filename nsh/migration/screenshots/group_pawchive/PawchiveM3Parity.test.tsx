import { expect, open, test } from "nsh/test";

test("NSH-15 Pawchive nsh-m3 parity — Desktop states (dark / filter / creators / empty / error / light)", async () => {
  const desktop = await open("./PawchiveM3SiteHome.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  // 1. Initial dark latest state
  const texts = desktop.texts();
  expect(texts).toContain("Pawchive");
  expect(texts).toContain("归档");
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).toContain("全部平台");
  expect(texts).toContain("Fanbox");
  expect(texts).toContain("Patreon");
  expect(texts).toContain("Winter Sketchbook & PSD Pack");
  await desktop.screenshot("nsh/pawchive_m3_desktop_dark_latest.png");

  // 2. Source platform filtering (Fanbox only)
  await desktop.press("id:service-fanbox");
  expect(desktop.texts()).toContain("Winter Sketchbook & PSD Pack");
  expect(desktop.texts()).not.toContain("2026-12 Character Sheet (3P)");

  // 3. Switch to 日榜 (ranking) and open date filter chip
  await desktop.press("id:service-all");
  await desktop.press("id:site-tab-day");
  expect(desktop.texts()).toContain("日期");
  await desktop.press("id:site-date-btn");
  expect(desktop.texts()).toContain("2026-12-27");
  await desktop.screenshot("nsh/pawchive_m3_desktop_dark_day_date.png");

  // 4. Toggle layout mode (masonry <-> stream)
  await desktop.press("id:site-layout-btn");
  await desktop.press("id:site-tab-latest");

  // 5. Switch to Creators view
  await desktop.press("id:view-creators");
  expect(desktop.texts()).toContain("Aoi Atelier");
  expect(desktop.texts()).toContain("Mio Works");
  await desktop.screenshot("nsh/pawchive_m3_desktop_dark_creators.png");

  // 6. Account sync & import buttons
  await desktop.press("id:sync-follows-btn");
  expect(desktop.texts()).toContain("已触发关注创作者同步");
  await desktop.press("id:import-favorites-btn");
  expect(desktop.texts()).toContain("已加入收藏导入队列");

  // 7. Empty state & reset recovery
  await desktop.press("id:toggle-empty");
  expect(desktop.texts()).toContain("没有匹配的归档作品");
  await desktop.press("id:reset-filter-btn");
  expect(desktop.texts()).toContain("Aoi Atelier");

  // 8. Error state & retry recovery
  await desktop.press("id:toggle-error");
  expect(desktop.texts()).toContain("加载失败");
  await desktop.press("id:retry-btn");
  expect(desktop.texts()).not.toContain("加载失败");
  expect(desktop.texts()).toContain("重连成功 · 已恢复归档内容");

  // 9. Switch back to feed and light theme surface
  await desktop.press("id:view-feed");
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/pawchive_m3_desktop_light_latest.png");
});

test("NSH-15 Pawchive nsh-m3 parity — Mobile states (dark / day / error / light)", async () => {
  const mobile = await open("./PawchiveM3SiteHome.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });

  // 1. Compact mobile dark latest
  await mobile.press("id:toggle-compact");
  const texts = mobile.texts();
  expect(texts).toContain("Pawchive");
  expect(texts).toContain("归档");
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  await mobile.screenshot("nsh/pawchive_m3_mobile_dark_latest.png");

  // 2. Ranking tab + source filter in compact mode
  await mobile.press("id:site-tab-day");
  await mobile.press("id:service-patreon");
  expect(mobile.texts()).toContain("2026-12 Character Sheet (3P)");
  await mobile.screenshot("nsh/pawchive_m3_mobile_dark_day.png");

  // 2.5 Empty & reset boundary on mobile
  await mobile.press("id:toggle-empty");
  expect(mobile.texts()).toContain("没有匹配的归档作品");
  await mobile.press("id:reset-filter-btn");
  expect(mobile.texts()).not.toContain("没有匹配的归档作品");

  // 3. Error & retry boundary on mobile
  await mobile.press("id:toggle-error");
  expect(mobile.texts()).toContain("加载失败");
  await mobile.press("id:retry-btn");
  expect(mobile.texts()).not.toContain("加载失败");
  expect(mobile.texts()).toContain("重连成功 · 已恢复归档内容");

  // 4. Compact mobile light theme surface
  await mobile.press("id:service-all");
  await mobile.press("id:site-tab-latest");
  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/pawchive_m3_mobile_light_latest.png");
});
