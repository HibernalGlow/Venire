import { expect, open, test } from "nsh/test";

test("NovelReaderView real parity (Dark & Light)", async () => {
  const app = await open("./NovelReaderShellRealParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  // 1. Default Dark view: verify header pill, body text, and open TOC panel
  const darkBaseTexts = app.texts();
  expect(darkBaseTexts.some((t) => t.includes("序章"))).toBe(true);
  await app.press("id:novel_reader_toc_btn");
  const tocTexts = app.texts();
  expect(tocTexts.some((t) => t.includes("目录（3）"))).toBe(true);
  await app.screenshot("nsh/novel_reader_dark.png");

  // 2. Open Search panel and switch to Light view
  await app.press("id:novel_reader_search_btn");
  const searchTexts = app.texts();
  expect(searchTexts.some((t) => t.includes("搜索正文"))).toBe(true);
  await app.press("id:toggle-theme");
  await app.screenshot("nsh/novel_reader_light.png");
});
