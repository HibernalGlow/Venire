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

test("MeShowcase renders desktop & mobile headers and download strips", async () => {
  const desktop = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 760,
    height: 520,
  });

  const texts = desktop.texts();
  expect(texts).toContain("白面鸮工房");
  expect(texts).toContain("已登录");
  expect(texts).toContain("BooruFlow");
  expect(texts).toContain("匿名浏览");
  expect(texts).toContain("重试");
  expect(texts).toContain("打开");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_dark.png");

  await desktop.press("NEXT_STATE");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_light.png");

  const mobile = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 580,
  });
  await mobile.press("NEXT_STATE");
  await mobile.press("NEXT_STATE");
  expect(mobile.texts()).toContain("我的 · 移动端");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_dark.png");

  await mobile.press("NEXT_STATE");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_light.png");
});
