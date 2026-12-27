import { open, test } from "nsh/test";

test("Lane E me widgets screenshots (dark & light, desktop & mobile, empty)", async () => {
  const desktop = await open("./App.tsx", { width: 960, height: 1400, uiScale: 2 });
  await desktop.waitFor("收藏 2");
  await desktop.screenshot("./screenshots/nsh-desktop-dark.png");

  await desktop.press("id:btn-toggle-empty");
  await desktop.waitFor("打开收藏库（收藏）");
  await desktop.screenshot("./screenshots/nsh-desktop-empty-dark.png");

  await desktop.press("id:btn-toggle-empty");
  await desktop.press("id:btn-toggle-theme");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-desktop-light.png");

  const mobile = await open("./App.tsx", { width: 390, height: 1120, uiScale: 2 });
  await mobile.waitFor("收藏 2");
  await mobile.screenshot("./screenshots/nsh-mobile-dark.png");
});
