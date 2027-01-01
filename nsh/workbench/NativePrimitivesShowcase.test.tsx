import { expect, open, test } from "nsh/test";

test("NSH-70 native primitives desktop showcase renders all 6 capabilities", async () => {
  const win = await open("./NativePrimitivesShowcase.tsx", {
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

  // Trigger native zoomTo & pull-to-refresh & lock toggle
  await win.press("id:nsh70_toggle_zoom_btn");
  expect(win.texts()).toContain("缩放比例: 2.5x");

  await win.press("id:nsh70_trigger_refresh_btn");
  expect(win.texts()).toContain("刷新 (1)");

  await win.press("id:nsh70_toggle_lock_btn");
  expect(win.texts()).toContain("已锁定布局");

  // Select a swatch in ColorPicker panel
  await win.press("id:color_swatch_6750A4");

  await win.screenshot("../migration/screenshots/nsh70_r240g/native_primitives_desktop.png");
});

test("NSH-70 native primitives mobile viewport renders cleanly", async () => {
  const mobile = await open("./NativePrimitivesShowcase.tsx", {
    platform: "macos",
    width: 585,
    height: 960,
    safeArea: { bottom: 34 },
  });

  const texts = mobile.texts();
  expect(texts).toContain("NSH-70 原生能力验证面板");
  expect(texts).toContain("今日更新");
  expect(texts).toContain("NSH 原生能力已就绪");

  await mobile.screenshot("../migration/screenshots/nsh70_r240g/native_primitives_mobile.png");
});
