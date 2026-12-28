import { expect, open, test } from "nsh/test";

test("PtiloMePage headless interactions: sections, edit mode, all widgets, and mobile layout", async () => {
  // Desktop 1920x1209 at DPR=2 -> 960x604.5 logical
  const desktop = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });

  const desktopTexts = desktop.texts();
  expect(desktopTexts).toContain("我的");
  expect(desktopTexts).toContain("canwang");
  expect(desktopTexts).toContain("已登录");
  expect(desktopTexts).toContain("我的工作台");
  expect(desktopTexts).toContain("推荐历史");
  expect(desktopTexts).toContain("收藏查重");
  expect(desktopTexts).toContain("本地留存");
  expect(desktopTexts).toContain("100%");
  expect(desktopTexts).toContain("Follow system");

  // Toggle edit mode -> shows edit banner & quick controls
  await desktop.press("id:me_board_edit_toggle");
  const editTexts = desktop.texts();
  expect(editTexts).toContain("完成布局");
  expect(editTexts).toContain("未绑定本地配置（只读预览），快捷开关暂不可持久化。");
  await desktop.press("id:me_board_reset_btn");

  // Toggle expanded all-widgets view -> shows VenireCoverTintedBentoCard featured bookmark
  await desktop.press("id:me_board_shuffle_toggle");
  const allTexts = desktop.texts();
  expect(allTexts).toContain("返回看板");
  expect(allTexts).toContain("Winter Sketchbook");
  await desktop.press("id:me_board_shuffle_toggle");

  // Mobile 585x1209 at DPR=2 -> 292.5x604.5 logical
  const mobile = await open("./App.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
  });
  await mobile.press("id:harness_next_mode");
  const mobileTexts = mobile.texts();
  expect(mobileTexts).toContain("我的");
  expect(mobileTexts).toContain("个人主页");
  expect(mobileTexts).toContain("我的工作台");
  expect(mobileTexts).toContain("收藏");
});

test("PtiloMePage renders honest disconnected/empty state when backend props are omitted", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  // Advance to mode index 4 (emptyState: true)
  for (let i = 0; i < 4; i++) {
    await app.press("id:harness_next_mode");
  }
  const texts = app.texts();
  expect(texts).toContain("未登录");
  expect(texts).toContain("暂无下载任务 · 未接入实时下载队列");
  expect(texts).toContain("—");
});

test("PtiloMePage desktop (1920x1209) and mobile (585x1209) screenshots", async () => {
  const desktop = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });
  await desktop.screenshot("nsh/tab-me-desktop.png");

  const mobile = await open("./App.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
  });
  await mobile.press("id:harness_next_mode");
  await mobile.screenshot("nsh/tab-me-mobile.png");
});
