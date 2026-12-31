import { expect, open, test } from "nsh/test";

test("NSH-29 X parity harness — Desktop states (dark / light / energy / empty / error)", async () => {
  const desktop = await open("./XM3SiteHome.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("X");
  expect(texts).toContain("社交");
  expect(texts).toContain("推荐");
  expect(texts).toContain("正在关注");
  expect(texts).toContain("Venire Design Lab");
  expect(texts).toContain("社区注释");
  expect(texts).toContain("+1");
  expect(texts).toContain("0:45");
  expect(texts).toContain("GIF");
  expect(texts).toContain("通知示例");
  expect(texts).toContain("私信示例");
  await desktop.screenshot("nsh/x_desktop_dark_ready.png");

  // Search mode switch hides post product filters
  await desktop.press("id:x-search-mode-users");
  expect(desktop.texts()).not.toContain("热门");
  await desktop.press("id:x-search-mode-posts");
  expect(desktop.texts()).toContain("热门");

  // Timeline tab switch
  await desktop.press("id:x-timeline-tab-following");
  await desktop.press("id:x-timeline-tab-forYou");

  // Empty & reset
  await desktop.press("id:x-toggle-state-empty");
  expect(desktop.texts()).toContain("暂无推文");
  await desktop.screenshot("nsh/x_desktop_dark_empty.png");
  await desktop.press("id:x-btn-empty-reset");
  expect(desktop.texts()).toContain("Venire Design Lab");

  // Error & retry
  await desktop.press("id:x-toggle-state-error");
  expect(desktop.texts()).toContain("时间线加载失败");
  await desktop.screenshot("nsh/x_desktop_dark_error.png");
  await desktop.press("id:x-btn-error-retry");
  expect(desktop.texts()).toContain("Venire Design Lab");

  // Light theme
  await desktop.press("id:x-toggle-theme");
  expect(desktop.texts()).toContain("亮");
  await desktop.screenshot("nsh/x_desktop_light_ready.png");

  // Energy Dark theme
  await desktop.press("id:x-toggle-theme");
  await desktop.press("id:x-toggle-energy");
  expect(desktop.texts()).toContain("Energy");
  await desktop.screenshot("nsh/x_desktop_energy_dark_ready.png");
});

test("NSH-29 X parity harness — Mobile states (dark / light / error)", async () => {
  const mobile = await open("./XM3SiteHome.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });

  await mobile.press("id:x-toggle-compact");
  const texts = mobile.texts();
  expect(texts).toContain("首页");
  expect(texts).toContain("通知");
  expect(texts).toContain("Venire Design Lab");
  await mobile.screenshot("nsh/x_mobile_dark_ready.png");

  // Error & retry
  await mobile.press("id:x-toggle-state-error");
  expect(mobile.texts()).toContain("时间线加载失败");
  await mobile.screenshot("nsh/x_mobile_dark_error.png");
  await mobile.press("id:x-btn-error-retry");
  expect(mobile.texts()).toContain("Venire Design Lab");

  // Light theme
  await mobile.press("id:x-toggle-theme");
  expect(mobile.texts()).toContain("亮");
  await mobile.screenshot("nsh/x_mobile_light_ready.png");
});
