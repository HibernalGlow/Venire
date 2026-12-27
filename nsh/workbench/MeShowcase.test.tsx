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

test("MeShowcase renders real ~/.Freya mePlacements and all 9 workbench widgets", async () => {
  const desktop = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 1120,
    height: 770,
  });

  const texts = desktop.texts();
  expect(texts).toContain("我的");
  expect(texts).toContain("白面鸮工房");
  expect(texts).toContain("我的工作台");
  expect(texts).toContain("收藏 128");
  expect(texts).toContain("Venire EnergyUI");
  expect(texts).toContain("Dock 导航");
  expect(texts).toContain("常用设置");
  expect(texts).toContain("关注画师");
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

  const mobile = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 770,
  });
  await mobile.press("NEXT_STATE");
  await mobile.press("NEXT_STATE");
  expect(mobile.texts()).toContain("我的工作台");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_dark.png");

  await mobile.press("NEXT_STATE");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_light.png");
});
