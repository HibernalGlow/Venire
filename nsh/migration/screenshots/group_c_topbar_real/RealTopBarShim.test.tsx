import { expect, open, test } from "nsh/test";

test("Group C RealTopBarShim parity (Dark & Light)", async () => {
  const app = await open("./RealTopBarShim.tsx", {
    platform: "macos",
    width: 960,
    height: 220,
  });

  const darkTexts = app.texts();
  expect(darkTexts).toContain("发现");
  expect(darkTexts).toContain("推荐");
  expect(darkTexts).toContain("榜单");
  await app.screenshot("nsh/real_topbar_shim_dark.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("发现");
  expect(lightTexts).toContain("mode-light");
  await app.screenshot("nsh/real_topbar_shim_light.png");
});
