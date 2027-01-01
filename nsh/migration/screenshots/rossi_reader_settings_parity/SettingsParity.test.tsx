import { expect, open, test } from "nsh/test";

test("RossiReaderSettingsSheet mobile 585x1040: all 6 dock tabs, 3 height tiers, and Ptilo mode", async () => {
  const page = await open("./SettingsParityApp.tsx", {
    platform: "macos",
    width: 585,
    height: 1040,
    safeArea: { top: 24, bottom: 20 },
  });

  // 1. Tab 1: 阅读 — Tier 1 (0.72) matching reference 1798748544072.jpeg
  const readTexts = page.texts();
  expect(readTexts).toContain("阅读");
  expect(readTexts).toContain("自适应取色");
  expect(readTexts).toContain("边缘渐变");
  expect(readTexts).toContain("背景压暗");
  expect(readTexts).toContain("自动阅读");
  expect(readTexts).toContain("预加载");
  expect(readTexts).toContain("图片解码模式");
  await page.screenshot("nsh/tab_read_tier1_072.png");

  // Tier 2 (0.90) — click drag handle to step up from 0.72 -> 0.90
  await page.press("id:venire-expandable-sheet-drag-handle");
  await page.screenshot("nsh/tab_read_tier2_090.png");

  // Tier 3 (1.00 Fullscreen) — click fullscreen button in header
  await page.press("id:venire-expandable-sheet-fullscreen-toggle");
  await page.screenshot("nsh/tab_read_tier3_100.png");

  // Restore to Tier 2 (0.90) for comfortable inspection of remaining 5 dock tabs
  await page.press("id:venire-expandable-sheet-fullscreen-toggle");
  await page.press("id:venire-expandable-sheet-drag-handle");

  // 2. Tab 2: 操作
  await page.press("操作");
  const gestureTexts = page.texts();
  expect(gestureTexts).toContain("操作");
  expect(gestureTexts).toContain("翻页点击模式");
  await page.screenshot("nsh/tab_gesture.png");

  // 3. Tab 3: 界面
  await page.press("界面");
  const screenTexts = page.texts();
  expect(screenTexts).toContain("界面");
  expect(screenTexts).toContain("底部进度条");
  await page.screenshot("nsh/tab_screen.png");

  // 4. Tab 4: 画质
  await page.press("画质");
  const pictureTexts = page.texts();
  expect(pictureTexts).toContain("画质");
  expect(pictureTexts).toContain("AI 超分辨率");
  await page.screenshot("nsh/tab_picture.png");

  // 5. Tab 5: 翻译
  await page.press("翻译");
  const translateTexts = page.texts();
  expect(translateTexts).toContain("翻译");
  expect(translateTexts).toContain("翻译当前页");
  await page.screenshot("nsh/tab_translate.png");

  // 6. Tab 6: 本漫
  await page.press("本漫");
  const perComicTexts = page.texts();
  expect(perComicTexts).toContain("本漫");
  await page.screenshot("nsh/tab_per_comic.png");

  // 7. Switch to Ptilo mode -> Tab 6 adapts to 本作 & shows 跟随全局
  await page.press("id:harness-mode-ptilo");
  const ptiloPerWorkTexts = page.texts();
  expect(ptiloPerWorkTexts).toContain("本作");
  expect(ptiloPerWorkTexts).toContain("跟随全局");
  await page.screenshot("nsh/ptilo_tab_per_work.png");

  // Ptilo Tab 1: 阅读 (no chapter preload)
  await page.press("阅读");
  await page.screenshot("nsh/ptilo_tab_read.png");
});

test("RossiReaderSettingsSheet desktop 1280x800: wide collapsible sidebar layout", async () => {
  const desktop = await open("./SettingsParityDesktopApp.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  const texts = desktop.texts();
  expect(texts).toContain("阅读");
  expect(texts).toContain("操作");
  expect(texts).toContain("界面");
  expect(texts).toContain("画质");
  expect(texts).toContain("翻译");
  expect(texts).toContain("本漫");
  await desktop.screenshot("nsh/desktop_sidebar_read.png");
});
