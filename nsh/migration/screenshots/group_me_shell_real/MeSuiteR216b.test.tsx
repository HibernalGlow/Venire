import { expect, open, test } from "nsh/test";

test("R216B PtiloMePage desktop - dark & light (960x605 -> 1920x1210)", async () => {
  const app = await open("./MeSuiteR216b.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });

  const darkTexts = app.texts();
  expect(darkTexts.some((t) => t.includes("我的"))).toBe(true);
  expect(darkTexts.some((t) => t.includes("运行健康"))).toBe(true);
  await app.screenshot("nsh/r216b/me_dark_desktop_960x605.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts.some((t) => t.includes("我的"))).toBe(true);
  expect(lightTexts.some((t) => t.includes("运行健康"))).toBe(true);
  await app.screenshot("nsh/r216b/me_light_desktop_960x605.png");
});

test("R216B PtiloMePage mobile - dark & light (293x605 -> 586x1210)", async () => {
  const app = await open("./MeSuiteR216b.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });

  const darkTexts = app.texts();
  expect(darkTexts.some((t) => t.includes("我的"))).toBe(true);
  expect(darkTexts.some((t) => t.includes("运行健康"))).toBe(true);
  await app.screenshot("nsh/r216b/me_dark_mobile_293x605.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts.some((t) => t.includes("我的"))).toBe(true);
  expect(lightTexts.some((t) => t.includes("运行健康"))).toBe(true);
  await app.screenshot("nsh/r216b/me_light_mobile_293x605.png");
});
