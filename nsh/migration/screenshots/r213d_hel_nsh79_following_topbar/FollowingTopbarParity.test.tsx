import { expect, open, test } from "nsh/test";

test("NSH-79 following topbar desktop parity (Dark & Light)", async () => {
  const app = await open("./FollowingShellRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const darkTexts = app.texts();
  expect(darkTexts).toContain("关注动态");
  expect(darkTexts).toContain("按画师分组");
  expect(darkTexts).not.toContain("筛选");
  await app.screenshot("nsh/following_desktop_dark.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("关注动态");
  await app.screenshot("nsh/following_desktop_light.png");
});

test("NSH-79 following topbar mobile parity (Dark)", async () => {
  const app = await open("./FollowingTopbarMobileParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });

  const texts = app.texts();
  expect(texts).toContain("关注动态");
  expect(texts).toContain("按画师分组");
  await app.screenshot("nsh/following_mobile_dark.png");
});
