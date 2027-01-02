import { expect, open, test } from "nsh/test";

test("NSH-5 R244AQ Search Edit & Local Ranking Modes (960x605 logical)", async () => {
  const app = await open("./SearchSuiteDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });

  // 1. Toggle Search Widget Board Edit Mode
  await app.press("id:search-header-grid");
  const editTexts = app.texts();
  expect(editTexts).toContain("搜索小组件看板");
  await app.screenshot("nsh/r244aq_search_edit_dark.png");

  // Exit edit mode
  await app.press("id:search-header-grid");

  // 2. Switch to Local Ranking Mode
  await app.press("id:search-mode-local");
  const localTexts = app.texts();
  expect(localTexts).toContain("搜索");
  await app.screenshot("nsh/r244aq_search_local_dark.png");
});
