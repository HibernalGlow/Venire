import { expect, open, test } from "nsh/test";

test("PtiloLibraryPage history parity (Desktop & Mobile, Light & Dark)", async () => {
  const app = await open("./HistoryLightRealParity.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  // 1. Desktop Light
  const deskLightTexts = app.texts();
  expect(deskLightTexts).toContain("浏览历史");
  await app.screenshot("nsh/history_desktop_light.png");

  // 2. Desktop Dark (same size/state as Flutter desktop baseline library-history.png)
  await app.press("id:toggle-theme");
  await app.screenshot("nsh/history_desktop_dark.png");
});

test("PtiloLibraryPage history mobile parity (Light & Dark)", async () => {
  const app = await open("./HistoryLightRealParity.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });

  // Switch to compact viewport inside app
  await app.press("id:toggle-viewport");
  const mobLightTexts = app.texts();
  expect(mobLightTexts).toContain("浏览历史");
  await app.screenshot("nsh/history_mobile_light.png");

  // Mobile Dark (same size/state as Flutter mobile baseline library-history.png)
  await app.press("id:toggle-theme");
  await app.screenshot("nsh/history_mobile_dark.png");
});
