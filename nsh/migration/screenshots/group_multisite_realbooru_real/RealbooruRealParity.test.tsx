import { expect, open, test } from "nsh/test";

test("NSH-25 Realbooru site home parity (Desktop 1920x1209 ratio & Mobile 585x1209 ratio)", async () => {
  // 1. Desktop Expressive Dark (960x604 logical @ 2x = 1920x1208 -> 1920x1209 target)
  const desktop = await open("./RealbooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("Realbooru");
  expect(texts).toContain("Booru");
  // Exactly 2 declarative tabs from realbooruQjsManifest: latest + score
  expect(texts).toContain("最新");
  expect(texts).toContain("最高分");
  expect(texts).not.toContain("日榜");
  expect(texts).not.toContain("周榜");
  expect(texts).not.toContain("月榜");
  expect(texts).not.toContain("随机");
  expect(texts).not.toContain("日期");

  // Semantic Booru titles
  expect(texts).toContain("portrait study · photography");
  expect(texts).toContain("city rain · street photo");

  await desktop.screenshot("nsh/realbooru_desktop_dark_latest.png");

  // Switch to Score ranking tab -> rank badges appear, still no date picker
  await desktop.press("id:site-home-tab-score");
  const scoreTexts = desktop.texts();
  expect(scoreTexts).toContain("#1");
  expect(scoreTexts).not.toContain("日期");
  await desktop.screenshot("nsh/realbooru_desktop_dark_score.png");

  // Switch to Light theme
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/realbooru_desktop_light_score.png");

  // 2. Mobile Expressive Dark (585x1209 @ 1.5x -> 390x806 logical)
  const mobile = await open("./RealbooruRealParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });
  await mobile.press("id:toggle-compact");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("Realbooru");
  expect(mobileTexts).toContain("最新");
  expect(mobileTexts).toContain("最高分");
  await mobile.screenshot("nsh/realbooru_mobile_dark_latest.png");
});
