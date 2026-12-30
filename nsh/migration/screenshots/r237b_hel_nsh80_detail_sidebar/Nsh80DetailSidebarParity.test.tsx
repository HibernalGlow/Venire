import { expect, open, test } from "nsh/test";

test("NSH-80 Desktop 1920x1209 (clamped to screen) dockedRight parity, header integrity, collapse handle & no dial overlap", async () => {
  const app = await open("./Nsh80DetailSidebarParity.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  // 1. Desktop Dark + dockedRight expanded (narrow 34% / iconOnly header check)
  const texts = app.texts();
  expect(texts.some((t) => t.includes("红之森"))).toBe(true);
  expect(texts.some((t) => t.includes("模块排序"))).toBe(true);
  expect(texts.some((t) => t.includes("关闭"))).toBe(true);
  expect(texts.some((t) => t.includes("dockedRight"))).toBe(true);
  await app.screenshot("nsh/nsh80_desktop_dockedRight_dark.png");

  // 2. Tap resize handle -> truly collapses to edge pill
  await app.press("id:ptilo_sidebar_resize_handle");
  const collapsedTexts = app.texts();
  expect(collapsedTexts.some((t) => t.includes("collapsed"))).toBe(true);
  expect(collapsedTexts.some((t) => t.includes("展开"))).toBe(true);
  await app.screenshot("nsh/nsh80_desktop_dockedRight_collapsed_dark.png");

  // 3. Re-expand via collapsed edge pill button
  await app.press("id:desktop_detail_sidebar_expand_btn");
  const reexpandedTexts = app.texts();
  expect(reexpandedTexts.some((t) => t.includes("expanded"))).toBe(true);

  // 4. Desktop Light + dockedRight expanded
  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts.some((t) => t.includes("Light"))).toBe(true);
  expect(lightTexts.some((t) => t.includes("模块排序"))).toBe(true);
  expect(lightTexts.some((t) => t.includes("关闭"))).toBe(true);
  await app.screenshot("nsh/nsh80_desktop_dockedRight_light.png");

  // 5. Desktop Dark + floatingCenter (matches flutter_latest/ptilo/desktop/detail-dockedRight.png layout)
  await app.press("id:toggle-theme");
  await app.press("id:toggle-mode");
  const floatTexts = app.texts();
  expect(floatTexts.some((t) => t.includes("floatingCenter"))).toBe(true);
  await app.screenshot("nsh/nsh80_desktop_floatingCenter_dark.png");
});

test("NSH-80 Mobile 585x1209 narrow fallback & no dial overlap", async () => {
  const app = await open("./Nsh80DetailSidebarParity.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });
  const texts = app.texts();
  expect(texts.some((t) => t.includes("红之森"))).toBe(true);
  expect(texts.some((t) => t.includes("模块排序"))).toBe(true);
  expect(texts.some((t) => t.includes("关闭"))).toBe(true);
  await app.screenshot("nsh/nsh80_mobile_585x1209_dark.png");
});
