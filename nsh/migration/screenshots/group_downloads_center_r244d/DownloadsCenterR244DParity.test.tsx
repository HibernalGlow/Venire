import { expect, open, test } from "nsh/test";

test("PtiloDownloadCenter R244D parity (Dark/Light, Desktop 1280x800 & Mobile 390x800)", async () => {
  const desktop = await open("./DownloadsCenterR244DParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });
  expect(desktop.texts()).toContain("下载中心");
  await desktop.screenshot("nsh/downloads_center_dark_desktop.png");

  await desktop.press("id:toggle-theme");
  expect(desktop.texts()).toContain("下载中心");
  await desktop.screenshot("nsh/downloads_center_light_desktop.png");

  const mobile = await open("./DownloadsCenterR244DParity.tsx", {
    platform: "macos",
    width: 390,
    height: 800,
  });
  await mobile.press("id:toggle-width");
  expect(mobile.texts()).toContain("下载中心");
  await mobile.screenshot("nsh/downloads_center_dark_mobile.png");

  await mobile.press("id:toggle-theme");
  expect(mobile.texts()).toContain("下载中心");
  await mobile.screenshot("nsh/downloads_center_light_mobile.png");
});
