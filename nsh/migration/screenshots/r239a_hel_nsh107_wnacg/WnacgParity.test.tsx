import { expect, open, test } from "nsh/test";

test("R239A WNACG detail, comments and search desktop 1920x1209 dark and light captures", async () => {
  const desktopDark = await open("./DesktopDark.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });
  expect(desktopDark.texts().length).toBeGreaterThan(0);
  await desktopDark.screenshot("nsh/desktop_dark_1920x1209.png");

  const desktopLight = await open("./DesktopLight.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });
  expect(desktopLight.texts().length).toBeGreaterThan(0);
  await desktopLight.screenshot("nsh/desktop_light_1920x1209.png");
});

test("R239A WNACG detail, comments and search mobile 585x1209 dark capture", async () => {
  const mobileDark = await open("./MobileDark.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });
  expect(mobileDark.texts().length).toBeGreaterThan(0);
  await mobileDark.screenshot("nsh/mobile_dark_585x1209.png");
});
