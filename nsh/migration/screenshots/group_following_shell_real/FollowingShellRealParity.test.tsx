import { expect, open, test } from "nsh/test";

test("PtiloFollowingPage real parity (Dark & Light)", async () => {
  const app = await open("./FollowingShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Dark mode
  const darkTexts = app.texts();
  expect(darkTexts).toContain("关注动态");
  expect(darkTexts).toContain("推荐画师");
  expect(darkTexts).toContain("按画师分组");
  expect(darkTexts).toContain("今天");
  await app.screenshot("nsh/following_shell_dark.png");

  // 2. Light mode
  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("关注动态");
  expect(lightTexts).toContain("推荐画师");
  await app.screenshot("nsh/following_shell_light.png");
});
