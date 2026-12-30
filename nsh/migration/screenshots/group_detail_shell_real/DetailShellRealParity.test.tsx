import { expect, open, test } from "nsh/test";

test("DesktopDetailSidebarHost real parity (dockedLeft & floatingCenter, Dark & Light)", async () => {
  const app = await open("./DetailShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Dark + dockedLeft
  const darkDockedTexts = app.texts();
  expect(darkDockedTexts.some((t) => t.includes("晨雾松林与青苔庭院"))).toBe(true);
  expect(darkDockedTexts.some((t) => t.includes("dockedLeft"))).toBe(true);
  await app.screenshot("nsh/detail_host_dark.png");

  // 2. Dark + floatingCenter
  await app.press("id:toggle-mode");
  const darkFloatingTexts = app.texts();
  expect(darkFloatingTexts.some((t) => t.includes("floatingCenter"))).toBe(true);
  await app.screenshot("nsh/detail_host_dark_floating.png");

  // 3. Light + floatingCenter
  await app.press("id:toggle-theme");
  const lightFloatingTexts = app.texts();
  expect(lightFloatingTexts.some((t) => t.includes("Light"))).toBe(true);
  expect(lightFloatingTexts.some((t) => t.includes("floatingCenter"))).toBe(true);
  await app.screenshot("nsh/detail_host_light_floating.png");

  // 4. Light + dockedLeft
  await app.press("id:toggle-mode");
  const lightDockedTexts = app.texts();
  expect(lightDockedTexts.some((t) => t.includes("Light"))).toBe(true);
  expect(lightDockedTexts.some((t) => t.includes("dockedLeft"))).toBe(true);
  await app.screenshot("nsh/detail_host_light.png");
});
