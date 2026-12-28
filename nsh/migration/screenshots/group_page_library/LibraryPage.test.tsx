import { expect, open, test } from "nsh/test";

test("PtiloLibraryPage renders desktop (1920x1209) and mobile (585x1209) baselines", async () => {
  const desktop = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });

  expect(desktop.texts()).toContain("收藏镜像");
  expect(desktop.texts()).toContain("公开收藏");
  expect(desktop.texts()).toContain("私密收藏");
  expect(desktop.texts()).toContain("整理收藏与标签");
  await desktop.screenshot("nsh/library_desktop_m3.png");

  // True mobile viewport (DPR=2 -> 292.5x604.5 logical yields 585x1209 PNG)
  const mobile = await open("./App.tsx", {
    platform: "macos",
    width: 292.5,
    height: 604.5,
  });
  await mobile.press("返回");
  expect(mobile.texts()).toContain("收藏镜像");
  expect(mobile.texts()).toContain("公开");
  expect(mobile.texts()).toContain("私密");
  await mobile.screenshot("nsh/library_mobile_m3.png");
});

test("PtiloLibraryPage supports sub-section switching, restrict toggle, tag filter, batch toolbar, and history time filter", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 604.5,
  });

  // Public / Private restrict switch
  await app.press("id:lib-restrict-private");
  await app.press("id:lib-restrict-public");

  // Tag filter bar toggle
  await app.press("id:lib-tags-chip");
  expect(app.texts()).toContain("按标签筛选（共 12 个高频标签）");

  // Batch select mode & toolbar
  await app.press("id:lib-select-mode-btn");
  expect(app.texts()).toContain("已选择 0 件作品");
  await app.press("id:lib-card-illust:12400101");
  expect(app.texts()).toContain("已选择 1 件作品");
  await app.press("id:lib-select-mode-btn");

  // Switch to Curation Folders
  await app.press("id:lib-sec-curation");
  expect(app.texts()).toContain("策展画单");
  expect(app.texts()).toContain("新建画单");

  // Switch to Keep Vault
  await app.press("id:lib-sec-keep");
  expect(app.texts()).toContain("本地留存 Keep (2)");

  // Switch to History & test time filter
  await app.press("id:lib-sec-history");
  expect(app.texts()).toContain("浏览历史");
  await app.press("id:lib-history-time-today");
  await app.press("id:lib-history-time-all");

  // Switch to Local Cache & Site Tag Panel
  await app.press("id:lib-sec-cache");
  expect(app.texts()).toContain("镜像与标签库");
  expect(app.texts()).toContain("收藏标签");
  expect(app.texts()).toContain("屏蔽黑名单");
  expect(app.texts()).toContain("白名单放行");
});
