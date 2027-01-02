import { expect, open, test } from "nsh/test";

test("NSH-40 Desktop 1280x800: Dark & Light polish audit screenshots", async () => {
  const app = await open("./Nsh40PolishParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  const texts = app.texts();
  console.log("DESKTOP_TEXTS_COUNT:", texts.length);
  expect(texts.some((t) => t.includes("NSH-40 跨页小细节打磨核验"))).toBe(true);
  await app.screenshot("nsh/desktop_polish_dark_1280x800.png");

  // Toggle dial expand and screenshot
  await app.press("id:qr-dial-expand-toggle");
  await app.screenshot("nsh/desktop_polish_dark_dial_open_1280x800.png");

  // Switch to light mode
  await app.press("id:nsh40-toggle-theme");
  await app.screenshot("nsh/desktop_polish_light_1280x800.png");
});

test("NSH-40 Mobile 390x844: Dark & Light polish audit screenshots", async () => {
  const app = await open("./Nsh40PolishParity.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });

  expect(app.texts().some((t) => t.includes("NSH-40 跨页小细节打磨核验"))).toBe(true);
  await app.screenshot("nsh/mobile_polish_dark_390x844.png");

  await app.press("id:nsh40-toggle-theme");
  await app.screenshot("nsh/mobile_polish_light_390x844.png");
});
