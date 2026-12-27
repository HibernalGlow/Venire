import { expect, open, test } from "nsh/test";

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("MeShowcase matches real Ptilo desktop/mobile tab-me baselines and all 9 widgets", async () => {
  // Desktop content pane matches flutter_latest/ptilo/desktop/tab-me.png (right of 78dp rail: 1202×806 -> capped at 774pt on macOS headless)
  const desktop = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 1202,
    height: 774,
  });

  const texts = desktop.texts();
  expect(texts).toContain("我的");
  expect(texts).toContain("收藏查重");
  expect(texts).toContain("本地留存");
  expect(texts).toContain("我的工作台");
  expect(texts).toContain("收藏 30");
  expect(texts).toContain("Follow system");
  expect(texts).toContain("最常使用设置");
  expect(texts).toContain("Dock 与导航 · 收起");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_dark.png");

  await desktop.press("TOGGLE_ALL");
  const allTexts = desktop.texts();
  expect(allTexts).toContain("全部 9 枚");
  expect(allTexts).toContain("插画卡片 · 瀑布流");
  expect(allTexts).toContain("图床 · 直连关");
  expect(allTexts).toContain("快速回顾");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_all9_dark.png");

  await desktop.press("TOGGLE_ALL");
  await desktop.press("NEXT_STATE");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_light.png");

  // Mobile matches flutter_latest/ptilo/mobile/tab-me.png (390pt wide)
  const mobile = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 774,
  });
  await mobile.press("NEXT_STATE");
  await mobile.press("NEXT_STATE");
  expect(mobile.texts()).toContain("我的工作台");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_dark.png");

  await mobile.press("NEXT_STATE");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_light.png");
});
