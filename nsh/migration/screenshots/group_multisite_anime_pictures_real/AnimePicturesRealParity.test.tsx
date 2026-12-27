import { expect, open, test } from "nsh/test";
import { resolveSiteHomeTabs } from "../../../packages/venire-ui/src/components/sites";
import { ANIME_PICTURES_SITE_PRESET } from "./AnimePicturesRealParity";

test("NSH-27 Anime-Pictures site home parity (Desktop & Mobile, Dark/Light, 2-Tab & No Date)", async () => {
  // 0. Declarative tab resolution matches `ptilo_site_top_tabs.dart` + `animePicturesQjsManifest`
  const resolvedTabs = resolveSiteHomeTabs(ANIME_PICTURES_SITE_PRESET);
  expect(resolvedTabs.map((t) => t.id)).toEqual(["latest", "score"]);
  expect(resolvedTabs[0].usesRankingLayout).toBe(false);
  expect(resolvedTabs[0].supportsDate).toBe(false);
  expect(resolvedTabs[1].usesRankingLayout).toBe(true);
  expect(resolvedTabs[1].supportsDate).toBe(false);

  // 1. Desktop Expressive Dark (1920x1209 @ 2x -> 960x604 logical)
  const desktop = await open("./AnimePicturesRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Anime-Pictures");
  expect(texts).toContain("Booru");
  // Exactly 2 tabs: 最新 & 最高分 (no 日榜/周榜/月榜/随机, no 日期 button)
  expect(texts).toContain("最新");
  expect(texts).toContain("最高分");
  expect(texts).not.toContain("日榜");
  expect(texts).not.toContain("随机");
  expect(texts).not.toContain("日期");
  // Desktop rail label for recommend is 首页
  expect(texts).toContain("首页");

  await desktop.screenshot("nsh/anime_pictures_desktop_dark_latest.png");

  // Switch to 最高分 tab -> ranking badges appear, still NO 日期 button
  await desktop.press("id:site-home-tab-score");
  const scoreTexts = desktop.texts();
  expect(scoreTexts).toContain("#1");
  expect(scoreTexts).not.toContain("日期");
  await desktop.screenshot("nsh/anime_pictures_desktop_dark_score.png");

  // 2. Mobile Expressive Dark (585x1209 @ 1.5x -> 390x806 logical)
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
});
