import { expect, open, test } from "nsh/test";

test("PtiloDownloadsViewAdapter real parity (Dark & Light, queue + template)", async () => {
  const app = await open("./DownloadsShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Default Dark view: queue tasks + failed retry
  const darkTexts = app.texts();
  expect(darkTexts).toContain("下载中心");
  expect(darkTexts).toContain("全部重试");
  expect(darkTexts).toContain("路径模板");
  await app.screenshot("nsh/downloads_shell_dark.png");

  // 2. Dark view: expand path template editor
  await app.press("id:downloads_toggle_template_btn");
  await app.screenshot("nsh/downloads_shell_dark_template.png");

  // 3. Light view: path template expanded
  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("下载中心");
  await app.screenshot("nsh/downloads_shell_light_template.png");

  // 4. Light view: collapse path template editor (queue tasks + failed retry)
  await app.press("id:downloads_toggle_template_btn");
  await app.screenshot("nsh/downloads_shell_light.png");
});
