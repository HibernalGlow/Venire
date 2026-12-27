import { open, test } from "nsh/test";

test("Lane G screenshots (dark & light, desktop & mobile across all 4 modules)", async () => {
  // Desktop: 1600x1160 physical @ 2x = 800x580 logical
  const desktop = await open("./capture.tsx", { width: 1600, height: 1160, uiScale: 2 });
  await desktop.waitFor("下载中心 · 缩略图 / 进度 / 状态提示");
  await desktop.screenshot("./screenshots/nsh-downloads-desktop-dark.png");

  await desktop.keyboard.press("t");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-downloads-desktop-light.png");

  // Page 1: History + Save While Reading (light & dark)
  await desktop.keyboard.press("v");
  await desktop.waitFor("下载记录与分站点边看边存");
  await desktop.screenshot("./screenshots/nsh-history-desktop-light.png");
  await desktop.keyboard.press("t");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-history-desktop-dark.png");

  // Page 2: Quick Review + Gesture + Web Media (dark & light)
  await desktop.keyboard.press("v");
  await desktop.waitFor("快速回顾 / 网页媒体 / 手势命令");
  await desktop.screenshot("./screenshots/nsh-review-media-desktop-dark.png");
  await desktop.keyboard.press("t");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-review-media-desktop-light.png");

  // Mobile: 780x1280 physical @ 2x = 390x640 logical (matches Flutter mobile viewport)
  const mobile = await open("./capture.tsx", { width: 780, height: 1280, uiScale: 2 });
  await mobile.waitFor("下载中心 · 缩略图 / 进度 / 状态提示");
  await mobile.keyboard.press("m");
  await mobile.wait(100);
  await mobile.screenshot("./screenshots/nsh-downloads-mobile-dark.png");
  await mobile.keyboard.press("v");
  await mobile.waitFor("下载记录与分站点边看边存");
  await mobile.screenshot("./screenshots/nsh-history-mobile-dark.png");
});
