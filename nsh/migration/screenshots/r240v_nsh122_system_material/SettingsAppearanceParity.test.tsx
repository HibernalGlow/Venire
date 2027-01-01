import { expect, open, test } from "nsh/test";

test("NSH-122 appearance parity (R240V desktop & mobile Dark + desktop Light)", async () => {
  // Dark Desktop @2x -> 1920x1210 (matches FL 1920x1209)
  const darkDesktop = await open("./SettingsAppearanceDark.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });
  expect(darkDesktop.texts()).toContain("外观与详情");
  await darkDesktop.screenshot("nsh/settings_appearance_dark_desktop.png");

  // Dark Mobile @2x -> 586x1210 (matches FL 585x1209)
  const darkMobile = await open("./SettingsAppearanceDark.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });
  expect(darkMobile.texts()).toContain("外观与详情");
  await darkMobile.screenshot("nsh/settings_appearance_dark_mobile.png");

  // Light Desktop @2x -> 1920x1210
  const lightDesktop = await open("./SettingsAppearanceLight.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });
  expect(lightDesktop.texts()).toContain("外观与详情");
  await lightDesktop.screenshot("nsh/settings_appearance_light_desktop.png");
});
