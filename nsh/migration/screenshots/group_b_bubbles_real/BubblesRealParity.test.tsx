import { expect, open, test } from "nsh/test";

test("Group B FLOATING_ISLAND collapsed rail (260x720)", async () => {
  const app = await open("./BubblesRealParity.tsx", {
    platform: "macos",
    width: 260,
    height: 720,
  });
  await app.screenshot("nsh/floating_island_rail_dark.png");
});

test("Group B expanded ptiloSage sidebar bottom bubbles (280x720)", async () => {
  const app = await open("./BubblesRealParity.tsx", {
    platform: "macos",
    width: 280,
    height: 720,
  });
  await app.press("TOGGLE_MODE");
  expect(app.texts()).toContain("工作区气泡 (2)");
  expect(app.texts()).toContain("抚云间设定集");
  expect(app.texts()).toContain("白面鸭画师");
  await app.screenshot("nsh/sidebar_bottom_sage_dark.png");
});
