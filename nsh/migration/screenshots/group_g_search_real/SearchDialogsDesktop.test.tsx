import { expect, open, test } from "nsh/test";

test("NSH-5 R244AQ Search Filter & Source Visibility Dialogs (960x605 logical)", async () => {
  const app = await open("./SearchSuiteDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });

  // 1. Open Source Visibility Dialog (tap 图源 pill or artist/source button)
  await app.press("id:search-header-artist");
  const visTexts = app.texts();
  expect(visTexts).toContain("图源搜索入口与历史可见性");
  expect(visTexts).toContain("pixiv");
  expect(visTexts).toContain("all_prisma");
  expect(visTexts).toContain("e621");
  await app.screenshot("nsh/r244aq_search_visibility_dark.png");

  // Close Visibility Dialog
  await app.press("id:search-visibility-close-btn");

  // 2. Open 2-column Search Filter Dialog
  await app.press("id:search-header-filter");
  const filterTexts = app.texts();
  expect(filterTexts).toContain("搜索筛选");
  expect(filterTexts).toContain("排序方式");
  expect(filterTexts).toContain("画幅与清晰度");
  expect(filterTexts).toContain("过滤已收藏作品");
  await app.screenshot("nsh/r244aq_search_filter_dark.png");
});
