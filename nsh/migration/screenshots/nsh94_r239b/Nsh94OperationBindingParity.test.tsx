import { expect, open, test } from "nsh/test";

test("NSH-94 Operation Binding & Nine-Grid desktop 1920x1209 parity + interactions", async () => {
  const desktop = await open("./Nsh94OperationBindingParity.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  const texts = desktop.texts();
  expect(texts).toContain("阅读器操作绑定与九宫格");
  expect(texts).toContain("九宫格点击区（鼠标）");
  expect(texts).toContain("左上");
  expect(texts).toContain("正中");
  expect(texts).toContain("右下");

  await desktop.screenshot("nsh/nsh94_desktop_dark.png");

  // Interactive 1: click top-left nine-grid cell and reassign action
  await desktop.press("id:nine-grid-cell-top-left");
  expect(desktop.texts()).toContain("选择「左上」动作");
  await desktop.press("id:nine-grid-assign-reader.zoom-in");
  expect(desktop.texts()).toContain("放大");

  // Interactive 2: switch preset to left_hand
  await desktop.press("id:nine-grid-preset-left");
  expect(desktop.texts()).toContain("已应用预设");

  // Interactive 3: open JSON import/export panel
  await desktop.press("id:binding-io-toggle-btn");
  expect(desktop.texts()).toContain("校验并导入");
  await desktop.press("id:binding-io-toggle-btn");

  // Interactive 4: inject same-context conflict -> banner visible & save blocked
  await desktop.press("id:nsh94-inject-conflict");
  const afterConflict = desktop.texts();
  expect(afterConflict.some((t) => t.includes("存在 1 处冲突"))).toBe(true);
  await desktop.screenshot("nsh/nsh94_desktop_conflict_dark.png");

  // Interactive 5: open radial menu overlay & select a slot
  await desktop.press("id:nsh94-toggle-radial");
  expect(desktop.texts()).toContain("关闭");
  await desktop.screenshot("nsh/nsh94_desktop_radial_dark.png");
  await desktop.press("id:rossi-radial-slot-1-0");
  expect(desktop.texts().some((t) => t.includes("轮盘已触发：下一页"))).toBe(true);
});

test("NSH-94 Operation Binding & Nine-Grid mobile 585x1209 parity + touch switch", async () => {
  const mobile = await open("./Nsh94OperationBindingMobileParity.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
    safeArea: { bottom: 34 },
  });

  const texts = mobile.texts();
  expect(texts).toContain("阅读器操作绑定与九宫格");
  expect(texts).toContain("正中");

  await mobile.screenshot("nsh/nsh94_mobile_dark.png");

  // Switch nine-grid device to touch
  await mobile.press("id:binding-device-touch");
  expect(mobile.texts()).toContain("九宫格点击区（触屏）");
});
