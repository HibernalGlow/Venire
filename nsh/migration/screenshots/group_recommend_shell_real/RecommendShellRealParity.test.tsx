import { expect, open, test } from "nsh/test";

test("PtiloRecommendPage real parity desktop 1440x966 (Dark & Light + interactions)", async () => {
  const desktop = await open("./RecommendShellRealParity.tsx", {
    platform: "macos",
    width: 1440,
    height: 966,
  });

  const texts = desktop.texts();
  expect(texts).toContain("推荐");
  expect(texts).toContain("今日排行榜");
  expect(texts).toContain("查看更多 >");
  expect(texts).toContain("#1");
  expect(texts).toContain("#2");
  expect(texts).toContain("#3");
  expect(texts).toContain("メイドケイちゃん");
  expect(texts).toContain("空崎ヒナ");
  expect(texts).toContain("1/3P");
  expect(texts).toContain("加载更多推荐作品");

  // Ready state must not clutter header with 预置数据 badge (1:1 Flutter)
  expect(texts).not.toContain("预置数据");

  await desktop.screenshot("nsh/recommend_desktop_dark.png");

  // Toggle Light theme
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/recommend_desktop_light.png");

  // Switch back to Dark and test Density Popover + Info Style live switch
  await desktop.press("id:toggle-theme");
  await desktop.press("切换布局与密度（当前多列瀑布流）");
  const afterDensity = desktop.texts();
  expect(afterDensity).toContain("画框信息密度：");
  expect(afterDensity).toContain("浮层信息");
  expect(afterDensity).toContain("下方信息栏");
  expect(afterDensity).toContain("纯图极简");
  await desktop.screenshot("nsh/recommend_desktop_density_popover.png");

  await desktop.press("画框信息密度：下方信息栏");
  expect(desktop.texts()).toContain("メイドケイちゃん");

  // Switch to Trending Tags tab
  await desktop.press("切换到热门标签");
  const tagsTexts = desktop.texts();
  expect(tagsTexts).toContain("#オリジナル");
  expect(tagsTexts).toContain("原创");
});

test("PtiloRecommendPage real parity mobile 585x960 (Dark & Light)", async () => {
  const mobile = await open("./RecommendShellMobileParity.tsx", {
    platform: "macos",
    width: 585,
    height: 960,
    safeArea: { bottom: 34 },
  });

  const texts = mobile.texts();
  expect(texts).toContain("Pixiv");
  expect(texts).toContain("今日排行榜");
  expect(texts).toContain("查看更多 >");
  expect(texts).toContain("女仆凯酱");
  expect(texts).toContain("空崎雏");
  expect(texts).not.toContain("预置数据");

  await mobile.screenshot("nsh/recommend_mobile_dark.png");

  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/recommend_mobile_light.png");
});
