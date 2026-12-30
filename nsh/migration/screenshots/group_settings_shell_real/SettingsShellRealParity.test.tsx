import { expect, open, test } from "nsh/test";

test("PtiloSettingsPage real parity (Dark & Light)", async () => {
  const app = await open("./SettingsShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Default Dark view: Bento home + appearance detail stage
  const darkTexts = app.texts();
  expect(darkTexts).toContain("画框与卡片");
  expect(darkTexts).toContain("主题配色");
  expect(darkTexts).toContain("外观与详情");
  await app.screenshot("nsh/settings_shell_dark.png");

  // 2. Light view
  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("画框与卡片");
  expect(lightTexts).toContain("外观与详情");
  await app.screenshot("nsh/settings_shell_light.png");
});
