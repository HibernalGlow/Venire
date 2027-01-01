import { expect, open, test } from "nsh/test";

test("virtual top bar settings page captures R8 desktop (1920x1210) and mobile (586x1210) baselines", async () => {
  const desktop = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  expect(desktop.texts()).toContain("虚拟顶部功能区（全局默认）");
  expect(desktop.texts()).toContain("默认布局与形态");
  await desktop.screenshot("nsh/topcustom_desktop_r8.png");

  // Verify interactive writeback updates preview & persists immediately
  await desktop.press("id:topcustom-toggle-search");
  expect(desktop.texts()).toContain("顶栏嵌入搜索框 ✓");
  await desktop.press("id:topcustom-shape-settings");
  await desktop.press("id:topcustom-reset");
  expect(desktop.texts()).toContain("顶栏嵌入搜索框");

  // True mobile viewport (DPR=2 -> 292.5x604.5 logical yields 585x1209 / 586x1210 PNG)
  const mobile = await open("./App.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
  });
  await mobile.press("id:topcustom-title");
  expect(mobile.texts()).toContain("默认布局与形态");
  await mobile.screenshot("nsh/topcustom_mobile_r8.png");
});
