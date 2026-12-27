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

test("Assembled Venire demo renders desktop shell & opens Bento detail", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });

  const texts = app.texts();
  expect(texts).toContain("发现");
  expect(texts).toContain("热度标签");
  expect(texts).toContain("当前最热");
  expect(texts).toContain("工作区气泡 (3)");

  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_desktop_dark.png");

  // Open detail via sidebar bubble shortcut
  await app.press("WLOP");
  const detailTexts = app.texts();
  expect(detailTexts).toContain("作品详情");
  expect(detailTexts).toContain("收起详情");
  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_detail_dark.png");
});

test("Assembled Venire demo renders mobile responsive shell (390x844) & opens Bento detail", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });

  const texts = app.texts();
  expect(texts).toContain("发现");
  expect(texts).toContain("热度标签");
  expect(texts).toContain("当前最热");
  expect(texts).toContain("PT");

  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_mobile_dark.png");

  // Toggle light mode for comparison against Flutter mobile light golden
  await app.press("浅色");
  expect(app.texts()).toContain("深色");
  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_mobile_light.png");

  // Toggle back to dark & open detail page via first artwork card
  await app.press("深色");
  await app.press("晨雾中的白面鸮与玻璃花房");
  const detailTexts = app.texts();
  expect(detailTexts).toContain("作品详情");
  expect(detailTexts).toContain("收起详情");
  await shot(app, "../migration/screenshots/nsh_latest/assembled_demo_mobile_detail_dark.png");
});
