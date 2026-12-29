import { expect, open, test } from "nsh/test";

test("R65 Desktop 4 modes screenshots (dockedRight, dockedLeft, floatingCenter, fullFloating)", async () => {
  const app = await open("./SidebarModesRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  await expect(app.getByTestId("ptilo_sidebar_docked_right")).toBeVisible();
  await app.screenshot("nsh/desktop_dockedRight.png");

  await app.getByTestId("ptilo_sidebar_mode_dockedLeft").tap();
  await expect(app.getByTestId("ptilo_sidebar_docked_left")).toBeVisible();
  await app.screenshot("nsh/desktop_dockedLeft.png");

  await app.getByTestId("ptilo_sidebar_mode_floatingCenter").tap();
  await expect(app.getByTestId("ptilo_sidebar_floating_center_panel")).toBeVisible();
  await app.screenshot("nsh/desktop_floatingCenter.png");

  await app.getByTestId("ptilo_sidebar_mode_fullFloating").tap();
  await expect(app.getByTestId("ptilo_sidebar_full_floating_panel")).toBeVisible();
  await app.screenshot("nsh/desktop_fullFloating.png");
});

test("R65 Mobile narrow viewport fallback screenshot (292x604)", async () => {
  const app = await open("./SidebarModesRealParity.tsx", {
    platform: "macos",
    width: 292,
    height: 604,
  });
  await app.screenshot("nsh/mobile_narrow_fallback.png");
});
