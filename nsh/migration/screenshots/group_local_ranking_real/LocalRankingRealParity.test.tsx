import { expect, open, test } from "nsh/test";

test("PtiloLocalRankingBoard real parity against flutter search-local.png", async () => {
  const app = await open("./LocalRankingRealParity.tsx", {
    platform: "macos",
    width: 1120,
    height: 752,
  });

  // Allow async preset & local_ranking.list hydration to settle
  await new Promise((resolve) => setTimeout(resolve, 250));

  const texts = app.texts();
  expect(texts).toContain("搜索");
  expect(texts).toContain("阿慈谷ヒフミ(レーシング)");
  expect(texts).toContain("立即更新");
  expect(texts).toContain("ヒフアズレーシング");
  expect(texts).toContain("#1");

  await app.screenshot("nsh/local_ranking_dark.png");
});

test("empty preset start collect button triggers local_ranking.collect with presetId and keeps preset selected", async () => {
  const app = await open("./LocalRankingRealParity.tsx", {
    platform: "macos",
    width: 1120,
    height: 752,
  });

  await new Promise((resolve) => setTimeout(resolve, 250));

  // Open preset picker and switch to empty preset "阿芙"
  await app.press("local_ranking_preset_strip_switch");
  await new Promise((resolve) => setTimeout(resolve, 100));
  await app.press("阿芙");
  await new Promise((resolve) => setTimeout(resolve, 200));

  expect(app.texts()).toContain("阿芙");
  expect(app.texts()).toContain("当前本地预设暂无作品");
  expect(app.texts()).toContain("开始采集");

  // Click primary collect button (mock rejects if presetId is missing)
  await app.press("ptilo_local_ranking_collect_btn");
  await new Promise((resolve) => setTimeout(resolve, 250));

  const afterTexts = app.texts();
  expect(afterTexts).toContain("阿芙");
  expect(afterTexts).toContain("Pixiv · 1 篇");
  expect(afterTexts).toContain("已扫 1 页 · 新增 1 篇");
  expect(afterTexts).toContain("阿芙采集测试作品");
  expect(afterTexts).toContain("已显示全部 1 篇");
});
