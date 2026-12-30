import { expect, open, test } from "nsh/test";

test("V29-R219E Search Mobile Dark & Light capture (293x605 logical)", async () => {
  const app = await open("./SearchSuiteMobile.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });

  const initialTexts = app.texts();
  expect(initialTexts).toContain("搜索小组件看板");
  expect(initialTexts).toContain("风景精选 · 128篇");
  expect(initialTexts).toContain("★ 初音未来");

  await app.screenshot("nsh/search_mobile_dark.png");

  await app.press("id:toggle-theme");
  const lightTexts = app.texts();
  expect(lightTexts).toContain("搜索小组件看板");
  expect(lightTexts).toContain("风景精选 · 128篇");
  await app.screenshot("nsh/search_mobile_light.png");
});
