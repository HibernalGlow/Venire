import { expect, open, test } from "nsh/test";

test("NSH-73 Desktop 1920x1209 Ugoira Player & AI Compare Viewer (Dark & Light + Interactions)", async () => {
  const desktop = await open("./Nsh73UgoiraAndCompareParity.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  const texts = desktop.texts();
  expect(texts.some((t) => t.includes("Ugoira Player"))).toBe(true);
  expect(texts.some((t) => t.includes("AI Compare Viewer"))).toBe(true);
  expect(texts.some((t) => t.includes("帧 2 / 6"))).toBe(true);
  expect(texts.some((t) => t.includes("原图 (50%)"))).toBe(true);

  await desktop.screenshot("nsh/nsh73_desktop_sage_dark.png");

  // Interactive check: Ugoira step frame
  await desktop.press("下一帧");
  expect(desktop.texts().some((t) => t.includes("帧 3 / 6"))).toBe(true);

  // Interactive check: AI Compare split preset 25% & 75%
  await desktop.press("id:ai_compare_preset_25");
  expect(desktop.texts().some((t) => t.includes("原图 (25%)"))).toBe(true);

  await desktop.press("id:ai_compare_preset_75");
  expect(desktop.texts().some((t) => t.includes("原图 (75%)"))).toBe(true);
  await desktop.screenshot("nsh/nsh73_desktop_sage_dark_split75.png");

  // Reset split back to 50%
  await desktop.press("id:ai_compare_reset_button");
  expect(desktop.texts().some((t) => t.includes("原图 (50%)"))).toBe(true);

  // Toggle Light theme
  await desktop.press("id:toggle-theme");
  await desktop.screenshot("nsh/nsh73_desktop_sage_light.png");
});

test("NSH-73 Mobile 585x1209 Ugoira Player & AI Compare Viewer (Dark & Light)", async () => {
  const mobile = await open("./Nsh73MobileParity.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });

  const texts = mobile.texts();
  expect(texts.some((t) => t.includes("帧 1 / 6"))).toBe(true);
  expect(texts.some((t) => t.includes("原图 (50%)"))).toBe(true);

  await mobile.screenshot("nsh/nsh73_mobile_sage_dark.png");

  await mobile.press("id:toggle-theme");
  await mobile.screenshot("nsh/nsh73_mobile_sage_light.png");
});
