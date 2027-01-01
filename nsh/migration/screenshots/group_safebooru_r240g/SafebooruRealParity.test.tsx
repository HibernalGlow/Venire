import { expect, open, test } from "nsh/test";
import {
  buildSafebooruPostUrl,
  computeSafebooruGridMetrics,
  filterSafebooruItems,
  normalizeSafebooruRating,
  paginateSafebooruItems,
  resolveSafebooruRatingBadge,
  resolveSafebooruThemeConfig,
  SAFEBOORU_PAGE_SIZE,
  SAFEBOORU_SITE_PRESET,
} from "./safebooru_contract";

test("NSH-24 Safebooru preset, General-only rating, URL, pagination and theme contracts", () => {
  expect(SAFEBOORU_SITE_PRESET.canonicalKey).toBe("safebooru");
  expect(SAFEBOORU_SITE_PRESET.providerId).toBe("gelbooru");
  expect(SAFEBOORU_SITE_PRESET.archetype).toBe("booru");
  expect(SAFEBOORU_SITE_PRESET.defaultMaxRating).toBe("GENERAL");
  expect(SAFEBOORU_SITE_PRESET.homeFeeds).toEqual(["latest"]);
  expect(SAFEBOORU_SITE_PRESET.sorts).toEqual([
    "date_desc",
    "date_asc",
    "score_desc",
    "updated_desc",
  ]);
  expect(SAFEBOORU_PAGE_SIZE).toBe(40);

  // Safebooru strictly coerces every rating token to `general`
  expect(normalizeSafebooruRating("safe")).toBe("general");
  expect(normalizeSafebooruRating("general")).toBe("general");
  expect(normalizeSafebooruRating("explicit")).toBe("general");
  expect(resolveSafebooruRatingBadge().code).toBe("G");

  expect(buildSafebooruPostUrl("sb-5201841")).toBe(
    "https://safebooru.org/index.php?page=post&s=view&id=5201841",
  );

  // Theme variants: Dark / Light / Energy
  expect(resolveSafebooruThemeConfig("dark").scheme).toBe("tonalSpot");
  expect(resolveSafebooruThemeConfig("dark").isDark).toBe(true);
  expect(resolveSafebooruThemeConfig("light").isDark).toBe(false);
  expect(resolveSafebooruThemeConfig("energy").scheme).toBe("vibrant");
  expect(resolveSafebooruThemeConfig("energy").contrast).toBe(0.25);

  // Grid metrics: Desktop vs Mobile
  const desktopGrid = computeSafebooruGridMetrics(960, false);
  const mobileGrid = computeSafebooruGridMetrics(390, true);
  expect(desktopGrid.columns).toBe(3);
  expect(mobileGrid.columns).toBe(2);
  expect(desktopGrid.cardWidth).toBeGreaterThan(mobileGrid.cardWidth);

  const items = [
    {
      id: "sb-1",
      characters: ["summer"],
      copyrights: ["original"],
      artistName: "a1",
      bookmarkCount: 10,
      cover: "c.png",
      tags: [{ name: "ocean", kind: "normal" as const }],
    },
    {
      id: "sb-2",
      characters: ["station"],
      copyrights: ["scenery"],
      artistName: "a2",
      bookmarkCount: 20,
      cover: "c.png",
      tags: [{ name: "train", kind: "normal" as const }],
    },
  ];
  expect(filterSafebooruItems(items, "", "all").length).toBe(2);
  expect(filterSafebooruItems(items, "", "original").length).toBe(1);
  expect(filterSafebooruItems(items, "train", "all").length).toBe(1);
  expect(filterSafebooruItems(items, "", "concept").length).toBe(0);

  const page1 = paginateSafebooruItems([1, 2, 3, 4, 5, 6], 1, 4);
  expect(page1.totalPages).toBe(2);
  expect(page1.hasPrev).toBe(false);
  expect(page1.hasNext).toBe(true);
  expect(page1.slice).toEqual([1, 2, 3, 4]);

  const page2 = paginateSafebooruItems([1, 2, 3, 4, 5, 6], 99, 4);
  expect(page2.page).toBe(2);
  expect(page2.hasPrev).toBe(true);
  expect(page2.hasNext).toBe(false);
  expect(page2.slice).toEqual([5, 6]);
});

test("NSH-24 Safebooru Showcase (Desktop/Mobile x Dark/Light/Energy, Search/Filter, Empty/Error, Pagination)", async () => {
  // 1. Desktop Dark (960x604 logical @ 2x = 1920x1208)
  const desktop = await open("./SafebooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Safebooru");
  expect(texts).toContain("Booru");
  expect(texts).toContain("General");
  expect(texts).toContain("最新");
  expect(texts).toContain("最高分");
  expect(texts).toContain("summer breeze · original");
  expect(texts).toContain("G");
  expect(texts).toContain("第 1 / 2 页 · 每页 40 条");
  await desktop.screenshot("nsh/safebooru_desktop_dark_latest.png");

  // 2. Layout switch (masonry <-> stream)
  await desktop.press("id:safebooru-action-layout");
  expect(desktop.texts()).toContain("信息流");
  await desktop.press("id:safebooru-action-layout");
  expect(desktop.texts()).toContain("瀑布流");

  // 3. Pagination boundary clamp: prev on 1/2 stays 1/2, next on 2/2 stays 2/2
  await desktop.press("id:safebooru-page-prev");
  expect(desktop.texts()).toContain("第 1 / 2 页 · 每页 40 条");
  await desktop.press("id:safebooru-page-next");
  expect(desktop.texts()).toContain("第 2 / 2 页 · 每页 40 条");
  await desktop.press("id:safebooru-page-next");
  expect(desktop.texts()).toContain("第 2 / 2 页 · 每页 40 条");
  await desktop.press("id:safebooru-page-prev");
  expect(desktop.texts()).toContain("第 1 / 2 页 · 每页 40 条");

  // 4. Category filter boundary -> concept triggers empty state -> reset
  await desktop.press("id:safebooru-filter-chip-concept");
  expect(desktop.texts()).toContain("暂无匹配的全年龄作品");
  await desktop.screenshot("nsh/safebooru_desktop_dark_empty.png");
  await desktop.press("id:safebooru-empty-reset");
  expect(desktop.texts()).toContain("summer breeze · original");

  // 5. Score ranking tab
  await desktop.press("id:safebooru-home-tab-score");
  expect(desktop.texts()).toContain("#1");
  await desktop.screenshot("nsh/safebooru_desktop_dark_score.png");

  // 6. Error state -> retry recovery
  await desktop.press("id:toggle-error-state");
  expect(desktop.texts()).toContain("Safebooru 请求失败");
  await desktop.screenshot("nsh/safebooru_desktop_dark_error.png");
  await desktop.press("id:safebooru-error-retry");
  expect(desktop.texts()).toContain("summer breeze · original");

  // 7. Desktop Light & Energy themes
  await desktop.press("id:safebooru-home-tab-latest");
  await desktop.press("id:toggle-theme-light");
  expect(desktop.texts()).toContain("浅色");
  await desktop.screenshot("nsh/safebooru_desktop_light_latest.png");

  await desktop.press("id:toggle-theme-energy");
  expect(desktop.texts()).toContain("Energy");
  await desktop.screenshot("nsh/safebooru_desktop_energy_latest.png");

  // 8. Mobile Dark / Light / Energy (390x806 logical)
  const mobile = await open("./SafebooruRealParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Safebooru");
  expect(mobileTexts).toContain("最新");
  expect(mobileTexts).toContain("最高分");
  await mobile.screenshot("nsh/safebooru_mobile_dark_latest.png");

  await mobile.press("id:toggle-theme-light");
  await mobile.screenshot("nsh/safebooru_mobile_light_latest.png");

  await mobile.press("id:toggle-theme-energy");
  await mobile.screenshot("nsh/safebooru_mobile_energy_latest.png");

  // 9. Exact 293x605 logical (@2x = 586x1210, matching Flutter 585x1209 baseline)
  const mobileExact = await open("./SafebooruRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });
  await mobileExact.press("id:toggle-compact");
  await mobileExact.screenshot("nsh/safebooru_mobile_dark_latest_293x605.png");
  await mobileExact.press("id:safebooru-filter-chip-concept");
  await mobileExact.screenshot("nsh/safebooru_mobile_dark_empty_293x605.png");

  // 10. R240G 1:1 Flutter Empty-State Parity Captures (Desktop 960x604 @2x, Mobile 293x605 @2x)
  const parityDesktop = await open("./SafebooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });
  await parityDesktop.press("id:toggle-parity-empty");
  expect(parityDesktop.texts()).toContain("No posts");
  await parityDesktop.screenshot("nsh/safebooru_r240g_desktop_empty_parity.png");

  const parityMobile = await open("./SafebooruRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });
  await parityMobile.press("id:toggle-compact");
  await parityMobile.press("id:toggle-parity-empty");
  expect(parityMobile.texts()).toContain("No posts");
  await parityMobile.screenshot("nsh/safebooru_r240g_mobile_empty_parity.png");
});
