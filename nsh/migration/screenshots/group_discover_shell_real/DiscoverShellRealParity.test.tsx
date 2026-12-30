import { expect, open, test } from "nsh/test";

test("PtiloDiscoverPage real parity (Dark & Light)", async () => {
  const app = await open("./DiscoverShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Default Dark view
  const darkTexts = app.texts();
  expect(darkTexts).toContain("发现");
  expect(darkTexts).toContain("全部");
  await app.screenshot("nsh/discover_shell_dark.png");

  // 2. Light view
  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("发现");
  expect(lightTexts).toContain("全部");
  await app.screenshot("nsh/discover_shell_light.png");
});
