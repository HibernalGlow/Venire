import { expect, open, test } from "nsh/test";

test("R242C NSH-62 Desktop 1920x1208 (960x604@2x) 4 sidebar modes", async () => {
  const app = await open("./Nsh62ReaderDetailParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = app.texts();
  expect(texts).toContain("第一话 封面原画");
  await app.screenshot("nsh/desktop_dockedRight_1920x1208.png");

  await app.press("◧ 左侧停靠");
  await app.screenshot("nsh/desktop_dockedLeft_1920x1208.png");

  await app.press("▣ 悬浮居中");
  await app.screenshot("nsh/desktop_floatingCenter_1920x1208.png");

  await app.press("⧉ 全悬浮");
  await app.screenshot("nsh/desktop_fullFloating_1920x1208.png");

  await app.press("收起侧栏");
  expect(app.texts()).not.toContain("文件与原图信息");
});

test("R242C NSH-62 Mobile 586x1208 (293x604@2x) fullscreen Predictive Back", async () => {
  const app = await open("./Nsh62ReaderDetailParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  const texts = app.texts();
  expect(texts).toContain("第一话 封面原画");
  expect(texts).toContain("返回阅读");
  await app.screenshot("nsh/mobile_fullscreen_586x1208.png");

  await app.press("返回阅读");
  expect(app.texts()).not.toContain("文件与原图信息");
});
