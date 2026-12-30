import { expect, open, test } from "nsh/test";

test("QuickReview real parity (masonry / stack / social, Dark & Light)", async () => {
  const app = await open("./QuickReviewRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });

  // 1. masonry mode (default) - Dark & Light
  const masonryTexts = app.texts();
  expect(masonryTexts).toContain("快速回顾");
  expect(masonryTexts).toContain("暮色海平线");
  expect(masonryTexts).toContain("晨曦云海");
  await app.screenshot("nsh/quick_review_masonry_dark.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/quick_review_masonry_light.png");

  // 2. social mode - Light & Dark
  await app.press("id:mode-social");
  const socialTexts = app.texts();
  expect(socialTexts).toContain("暮色海平线");
  await app.screenshot("nsh/quick_review_social_light.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/quick_review_social_dark.png");

  // 3. stack mode - Dark & Light
  await app.press("id:mode-stack");
  const stackTexts = app.texts();
  expect(stackTexts).toContain("快速回顾 1 / 4");
  expect(stackTexts).toContain("暮色海平线");
  await app.screenshot("nsh/quick_review_stack_dark.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/quick_review_stack_light.png");
});
