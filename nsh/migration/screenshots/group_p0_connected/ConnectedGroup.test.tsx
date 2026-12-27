import { expect, open, test } from "nsh/test";
import {
  resolveConnectedButtonCorners,
  resolveConnectedButtonPosition,
} from "../../../packages/venire-ui/src/components/chrome/ConnectedButtonGroup";

const cornerArgs = {
  direction: "horizontal" as const,
  outerCorner: 999,
  innerCorner: 8,
  selectedCorner: 999,
  pressedInnerCorner: 4,
  pressedOuterCorner: 12,
  selected: false,
  pressed: false,
};

test("Connected Group derives single/leading/middle/trailing topology", () => {
  expect(resolveConnectedButtonPosition(0, 1)).toBe("single");
  expect(resolveConnectedButtonPosition(0, 4)).toBe("leading");
  expect(resolveConnectedButtonPosition(1, 4)).toBe("middle");
  expect(resolveConnectedButtonPosition(2, 4)).toBe("middle");
  expect(resolveConnectedButtonPosition(3, 4)).toBe("trailing");
});

test("Connected Group resolves four-corner radii for all positions and states", () => {
  const single = resolveConnectedButtonCorners({ ...cornerArgs, position: "single" });
  expect(single.topLeft).toBe(999);
  expect(single.bottomRight).toBe(999);

  const leading = resolveConnectedButtonCorners({ ...cornerArgs, position: "leading" });
  expect(leading.topLeft).toBe(999);
  expect(leading.topRight).toBe(8);
  expect(leading.bottomLeft).toBe(999);
  expect(leading.bottomRight).toBe(8);

  const middle = resolveConnectedButtonCorners({ ...cornerArgs, position: "middle" });
  expect(middle.topLeft).toBe(8);
  expect(middle.topRight).toBe(8);
  expect(middle.bottomLeft).toBe(8);
  expect(middle.bottomRight).toBe(8);

  const trailing = resolveConnectedButtonCorners({ ...cornerArgs, position: "trailing" });
  expect(trailing.topLeft).toBe(8);
  expect(trailing.topRight).toBe(999);
  expect(trailing.bottomLeft).toBe(8);
  expect(trailing.bottomRight).toBe(999);

  // Selected / hovered overrides to full capsule corners; pressed takes precedence.
  const selected = resolveConnectedButtonCorners({
    ...cornerArgs,
    position: "leading",
    selected: true,
  });
  expect(selected.topRight).toBe(999);
  const pressed = resolveConnectedButtonCorners({
    ...cornerArgs,
    position: "leading",
    selected: true,
    pressed: true,
  });
  expect(pressed.topLeft).toBe(12);
  expect(pressed.topRight).toBe(4);

  // Vertical direction rounds top/bottom outer edges.
  const vLeading = resolveConnectedButtonCorners({
    ...cornerArgs,
    direction: "vertical",
    position: "leading",
  });
  expect(vLeading.topLeft).toBe(999);
  expect(vLeading.topRight).toBe(999);
  expect(vLeading.bottomLeft).toBe(8);
  expect(vLeading.bottomRight).toBe(8);
});

test("Connected Group and real settings toolbar render and interact on desktop/mobile", async () => {
  const desktop = await open("./App.tsx", { platform: "macos", width: 960, height: 604.5 });
  const texts = desktop.texts();
  expect(texts).toContain("Connected Button Group · Tonal");
  expect(texts).toContain("画框信息与排序");
  expect(texts).toContain("below · latest");
  await desktop.press("id:connected-tonal >> id:connected-segment-discover");
  await desktop.press("id:connected-settings-card-style >> id:connected-segment-overlay");
  await desktop.press("id:connected-toolbar-sort >> id:connected-segment-score");
  expect(desktop.texts()).toContain("overlay · score");
  await desktop.screenshot("r1/nsh_connected_desktop.png");

  const mobile = await open("./App.tsx", { platform: "macos", width: 292.5, height: 604.5 });
  expect(mobile.texts()).toContain("⋯");
  expect(mobile.texts()).toContain("画框信息与排序");
  await mobile.screenshot("r1/nsh_connected_mobile.png");
});
