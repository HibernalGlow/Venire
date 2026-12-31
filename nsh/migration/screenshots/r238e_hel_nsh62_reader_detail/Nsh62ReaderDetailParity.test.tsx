import { expect, open, test } from "nsh/test";

test("R238E NSH-62 Desktop 1920x1209 4 sidebar modes", async () => {
  const app = await open("./Nsh62ReaderDetailParity.tsx", {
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

test("R238E NSH-62 Mobile 585x1209 fullscreen Predictive Back", async () => {
  const app = await open("./Nsh62ReaderDetailParity.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });
  await expect(app.getByTestId("reader-detail-mobile-fullscreen")).toBeVisible();
  await expect(app.getByTestId("reader-detail-predictive-back-btn")).toBeVisible();
  await app.screenshot("nsh/mobile_fullscreen_585x1209.png");
});
