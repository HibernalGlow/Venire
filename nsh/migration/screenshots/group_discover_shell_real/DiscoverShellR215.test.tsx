import { expect, open, test } from "nsh/test";

test("PtiloDiscoverPage R215 desktop 1920x1209 (Dark & Light)", async () => {
  const app = await open("./DiscoverShellR215Desktop.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("全部");
  await app.screenshot("nsh/r215_discover_desktop_dark_1920x1209.png");

  await app.press("id:toggle-theme");
  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("全部");
  await app.screenshot("nsh/r215_discover_desktop_light_1920x1209.png");
});

test("PtiloDiscoverPage R215 mobile 585x1209 (Dark & Light)", async () => {
  const app = await open("./DiscoverShellR215Mobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });

  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("全部");
  await app.screenshot("nsh/r215_discover_mobile_dark_585x1209.png");

  await app.press("id:toggle-theme");
  expect(app.texts()).toContain("发现");
  expect(app.texts()).toContain("全部");
  await app.screenshot("nsh/r215_discover_mobile_light_585x1209.png");
});
