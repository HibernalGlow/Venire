import { expect, open, test } from "nsh/test";

test("NSH-37 R237R dynamic color & EnergyUI matrix captures (1920x1209 desktop & 585x1209 mobile)", async () => {
  // 1. ptiloSage Dark Desktop
  const darkDesktop = await open("./EntryDarkDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  const ddTexts = darkDesktop.texts().join(" | ");
  expect(ddTexts).toContain("preset=ptiloSage");
  expect(ddTexts).toContain("seed=#5D7A44");
  await darkDesktop.screenshot("nsh/ptiloSage_dark_desktop_1920x1209.png");

  // 2. Dynamic System Blue (#1A73E8) Dark Desktop
  await darkDesktop.press("preset-systemBlue");
  const sbTexts = darkDesktop.texts().join(" | ");
  expect(sbTexts).toContain("preset=system");
  expect(sbTexts).toContain("seed=#1A73E8");
  expect(sbTexts).toContain("source=systemAccent");
  await darkDesktop.screenshot("nsh/system_blue_dark_desktop_1920x1209.png");

  // 3. AMOLED Pure Black Dark Desktop
  await darkDesktop.press("preset-amoled");
  const amTexts = darkDesktop.texts().join(" | ");
  expect(amTexts).toContain("seed=#5D7A44");
  await darkDesktop.screenshot("nsh/amoled_dark_desktop_1920x1209.png");

  // 4. ptiloSage Dark Mobile
  const darkMobile = await open("./EntryDarkMobile.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
    safeArea: { bottom: 34 },
  });
  expect(darkMobile.texts().join(" | ")).toContain("preset=ptiloSage");
  await darkMobile.screenshot("nsh/ptiloSage_dark_mobile_585x1209.png");

  // 5. EnergyUI Dark Desktop
  const energyDarkDesktop = await open("./EntryEnergyDarkDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  expect(energyDarkDesktop.texts().join(" | ")).toContain("preset=energy");
  expect(energyDarkDesktop.texts().join(" | ")).toContain("seed=#3186FF");
  await energyDarkDesktop.screenshot("nsh/energy_dark_desktop_1920x1209.png");

  // 6. EnergyUI Light Desktop
  const energyLightDesktop = await open("./EntryEnergyLightDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  expect(energyLightDesktop.texts().join(" | ")).toContain("preset=energy");
  expect(energyLightDesktop.texts().join(" | ")).toContain("seed=#3186FF");
  await energyLightDesktop.screenshot("nsh/energy_light_desktop_1920x1209.png");

  // 7. EnergyUI Dark Mobile
  const energyDarkMobile = await open("./EntryEnergyDarkMobile.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
    safeArea: { bottom: 34 },
  });
  expect(energyDarkMobile.texts().join(" | ")).toContain("preset=energy");
  await energyDarkMobile.screenshot("nsh/energy_dark_mobile_585x1209.png");

  // 8. EnergyUI Light Mobile
  const energyLightMobile = await open("./EntryEnergyLightMobile.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
    safeArea: { bottom: 34 },
  });
  expect(energyLightMobile.texts().join(" | ")).toContain("preset=energy");
  await energyLightMobile.screenshot("nsh/energy_light_mobile_585x1209.png");
});
