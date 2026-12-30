import { expect, open, test } from "nsh/test";

test("QuickReviewShell real parity (Dark & Light + options panel)", async () => {
  const app = await open("./QuickReviewShellRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 720,
  });

  // 1. Default Dark view: single compact top bar + real covers + single centered bottom capsule
  const darkTexts = app.texts();
  expect(darkTexts).toContain("瀑布流");
  expect(darkTexts).toContain("第 1 批 · 已审 0");
  expect(darkTexts).toContain("暮色海平线");
  expect(darkTexts).toContain("晨曦云海");
  expect(darkTexts).toContain("选项面板");
  await app.screenshot("nsh/quick_review_shell_dark.png");

  // 2. Light view
  await app.press("id:toggle-theme");
  await app.screenshot("nsh/quick_review_shell_light.png");

  // 3. Open real QuickReviewOptionsContent panel (Light & Dark)
  await app.press("id:qr-shell-options-btn");
  const optionsTexts = app.texts();
  expect(optionsTexts).toContain("回顾设置");
  expect(optionsTexts).toContain("浏览与交互");
  await app.screenshot("nsh/quick_review_shell_options_light.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/quick_review_shell_options_dark.png");
});
