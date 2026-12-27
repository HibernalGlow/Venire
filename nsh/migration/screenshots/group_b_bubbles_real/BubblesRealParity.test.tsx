import { expect, open, test } from "nsh/test";

test("Group B SidebarWorkspaceBubbles isolated parity (Dark/Light, 360x300)", async () => {
  const app = await open("./BubblesRealParity.tsx", {
    platform: "macos",
    width: 360,
    height: 300,
  });

  const texts = app.texts();
  expect(texts).toContain("工作区气泡 (4)");
  expect(texts).toContain("WLOP");
  expect(texts).toContain("Re:Zero 第八章");
  expect(texts).toContain("全局搜索");

  await app.screenshot("./nsh/sidebar_bubbles_isolated_dark.png");
  await app.press("TOGGLE_THEME");
  await app.screenshot("./nsh/sidebar_bubbles_isolated_light.png");
});
