import { expect, open, test } from "nsh/test";
import {
  buildKonachanDetailRoute,
  computeKonachanGridMetrics,
  filterKonachanItems,
} from "./konachan_contract";
import { KONACHAN_SITE_PRESET } from "./konachan_preset";

test("NSH-22 Konachan preset invariants align with Dart manifest", () => {
  expect(KONACHAN_SITE_PRESET.canonicalKey).toBe("konachan");
  expect(KONACHAN_SITE_PRESET.instanceId).toBe("booru.konachan");
  expect(KONACHAN_SITE_PRESET.providerId).toBe("moebooru");
  expect(KONACHAN_SITE_PRESET.homeFeeds).toEqual(["latest", "day", "week", "month"]);
  expect(KONACHAN_SITE_PRESET.sorts).toEqual(["date_desc", "date_asc", "score_desc", "random"]);
  expect(KONACHAN_SITE_PRESET.sorts).not.toContain("updated_desc");
  expect(KONACHAN_SITE_PRESET.sorts).not.toContain("fav_desc");
  expect(KONACHAN_SITE_PRESET.contentTypes).toEqual(["illustration"]);
});

test("NSH-22 Konachan grid metrics avoid mobile overflow and scale on desktop", () => {
  const mobile = computeKonachanGridMetrics(293, true);
  expect(mobile.columns).toBe(2);
  expect(mobile.cardWidth * mobile.columns + mobile.spacing + mobile.horizontalPadding * 2).toBeLessThanOrEqual(293);

  const desktop = computeKonachanGridMetrics(960, false);
  expect(desktop.columns).toBe(3);
  expect(desktop.cardWidth).toBeGreaterThan(mobile.cardWidth);
});

test("NSH-22 Konachan detail route contract & tag filtering", () => {
  const sample = [
    {
      id: "375201",
      characters: ["hatsune_miku"],
      copyrights: ["vocaloid"],
      artistName: "ask",
      bookmarkCount: 812,
      cover: "stub.png",
      aspectRatio: 1.78,
      ratingBadge: "S",
      tags: [{ name: "wallpaper", kind: "favorite" as const }],
    },
  ];
  const route = buildKonachanDetailRoute(sample[0]);
  expect(route.sourceId).toBe("konachan");
  expect(route.sourceUrl).toBe("https://konachan.com/post/show/375201");
  expect(route.mediaHeaders.Referer).toBe("https://konachan.com/");
  expect(route.rating).toBe("general");

  expect(filterKonachanItems(sample, "", "wallpaper").length).toBe(1);
  expect(filterKonachanItems(sample, "ask", null).length).toBe(1);
  expect(filterKonachanItems(sample, "nonexistent_tag", null).length).toBe(0);
});

test("NSH-22 Konachan Showcase (Desktop Dark/Light, Mobile, Search/Tags, Empty/Error, Detail Contract)", async () => {
  // 1. Desktop Dark (logical 960x604 @2x = 1920x1208)
  const desktop = await open("./KonachanRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Konachan");
  expect(texts).toContain("Booru");
  expect(texts).toContain("moebooru");
  expect(texts).toContain("最新");
  expect(texts).toContain("日榜");
  expect(texts).toContain("周榜");
  expect(texts).toContain("月榜");
  expect(texts).toContain("随机");
  expect(texts).toContain("hatsune miku · vocaloid");
  await desktop.screenshot("nsh/konachan_desktop_dark_latest.png");

  // 2. Day ranking tab + Date filter chip
  await desktop.press("id:site-home-tab-day");
  expect(desktop.texts()).toContain("日期");
  expect(desktop.texts()).toContain("#1");
  await desktop.press("id:site-action-date");
  expect(desktop.texts()).toContain("2026-12-27 ×");
  await desktop.screenshot("nsh/konachan_desktop_dark_day_dated.png");
  await desktop.press("id:site-date-chip-clear");

  // 3. Detail navigation contract preview on card press
  await desktop.press("id:site-feed-card-375201");
  expect(desktop.texts()).toContain("#375201");
  await desktop.screenshot("nsh/konachan_desktop_dark_detail_contract.png");
  await desktop.press("id:konachan-detail-contract-close");

  // 4. Quick tag filter -> narrow results, then clear
  await desktop.press("id:konachan-tag-chip-wallpaper");
  expect(desktop.texts()).toContain("hatsune miku · vocaloid");
  await desktop.press("id:konachan-tag-chip-wallpaper");

  // 4b. Rating badge tiers (S/Q on page 1) & Pagination -> Page 2 (E rating) -> Page 1
  const page1Texts = desktop.texts();
  expect(page1Texts).toContain("S");
  expect(page1Texts).toContain("Q");
  expect(page1Texts).toContain("第 1 / 2 页");
  await desktop.press("id:konachan-page-prev");
  expect(desktop.texts()).toContain("第 1 / 2 页");
  await desktop.press("id:konachan-page-next");
  const page2Texts = desktop.texts();
  expect(page2Texts).toContain("第 2 / 2 页");
  expect(page2Texts).toContain("E");
  await desktop.press("id:konachan-page-next");
  expect(desktop.texts()).toContain("第 2 / 2 页");
  await desktop.press("id:konachan-page-prev");
  expect(desktop.texts()).toContain("第 1 / 2 页");

  // 4c. Empty state -> Reset recovery
  await desktop.press("id:toggle-empty-state");
  expect(desktop.texts()).toContain("暂无匹配壁纸");
  await desktop.screenshot("nsh/konachan_desktop_dark_empty.png");
  await desktop.press("id:konachan-empty-reset");
  expect(desktop.texts()).toContain("hatsune miku · vocaloid");

  // 5. Error state -> Retry recovery
  await desktop.press("id:toggle-error-state");
  expect(desktop.texts()).toContain("加载 Konachan 列表失败");
  await desktop.screenshot("nsh/konachan_desktop_dark_error.png");
  await desktop.press("id:konachan-error-retry");
  expect(desktop.texts()).toContain("hatsune miku · vocaloid");

  // 6. Desktop Light + Energy Dark/Light theme matrix
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("常规 · 亮");
  await desktop.screenshot("nsh/konachan_desktop_light_day.png");
  await desktop.press("id:toggle-theme");
  await desktop.press("id:toggle-energy");
  expect(desktop.texts()).toContain("Energy · 暗");
  await desktop.screenshot("nsh/konachan_desktop_energy_dark.png");
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("Energy · 亮");
  await desktop.screenshot("nsh/konachan_desktop_energy_light.png");

  // 7. Mobile Dark (logical 293x604 @2x = 586x1208)
  const mobile = await open("./KonachanRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Konachan");
  expect(mobileTexts).toContain("首页");
  expect(mobileTexts).toContain("我的");
  expect(mobileTexts).toContain("第 1 / 2 页");
  await mobile.screenshot("nsh/konachan_mobile_dark_latest.png");

  // 8. Mobile Light theme
  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/konachan_mobile_light_latest.png");
});
