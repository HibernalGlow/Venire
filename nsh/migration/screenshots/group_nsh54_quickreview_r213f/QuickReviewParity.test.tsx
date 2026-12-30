import { expect, open, test } from "nsh/test";

test("QuickReview desktop 1920x1209 dark/light/options", async () => {
  const desktop = await open("./QuickReviewHarness.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  const texts = desktop.texts();
  expect(texts).toContain("瀑布流");
  expect(texts).toContain("天南星与医生");
  expect(texts).toContain("杀手");
  expect(texts).toContain("选项面板");

  await desktop.screenshot("nsh/quickreview_desktop_dark.png");

  // Open options panel
  await desktop.press("id:qr-shell-options-btn");
  await desktop.screenshot("nsh/quickreview_desktop_options.png");

  // Close options panel and toggle light theme
  await desktop.press("id:qr-shell-options-btn");
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/quickreview_desktop_light.png");
});

test("QuickReview mobile 585x1209 dark", async () => {
  const mobile = await open("./QuickReviewMobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });

  await mobile.screenshot("nsh/quickreview_mobile_dark.png");
});
