import { expect, open, test } from "nsh/test";

test("PtiloSettingsPage real parity Light (r219b desktop & mobile)", async () => {
  // Desktop @2x -> 1920x1210 (matches FL 1920x1209)
  const desktop = await open("./SettingsShellLightR215.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });
  const dTexts = desktop.texts();
  expect(dTexts).toContain("外观与详情");
  await desktop.screenshot("nsh/r219b/settings_shell_light_desktop.png");

  // Mobile @2x -> 586x1210 (matches FL 585x1209)
  const mobile = await open("./SettingsShellLightR215.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });
  const mTexts = mobile.texts();
  expect(mTexts).toContain("外观与详情");
  await mobile.screenshot("nsh/r219b/settings_shell_light_mobile.png");
});
