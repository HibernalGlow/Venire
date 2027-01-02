import { expect, open, test } from "nsh/test";

test("NSH-80 R244J Desktop 1920x1209 dockedRight & floatingCenter parity", async () => {
  const app = await open("./Nsh80DetailSidebarParity.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  // 1. Desktop Dark + dockedRight expanded (default QuickStrip toolbar, no dial overlap)
  const texts = app.texts();
  expect(texts.some((t) => t.includes("红之森"))).toBe(true);
  expect(texts.some((t) => t.includes("dockedRight"))).toBe(true);
  await app.screenshot("nsh/nsh80_r244j_desktop_dockedRight_dark.png");

  // 2. Tap resize handle -> collapses cleanly
  await app.press("id:ptilo_sidebar_resize_handle");
  const collapsedTexts = app.texts();
  expect(collapsedTexts.some((t) => t.includes("collapsed"))).toBe(true);
  await app.screenshot("nsh/nsh80_r244j_desktop_dockedRight_collapsed_dark.png");

  // 3. Re-toggle back to floatingCenter for comparison with flutter_latest/ptilo/desktop/detail-dockedRight.png
  await app.press("id:toggle-mode");
  const floatTexts = app.texts();
  expect(floatTexts.some((t) => t.includes("floatingCenter"))).toBe(true);
  await app.screenshot("nsh/nsh80_r244j_desktop_floatingCenter_dark.png");
});

test("NSH-80 R244J Mobile 585x1209 narrow fallback", async () => {
  const app = await open("./Nsh80DetailSidebarParity.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });
  const texts = app.texts();
  expect(texts.some((t) => t.includes("红之森"))).toBe(true);
  await app.screenshot("nsh/nsh80_r244j_mobile_585x1209_dark.png");
});
