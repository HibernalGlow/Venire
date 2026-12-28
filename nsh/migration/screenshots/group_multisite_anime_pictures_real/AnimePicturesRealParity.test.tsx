import { expect, open, test } from "nsh/test";
import { resolveSiteHomeTabs } from "../../../packages/venire-ui/src/components/sites";
import {
  ANIME_PICTURES_PAGE_SIZE,
  ANIME_PICTURES_SAMPLE_ITEMS,
  ANIME_PICTURES_SITE_PRESET,
  resolveAnimePicturesCardTitle,
} from "./AnimePicturesRealParity";

test("NSH-27 Anime-Pictures contract, 2-Tab resolution & semantic card titles", () => {
  const resolvedTabs = resolveSiteHomeTabs(ANIME_PICTURES_SITE_PRESET);
  expect(resolvedTabs.map((t) => t.id)).toEqual(["latest", "score"]);
  expect(resolvedTabs[0].usesRankingLayout).toBe(false);
  expect(resolvedTabs[0].supportsDate).toBe(false);
  expect(resolvedTabs[1].usesRankingLayout).toBe(true);
  expect(resolvedTabs[1].supportsDate).toBe(false);

  expect(ANIME_PICTURES_SITE_PRESET.accentColor).toBe("");
  expect(ANIME_PICTURES_SAMPLE_ITEMS.length).toBeGreaterThan(ANIME_PICTURES_PAGE_SIZE);
  expect(resolveAnimePicturesCardTitle(ANIME_PICTURES_SAMPLE_ITEMS[0])).toContain(
    "ptilopsis",
  );
});

test("NSH-27 Desktop & Mobile parity across Dark/Light/Energy themes and layout toggle", async () => {
  // 1. Desktop Expressive Dark (1920x1209 @ 2x -> 960x604 logical)
  const desktop = await open("./AnimePicturesRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Anime-Pictures");
  expect(texts).toContain("Booru");
  expect(texts).toContain("最新");
  expect(texts).toContain("最高分");
  expect(texts).not.toContain("日榜");
  expect(texts).not.toContain("随机");
  expect(texts).not.toContain("日期");
  expect(texts).toContain("首页");
  expect(texts).toContain("瀑布");
  expect(texts).toContain("已显示 4 / 8 项");
  await desktop.screenshot("nsh/anime_pictures_desktop_dark_latest.png");

  // Switch to 最高分 tab -> ranking badges appear, still NO 日期 button
  await desktop.press("id:site-home-tab-score");
  const scoreTexts = desktop.texts();
  expect(scoreTexts).toContain("#1");
  expect(scoreTexts).not.toContain("日期");
  await desktop.screenshot("nsh/anime_pictures_desktop_dark_score.png");

  // Toggle layout masonry -> grid & switch to Light theme
  await desktop.press("id:toggle-layout");
  expect(desktop.texts()).toContain("网格");
  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("亮");
  await desktop.screenshot("nsh/anime_pictures_desktop_light_score.png");

  // Switch to Energy theme (Dark)
  await desktop.press("id:toggle-theme");
  await desktop.press("id:toggle-energy");
  expect(desktop.texts()).toContain("Energy");
  await desktop.screenshot("nsh/anime_pictures_desktop_energy_score.png");

  // 2. Mobile Expressive Dark / Light / Energy (585x1209 @ 1.5x -> 390x806 logical)
  const mobile = await open("./AnimePicturesRealParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Anime-Pictures");
  expect(mobileTexts).toContain("最新");
  expect(mobileTexts).toContain("最高分");
  expect(mobileTexts).toContain("首页");
  await mobile.screenshot("nsh/anime_pictures_mobile_dark_latest.png");

  await mobile.press("id:toggle-theme");
  expect(mobile.texts()).toContain("亮");
  await mobile.screenshot("nsh/anime_pictures_mobile_light_latest.png");

  await mobile.press("id:toggle-theme");
  await mobile.press("id:toggle-energy");
  expect(mobile.texts()).toContain("Energy");
  await mobile.screenshot("nsh/anime_pictures_mobile_energy_latest.png");
});

test("NSH-27 Tag filter chips, empty state, error retry & pagination boundaries", async () => {
  const app = await open("./AnimePicturesRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  // Pagination: load more reveals all 8 items and shows disabled 已显示全部
  expect(app.texts()).toContain("已显示 4 / 8 项");
  await app.press("id:btn-load-more");
  expect(app.texts()).toContain("已显示 8 / 8 项");
  expect(app.texts()).toContain("已显示全部");

  // Filter chip narrows list
  await app.press("id:filter-chip-landscape");
  expect(app.texts()).toContain("已显示 2 / 2 项");
  expect(app.texts()).toContain("已显示全部");

  // Empty state -> reset restores ready state
  await app.press("id:toggle-state-empty");
  expect(app.texts()).toContain("暂无匹配作品");
  await app.press("id:btn-empty-reset");
  expect(app.texts()).toContain("已显示 4 / 8 项");

  // Error state -> retry recovers ready state
  await app.press("id:toggle-state-error");
  expect(app.texts()).toContain("加载失败");
  await app.press("id:btn-error-retry");
  expect(app.texts()).toContain("已显示 4 / 8 项");
});
