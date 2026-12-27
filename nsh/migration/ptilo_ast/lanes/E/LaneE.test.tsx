import { expect, open, test } from "nsh/test";
import {
  pickFocusDownloadTask,
  type PtiloDownloadTaskSummary,
} from "../../../../packages/venire-ui/src/components/me/PtiloDownloadActiveStrip";

const desktop = { platform: "macos", width: 960, height: 1400 } as const;
const mobile = { platform: "macos", width: 390, height: 1200 } as const;

test("pickFocusDownloadTask prioritizes active > failed > completed by latest updatedAt and handles empty", () => {
  expect(pickFocusDownloadTask([])).toBeNull();
  const sample: PtiloDownloadTaskSummary[] = [
    { taskId: "c1", title: "DoneOld", status: "completed", progress: 1, downloadedBytes: 100, totalBytes: 100, updatedAt: 10 },
    { taskId: "f1", title: "FailOld", status: "failed", progress: 0.2, downloadedBytes: 20, totalBytes: 100, updatedAt: 20 },
    { taskId: "f2", title: "FailNew", status: "failed", progress: 0.3, downloadedBytes: 30, totalBytes: 100, updatedAt: 50 },
    { taskId: "a1", title: "ActiveOld", status: "paused", progress: 0.5, downloadedBytes: 50, totalBytes: 100, updatedAt: 30 },
    { taskId: "a2", title: "ActiveNew", status: "downloading", progress: 0.7, downloadedBytes: 70, totalBytes: 100, updatedAt: 60 },
  ];
  expect(pickFocusDownloadTask(sample)?.taskId).toBe("a2");
  expect(pickFocusDownloadTask(sample.filter((t) => t.status !== "downloading" && t.status !== "paused"))?.taskId).toBe("f2");
  expect(pickFocusDownloadTask(sample.filter((t) => t.status === "completed"))?.taskId).toBe("c1");
});

test("MeTinyBadge compat entry reuses MeTinyBadge.gen.tsx reactively across themes and empty state", async () => {
  const app = await open("./App.tsx", desktop);
  expect(app.texts("id:compat-tiny-badge")).toEqual(["收藏 30"]);
  const darkColor = app.spanStyle("text:收藏 30").color;

  await app.press("id:btn-toggle-theme");
  const lightColor = app.spanStyle("text:收藏 30").color;
  expect(lightColor).not.toBe(darkColor);

  await app.press("id:btn-toggle-empty");
  expect(app.texts("id:compat-tiny-badge")).toEqual(["空态 0"]);
});

test("MeLibraryWidget handles segmented tabs, re-tap jump params, artwork detail tap, chevron, empty & compact states", async () => {
  const app = await open("./App.tsx", desktop);

  // Default tab 0 (收藏) selected; re-tapping selected tab jumps to section 0
  expect(Boolean(app.accessibility("id:me_library_tab_0")?.selected)).toBe(true);
  await app.press("id:me_library_tab_0");
  expect(app.texts("id:telemetry-last")).toEqual(["library:section:0"]);

  // Tapping an artwork preview card emits exact item id & title
  await app.press("id:me_library_preview_bm-101");
  expect(app.texts("id:telemetry-last")).toEqual(["library:detail:bm-101:晨雾花房与白面鸮"]);

  // Switch to tab 1 (稍后) -> does not jump on first tap, updates previews, then chevron jumps to section 2
  const countBeforeSwitch = app.texts("id:telemetry-count")[0];
  await app.press("id:me_library_tab_1");
  expect(Boolean(app.accessibility("id:me_library_tab_1")?.selected)).toBe(true);
  expect(app.texts("id:telemetry-count")[0]).toBe(countBeforeSwitch);
  expect(app.shows("星港观测塔")).toBe(true);

  await app.press("id:me_library_open_section_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["library:section:2"]);

  // Switch to tab 2 (历史) and tap view-all card -> section 3
  await app.press("id:me_library_tab_2");
  expect(Boolean(app.accessibility("id:me_library_tab_2")?.selected)).toBe(true);
  await app.press("id:me_library_view_all_card");
  expect(app.texts("id:telemetry-last")).toEqual(["library:section:3"]);

  // Empty mode renders empty CTA button with section jump
  await app.press("id:btn-toggle-empty");
  expect(app.shows("打开收藏库（历史）")).toBe(true);
  await app.press("id:me_library_empty_open_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["library:section:3"]);

  // Compact mode uses MeTinyBadge and card tap opens library
  await app.press("id:btn-toggle-compact");
  expect(app.texts("id:me_library_compact_later_badge")).toEqual(["稍后 0"]);
  expect(app.texts("id:me_library_compact_history_badge")).toEqual(["历史 0"]);
  await app.press("id:me_widget_me_library");
  expect(app.texts("id:telemetry-last")).toEqual(["library:open"]);
});

test("MeDownloadsWidget and PtiloDownloadActiveStrip cover active, failed, completed, empty states and all action callbacks", async () => {
  const app = await open("./App.tsx", desktop);

  // Active state: shows 33% (1/3 completed), active badge, directory/refresh/queue buttons
  expect(app.texts("id:me_downloads_pct")).toEqual(["33%"]);
  expect(app.texts("id:me_downloads_done_badge")).toEqual(["完成 1"]);
  expect(app.texts("id:me_downloads_active_badge")).toEqual(["进行中 1"]);

  await app.press("id:me_downloads_dir_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["downloads:dir"]);

  await app.press("id:me_downloads_refresh_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["downloads:refresh"]);

  // Primary button shows "重试" because active fixture also has 1 failed task
  expect(app.texts("id:me_downloads_primary_btn")).toEqual(["重试"]);
  await app.press("id:me_downloads_primary_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["downloads:retryAll"]);

  // Failed scenario: active=0, failed=1 -> failed badge + strip retry button
  await app.press("id:btn-dl-failed");
  expect(app.texts("id:me_downloads_failed_badge")).toEqual(["失败 1"]);
  await app.press("id:me_downloads_strip_retry");
  expect(app.texts("id:telemetry-last")).toEqual(["downloads:retryTask:dl-fail-2"]);

  // Completed scenario: primary button is "队列", strip open calls onOpenTask
  await app.press("id:btn-dl-done");
  expect(app.texts("id:me_downloads_pct")).toEqual(["100%"]);
  expect(app.texts("id:me_downloads_primary_btn")).toEqual(["队列"]);
  await app.press("id:me_downloads_primary_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["downloads:open"]);

  await app.press("id:me_downloads_strip_open");
  expect(app.texts("id:telemetry-last")).toEqual(["downloads:openTask:dl-done-2"]);

  // Empty scenario: 100%, 完成 0, standalone strip renders nothing
  await app.press("id:btn-dl-empty");
  expect(app.texts("id:me_downloads_pct")).toEqual(["100%"]);
  expect(app.texts("id:me_downloads_done_badge")).toEqual(["完成 0"]);
  expect(app.texts("id:standalone-strip-box")).toEqual([]);
});

test("MeCardStyleWidget, MeAppearanceWidget, MeDockNavWidget, MeSystemQuickWidget emit state changes and settings jumps", async () => {
  const app = await open("./App.tsx", desktop);

  // MeCardStyleWidget
  await app.press("id:me_card_style_opt_square");
  expect(app.texts("id:telemetry-last")).toEqual(["cardStyle:aspect:square"]);
  expect(app.shows("插画卡片 · 1:1")).toBe(true);
  await app.press("id:me_card_style_open_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["cardStyle:openSettings"]);

  // MeAppearanceWidget
  await app.press("id:me_appearance_opt_light");
  expect(app.texts("id:telemetry-last")).toEqual(["appearance:mode:light"]);
  expect(app.shows("浅色")).toBe(true);
  await app.press("id:me_appearance_open_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["appearance:openSettings"]);

  // MeDockNavWidget
  await app.press("id:me_dock_nav_opt_selected");
  expect(app.texts("id:telemetry-last")).toEqual(["dock:label:selected"]);
  await app.press("id:me_dock_nav_sidebar_toggle");
  expect(app.texts("id:telemetry-last")).toEqual(["dock:sidebar:true"]);
  expect(app.shows("Dock 与导航 · 展开")).toBe(true);
  await app.press("id:me_dock_nav_open_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["dock:openSettings"]);

  // MeSystemQuickWidget
  await app.press("id:me_system_quick_opt_PIXIV_CAT");
  expect(app.texts("id:telemetry-last")).toEqual(["system:host:PIXIV_CAT"]);
  await app.press("id:me_system_quick_open_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["system:openSettings"]);
});

test("MeQuickReviewWidget, MeStatisticsWidget, MeFollowingArtistsWidget, MeFrequentSettingsWidget callbacks and empty states", async () => {
  const app = await open("./App.tsx", desktop);

  // MeQuickReviewWidget
  await app.press("id:me_quick_review_opt_stack");
  expect(app.texts("id:telemetry-last")).toEqual(["quickReview:layout:stack"]);
  await app.press("id:me_quick_review_start_btn");
  expect(app.texts("id:telemetry-last")).toEqual(["quickReview:start:stack"]);

  // MeStatisticsWidget
  await app.press("id:me_widget_me_statistics");
  expect(app.texts("id:telemetry-last")).toEqual(["stats:open"]);

  // MeFollowingArtistsWidget
  await app.press("id:me_widget_me_following_artists");
  expect(app.texts("id:telemetry-last")).toEqual(["following:open"]);

  // MeFrequentSettingsWidget
  await app.press("id:me_frequent_row_card_meta");
  expect(app.texts("id:telemetry-last")).toEqual(["frequent:row:card_meta:画框信息栏与质感"]);
  await app.press("id:me_widget_header_open_settings:frequent");
  expect(app.texts("id:telemetry-last")).toEqual(["frequent:open"]);

  // Empty mode checks for stats, following, frequent
  await app.press("id:btn-toggle-empty");
  expect(app.shows("收藏 · 0 下载")).toBe(true);
  expect(app.shows("暂无常用设置")).toBe(true);
});

test("390px mobile layout keeps Me widgets within viewport bounds without zero-size collapse", async () => {
  const app = await open("./App.tsx", mobile);
  const libBox = app.layout("id:me_widget_me_library");
  const dlBox = app.layout("id:me_widget_me_downloads");
  expect(libBox).not.toBeNull();
  expect(dlBox).not.toBeNull();
  expect(libBox!.width).toBeGreaterThan(300);
  expect(libBox!.width).toBeLessThanOrEqual(390);
  expect(dlBox!.width).toBeGreaterThan(300);
  expect(dlBox!.width).toBeLessThanOrEqual(390);
});
