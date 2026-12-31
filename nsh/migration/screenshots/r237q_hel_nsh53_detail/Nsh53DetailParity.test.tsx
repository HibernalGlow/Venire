import { expect, open, test } from "nsh/test";

test("R237Q NSH-53 Desktop 1920x1209 4 sidebar modes", async () => {
  const app = await open("./Nsh53DetailParity.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  await expect(app.getByTestId("ptilo_sidebar_docked_right")).toBeVisible();
  await app.screenshot("nsh/desktop_dockedRight_1920x1209.png");

  await app.getByTestId("ptilo_sidebar_mode_dockedLeft").tap();
  await expect(app.getByTestId("ptilo_sidebar_docked_left")).toBeVisible();
  await app.screenshot("nsh/desktop_dockedLeft_1920x1209.png");

  await app.getByTestId("ptilo_sidebar_mode_floatingCenter").tap();
  await expect(app.getByTestId("ptilo_sidebar_floating_center_panel")).toBeVisible();
  await app.screenshot("nsh/desktop_floatingCenter_1920x1209.png");

  await app.getByTestId("ptilo_sidebar_mode_fullFloating").tap();
  await expect(app.getByTestId("ptilo_sidebar_full_floating_panel")).toBeVisible();
  await app.screenshot("nsh/desktop_fullFloating_1920x1209.png");
});

test("R237Q NSH-53 Mobile 585x1209 narrow fallback", async () => {
  const app = await open("./Nsh53DetailParity.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });
  await app.screenshot("nsh/mobile_narrow_585x1209.png");
});
