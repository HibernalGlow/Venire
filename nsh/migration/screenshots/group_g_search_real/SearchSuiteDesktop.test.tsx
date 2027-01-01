import { expect, open, test } from "nsh/test";

test("V29-R241C Search Desktop Dark & Light capture (960x605 logical)", async () => {
  const app = await open("./SearchSuiteDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });

  const initialTexts = app.texts();
  expect(initialTexts).toContain("搜索预设");
  expect(initialTexts).toContain("风景精选");
  expect(initialTexts).toContain("128篇");
  expect(initialTexts).toContain("搜索历史与置顶");
  expect(initialTexts).toContain("初音未来");

  await app.screenshot("nsh/r241c_search_desktop_dark.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("搜索预设");
  expect(lightTexts).toContain("风景精选");
  expect(lightTexts).toContain("搜索历史与置顶");
  await app.screenshot("nsh/r241c_search_desktop_light.png");
});
