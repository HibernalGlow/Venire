import { expect, open, test } from "nsh/test";

test("NSH-6 R241J RunControls & Toolbar component parity (dark + light)", async () => {
  const app = await open("./LocalRankingControlsParity.tsx", {
    platform: "macos",
    width: 600,
    height: 180,
  });

  await new Promise((r) => setTimeout(r, 150));
  const texts = app.texts();
  expect(texts).toContain("星海幻想");
  expect(texts).toContain("暂停");
  expect(texts).toContain("收藏数 +1");
  expect(texts).toContain("本周");
  expect(texts).toContain("筛选 (2)");

  await app.screenshot("nsh/ptilo_local_ranking_dark.png");

  await app.press("toggle-theme");
  await new Promise((r) => setTimeout(r, 150));
  expect(app.texts()).toContain("theme:light");
  await app.screenshot("nsh/ptilo_local_ranking_light.png");
});
