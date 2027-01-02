import { expect, open, test } from "nsh/test";

test("NSH-70 native primitives desktop 1280x760 renders & interacts with all 6 primitives", async () => {
  const win = await open("./App.tsx", {
    platform: "macos",
    width: 1280,
    height: 760,
  });

  const texts = win.texts();
  expect(texts).toContain("NSH-70 原生能力验证面板");
  expect(texts).toContain("今日更新");
  expect(texts).toContain("本周精选");
  expect(texts).toContain("夕阳下的海滨车站");
  expect(texts).toContain("作品 #1042（可拖拽）");
  expect(texts).toContain("目录");
  expect(texts).toContain("阅读器");
  expect(texts).toContain("NSH 原生能力已就绪");

  await win.press("id:nsh70_toggle_zoom_btn");
  expect(win.texts()).toContain("缩放比例: 2.5x");

  await win.press("id:nsh70_trigger_refresh_btn");
  expect(win.texts()).toContain("刷新 (1)");

  await win.press("id:nsh70_toggle_lock_btn");
  expect(win.texts()).toContain("已锁定布局");

  await win.press("id:color_swatch_6750A4");

  await win.screenshot("native_primitives_desktop.png");
});

test("NSH-70 native primitives mobile 585x960 renders cleanly", async () => {
  const mobile = await open("./App.tsx", {
    platform: "macos",
    width: 585,
    height: 960,
    safeArea: { bottom: 34 },
  });

  const texts = mobile.texts();
  expect(texts).toContain("NSH-70 原生能力验证面板");
  expect(texts).toContain("今日更新");
  expect(texts).toContain("NSH 原生能力已就绪");

  await mobile.screenshot("native_primitives_mobile.png");
});

test("NSH-70 PtiloDetailMedia native zoom & nsh/base Toast desktop + mobile", async () => {
  const desktop = await open("./DetailAndBubbleHarness.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });
  expect(desktop.texts()).toContain("已加入后台下载队列");
  await desktop.screenshot("detail_bubble_desktop_1920x1209.png");

  const mobile = await open("./DetailAndBubbleHarness.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });
  expect(mobile.texts()).toContain("已加入后台下载队列");
  await mobile.screenshot("detail_bubble_mobile_585x1209.png");
});
