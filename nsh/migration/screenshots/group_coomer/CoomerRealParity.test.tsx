import { expect, open, test } from "nsh/test";

test("NSH-17 Coomer creator_archive parity (Desktop 1920x1209 & Mobile 585x1209)", async () => {
  // 1. Desktop Dark (960x604.5 logical -> ~1920x1209 physical at 2x Retina)
  const desktop = await open("./CoomerRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Coomer");
  expect(texts).toContain("归档");
  expect(texts).toContain("archiveHome");
  // creator_archive home tabs from coomerQjsManifest
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  // creator service filter chips
  expect(texts).toContain("OnlyFans");
  expect(texts).toContain("Fansly");
  expect(texts).toContain("CandFans");
  // media type filter chips
  expect(texts).toContain("全部媒体");
  expect(texts).toContain("图集");
  expect(texts).toContain("视频");
  expect(texts).toContain("附件");
  // pagination indicator
  expect(texts).toContain("共 6 篇");
  expect(texts).toContain("第 1 / 2 页");
  // desktop rail items
  expect(texts).toContain("首页");
  expect(texts).toContain("关注创作者");
  expect(texts).toContain("边看边存：开启");

  await desktop.screenshot("nsh/coomer_desktop_dark_latest.png");

  // Ranking tab shows #1 badge and sorts by favCount
  await desktop.press("id:site-home-tab-day");
  expect(desktop.texts()).toContain("#1");
  await desktop.screenshot("nsh/coomer_desktop_dark_day.png");

  // Pagination next / prev
  await desktop.press("id:page-next");
  expect(desktop.texts()).toContain("第 2 / 2 页");
  expect(desktop.texts()).toContain("Winter Brush & LUT Bundle");
  await desktop.press("id:page-prev");
  expect(desktop.texts()).toContain("第 1 / 2 页");

  // Service filter chip narrows home posts to Fansly only
  await desktop.press("id:service-tab-fansly");
  const fanslyTexts = desktop.texts();
  expect(fanslyTexts).toContain("Behind the Scenes Lighting Reel");
  expect(fanslyTexts).not.toContain("Winter Editorial Set · High-Res Archive");

  // Media filter chip narrows further to empty state (Fansly has no attachment posts)
  await desktop.press("id:media-tab-attachment");
  expect(desktop.texts()).toContain("当前筛选暂无归档投稿");
  await desktop.press("id:reset-filters-btn");
  expect(desktop.texts()).toContain("共 6 篇");

  // Media filter chip shows video posts only
  await desktop.press("id:media-tab-video");
  const videoTexts = desktop.texts();
  expect(videoTexts).toContain("Behind the Scenes Lighting Reel");
  expect(videoTexts).not.toContain("Nocturne Monochrome Series");
  await desktop.press("id:media-tab-all");

  // Error state + retry recovery
  await desktop.press("id:toggle-error");
  expect(desktop.texts()).toContain("加载失败");
  await desktop.screenshot("nsh/coomer_desktop_dark_error.png");
  await desktop.press("id:retry-btn");
  expect(desktop.texts()).not.toContain("加载失败");
  expect(desktop.texts()).toContain("共 6 篇");

  // Light theme
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/coomer_desktop_light_day.png");

  // Following creators surface (`archiveFollowing`)
  await desktop.press("id:toggle-theme");
  await desktop.press("id:toggle-surface");
  expect(desktop.texts()).toContain("archiveFollowing");
  expect(desktop.texts()).toContain("studio_aria");
  await desktop.screenshot("nsh/coomer_desktop_dark_following.png");

  // Creator service filter on following surface
  await desktop.press("id:creator-service-candfans");
  const candTexts = desktop.texts();
  expect(candTexts).toContain("sora_lab");
  expect(candTexts).not.toContain("studio_aria");

  // Save-while-reading Switch toggles FREYA default state
  await desktop.press("id:save-while-reading-switch");
  expect(desktop.texts()).toContain("边看边存：关闭");

  // 2. Mobile Dark (292.5x604.5 logical -> ~585x1209 physical at 2x Retina)
  const mobile = await open("./CoomerRealParity.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Coomer · 归档首页");
  expect(mobileTexts).toContain("关注创作者");
  expect(mobileTexts).toContain("收藏");
  await mobile.screenshot("nsh/coomer_mobile_dark_latest.png");

  // Mobile dock switches to following creators surface
  await mobile.press("id:dock-following");
  expect(mobile.texts()).toContain("Coomer · 关注创作者");
  expect(mobile.texts()).toContain("studio_aria");

  // Error state & retry recovery on mobile
  await mobile.press("id:toggle-error");
  expect(mobile.texts()).toContain("加载失败");
  await mobile.press("id:retry-btn");
  expect(mobile.texts()).not.toContain("加载失败");
  expect(mobile.texts()).toContain("studio_aria");
});
