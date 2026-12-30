import { expect, open, test } from "nsh/test";

test("PtiloLibraryPage mobile real parity (Dark & Light)", async () => {
  const app = await open("./LibraryShellRealMobileParity.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });

  const darkTexts = app.texts();
  expect(darkTexts).toContain("收藏镜像");
  expect(darkTexts).toContain("公开收藏");
  expect(darkTexts).toContain("夕暮れの図書室");
  await app.screenshot("nsh/library_shell_mobile_dark.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("收藏镜像");
  expect(lightTexts).toContain("夕暮れの図書室");
  await app.screenshot("nsh/library_shell_mobile_light.png");
});
