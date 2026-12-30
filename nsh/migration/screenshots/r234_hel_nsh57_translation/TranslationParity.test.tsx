import { expect, open, test } from "nsh/test";

test("NSH-57 renders real translation settings & credentials dialogs (desktop + mobile)", async () => {
  const desktop = await open("./TranslationParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const desktopTexts = desktop.texts();
  expect(desktopTexts).toContain("翻译与 AI · 详情页翻译设置");
  expect(desktopTexts).toContain("翻译引擎路由");
  expect(desktopTexts).toContain("Index Translate");
  expect(desktopTexts).toContain("恢复默认路由");
  await desktop.screenshot("nsh/nsh57_settings_desktop.png");

  await desktop.press("id:mode-credentials");
  const credTexts = desktop.texts();
  expect(credTexts).toContain("配置百度翻译凭据");
  expect(credTexts).toContain("凭据仅在提交时传递给安全存储通道，本组件不会明文落盘或写入日志。");
  await desktop.screenshot("nsh/nsh57_credentials_desktop.png");

  const mobile = await open("./TranslationParity.tsx", {
    platform: "macos",
    width: 292,
    height: 604,
  });
  expect(mobile.texts()).toContain("翻译引擎路由");
  await mobile.screenshot("nsh/nsh57_settings_mobile.png");
});
