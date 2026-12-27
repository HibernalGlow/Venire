import { open, test } from "nsh/test";

test("Lane G Wave 1 + Wave 2 screenshots (dark & light, desktop & mobile across all 23 files)", async () => {
  // Wave 1 Desktop: 1600x1160 physical @ 2x = 800x580 logical
  const desktop = await open("./capture.tsx", { width: 1600, height: 1160, uiScale: 2 });
  await desktop.waitFor("下载中心 · 缩略图 / 进度 / 状态提示");
  await desktop.screenshot("./screenshots/nsh-downloads-desktop-dark.png");

  await desktop.keyboard.press("t");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-downloads-desktop-light.png");

  await desktop.keyboard.press("v");
  await desktop.waitFor("下载记录与分站点边看边存");
  await desktop.screenshot("./screenshots/nsh-history-desktop-light.png");
  await desktop.keyboard.press("t");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-history-desktop-dark.png");

  await desktop.keyboard.press("v");
  await desktop.waitFor("快速回顾 / 网页媒体 / 手势命令");
  await desktop.screenshot("./screenshots/nsh-review-media-desktop-dark.png");
  await desktop.keyboard.press("t");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-review-media-desktop-light.png");

  // Wave 1 Mobile: 780x1280 physical @ 2x = 390x640 logical
  const mobile = await open("./capture.tsx", { width: 780, height: 1280, uiScale: 2 });
  await mobile.waitFor("下载中心 · 缩略图 / 进度 / 状态提示");
  await mobile.keyboard.press("m");
  await mobile.wait(100);
  await mobile.screenshot("./screenshots/nsh-downloads-mobile-dark.png");
  await mobile.keyboard.press("v");
  await mobile.waitFor("下载记录与分站点边看边存");
  await mobile.screenshot("./screenshots/nsh-history-mobile-dark.png");

  // Wave 2 Desktop: Path Planner + Automation + Storage + Stack Stage + Playground + Browser Bubble
  const w2 = await open("./capture_wave2.tsx", { width: 1600, height: 1280, uiScale: 2 });
  await w2.waitFor("下载路径规划器与后台自动联动");
  await w2.screenshot("./screenshots/nsh-planner-automation-desktop-dark.png");
  await w2.keyboard.press("t");
  await w2.wait(100);
  await w2.screenshot("./screenshots/nsh-planner-automation-desktop-light.png");

  await w2.keyboard.press("v");
  await w2.waitFor("多目录存储管理与 .nomedia 巡检");
  await w2.screenshot("./screenshots/nsh-storage-desktop-light.png");
  await w2.keyboard.press("t");
  await w2.wait(100);
  await w2.screenshot("./screenshots/nsh-storage-desktop-dark.png");

  await w2.keyboard.press("v");
  await w2.waitFor("卡片栈回顾舞台 / 原型实验室 / 浏览器气泡");
  await w2.screenshot("./screenshots/nsh-stack-bubble-desktop-dark.png");
  await w2.keyboard.press("t");
  await w2.wait(100);
  await w2.screenshot("./screenshots/nsh-stack-bubble-desktop-light.png");
});
