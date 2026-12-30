import { expect, open, test } from "nsh/test";

test("NSH-79 desktop dark parity (960x604 @2x = 1920x1208)", async () => {
  const app = await open("./FollowingDesktopDark.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = app.texts();
  expect(texts).toContain("关注动态");
  expect(texts).toContain("按画师分组");
  expect(texts).not.toContain("筛选");
  await app.screenshot("nsh/following_desktop_dark.png");
});

test("NSH-79 desktop light parity (960x604 @2x = 1920x1208)", async () => {
  const app = await open("./FollowingDesktopLight.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = app.texts();
  expect(texts).toContain("关注动态");
  expect(texts).toContain("按画师分组");
  expect(texts).not.toContain("筛选");
  await app.screenshot("nsh/following_desktop_light.png");
});

test("NSH-79 mobile dark parity (390x806 @2x = 780x1612)", async () => {
  const app = await open("./FollowingMobileDark.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });

  const texts = app.texts();
  expect(texts).toContain("关注动态");
  expect(texts).toContain("按画师分组");
  await app.screenshot("nsh/following_mobile_dark.png");
});
