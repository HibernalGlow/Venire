import { expect, open, test } from "nsh/test";

test("PtiloSearchBoardView real parity (Dark, Light, Smart Chips, Filter Count & Empty Reset)", async () => {
  const app = await open("./SearchShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Default Dark board view + seed numeric query to verify smart suggestion chips
  const initialTexts = app.texts();
  expect(initialTexts).toContain("搜索小组件看板");
  expect(initialTexts).toContain("风景精选 · 128篇");
  expect(initialTexts).toContain("★ 初音未来");

  await app.press("id:seed-smart-query");
  const smartTexts = app.texts();
  expect(smartTexts).toContain("插画 #12345678");
  expect(smartTexts).toContain("画师 #12345678");
  expect(smartTexts).toContain("小说 #12345678");
  await app.screenshot("nsh/search_shell_dark.png");

  // 2. Light view with smart suggestion chips still visible
  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("搜索小组件看板");
  expect(lightTexts).toContain("插画 #12345678");
  await app.screenshot("nsh/search_shell_light.png");

  // 3. Switch back to Dark, open Filter Dialog, pick non-default filter -> count badge & empty reset
  await app.press("id:toggle-theme");
  await app.press("筛选 · 最新");
  await app.press("按热度");
  await app.press("应用筛选并搜索");

  const filteredTexts = app.texts();
  expect(filteredTexts).toContain("筛选 · 按热度 · 1");
  expect(filteredTexts).toContain("重置筛选");
  await app.screenshot("nsh/search_shell_empty_reset_dark.png");
});
