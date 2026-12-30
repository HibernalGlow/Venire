import { expect, open, test } from "nsh/test";

test("PtiloMePage real parity (Dark & Light)", async () => {
  const app = await open("./MeShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Default Dark view: verify me_runtime_status_badges diagnostics & shared download badge
  const darkTexts = app.texts();
  expect(darkTexts.some((t) => t.includes("运行健康"))).toBe(true);
  expect(darkTexts.some((t) => t.includes("共享站点 1"))).toBe(true);
  await app.screenshot("nsh/me_shell_dark.png");

  // 2. Light view
  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts.some((t) => t.includes("运行健康"))).toBe(true);
  expect(lightTexts.some((t) => t.includes("共享站点 1"))).toBe(true);
  await app.screenshot("nsh/me_shell_light.png");
});
