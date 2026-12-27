import { open, test } from "nsh/test";

test("Lane A settings screenshots (calm dark/light + energy dark, desktop & mobile)", async () => {
  const desktop = await open("./capture.tsx", { width: 960, height: 920, uiScale: 2 });
  await desktop.waitFor("画框信息栏与质感");
  await desktop.screenshot("./screenshots/nsh-desktop-calm-dark.png");

  await desktop.keyboard.press("t");
  await desktop.waitFor("THEME:calm_m3e:light");
  await desktop.screenshot("./screenshots/nsh-desktop-calm-light.png");

  await desktop.keyboard.press("e");
  await desktop.keyboard.press("t");
  await desktop.waitFor("THEME:energy:dark");
  await desktop.screenshot("./screenshots/nsh-desktop-energy-dark.png");

  const mobile = await open("./capture.tsx", { width: 390, height: 844, uiScale: 2 });
  await mobile.waitFor("画框信息栏与质感");
  await mobile.screenshot("./screenshots/nsh-mobile-calm-dark.png");

  await mobile.keyboard.press("t");
  await mobile.waitFor("THEME:calm_m3e:light");
  await mobile.screenshot("./screenshots/nsh-mobile-calm-light.png");
});
