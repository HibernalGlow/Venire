import { expect, open, test } from "nsh/test";

test("V29-R219E Search Desktop Dark & Light capture (960x605 logical)", async () => {
  const app = await open("./SearchSuiteDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });

  const initialTexts = app.texts();
  expect(initialTexts).toContain("搜索小组件看板");
  expect(initialTexts).toContain("风景精选 · 128篇");
  expect(initialTexts).toContain("★ 初音未来");

  await app.screenshot("nsh/search_desktop_dark.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("搜索小组件看板");
  expect(lightTexts).toContain("风景精选 · 128篇");
  await app.screenshot("nsh/search_desktop_light.png");
});
