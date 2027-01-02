import { expect, open, test } from "nsh/test";

test("VenireSidebar isolated parity capture (12 states + 5 motion keyframes)", async () => {
  // 1. Expanded (220x800): states 0..3 + motion 4..8 + expressive 13..14
  const expandedApp = await open("./SidebarRealParity.tsx", {
    platform: "macos",
    width: 220,
    height: 800,
  });

  const texts = expandedApp.texts();
  expect(texts).toContain("Ptilo");
  expect(texts).toContain("推荐");
  expect(texts).toContain("发现");
  expect(texts).toContain("榜单");
  expect(texts).toContain("搜索");
  expect(texts).toContain("动态");
  expect(texts).toContain("收藏");
  expect(texts).toContain("回顾");
  expect(texts).toContain("数据");
  expect(texts).toContain("收起");

  // Selection switch assertion
  await expandedApp.press("推荐");
  expect(expandedApp.accessibility("role:button[推荐]")?.selected).toBe(true);
  await expandedApp.press("发现");
  expect(expandedApp.accessibility("role:button[发现]")?.selected).toBe(true);

  const expandedPaths = [
    "./nsh/venire_sidebar_energy_dark.png",
    "./nsh/venire_sidebar_energy_light.png",
    "./nsh/venire_sidebar_shapes_dark.png",
    "./nsh/venire_sidebar_shapes_light.png",
    "./nsh/motion/sidebar_t000.png",
    "./nsh/motion/sidebar_t060.png",
    "./nsh/motion/sidebar_t120.png",
    "./nsh/motion/sidebar_t200.png",
    "./nsh/motion/sidebar_t300.png",
  ];

  for (let i = 0; i < expandedPaths.length; i++) {
    await expandedApp.screenshot(expandedPaths[i]);
    await expandedApp.press("NEXT_STATE");
  }

  // Skip collapsed Energy (9..12)
  for (let i = 0; i < 4; i++) {
    await expandedApp.press("NEXT_STATE");
  }

  await expandedApp.screenshot("./nsh/venire_sidebar_expressive_dark.png");
  await expandedApp.press("NEXT_STATE");
  await expandedApp.screenshot("./nsh/venire_sidebar_expressive_light.png");

  // 2. Collapsed (64x800): states 9..12 + expressive 15..16
  const collapsedApp = await open("./SidebarRealParity.tsx", {
    platform: "macos",
    width: 64,
    height: 800,
  });

  for (let i = 0; i < 9; i++) {
    await collapsedApp.press("NEXT_STATE");
  }

  expect(collapsedApp.texts()).toContain("PT");
  expect(collapsedApp.texts()).not.toContain("收起");

  const collapsedPaths = [
    "./nsh/venire_sidebar_collapsed_bare_dark.png",
    "./nsh/venire_sidebar_collapsed_bare_light.png",
    "./nsh/venire_sidebar_collapsed_shapes_dark.png",
    "./nsh/venire_sidebar_collapsed_shapes_light.png",
  ];

  for (let i = 0; i < collapsedPaths.length; i++) {
    await collapsedApp.screenshot(collapsedPaths[i]);
    await collapsedApp.press("NEXT_STATE");
  }

  // Skip expanded Expressive (13..14)
  await collapsedApp.press("NEXT_STATE");
  await collapsedApp.press("NEXT_STATE");

  await collapsedApp.screenshot("./nsh/venire_sidebar_collapsed_expressive_dark.png");
  await collapsedApp.press("NEXT_STATE");
  await collapsedApp.screenshot("./nsh/venire_sidebar_collapsed_expressive_light.png");
});
