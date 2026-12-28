import { expect, open, test } from "nsh/test";

test("NSH-30 BooruFlow multi-source parity (Desktop 1920x1208 & Mobile 586x1208 @2x, Sage/Energy Dark/Light, MD5 Dedupe, Scope, Rating, Empty/Error)", async () => {
  // 1. Desktop Sage Dark (logical 960x604 @2x = 1920x1208)
  const desktop = await open("./BooruFlowRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("BooruFlow");
  expect(texts).toContain("BF");
  expect(texts).toContain("多源");
  expect(texts).toContain("跨源统一");
  expect(texts).toContain("Danbooru");
  expect(texts).toContain("Yande.re");
  expect(texts).toContain("Gelbooru");
  expect(texts).toContain("Wallhaven");

  // Exact multi-source dock: includes discover/search/library/downloads/me, excludes recommend/following/ranking
  expect(texts).toContain("发现");
  expect(texts).toContain("搜索");
  expect(texts).toContain("收藏");
  expect(texts).toContain("下载");
  expect(texts).toContain("我的");
  expect(texts).not.toContain("推荐");
  expect(texts).not.toContain("关注");
  expect(texts).not.toContain("榜单");

  // Default MD5 dedupe ON: 5 sample items -> 4 visible (yd-1184002 deduped against db-781024)
  expect(texts).toContain("MD5 去重: 开");
  expect(texts).toContain("当前 4 条");
  expect(texts).toContain("redjuice [Danbooru]");
  expect(texts).not.toContain("redjuice [Yande.re]");
  expect(texts).toContain("kanon [Gelbooru]");
  expect(texts).toContain("wlop [Wallhaven]");
  expect(texts).toContain("horiguchi_yukiko [Danbooru]");

  await desktop.screenshot("nsh/booruflow_desktop_sage_dark.png");

  // Toggle MD5 dedupe OFF -> duplicate Yande.re entry appears (5 items)
  await desktop.press("id:ptilo-search-md5-dedupe-chip");
  const dedupeOffTexts = desktop.texts();
  expect(dedupeOffTexts).toContain("MD5 去重: 关");
  expect(dedupeOffTexts).toContain("当前 5 条");
  expect(dedupeOffTexts).toContain("redjuice [Yande.re]");

  // Switch to single source (Danbooru) -> MD5 dedupe chip & fanout stats disappear
  await desktop.press("id:booruflow-scope-danbooru");
  const danbooruTexts = desktop.texts();
  expect(danbooruTexts).not.toContain("MD5 去重: 关");
  expect(danbooruTexts).not.toContain("MD5 去重: 开");
  expect(danbooruTexts).toContain("redjuice [Danbooru]");
  expect(danbooruTexts).toContain("horiguchi_yukiko [Danbooru]");
  expect(danbooruTexts).not.toContain("kanon [Gelbooru]");
  expect(danbooruTexts).not.toContain("wlop [Wallhaven]");

  // Return to all_prisma scope -> MD5 dedupe chip returns
  await desktop.press("id:booruflow-scope-all_prisma");
  expect(desktop.texts()).toContain("MD5 去重: 关");
  await desktop.press("id:ptilo-search-md5-dedupe-chip");
  expect(desktop.texts()).toContain("MD5 去重: 开");

  // Rating filter: E -> only explicit item
  await desktop.press("id:booruflow-rating-E");
  const eTexts = desktop.texts();
  expect(eTexts).toContain("horiguchi_yukiko [Danbooru]");
  expect(eTexts).not.toContain("wlop [Wallhaven]");

  // Rating filter: Q -> only questionable item
  await desktop.press("id:booruflow-rating-Q");
  const qTexts = desktop.texts();
  expect(qTexts).toContain("kanon [Gelbooru]");
  expect(qTexts).not.toContain("horiguchi_yukiko [Danbooru]");

  // Restore ALL ratings
  await desktop.press("id:booruflow-rating-ALL");
  expect(desktop.texts()).toContain("wlop [Wallhaven]");

  // Tag chip filter + clear
  await desktop.press("id:booruflow-tag-wh-k8x9m2-wallpaper");
  const tagTexts = desktop.texts();
  expect(tagTexts).toContain("#wallpaper ×");
  expect(tagTexts).toContain("wlop [Wallhaven]");
  expect(tagTexts).not.toContain("kanon [Gelbooru]");
  await desktop.press("id:booruflow-tag-chip-clear");
  expect(desktop.texts()).toContain("kanon [Gelbooru]");

  // Empty state & reset
  await desktop.press("id:toggle-empty");
  expect(desktop.texts()).toContain("暂无符合条件的聚合作品");
  expect(desktop.texts()).toContain("重置跨源筛选");
  await desktop.screenshot("nsh/booruflow_desktop_sage_dark_empty.png");
  await desktop.press("id:booruflow-empty-reset");
  expect(desktop.texts()).toContain("redjuice [Danbooru]");

  // Error state & retry (no single-site challenge button)
  await desktop.press("id:toggle-error");
  const errTexts = desktop.texts();
  expect(errTexts).toContain("跨源扇出搜索失败");
  expect(errTexts).toContain("重试扇出搜索");
  expect(errTexts).not.toContain("人机验证");
  await desktop.screenshot("nsh/booruflow_desktop_sage_dark_error.png");
  await desktop.press("id:booruflow-error-retry");
  expect(desktop.texts()).toContain("redjuice [Danbooru]");

  // Layout mode toggle
  await desktop.press("id:booruflow-toggle-layout");
  expect(desktop.texts()).toContain("网格");

  // Desktop Sage Light
  await desktop.press("id:set-theme-sage-light");
  expect(desktop.texts()).toContain("Sage 亮");
  await desktop.screenshot("nsh/booruflow_desktop_sage_light.png");

  // Desktop Energy Dark
  await desktop.press("id:set-theme-energy-dark");
  expect(desktop.texts()).toContain("Energy 暗");
  await desktop.screenshot("nsh/booruflow_desktop_energy_dark.png");

  // Desktop Energy Light
  await desktop.press("id:set-theme-energy-light");
  expect(desktop.texts()).toContain("Energy 亮");
  await desktop.screenshot("nsh/booruflow_desktop_energy_light.png");

  // 2. Mobile compact (logical 293x604 @2x = 586x1208)
  const mobile = await open("./BooruFlowRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:toggle-compact");
  const mTexts = mobile.texts();
  expect(mTexts).toContain("BooruFlow");
  expect(mTexts).toContain("发现");
  expect(mTexts).toContain("搜索");
  expect(mTexts).toContain("收藏");
  expect(mTexts).toContain("下载");
  expect(mTexts).toContain("我的");
  expect(mTexts).not.toContain("推荐");
  expect(mTexts).not.toContain("关注");
  expect(mTexts).not.toContain("榜单");
  await mobile.screenshot("nsh/booruflow_mobile_sage_dark.png");

  await mobile.press("id:set-theme-sage-light");
  await mobile.screenshot("nsh/booruflow_mobile_sage_light.png");

  await mobile.press("id:set-theme-energy-dark");
  await mobile.screenshot("nsh/booruflow_mobile_energy_dark.png");

  await mobile.press("id:set-theme-energy-light");
  await mobile.screenshot("nsh/booruflow_mobile_energy_light.png");
});
