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

test("MeShowcase covers Dark/Light/Energy, signed-out/empty/loading/error states, and mobile safeAreaBottom", async () => {
  // Desktop content pane matches flutter_latest/ptilo/desktop/tab-me.png
  const desktop = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 1202,
    height: 774,
  });

  const texts = desktop.texts();
  expect(texts).toContain("我的");
  expect(texts).toContain("Expressive");
  expect(texts).toContain("已登录");
  expect(texts).toContain("收藏查重");
  expect(texts).toContain("本地留存");
  expect(texts).toContain("我的工作台");
  expect(texts).toContain("收藏 30");
  expect(texts).toContain("跟随系统");
  expect(texts).not.toContain("Follow system");
  expect(texts).toContain("最常使用设置");
  expect(texts).toContain("Dock 与导航 · 收起");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_dark.png");

  // All 9 widgets expanded
  await desktop.press("TOGGLE_ALL");
  const allTexts = desktop.texts();
  expect(allTexts).toContain("全部 9 枚");
  expect(allTexts).toContain("插画卡片 · 瀑布流");
  expect(allTexts).toContain("图床 · 直连关");
  expect(allTexts).toContain("快速回顾");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_all9_dark.png");

  // Desktop Light (Expressive)
  await desktop.press("TOGGLE_ALL");
  await desktop.press("NEXT_STATE");
  const lightTexts = desktop.texts();
  expect(lightTexts).toContain("Expressive");
  expect(lightTexts).toContain("我的工作台");
  expect(lightTexts).toContain("Dock 与导航 · 收起");
  expect(lightTexts).toContain("最常使用设置");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_light.png");

  // Desktop Energy Dark
  await desktop.press("NEXT_STATE");
  await desktop.press("NEXT_STATE");
  await desktop.press("NEXT_STATE");
  await desktop.press("TOGGLE_ENERGY");
  expect(desktop.texts()).toContain("Energy");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_energy_dark.png");

  // Desktop Energy Light
  await desktop.press("NEXT_STATE");
  expect(desktop.texts()).toContain("Energy");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_energy_light.png");

  // Desktop Signed-out state & round-trip restoration
  await desktop.press("TOGGLE_AUTH");
  const signedOutTexts = desktop.texts();
  expect(signedOutTexts).toContain("未登录");
  expect(signedOutTexts).toContain("立即登录");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_signed_out.png");
  await desktop.press("TOGGLE_AUTH");
  expect(desktop.texts()).toContain("已登录");

  // Desktop Empty state & round-trip restoration
  await desktop.press("TOGGLE_EMPTY");
  const emptyTexts = desktop.texts();
  expect(emptyTexts).toContain("收藏 0");
  expect(emptyTexts).toContain("暂无收藏本地缓存预览");
  expect(emptyTexts).toContain("暂无下载任务");
  expect(emptyTexts).toContain("暂无常用设置");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_empty.png");
  await desktop.press("TOGGLE_EMPTY");
  expect(desktop.texts()).toContain("收藏 30");

  // Desktop Loading state
  await desktop.press("TOGGLE_LOADING");
  expect(desktop.texts()).toContain("正在同步账号与收藏库...");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_loading.png");
  await desktop.press("TOGGLE_LOADING");

  // Desktop Error state & Retry recovery
  await desktop.press("TOGGLE_ERROR");
  const errorTexts = desktop.texts();
  expect(errorTexts).toContain("加载失败");
  expect(errorTexts).toContain("无法同步账号与下载队列");
  await shot(desktop, "../migration/screenshots/nsh_latest/ptilo_me_desktop_error.png");
  await desktop.press("id:me-error-retry-btn");
  expect(desktop.texts()).not.toContain("无法同步账号与下载队列");

  // Mobile with explicit safeAreaBottom inset (simulating home indicator / gesture bar)
  const mobile = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 774,
    safeArea: { top: 47, bottom: 34, left: 0, right: 0 },
  });
  await mobile.press("NEXT_STATE");
  await mobile.press("NEXT_STATE");
  const mobileDarkTexts = mobile.texts();
  expect(mobileDarkTexts).toContain("我的工作台");
  expect(mobileDarkTexts).toContain("Expressive");
  expect(mobileDarkTexts).toContain("收藏 30");
  expect(mobileDarkTexts).toContain("Dock 与导航 · 收起");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_dark.png");

  // Mobile Light (Expressive) with safeAreaBottom
  await mobile.press("NEXT_STATE");
  const mobileLightTexts = mobile.texts();
  expect(mobileLightTexts).toContain("Expressive");
  expect(mobileLightTexts).toContain("我的工作台");
  expect(mobileLightTexts).toContain("最常使用设置");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_light.png");

  // Mobile Energy + Signed-out guidance banner with safeAreaBottom
  await mobile.press("TOGGLE_ENERGY");
  await mobile.press("TOGGLE_AUTH");
  const mobileEnergyOut = mobile.texts();
  expect(mobileEnergyOut).toContain("Energy");
  expect(mobileEnergyOut).toContain("未登录");
  expect(mobileEnergyOut).toContain("导入凭证");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_energy_signed_out.png");

  // Mobile Empty state guidance with safeAreaBottom
  await mobile.press("TOGGLE_EMPTY");
  const mobileEmptyTexts = mobile.texts();
  expect(mobileEmptyTexts).toContain("收藏 0");
  expect(mobileEmptyTexts).toContain("暂无收藏本地缓存预览");
  expect(mobileEmptyTexts).toContain("暂无下载任务");
  expect(mobileEmptyTexts).toContain("暂无常用设置");
  await shot(mobile, "../migration/screenshots/nsh_latest/ptilo_me_mobile_empty.png");
  await mobile.press("TOGGLE_EMPTY");

  // Mobile Loading & Error recovery with safeAreaBottom
  await mobile.press("TOGGLE_LOADING");
  expect(mobile.texts()).toContain("正在同步账号与收藏库...");
  await mobile.press("TOGGLE_LOADING");
  await mobile.press("TOGGLE_ERROR");
  expect(mobile.texts()).toContain("无法同步账号与下载队列");
  await mobile.press("id:me-error-retry-btn");
  expect(mobile.texts()).not.toContain("无法同步账号与下载队列");

  // 390x844 standard phone viewport with safeAreaBottom=34
  const phone844 = await open("./MeShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
    safeArea: { top: 47, bottom: 34, left: 0, right: 0 },
  });
  await phone844.press("NEXT_STATE");
  await phone844.press("NEXT_STATE");
  expect(phone844.texts()).toContain("我的工作台");
  expect(phone844.texts()).toContain("收藏 30");
  await phone844.press("TOGGLE_EMPTY");
  expect(phone844.texts()).toContain("暂无收藏本地缓存预览");
  expect(phone844.texts()).toContain("暂无下载任务");
  expect(phone844.texts()).toContain("暂无常用设置");
  await phone844.press("TOGGLE_AUTH");
  expect(phone844.texts()).toContain("未登录");
  expect(phone844.texts()).toContain("导入凭证");
  await shot(phone844, "../migration/screenshots/nsh_latest/ptilo_me_mobile_390x844_empty.png");

  // [R43] Expanded/compact board & quick-control strip decomposition round-trip
  const boardCheck = await open("./MeShowcase.tsx", { platform: "macos", width: 1280, height: 860 });
  await boardCheck.press("NEXT_STATE");
  await boardCheck.press("NEXT_STATE");
  expect(boardCheck.texts()).toContain("收藏 30");
  await boardCheck.press("TOGGLE_ALL_WIDGETS");
  expect(boardCheck.texts()).toContain("插画卡片 · 瀑布流");
  expect(boardCheck.texts()).toContain("快速回顾");
  expect(boardCheck.texts()).toContain("跟随系统");
  await boardCheck.press("TOGGLE_ALL_WIDGETS");
  expect(boardCheck.texts()).toContain("收藏 30");
});
