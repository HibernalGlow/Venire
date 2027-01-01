import { expect, open, test } from "nsh/test";

test("NSH-61 Rossi TopBar & BottomBar desktop 1280x800 dark and light captures", async () => {
  const dark = await open("./BarsDesktopDark.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });
  expect(dark.texts().length).toBeGreaterThan(0);
  await dark.screenshot("nsh/bars_desktop_dark_1280x800.png");

  const light = await open("./BarsDesktopLight.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });
  expect(light.texts().length).toBeGreaterThan(0);
  await light.screenshot("nsh/bars_desktop_light_1280x800.png");
});

test("NSH-61 Rossi TopBar & BottomBar mobile 585x900 and layout panel captures", async () => {
  const mobile = await open("./BarsMobileDark.tsx", {
    platform: "macos",
    width: 585,
    height: 900,
    safeArea: { top: 24, bottom: 20 },
  });
  expect(mobile.texts().length).toBeGreaterThan(0);
  await mobile.screenshot("nsh/bars_mobile_dark_585x900.png");

  const panel = await open("./BarsPanelLayoutDark.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });
  expect(panel.texts().length).toBeGreaterThan(0);
  await panel.screenshot("nsh/bars_panel_layout_1280x800.png");
});
