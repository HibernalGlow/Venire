import { expect, open, test } from "nsh/test";
import {
  buildGelbooruPostUrl,
  filterGelbooruItems,
  GELBOORU_PAGE_SIZE,
  GELBOORU_SITE_PRESET,
  normalizeGelbooruRating,
  paginateGelbooruItems,
} from "./gelbooru_contract";

test("NSH-20 Gelbooru preset & rating/pagination contracts align with Dart manifest", () => {
  expect(GELBOORU_SITE_PRESET.canonicalKey).toBe("gelbooru");
  expect(GELBOORU_SITE_PRESET.providerId).toBe("gelbooru_dapi");
  expect(GELBOORU_SITE_PRESET.homeFeeds).toEqual(["latest"]);
  expect(GELBOORU_SITE_PRESET.sorts).toEqual([
    "date_desc",
    "date_asc",
    "score_desc",
    "updated_desc",
    "random",
  ]);
  expect(GELBOORU_PAGE_SIZE).toBe(42);

  // `safe` aliases to `general` per ptilo_qjs_gelbooru.dart
  expect(normalizeGelbooruRating("safe")).toBe("general");
  expect(normalizeGelbooruRating("G")).toBe("general");
  expect(normalizeGelbooruRating("S")).toBe("sensitive");
  expect(normalizeGelbooruRating("Q")).toBe("questionable");
  expect(normalizeGelbooruRating("E")).toBe("explicit");

  expect(buildGelbooruPostUrl("gb-10428191")).toBe(
    "https://gelbooru.com/index.php?page=post&s=view&id=10428191",
  );

  const items = [
    {
      id: "1",
      characters: ["a"],
      copyrights: ["orig"],
      artistName: "u1",
      bookmarkCount: 10,
      cover: "c.png",
      ratingBadge: "G",
    },
    {
      id: "2",
      characters: ["b"],
      copyrights: ["orig"],
      artistName: "u2",
      bookmarkCount: 20,
      cover: "c.png",
      ratingBadge: "Q",
    },
  ];
  expect(filterGelbooruItems(items, "", "all").length).toBe(2);
  expect(filterGelbooruItems(items, "", "general").length).toBe(1);
  expect(filterGelbooruItems(items, "", "explicit").length).toBe(0);

  const page1 = paginateGelbooruItems([1, 2, 3, 4, 5, 6], 1, 4);
  expect(page1.totalPages).toBe(2);
  expect(page1.hasPrev).toBe(false);
  expect(page1.hasNext).toBe(true);
  expect(page1.slice).toEqual([1, 2, 3, 4]);

  const page2 = paginateGelbooruItems([1, 2, 3, 4, 5, 6], 99, 4);
  expect(page2.page).toBe(2);
  expect(page2.hasPrev).toBe(true);
  expect(page2.hasNext).toBe(false);
  expect(page2.slice).toEqual([5, 6]);
});

test("NSH-20 Gelbooru Showcase (Desktop/Mobile Dark & Light, Rating Filter, Empty/Error, Pagination)", async () => {
  // 1. Desktop Dark (960x604 logical @ 2x = 1920x1208)
  const desktop = await open("./GelbooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Gelbooru");
  expect(texts).toContain("Booru");
  expect(texts).toContain("最新");
  expect(texts).toContain("最高分");
  expect(texts).toContain("随机");
  expect(texts).not.toContain("日榜");
  expect(texts).not.toContain("周榜");
  expect(texts).not.toContain("月榜");
  expect(texts).not.toContain("最多收藏");
  expect(texts).not.toContain("日期");
  expect(texts).toContain("moonlight study · original");
  expect(texts).toContain("第 1 / 2 页 · 每页 42 条");
  await desktop.screenshot("nsh/gelbooru_desktop_dark_latest.png");

  // 2. Layout switch (masonry <-> stream)
  await desktop.press("id:site-action-layout");
  expect(desktop.texts()).toContain("信息流");
  await desktop.press("id:site-action-layout");
  expect(desktop.texts()).toContain("瀑布流");

  // 3. Pagination next -> prev
  await desktop.press("id:gelbooru-page-next");
  expect(desktop.texts()).toContain("第 2 / 2 页 · 每页 42 条");
  await desktop.press("id:gelbooru-page-prev");
  expect(desktop.texts()).toContain("第 1 / 2 页 · 每页 42 条");

  // 4. Rating filter boundary -> Explicit triggers empty state -> reset
  await desktop.press("id:gelbooru-rating-chip-explicit");
  expect(desktop.texts()).toContain("Nobody here but us chickens!");
  await desktop.screenshot("nsh/gelbooru_desktop_dark_empty.png");
  await desktop.press("id:gelbooru-empty-reset");
  expect(desktop.texts()).toContain("moonlight study · original");

  // 5. Score & Random tabs (still no date picker)
  await desktop.press("id:site-home-tab-score");
  expect(desktop.texts()).toContain("#1");
  expect(desktop.texts()).not.toContain("日期");
  await desktop.screenshot("nsh/gelbooru_desktop_dark_score.png");

  await desktop.press("id:site-home-tab-random");
  expect(desktop.texts()).not.toContain("日期");
  await desktop.screenshot("nsh/gelbooru_desktop_dark_random.png");

  // 6. Error state -> retry recovery
  await desktop.press("id:toggle-error-state");
  expect(desktop.texts()).toContain("Gelbooru 请求失败");
  await desktop.press("id:gelbooru-error-retry");
  expect(desktop.texts()).toContain("moonlight study · original");

  // 7. Desktop Light
  await desktop.press("id:site-home-tab-latest");
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/gelbooru_desktop_light_latest.png");

  // 8. Mobile Dark & Light (293x604 logical @ 2x = 586x1208, matching Flutter 585x1209)
  const mobile = await open("./GelbooruRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  await mobile.press("id:harness-reset-state");
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Gelbooru");
  expect(mobileTexts).toContain("最新");
  expect(mobileTexts).toContain("最高分");
  expect(mobileTexts).toContain("随机");
  await mobile.screenshot("nsh/gelbooru_mobile_dark_latest.png");

  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/gelbooru_mobile_light_latest.png");
});
