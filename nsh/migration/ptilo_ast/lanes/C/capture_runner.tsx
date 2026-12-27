import { open, test } from "nsh/test";

test("Lane C discover screenshots (dark & light, desktop & mobile, cards & states)", async () => {
  // 960x560 logical @ 2x = 1920x1120 pixels (matches Flutter desktop screenshot scale)
  const desktop = await open("./capture.tsx", { width: 1440, height: 1360, uiScale: 2 });
  await desktop.waitFor("人气画师");
  await desktop.screenshot("./screenshots/nsh-desktop-dark.png");
  await desktop.keyboard.press("v");
  await desktop.waitFor("Shaft 精选榜单 · 画师 / 系列 / 专题");
  await desktop.screenshot("./screenshots/nsh-desktop-cards-dark.png");
  await desktop.keyboard.press("v");
  await desktop.waitFor("暂无人气画师数据");
  await desktop.screenshot("./screenshots/nsh-desktop-states-dark.png");
  await desktop.keyboard.press("t");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-desktop-states-light.png");
  await desktop.keyboard.press("v");
  await desktop.waitFor("成田大进");
  await desktop.screenshot("./screenshots/nsh-desktop-light.png");

  // 390x844 logical @ 2x = 780x1688 pixels (matches Flutter mobile screenshot scale)
  const mobile = await open("./capture.tsx", { width: 780, height: 1120, uiScale: 2 });
  await mobile.waitFor("人气画师");
  await mobile.screenshot("./screenshots/nsh-mobile-dark.png");
  await mobile.keyboard.press("t");
  await mobile.wait(100);
  await mobile.screenshot("./screenshots/nsh-mobile-light.png");
});
