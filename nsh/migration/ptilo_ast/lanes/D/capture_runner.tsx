import { open, test } from "nsh/test";

test("Lane D search workspace screenshots (dark & light, desktop & mobile, smart/timeline)", async () => {
  // 800x650 logical @ 2x = 1600x1300 pixels
  const desktop = await open("./capture.tsx", { width: 1600, height: 1300, uiScale: 2 });
  await desktop.waitFor("搜索历史与置顶");
  await desktop.screenshot("./screenshots/nsh-desktop-dark.png");

  // Smart suggestions + cross-source unified + warnings + timeline
  await desktop.keyboard.press("s");
  await desktop.press("id:search_history_timeline_toggle");
  await desktop.waitFor("插画 #123456");
  await desktop.hover("id:ptilo_source_scope_expand_btn");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-desktop-smart-timeline-dark.png");

  // Light theme
  await desktop.keyboard.press("t");
  await desktop.wait(100);
  await desktop.screenshot("./screenshots/nsh-desktop-light.png");

  // 390x844 logical @ 2x = 780x1688 pixels (matches Flutter mobile/tab-search.png)
  const mobile = await open("./capture.tsx", { width: 780, height: 1688, uiScale: 2 });
  await mobile.waitFor("搜索历史与置顶");
  await mobile.keyboard.press("c");
  await mobile.wait(100);
  await mobile.screenshot("./screenshots/nsh-mobile-dark.png");

  await mobile.keyboard.press("t");
  await mobile.wait(100);
  await mobile.screenshot("./screenshots/nsh-mobile-light.png");

  // Wave 2 board widgets + source scope sheet (desktop dark & light)
  const wave2 = await open("./Wave2App.tsx", { width: 1600, height: 1500, uiScale: 2 });
  await wave2.waitFor("搜索预设");
  await wave2.screenshot("./screenshots/nsh-desktop-wave2-dark.png");
  await wave2.keyboard.press("t");
  await wave2.wait(100);
  await wave2.screenshot("./screenshots/nsh-desktop-wave2-light.png");
});
