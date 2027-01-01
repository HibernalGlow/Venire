import { expect, open, test } from "nsh/test";

test("V29-R241C Search Mobile Dark & Light capture (293x605 logical)", async () => {
  const app = await open("./SearchSuiteMobile.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });

  const initialTexts = app.texts();
  expect(initialTexts).toContain("搜索预设");
  expect(initialTexts).toContain("风景精选");
  expect(initialTexts).toContain("128篇");
  expect(initialTexts).toContain("搜索历史与置顶");
  expect(initialTexts).toContain("初音未来");

  await app.screenshot("nsh/r241c_search_mobile_dark.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("搜索预设");
  expect(lightTexts).toContain("风景精选");
  expect(lightTexts).toContain("搜索历史与置顶");
  await app.screenshot("nsh/r241c_search_mobile_light.png");
});
