import { expect, open, test } from "nsh/test";

test("NSH-26 Rule34 site home parity (Desktop 1920x1209 & Mobile 585x1209 ratio, Tabs & Ranking)", async () => {
  // 1. Desktop Expressive Dark (960x604 @2x -> 1920x1208, matching 1920x1209 target)
  const desktop = await open("./Rule34RealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Rule34");
  expect(texts).toContain("Booru");
  // Rule34 has exactly 2 declarative tabs: 最新 (latest) & 最高分 (score)
  expect(texts).toContain("最新");
  expect(texts).toContain("最高分");
  expect(texts).not.toContain("日榜");
  expect(texts).not.toContain("周榜");
  expect(texts).not.toContain("月榜");
  expect(texts).not.toContain("随机");
  expect(texts).not.toContain("日期");
  // Booru semantic titles
  expect(texts).toContain("frieren, fern · sousou no frieren");
  expect(texts).toContain("hatsune miku · vocaloid");

  await desktop.screenshot("nsh/rule34_desktop_dark_latest.png");

  // Switch to Score ranking tab -> rank badges appear, still no date picker
  await desktop.press("id:site-home-tab-score");
  const scoreTexts = desktop.texts();
  expect(scoreTexts).toContain("#1");
  expect(scoreTexts).not.toContain("日期");
  await desktop.screenshot("nsh/rule34_desktop_dark_score.png");

  // 2. Mobile Expressive Dark (585x1209 ratio -> 390x806 logical)
  const mobile = await open("./Rule34RealParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Rule34");
  expect(mobileTexts).toContain("最新");
  expect(mobileTexts).toContain("最高分");
  await mobile.screenshot("nsh/rule34_mobile_dark_latest.png");
});
