import { expect, open, test } from "nsh/test";

test("NSH-83 Rossi Reader desktop 1920x1208 (960x604 @2x) dark and light captures", async () => {
  const desktopDark = await open("./DesktopDark.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });
  const darkTexts = desktopDark.texts();
  console.log("[NSH-83] desktopDark texts count:", darkTexts.length, darkTexts.slice(0, 6));
  await desktopDark.screenshot("nsh/desktop_dark_1920x1208.png");
  expect(darkTexts.length).toBeGreaterThan(0);

  const desktopLight = await open("./DesktopLight.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });
  const lightTexts = desktopLight.texts();
  console.log("[NSH-83] desktopLight texts count:", lightTexts.length);
  await desktopLight.screenshot("nsh/desktop_light_1920x1208.png");
  expect(lightTexts.length).toBeGreaterThan(0);
});

test("NSH-83 Rossi Reader mobile 584x1208 (292x604 @2x) dark capture", async () => {
  const mobileDark = await open("./MobileDark.tsx", {
    platform: "macos",
    width: 292,
    height: 604,
    safeArea: { bottom: 34 },
  });
  const mobileTexts = mobileDark.texts();
  console.log("[NSH-83] mobileDark texts count:", mobileTexts.length);
  await mobileDark.screenshot("nsh/mobile_dark_584x1208.png");
  expect(mobileTexts.length).toBeGreaterThan(0);
});
