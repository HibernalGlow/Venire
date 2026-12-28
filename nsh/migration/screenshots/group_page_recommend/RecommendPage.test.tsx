import { expect, open, test } from "nsh/test";

test("PtiloRecommendPage renders desktop 1920x1209 with ranking strip, masonry grid, and paging", async () => {
  const desktop = await open("./App.tsx", { platform: "macos", width: 1920, height: 1209 });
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

  await desktop.screenshot("nsh/recommend_desktop.png");
});

test("PtiloRecommendPage renders mobile 585x1209 with compact header, ranking strip, and 2-col masonry", async () => {
  const mobile = await open("./Mobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });
  const texts = mobile.texts();

  expect(texts).toContain("Pixiv");
  expect(texts).toContain("今日排行榜");
  expect(texts).toContain("查看更多 >");
  expect(texts).toContain("女仆凯酱");
  expect(texts).toContain("空崎雏");
  expect(texts).toContain("加载更多推荐作品");

  await mobile.screenshot("nsh/recommend_mobile.png");
});

test("PtiloRecommendPage supports density switcher, history drawer, and trending tags tab", async () => {
  const app = await open("./App.tsx", { platform: "macos", width: 1920, height: 1209 });

  // Open density popover via header button
  await app.press("切换布局与密度");
  const afterDensity = app.texts();
  expect(afterDensity).toContain("画框信息密度:");
  expect(afterDensity).toContain("浮层信息");
  expect(afterDensity).toContain("下方信息栏");
  expect(afterDensity).toContain("纯图极简");

  // Toggle to below metadata style
  await app.press("下方信息栏");
  expect(app.texts()).toContain("メイドケイちゃん");

  // Open recommendation history drawer via footer batch pill
  await app.press("推荐批次历史");
  expect(app.texts()).toContain("今日推荐 · 插画批次");

  // Switch to Trending Tags tab
  await app.press("热门标签");
  expect(app.texts()).toContain("#オリジナル");
  expect(app.texts()).toContain("原创");
});

test("PtiloRecommendPage renders light theme across desktop and mobile", async () => {
  const desktopLight = await open("./App.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "light",
  });
  expect(desktopLight.texts()).toContain("推荐");
  await desktopLight.screenshot("nsh/recommend_desktop_light.png");

  const mobileLight = await open("./Mobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    colorScheme: "light",
    safeArea: { bottom: 34 },
  });
  expect(mobileLight.texts()).toContain("Pixiv");
  await mobileLight.screenshot("nsh/recommend_mobile_light.png");
});
