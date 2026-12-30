import { expect, open, test } from "nsh/test";

test("Group B real VenireWorkspaceSwitcherPopover Dark/Light & interactions (1920x1209)", async () => {
  const app = await open("./RealBubblesPopover.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  const texts = app.texts();
  expect(texts).toContain("切换工作空间");
  expect(texts).toContain("推荐画廊 ★");
  expect(texts).toContain("夜航漫画");
  expect(texts).toContain("星海轻小说");
  expect(texts).toContain("管理 / 新建工作空间…");
  expect(texts).toContain("当前空间：推荐画廊");

  await app.screenshot("nsh/real_bubbles_popover_dark.png");

  // Real interaction 1: switch workspace
  await app.press("label:切换到工作空间 夜航漫画");
  expect(app.texts()).toContain("当前空间：夜航漫画");

  // Real interaction 2: toggle fullscreen
  await app.press("label:切换全屏工作区");
  expect(app.texts().join(" ")).toContain("全屏模式");
  await app.press("label:切换全屏工作区");
  expect(app.texts().join(" ")).toContain("常规模式");

  // Real interaction 3: open manage panel and create a new workspace
  await app.press("label:管理 / 新建工作空间…");
  expect(app.texts()).toContain("管理工作空间");
  await app.press("id:create-workspace");
  expect(app.texts()).toContain("当前空间：新建空间 1");

  // Real interaction 4: dismiss popover & reopen via rail button
  await app.press("label:关闭工作区切换面板");
  await app.press("id:open-switcher");
  expect(app.texts()).toContain("切换工作空间");

  // Light mode screenshot
  await app.press("id:toggle-theme");
  await app.screenshot("nsh/real_bubbles_popover_light.png");
});
