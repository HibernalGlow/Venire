import { expect, open, test } from "nsh/test";

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("MeStripParityShowcase covers Expressive/Energy Dark/Light, empty, loading, and error states", async () => {
  const app = await open("./MeStripParityShowcase.tsx", {
    platform: "macos",
    width: 420,
    height: 290,
  });

  const texts = app.texts();
  expect(texts).toContain("晨雾中的白面鸮与玻璃花房 (3P)");
  expect(texts).toContain("雨夜霓虹站台 · 第 4 页");
  expect(texts).toContain("海岸物语 第4话 漫画特辑 (12P)");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_real_dark.png");

  await app.press("TOGGLE_THEME");
  expect(app.texts()).toContain("晨雾中的白面鸮与玻璃花房 (3P)");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_real_light.png");

  // Energy Light & Energy Dark
  await app.press("TOGGLE_PALETTE");
  expect(app.texts()).toContain("雨夜霓虹站台 · 第 4 页");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_energy_light.png");

  await app.press("TOGGLE_THEME");
  expect(app.texts()).toContain("海岸物语 第4话 漫画特辑 (12P)");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_energy_dark.png");

  // Empty state
  await app.press("TOGGLE_EMPTY");
  expect(app.texts()).toContain("当前无进行中下载任务");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_empty.png");

  // Loading state
  await app.press("TOGGLE_LOADING");
  expect(app.texts()).toContain("正在加载下载队列...");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_loading.png");
  await app.press("TOGGLE_LOADING");

  // Error state & Retry recovery
  await app.press("TOGGLE_ERROR");
  expect(app.texts()).toContain("异常");
  expect(app.texts()).toContain("下载队列状态获取失败");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_me_strip_error.png");
  await app.press("id:me-strip-error-retry-btn");
  expect(app.texts()).not.toContain("下载队列状态获取失败");

  // Mobile viewport with explicit safeAreaBottom inset
  const mobile = await open("./MeStripParityShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 290,
    safeArea: { top: 47, bottom: 34, left: 0, right: 0 },
  });
  expect(mobile.texts()).toContain("晨雾中的白面鸮与玻璃花房 (3P)");
  await mobile.press("TOGGLE_EMPTY");
  expect(mobile.texts()).toContain("当前无进行中下载任务");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_strip_mobile_empty.png");

  // Wide viewport switching preserves long titles without truncation loss
  const wide = await open("./MeStripParityShowcase.tsx", {
    platform: "macos",
    width: 720,
    height: 290,
  });
  const wideTexts = wide.texts();
  expect(wideTexts).toContain("晨雾中的白面鸮与玻璃花房 (3P)");
  expect(wideTexts).toContain("雨夜霓虹站台 · 第 4 页");
  expect(wideTexts).toContain("海岸物语 第4话 漫画特辑 (12P)");
  await shot(wide, "../migration/screenshots/nsh_latest/ptilo_me_strip_wide_dark.png");
});
