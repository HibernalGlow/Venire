import { expect, open, test } from "nsh/test";

test("Dynamic color parity 4-group captures (Light/Dark x Desktop/Mobile) + Detail & Search probe checks", async () => {
  // 1. Light Desktop (1920x1209 target @ 2x DPR -> logical 960x604.5)
  const lightDesktop = await open("./EntryLightDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  const ldTexts = lightDesktop.texts().join(" | ");
  expect(ldTexts).toContain("外观与动态颜色 · 浅色");
  expect(ldTexts).toContain("详情页动态颜色探针");
  expect(ldTexts).toContain("搜索页动态颜色探针");
  expect(ldTexts).toContain("preset=ptiloSage");
  await lightDesktop.screenshot("nsh/dynamic_light_desktop_1920x1209.png");

  // 2. Light Mobile (585x1209 target @ 2x DPR -> logical 292.5x604.5)
  const lightMobile = await open("./EntryLightMobile.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
    safeArea: { bottom: 34 },
  });
  const lmTexts = lightMobile.texts().join(" | ");
  expect(lmTexts).toContain("外观与动态颜色 · 浅色");
  expect(lmTexts).toContain("详情页动态颜色探针");
  expect(lmTexts).toContain("搜索页动态颜色探针");
  await lightMobile.screenshot("nsh/dynamic_light_mobile_585x1209.png");

  // 3. Dark Desktop (1920x1209 target @ 2x DPR -> logical 960x604.5)
  const darkDesktop = await open("./EntryDarkDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  const ddTexts = darkDesktop.texts().join(" | ");
  expect(ddTexts).toContain("外观与动态颜色 · 暗色");
  expect(ddTexts).toContain("详情页动态颜色探针");
  expect(ddTexts).toContain("搜索页动态颜色探针");
  expect(ddTexts).toContain("seed=#5D7A44");
  await darkDesktop.screenshot("nsh/dynamic_dark_desktop_1920x1209.png");

  // Dynamic seed propagation check on Dark Desktop (ptiloSage -> systemBlue #1A73E8)
  await darkDesktop.press("preset-systemBlue");
  const sbTexts = darkDesktop.texts().join(" | ");
  expect(sbTexts).toContain("preset=system");
  expect(sbTexts).toContain("seed=#1A73E8");
  expect(sbTexts).toContain("source=systemAccent");
  await darkDesktop.screenshot("nsh/dynamic_system_blue_desktop.png");

  // 4. Dark Mobile (585x1209 target @ 2x DPR -> logical 292.5x604.5)
  const darkMobile = await open("./EntryDarkMobile.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
    safeArea: { bottom: 34 },
  });
  const dmTexts = darkMobile.texts().join(" | ");
  expect(dmTexts).toContain("外观与动态颜色 · 暗色");
  expect(dmTexts).toContain("详情页动态颜色探针");
  expect(dmTexts).toContain("搜索页动态颜色探针");
  await darkMobile.screenshot("nsh/dynamic_dark_mobile_585x1209.png");
});
