import { expect, open, test } from "nsh/test";
import { formatDownloadRootKindBadge } from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter";
import {
  DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
  describePtiloDownloadAutomationSteps,
  hasAnyDownloadPostAction,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadAutomationAdapter";
import {
  clampDownloadProgress,
  formatDownloadHistoryTimestamp,
  getDownloadStatusGroup,
  isDownloadImagePath,
  PtiloDownloadSpeedMeter,
  ptiloFilterDownloads,
  ptiloFormatBytes,
  ptiloGroupDownloads,
  ptiloSaveWhileReadingSettingKey,
  ptiloSaveWhileReadingSitesFor,
  ptiloSortByGroup,
  resolveNetworkThumbnailUrl,
  type PtiloDownloadTaskSummary,
} from "../../../../packages/venire-ui/src/components/downloads/ptilo_download_models";
import {
  isQuickReviewDialActionAvailable,
  parseQuickReviewControlConfig,
  resolveQuickReviewDialPlacement,
} from "../../../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";
import {
  isValidPtiloBrowserInitialUrl,
  PtiloWebMediaItemModel,
  PtiloWebMediaScanResultModel,
} from "../../../../packages/venire-ui/src/components/web_media/ptilo_web_media_models";
import { processPtiloWebMediaSelection } from "../../../../packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter";
import {
  computePtiloGestureActiveScopes,
  defaultPtiloGestureEngineConfig,
  dispatchPtiloGestureAction,
} from "../../../../packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter";
import {
  LANE_G_RULE_DISPATCHERS,
  LANE_G_RULE_SAMPLES,
} from "./rule_samples";

const desktopOptions = { platform: "macos", width: 960, height: 760 } as const;

test("downloads pure helpers: image paths, progress clamp, speed meter, grouping, save-while-reading", () => {
  expect(isDownloadImagePath("/a/b/c.PNG")).toBe(true);
  expect(isDownloadImagePath("/a/b/c.webp")).toBe(true);
  expect(isDownloadImagePath("/a/b/c.pdf")).toBe(false);
  expect(isDownloadImagePath("/a/b/noext")).toBe(false);
  expect(isDownloadImagePath("/a/b/trailing.")).toBe(false);
  expect(isDownloadImagePath(null)).toBe(false);

  expect(resolveNetworkThumbnailUrl("  https://img.example/1.jpg ")).toBe("https://img.example/1.jpg");
  expect(resolveNetworkThumbnailUrl("ftp://img.example/1.jpg")).toBeNull();
  expect(resolveNetworkThumbnailUrl("")).toBeNull();

  expect(clampDownloadProgress(Number.NaN)).toBe(0);
  expect(clampDownloadProgress(-0.5)).toBe(0);
  expect(clampDownloadProgress(1.8)).toBe(1);
  expect(clampDownloadProgress(0.45)).toBe(0.45);

  expect(ptiloFormatBytes(0)).toBe("0 B");
  expect(ptiloFormatBytes(512)).toBe("512 B");
  expect(ptiloFormatBytes(1536)).toBe("1.5 KB");
  expect(ptiloFormatBytes(7.1 * 1024 * 1024)).toBe("7.1 MB");

  expect(getDownloadStatusGroup("running")).toBe("downloading");
  expect(getDownloadStatusGroup("queued")).toBe("waiting");
  expect(getDownloadStatusGroup("paused")).toBe("paused");
  expect(getDownloadStatusGroup("cancelled")).toBe("failed");
  expect(getDownloadStatusGroup("completed")).toBe("completed");

  const meter = new PtiloDownloadSpeedMeter();
  const baseTask: PtiloDownloadTaskSummary = {
    taskId: "t1",
    title: "A",
    workId: 1,
    status: "downloading",
    outputPath: "",
    progress: 0.1,
    totalBytes: 10_000,
    downloadedBytes: 1000,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "1",
    mediaUrl: "",
    updatedAt: 1000,
  };
  meter.sample([baseTask], 1000);
  meter.sample([{ ...baseTask, downloadedBytes: 3000 }], 2000);
  expect(meter.bytesPerSec).toBe(2000);
  meter.sample([{ ...baseTask, status: "completed", downloadedBytes: 10_000 }], 3000);
  expect(meter.bytesPerSec).toBe(0);

  const t2: PtiloDownloadTaskSummary = { ...baseTask, taskId: "t2", title: "", workId: 42, status: "paused", sourceId: "x", sourceDisplayName: "X" };
  expect(ptiloFilterDownloads([baseTask, t2], "paused").map((x) => x.taskId)).toEqual(["t2"]);
  expect(Object.keys(ptiloGroupDownloads([baseTask, t2], "work"))).toEqual(["A", "#42"]);
  expect(ptiloSortByGroup([baseTask, t2], "source").map((x) => x.taskId)).toEqual(["t1", "t2"]);

  expect(ptiloSaveWhileReadingSettingKey("  PIXIV ")).toBe("download.saveWhileReading.pixiv");
  const swr = ptiloSaveWhileReadingSitesFor(["pixiv", " PIXIV ", "kemono", "  "]);
  expect(swr.map((s) => s.id)).toEqual(["pixiv", "kemono"]);
  expect(formatDownloadHistoryTimestamp(0)).toBe("");
  expect(formatDownloadHistoryTimestamp(1735300000000 - 30_000, 1735300000000)).toBe("刚刚");
  expect(formatDownloadHistoryTimestamp(1735300000000 - 15 * 60_000, 1735300000000)).toBe("15 分钟前");
});

test("downloads UI: thumbnails, progress, status hints, error/null/retry/cancel/delete-confirm callbacks, light & dark", async () => {
  const app = await open("./App.tsx", desktopOptions);
  await app.waitFor("夏夜星轨 · 4K 原图");

  // Thumbnail local size reported and null task placeholder shown safely
  expect(app.texts("id:lane-g-last-size").join("")).toBe("size:1200x1600");
  expect(app.texts("id:thumb-null-task").join("")).toContain("空占位");

  // Simulate local thumbnail failure -> falls back to network preview tier
  await app.press("id:toggle-thumb-local-err");
  await app.waitFor("网络预览");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:thumb:fallback-network");

  // Status hints & clamped NaN progress
  expect(app.texts("id:card-task-active-1-status").join("")).toContain("45%");
  expect(app.texts("id:card-task-active-1-hint").join("")).toContain("下载中 · 1.8 MB / 4.0 MB");
  expect(app.texts("id:card-task-failed-3-hint").join("")).toContain("HTTP 503 服务暂时不可用");
  expect(app.texts("id:card-task-cancelled-4").join("")).toContain("#9001");
  expect(app.texts("id:card-task-cancelled-4-hint").join("")).toContain("任务已取消，可点击重试");

  // Compact stats bar pill toggle semantics (1 -> 0) and grouping cycle
  await app.press("id:stats-pill-running");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:filter:1");
  await app.press("id:stats-pill-running");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:filter:0");
  await app.press("id:stats-pill-grouping");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:grouping:work");
  await app.press("id:ptilo_download_history_pill");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:openHistory");

  // Exact callback arguments: pause, cancel, retry (failed + cancelled), openFile (valid vs empty path)
  await app.press("id:card-task-active-1-toggle-pause");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:togglePause:task-active-1");
  await app.press("id:card-task-active-1-cancel");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:cancel:task-active-1");
  await app.press("id:card-task-failed-3-retry");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:retry:task-failed-3");
  await app.press("id:card-task-cancelled-4-retry");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:retry:task-cancelled-4");
  await app.press("id:card-task-done-5-open");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:openFile:/virtual/mock/sakura.png");

  // Empty outputPath completed task must NOT trigger openFile callback
  await app.press("id:card-task-done-empty-path-6-open");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:openFile:/virtual/mock/sakura.png");

  // Delete-with-files confirmation: cancel must NOT confirm; confirm increments exactly once
  await app.press("id:card-task-done-5-delete-files");
  await app.waitFor("确认删除");
  await app.press("id:lane-g-delete-confirm-cancel");
  expect(app.texts("id:lane-g-confirm-count").join("")).toBe("confirmed:0");
  await app.press("id:card-task-done-5-delete-files");
  await app.waitFor("确认删除");
  await app.press("id:lane-g-delete-confirm-confirm");
  expect(app.texts("id:lane-g-confirm-count").join("")).toBe("confirmed:1");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:confirmDelete:task-done-5");

  // Toggle light & dark themes cleanly
  await app.press("id:lane-g-theme-toggle");
  await app.waitFor("浅色主题");
  await app.press("id:lane-g-theme-toggle");
  await app.waitFor("深色主题");
});

test("history controls, history tiles (missing/disabled redownload), and save-while-reading chips", async () => {
  const app = await open("./App.tsx", desktopOptions);
  await app.press("id:lane-g-tab-history");
  await app.waitFor("本地文件可用");

  expect(app.texts("id:downloads_history_item_hist-1").join("")).toContain("已下 3 次");
  expect(app.texts("id:downloads_history_item_hist-2").join("")).toContain("danbooru:153006759");
  expect(app.texts("id:downloads_history_item_hist-2").join("")).toContain("文件缺失");
  expect(app.texts("id:downloads_history_item_hist-2").join("")).toContain("已从队列清理");

  await app.press("id:history-filter-missing");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:historyFilter:missing");

  await app.press("id:downloads_history_redownload_hist-1");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:histRedownload:hist-1");

  // hist-2 has canRedownload=false: pressing must NOT override last event
  await app.press("id:downloads_history_redownload_hist-2");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:histRedownload:hist-1");

  // Save-while-reading toggle passes normalized siteId + next enabled boolean
  await app.press("id:dl_save_while_reading_kemono");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:swr:kemono:true");
  await app.press("id:dl_save_while_reading_pixiv");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:swr:pixiv:false");
});

test("quick_review chrome, error/retry state, dial availability, and config clamping", async () => {
  const cfg = parseQuickReviewControlConfig({
    placement: "left_dial",
    radius: 999,
    buttonSize: 10,
    longPressDelayMs: 10,
    longPress: "open_settings",
  });
  expect(cfg.placement).toBe("left_dial");
  expect(cfg.radius).toBe(128);
  expect(cfg.buttonSize).toBe(42);
  expect(cfg.longPressDelayMs).toBe(60);
  expect(cfg.extraAction).toBe("open_settings");
  expect(resolveQuickReviewDialPlacement("auto", true)).toBe("right_dial");
  expect(resolveQuickReviewDialPlacement("auto", false)).toBe("bottom_bar");

  expect(isQuickReviewDialActionAvailable("none", { enabled: true, hasActiveBatch: true, canGoPreviousBatch: true })).toBe(false);
  expect(isQuickReviewDialActionAvailable("previous_batch", { enabled: true, hasActiveBatch: true, canGoPreviousBatch: false })).toBe(false);
  expect(isQuickReviewDialActionAvailable("open_bubbles", { enabled: false, hasActiveBatch: false, canGoPreviousBatch: false })).toBe(true);
  expect(isQuickReviewDialActionAvailable("complete_batch", { enabled: false, hasActiveBatch: true, canGoPreviousBatch: false })).toBe(false);

  const app = await open("./App.tsx", desktopOptions);
  await app.press("id:lane-g-tab-quick_review");
  await app.waitFor("开始一次快速回顾");
  expect(app.texts("id:quick_review_count_badge").join("")).toBe("3/10");

  // Normal start
  await app.press("id:quick_review_start_btn");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:qr:start");

  // Error banner flips primary CTA to retry
  await app.press("id:qr-toggle-error");
  await app.waitFor("网络连接超时，请重试");
  expect(app.texts("id:quick_review_start_btn").join("")).toContain("重试");
  await app.press("id:quick_review_start_btn");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:qr:retry");

  // Dial: previous_batch disabled until canGoPreviousBatch=true
  await app.press("id:qr-dial-up");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:qr:retry");
  await app.press("id:qr-toggle-prev");
  await app.waitFor("返回上一批");
  await app.press("id:qr-dial-up");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:qrDial:previous_batch");

  // When disabled, open_bubbles (diagonal slot) still dispatches
  await app.press("id:qr-toggle-enabled");
  await app.press("id:qr-dial-tap");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:qrDial:previous_batch");
  await app.press("id:qr-dial-diagonal");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:qrDial:open_bubbles");
});

test("web_media lazy mount, URL guard, rejection dialog, and transient header release", async () => {
  expect(isValidPtiloBrowserInitialUrl("https://example.invalid/gallery")).toBe(true);
  expect(isValidPtiloBrowserInitialUrl("https://user:secret@example.invalid/gallery")).toBe(false);
  expect(isValidPtiloBrowserInitialUrl("javascript:alert(1)")).toBe(false);
  expect(isValidPtiloBrowserInitialUrl(null)).toBe(true);

  let releasedHook = 0;
  const good = new PtiloWebMediaItemModel({
    url: "https://example.invalid/pic.png",
    kind: "image",
    pageUrl: "https://example.invalid",
    pageTitle: "P",
    headers: { Authorization: "Bearer test" },
  });
  const bad = new PtiloWebMediaItemModel({
    url: "data:image/png;base64,AAA",
    kind: "image",
    pageUrl: "https://example.invalid",
    pageTitle: "P",
    headers: { Cookie: "a=b" },
  });
  const scan = new PtiloWebMediaScanResultModel({
    items: [good, bad],
    releaseTransientHeaders: () => {
      releasedHook += 1;
    },
  });
  expect(good.headers.Authorization).toBe("Bearer test");
  const ignored = processPtiloWebMediaSelection({
    active: true,
    sending: true,
    selection: scan,
    onOpenTransferable: () => {
      throw new Error("must not open while sending");
    },
    onShowRejections: () => {
      throw new Error("must not show while sending");
    },
  });
  expect(ignored.ignored).toBe(true);
  expect(releasedHook).toBe(1);
  expect(good.headersReleased).toBe(true);
  expect(Object.keys(good.headers).length).toBe(0);

  const app = await open("./App.tsx", desktopOptions);
  await app.press("id:lane-g-tab-web_media");
  await app.waitFor("部分媒体无法转交");

  // Lazy mount: not mounted before first activation
  expect(app.texts("id:ptilo_browser_tab_view").length).toBe(0);

  // Activate -> mounts and intercepts invalid userInfo URL
  await app.press("id:toggle-browser-active");
  await app.waitFor("无效初始地址（已拦截）");
  await app.press("id:ptilo_browser_exit_btn");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:browser:exit");

  // Deactivate -> retains mounted state (matching Dart _mounted)
  await app.press("id:toggle-browser-active");
  expect(app.texts("id:ptilo_browser_tab_view").join("")).toContain("内置浏览器暂不可用");

  // Rejection dialog acknowledge clears dialog
  expect(app.texts("id:web-media-rejected-0").join("")).toContain("Blob");
  expect(app.texts("id:web-media-rejected-1").join("")).toContain("DRM");
  await app.press("id:web_media_rejection_ack");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:webMedia:ack");
});

test("gesture command layer: 8 default bindings, active scopes, null vs active artwork dispatch", async () => {
  const cfg = defaultPtiloGestureEngineConfig();
  expect(cfg.minScoreThreshold).toBe(0.78);
  expect(cfg.bindings.length).toBe(8);
  expect(computePtiloGestureActiveScopes({ isReaderOpen: true, hasActiveArtwork: true })).toEqual([
    "reader",
    "detail",
    "global",
  ]);
  expect(
    dispatchPtiloGestureAction("ptilo.unknown_action", {
      onNavigateBack: () => {},
      onRefreshCurrent: () => {},
      onOpenSearch: () => {},
      onOpenSettings: () => {},
    }),
  ).toBe(false);

  const app = await open("./App.tsx", desktopOptions);
  await app.press("id:lane-g-tab-gesture");
  await app.waitFor("手势命令 · global");

  // Null activeArtwork -> guidance toast, does not invoke bookmark callback
  await app.press("id:gesture-btn-bookmark");
  await app.waitFor("请先选中或打开作品后再画圈收藏");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:none");

  // Select artwork -> scope includes detail, bookmark & watchLater toggle messages
  await app.press("id:gesture-set-artwork");
  await app.waitFor("手势命令 · detail / global");
  await app.press("id:gesture-btn-bookmark");
  await app.waitFor("已收藏当前作品");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:gesture:bookmark:art-101");

  await app.press("id:gesture-btn-watch-later");
  await app.waitFor("已移出稍后再看");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:gesture:watchLater:art-101");

  await app.press("id:gesture-btn-back");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:gesture:back");
});

test("standalone Lane G rule functions match all 8 AST samples and reject non-matching kinds", () => {
  for (const { sample, expected } of LANE_G_RULE_SAMPLES) {
    const matched = LANE_G_RULE_DISPATCHERS.map((fn) => fn(sample)).filter((r) => r.matched);
    expect(matched.length).toBe(1);
    expect(matched[0]).toEqual(expected);
  }
  const unknown = {
    file: "vendor/ptilo/flutter/lib/features/downloads/dummy.dart",
    id: "Dummy/root:Unknown[0]",
    sourceLine: 1,
    kind: "UnknownWidget",
    args: {},
  };
  for (const fn of LANE_G_RULE_DISPATCHERS) {
    expect(fn(unknown).matched).toBe(false);
  }
});


test("storage tiles & automation pure helpers: root kind badges, post-action guard, and step descriptions", () => {
  expect(formatDownloadRootKindBadge("appDefault")).toBe("应用默认");
  expect(formatDownloadRootKindBadge("androidSafTree")).toBe("SAF 目录");
  expect(formatDownloadRootKindBadge("customDirectory")).toBe("自定义目录");

  expect(hasAnyDownloadPostAction(DEFAULT_DOWNLOAD_AUTOMATION_CONFIG)).toBe(false);
  expect(
    hasAnyDownloadPostAction({
      ...DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
      autoReact: true,
      autoReactEmojiIds: [],
    }),
  ).toBe(false);
  expect(
    hasAnyDownloadPostAction({
      ...DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
      autoReact: true,
      autoReactEmojiIds: ["heart"],
    }),
  ).toBe(true);

  expect(
    describePtiloDownloadAutomationSteps({
      ...DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
      autoBookmark: true,
      autoKeep: true,
      autoReact: true,
      autoReactEmojiIds: ["heart", "custom_id"],
      autoWatchLater: true,
    }),
  ).toEqual([
    "自动收藏作品",
    "自动加入留存",
    "自动打 Emoji (❤️ custom_id)",
    "自动加入稍后再看",
  ]);
});

test("storage tiles & automation UI: SAF verify, permission-lost, locked nomedia, mutating guard, conditional trigger & emoji picker", async () => {
  const app = await open("./App.tsx", desktopOptions);
  await app.press("id:lane-g-tab-storage");
  await app.waitFor("后台下载调度与自动联动");

  // Permission-lost badge & SAF verify callback
  expect(app.texts("id:root-perm-lost-root-saf-1").join("")).toBe("权限失效");
  await app.press("id:verify-saf-root-saf-1");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:storage:verifySaf:root-saf-1");

  // Locked nomedia entry must NOT fire callback
  await app.press("id:nomedia-toggle-nm-locked");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:storage:verifySaf:root-saf-1");

  // Unlocked nomedia entry toggles cleanly
  await app.press("id:nomedia-toggle-nm-1");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:storage:nomedia:nm-1:false");

  // Mutating guard blocks activate & selectable option tap
  await app.press("id:storage-toggle-mutating");
  await app.press("id:activate-root-root-saf-1");
  await app.press("id:storage-opt-saf");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:storage:nomedia:nm-1:false");

  // Clear mutating guard -> activate root fires callback with rootId
  await app.press("id:storage-toggle-mutating");
  await app.press("id:activate-root-root-saf-1");
  expect(app.texts("id:lane-g-last-event").join("")).toBe("event:storage:activate:root-saf-1");

  // Initially no post-action -> trigger row & emoji picker hidden
  expect(app.texts("id:dl_post_trigger_row").length).toBe(0);
  expect(app.texts("id:dl_auto_react_emoji_picker").length).toBe(0);

  // Enable autoReact via text button -> reveals trigger row & emoji picker
  await app.press("自动打 Emoji");
  await app.waitFor("触发时机");
  expect(app.texts("id:dl_auto_react_emoji_picker").length).toBeGreaterThan(0);

  // Change trigger timing & retries
  await app.press("加入队列时");
  await app.press("3次");
  expect(app.texts("id:lane-g-last-event").join("")).toContain("automation:r=3:t=on_enqueue:react=true");
});
