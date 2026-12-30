import { expect, open, test } from "nsh/test";

test("PtiloLibraryPage real parity (Dark & Light)", async () => {
  const app = await open("./LibraryShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Default Dark view: standalone rail + header + mirror control card + masonry grid
  const darkTexts = app.texts();
  expect(darkTexts).toContain("收藏镜像");
  expect(darkTexts).toContain("公开收藏");
  expect(darkTexts).toContain("夕暮れの図書室");
  await app.screenshot("nsh/library_shell_dark.png");

  // 2. Light view
  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("收藏镜像");
  expect(lightTexts).toContain("夕暮れの図書室");
  await app.screenshot("nsh/library_shell_light.png");
});
