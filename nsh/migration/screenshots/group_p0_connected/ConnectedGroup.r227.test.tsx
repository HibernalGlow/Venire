import { expect, open, test } from "nsh/test";
import { resolveChromePalette } from "../../../packages/venire-ui/src/components/chrome/chrome_tokens";
import {
  CONNECTED_BUTTON_SIZES,
  resolveConnectedButtonCorners,
  resolveConnectedButtonPosition,
  type ConnectedButtonSizeName,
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

test("Connected Group R3 desktop interaction", async () => {
  const desktop = await open("./App.tsx", { platform: "macos", width: 960, height: 605 });
  const dTexts = desktop.texts();
  expect(dTexts).toContain("Connected Button Group · Tonal");
  expect(dTexts).toContain("⋯");
  expect(dTexts).not.toContain("更多");
  expect(dTexts).toContain("画框信息与排序");
  expect(dTexts).toContain("below · latest");
  await desktop.press("id:connected-tonal >> id:connected-segment-discover");
  await desktop.press("id:connected-settings-card-style >> id:connected-segment-overlay");
  await desktop.press("id:connected-toolbar-sort >> id:connected-segment-score");
  expect(desktop.texts()).toContain("overlay · score");
  await desktop.screenshot("r227/nsh_connected_desktop.png");
});

test("Connected Group R3 compact mobile (292.5x604.5)", async () => {
  const mobile = await open("./AppMobile.tsx", { platform: "macos", width: 292.5, height: 604.5 });
  const mTexts = mobile.texts();
  expect(mTexts).toContain("⋯");
  expect(mTexts).not.toContain("更多");
  expect(mTexts).toContain("画框信息与排序");
  await mobile.screenshot("r227/nsh_connected_mobile.png");
});

test("Connected Group vertical topology includes middle and trailing overflow slot", () => {
  const countWithOverflow = 3; // 2 visible + 1 overflow button
  expect(resolveConnectedButtonPosition(0, countWithOverflow)).toBe("leading");
  expect(resolveConnectedButtonPosition(1, countWithOverflow)).toBe("middle");
  expect(resolveConnectedButtonPosition(2, countWithOverflow)).toBe("trailing");

  const vMiddle = resolveConnectedButtonCorners({
    ...cornerArgs,
    direction: "vertical",
    position: "middle",
  });
  expect(vMiddle.topLeft).toBe(8);
  expect(vMiddle.bottomRight).toBe(8);

  const vTrailing = resolveConnectedButtonCorners({
    ...cornerArgs,
    direction: "vertical",
    position: "trailing",
  });
  expect(vTrailing.topLeft).toBe(8);
  expect(vTrailing.topRight).toBe(8);
  expect(vTrailing.bottomLeft).toBe(999);
  expect(vTrailing.bottomRight).toBe(999);

  const vOverflowOpen = resolveConnectedButtonCorners({
    ...cornerArgs,
    direction: "vertical",
    position: "trailing",
    selected: true,
  });
  expect(vOverflowOpen.topLeft).toBe(999);
  expect(vOverflowOpen.bottomRight).toBe(999);
});

test("Connected Group R3 overflow menu toggles hidden items and preserves equalWidth toolbar", async () => {
  const desktop = await open("./App.tsx", { platform: "macos", width: 960, height: 605 });
  expect(desktop.texts()).not.toContain("我的");
  expect(desktop.texts()).not.toContain("设置");
  await desktop.press("id:connected-tonal >> id:connected-segment-__overflow__");
  const openTexts = desktop.texts();
  expect(openTexts).toContain("我的");
  expect(openTexts).toContain("设置");
  await desktop.press("id:connected-tonal >> id:connected-segment-__overflow__");
  expect(desktop.texts()).not.toContain("我的");
  expect(desktop.texts()).toContain("画框信息与排序");
});

test("Connected Group size specs scale monotonically across xs/s/m/l/xl", () => {
  const order: readonly ConnectedButtonSizeName[] = ["xs", "s", "m", "l", "xl"];
  for (let i = 1; i < order.length; i++) {
    const prev = CONNECTED_BUTTON_SIZES[order[i - 1]];
    const curr = CONNECTED_BUTTON_SIZES[order[i]];
    expect(curr.height).toBeGreaterThan(prev.height);
    expect(curr.horizontalPadding).toBeGreaterThan(prev.horizontalPadding);
    expect(curr.iconSize).toBeGreaterThan(prev.iconSize);
    expect(curr.fontSize).toBeGreaterThan(prev.fontSize);
  }
  expect(CONNECTED_BUTTON_SIZES.xs.height).toBe(32);
  expect(CONNECTED_BUTTON_SIZES.m.height).toBe(40);
  expect(CONNECTED_BUTTON_SIZES.xl.height).toBe(56);
});

test("Connected Group R21 disabled segment ignores press while selected state updates", async () => {
  const desktop = await open("./App.tsx", { platform: "macos", width: 960, height: 605 });
  expect(desktop.texts()).toContain("below · latest");
  await desktop.press("id:connected-toolbar-sort >> id:connected-segment-score");
  expect(desktop.texts()).toContain("below · score");
  // Pressing disabled segment "locked" must not alter the active sort summary
  await desktop.press("id:connected-toolbar-sort >> id:connected-segment-locked");
  expect(desktop.texts()).toContain("below · score");
});

test("Connected Group R29 extraSmall/small/medium sizing, multi-select, RTL symmetry & 3-theme tokens", () => {
  // Size milestones: extraSmall (xs=32), small (m=40), medium (l=48)
  expect(CONNECTED_BUTTON_SIZES.xs.height).toBe(32);
  expect(CONNECTED_BUTTON_SIZES.s.height).toBe(36);
  expect(CONNECTED_BUTTON_SIZES.m.height).toBe(40);
  expect(CONNECTED_BUTTON_SIZES.l.height).toBe(48);

  // RTL horizontal corner symmetry: leading mirrors trailing across left/right axes
  const leading = resolveConnectedButtonCorners({ ...cornerArgs, position: "leading" });
  const trailing = resolveConnectedButtonCorners({ ...cornerArgs, position: "trailing" });
  expect(leading.topLeft).toBe(trailing.topRight);
  expect(leading.bottomLeft).toBe(trailing.bottomRight);
  expect(leading.topRight).toBe(trailing.topLeft);
  expect(leading.bottomRight).toBe(trailing.bottomLeft);

  // Multi-select topology: both selected segments resolve full pill radius independently
  const selA = resolveConnectedButtonCorners({
    ...cornerArgs,
    position: "leading",
    selected: true,
  });
  const selB = resolveConnectedButtonCorners({
    ...cornerArgs,
    position: "middle",
    selected: true,
  });
  const unselC = resolveConnectedButtonCorners({
    ...cornerArgs,
    position: "trailing",
    selected: false,
  });
  expect(selA.topRight).toBe(999);
  expect(selB.topLeft).toBe(999);
  expect(selB.topRight).toBe(999);
  expect(unselC.topLeft).toBe(8);
  expect(unselC.topRight).toBe(999);

  // Single-item group stays fully rounded
  const single = resolveConnectedButtonCorners({ ...cornerArgs, position: "single" });
  expect(single).toEqual({ topLeft: 999, topRight: 999, bottomLeft: 999, bottomRight: 999 });
});

test("Connected Group R29 Dark/Light/Energy three-theme palette separation", () => {
  const calmDark = resolveChromePalette(true, "calm_m3e");
  const calmLight = resolveChromePalette(false, "calm_m3e");
  const energyDark = resolveChromePalette(true, "energy");
  const energyLight = resolveChromePalette(false, "energy");

  expect(calmDark.surface).not.toBe(calmLight.surface);
  expect(energyDark.surface).not.toBe(energyLight.surface);
  expect(energyDark.surface).not.toBe(calmDark.surface);
  expect(energyDark.primary).not.toBe(calmDark.primary);
});
