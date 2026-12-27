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

test("Assembled Venire demo renders desktop shell with ~/.freya/ defaults & opens Bento detail", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });

  // Startup defaults follow ~/.freya/ (Pixiv homeTabName = RECOMMEND, sidebar collapsed)
  const texts = app.texts();
  expect(texts).toContain("推荐");
  expect(texts).toContain("发现");
  expect(texts).toContain("热度标签");
  expect(texts).toContain("当前最热");

  // Expand sidebar to verify workspace bubbles section
  await app.press("展开");
  expect(app.texts()).toContain("工作区气泡 (3)");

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
  expect(texts).toContain("推荐");
  expect(texts).toContain("发现");
  expect(texts).toContain("热度标签");
  expect(texts).toContain("当前最热");
  expect(texts).toContain("PX");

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

test("Assembled Venire demo opens Bento PtiloSearchBoardView (desktop 1180x760 & mobile 390x844)", async () => {
  // Desktop wide window
  const desk = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });
  await desk.press("搜索");
  const deskTexts = desk.texts();
  expect(deskTexts).toContain("图源");
  expect(deskTexts).toContain("Pixiv");
  expect(deskTexts).toContain("全部");
  expect(deskTexts).toContain("搜索小组件看板");
  expect(deskTexts).toContain("定制布局");
  expect(deskTexts).toContain("作品");
  expect(deskTexts).toContain("画师");
  expect(deskTexts).toContain("小说");
  expect(deskTexts).toContain("搜索历史与置顶");
  expect(deskTexts).toContain("尚未选择作品");
  await shot(desk, "../migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png");

  // Narrow / mobile responsive window
  const mob = await open("./App.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });
  const mobTextsInitial = mob.texts();
  expect(mobTextsInitial).toContain("推荐");
  await mob.press("搜索");
  const mobSearchTexts = mob.texts();
  expect(mobSearchTexts).toContain("搜索小组件看板");
  expect(mobSearchTexts).toContain("图源");
  expect(mobSearchTexts).toContain("作品");
  expect(mobSearchTexts).toContain("搜索历史与置顶");
  await shot(mob, "../migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png");
});

test("Assembled Venire demo opens embedded Wulfperl / Skwir sidebar tab", async () => {
  const desk = await open("./App.tsx", {
    platform: "macos",
    width: 1180,
    height: 760,
  });

  await desk.press("展开");
  expect(desk.texts()).toContain("Wulfperl");
  await desk.press("Wulfperl");
  const tabTexts = desk.texts();
  expect(tabTexts).toContain("Wulfperl / Skwir");
  expect(tabTexts).toContain("WULFPERL 位置与卷");
  expect(tabTexts).toContain("SKWIR 本地标签");
  await shot(desk, "../migration/screenshots/nsh_latest/assembled_demo_wulfperl_desktop_dark.png");
});
