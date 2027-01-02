import { expect, open, test } from "nsh/test";

test("R244AC NSH-62 Desktop 1920x1208 (960x604@2x) 4 sidebar modes", async () => {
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

  await app.press("✕");
  expect(app.texts()).not.toContain("文件与原图信息");
});

test("R244AC NSH-62 Mobile 586x1208 (293x604@2x) fullscreen Predictive Back", async () => {
  const app = await open("./Nsh62ReaderDetailParity.tsx", {
    platform: "macos",
    width: 293,
    height: 604,
  });
  const texts = app.texts();
  expect(texts).toContain("第一话 封面原画");
  expect(texts).toContain("关闭详情");
  expect(texts).not.toContain("◧ 左侧停靠");
  await app.screenshot("nsh/mobile_fullscreen_586x1208.png");

  await app.press("关闭详情");
  expect(app.texts()).not.toContain("文件与原图信息");
});
