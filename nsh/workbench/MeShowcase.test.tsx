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

test("MeShowcase mirrors PtiloMePage desktop & mobile layout", async () => {
  const desktop = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 1020,
    height: 490,
  });

  const texts = desktop.texts();
  expect(texts).toContain("我的");
  expect(texts).toContain("白面鸮工房");
  expect(texts).toContain("推荐历史");
  expect(texts).toContain("收藏相似度");
  expect(texts).toContain("我的工作台");
  expect(texts).toContain("下载队列");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_dark.png");

  await desktop.press("NEXT_STATE");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_light.png");

  const mobile = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 670,
  });
  await mobile.press("NEXT_STATE");
  await mobile.press("NEXT_STATE");
  expect(mobile.texts()).toContain("我的工作台");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_dark.png");

  await mobile.press("NEXT_STATE");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_light.png");
});
