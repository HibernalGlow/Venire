import { expect, open, test } from "nsh/test";

test("QuickReview desktop 1920x1209 dark/light/options", async () => {
  const desktop = await open("./QuickReviewHarness.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  await new Promise((r) => setTimeout(r, 400));
  const texts = desktop.texts();
  console.log("DESKTOP_TEXTS:", JSON.stringify(texts.slice(0, 30)));
  console.log("DESKTOP_ERRORS:", JSON.stringify((desktop as any).errors?.() ?? []));
  await desktop.screenshot("nsh/quickreview_desktop_dark.png");
  expect(texts.length).toBeGreaterThan(0);
});

test("QuickReview mobile 585x1209 dark", async () => {
  const mobile = await open("./QuickReviewMobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });

  await new Promise((r) => setTimeout(r, 400));
  const texts = mobile.texts();
  console.log("MOBILE_TEXTS:", JSON.stringify(texts.slice(0, 30)));
  await mobile.screenshot("nsh/quickreview_mobile_dark.png");
  expect(texts.length).toBeGreaterThan(0);
});
