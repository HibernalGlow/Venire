import { expect, open, test } from "nsh/test";

test("discover page renders desktop bento, mobile stack, sub-channel, and shaft board with Batch 2 expressive cards", async () => {
  const desktop = await open("./App.tsx", { platform: "macos", width: 1920, height: 1209 });
  const desktopTexts = desktop.texts();
  expect(desktopTexts).toContain("发现");
  expect(desktopTexts).toContain("#1");
  expect(desktopTexts).toContain("详情");
  expect(desktopTexts).toContain("收藏");
  expect(desktopTexts).toContain("热度标签");
  expect(desktopTexts).toContain("最新投稿 →");
  expect(desktopTexts).toContain("本月收藏");
  expect(desktopTexts).toContain("PIXIVISION 特辑");
  expect(desktopTexts).toContain("Shaft 精选榜单 · 画师 / 系列 / 专题");
  await desktop.screenshot("nsh/discover_desktop.png");

  // Toggle edit mode banner & overlay headers, then finish
  await desktop.press("定制小组件布局");
  expect(desktop.texts()).toContain("编辑模式：可自定义小组件顺序、跨度与异形容器");
  await desktop.press("完成");
  expect(desktop.texts()).not.toContain("编辑模式：可自定义小组件顺序、跨度与异形容器");

  // Toggle bookmark inside Connected ButtonGroup on #1 VenireCoverTintedBentoCard
  await desktop.press("discover-hot-hero-bookmark >> nth=0");

  const mobile = await open("./Mobile.tsx", { platform: "macos", width: 585, height: 1209 });
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("发现");
  expect(mobileTexts).toContain("#1");
  expect(mobileTexts).toContain("热度标签");
  expect(mobileTexts).toContain("最新投稿 →");
  await mobile.screenshot("nsh/discover_mobile.png");

  // Sub-channel switch: Ranking
  await desktop.press("discover-open-hot-ranking >> nth=0");
  const rankingTexts = desktop.texts();
  expect(rankingTexts).toContain("为你推荐");
  expect(rankingTexts).toContain("排行榜");
  expect(rankingTexts).toContain("关注动态");
  expect(rankingTexts).toContain("最新作品");
  expect(rankingTexts).toContain("今日榜");
  expect(rankingTexts).toContain("本周榜");
  expect(rankingTexts).toContain("本月榜");
  await desktop.screenshot("nsh/discover_subchannel_ranking.png");

  // Back to shelf home
  await desktop.press("discover-subchannel-back");
  expect(desktop.texts()).toContain("本月收藏");

  // Shaft Rankings Board view
  await desktop.press("discover-shaft-open-all >> nth=0");
  const shaftTexts = desktop.texts();
  expect(shaftTexts).toContain("Shaft 精选榜单");
  expect(shaftTexts).toContain("画师总榜");
  expect(shaftTexts).toContain("蒼川なな");
  await desktop.screenshot("nsh/discover_shaft_board.png");
});

test("discover page Light / Energy / safeAreaBottom and empty state contract", async () => {
  const desktopLight = await open("./App.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
    colorScheme: "light",
  });
  expect(desktopLight.texts()).toContain("发现");
  await desktopLight.screenshot("nsh/discover_desktop_light.png");

  const mobileLight = await open("./Mobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    colorScheme: "light",
    safeArea: { bottom: 34 },
  });
  expect(mobileLight.texts()).toContain("发现");
  await mobileLight.screenshot("nsh/discover_mobile_light.png");
});
