import { expect, test } from "nsh/test";
import {
  PtiloDownloadSpeedMeter,
  clampDownloadProgress,
  formatDownloadHistoryTimestamp,
  getDownloadScheme,
  getDownloadStatusGroup,
  isDownloadImagePath,
  isDownloadTaskActive,
  normalizePtiloSaveWhileReadingSiteId,
  ptiloFilterDownloads,
  ptiloFormatBytes,
  ptiloGroupDownloads,
  ptiloSaveWhileReadingSettingKey,
  ptiloSaveWhileReadingSitesFor,
  ptiloSortByGroup,
  resolveNetworkThumbnailUrl,
  type PtiloDownloadTaskSummary,
} from "../packages/venire-ui/src/components/downloads/ptilo_download_models";
import {
  formatDownloadRootKindBadge as formatTileRootKindBadge,
  formatNomediaRoleLabel as formatTileNomediaRoleLabel,
} from "../packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles";
import {
  nomediaRoleLabel as adapterNomediaRoleLabel,
  rootKindBadgeLabel as adapterRootKindBadgeLabel,
} from "../packages/venire-ui/src/components/downloads/PtiloDownloadStorageAdapter";
import {
  formatDownloadRootKindBadge as formatTilesAdapterRootKindBadge,
} from "../packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter";

function makeTask(overrides: Partial<PtiloDownloadTaskSummary> = {}): PtiloDownloadTaskSummary {
  return {
    taskId: "t1",
    title: "Sample Work",
    workId: 101,
    status: "downloading",
    outputPath: "/downloads/sample.png",
    progress: 0.5,
    totalBytes: 1024,
    downloadedBytes: 512,
    sourceId: "danbooru",
    sourceDisplayName: "Danbooru",
    nativeId: "101",
    mediaUrl: "",
    updatedAt: 1_700_000_000_000,
    ...overrides,
  };
}

test("NSH-48: ptiloFormatBytes handles boundaries and units", () => {
  expect(ptiloFormatBytes(0)).toBe("0 B");
  expect(ptiloFormatBytes(-512)).toBe("0 B");
  expect(ptiloFormatBytes(Number.NaN)).toBe("0 B");
  expect(ptiloFormatBytes(Number.POSITIVE_INFINITY)).toBe("0 B");
  expect(ptiloFormatBytes(Number.NEGATIVE_INFINITY)).toBe("0 B");

  expect(ptiloFormatBytes(1)).toBe("1 B");
  expect(ptiloFormatBytes(1023)).toBe("1023 B");
  expect(ptiloFormatBytes(1024)).toBe("1.0 KB");
  expect(ptiloFormatBytes(1536)).toBe("1.5 KB");
  expect(ptiloFormatBytes(1024 * 1024)).toBe("1.0 MB");
  expect(ptiloFormatBytes(1024 * 1024 * 1024)).toBe("1.0 GB");
  expect(ptiloFormatBytes(1024 ** 4)).toBe("1.0 TB");
  expect(ptiloFormatBytes(2.5 * 1024 ** 5)).toBe("2560.0 TB");
});

test("NSH-48: storage root kind badges and nomedia role labels match contracts", () => {
  // ptilo_download_storage_tiles.tsx (camelCase kind)
  expect(formatTileRootKindBadge("fsPath")).toBe("本地目录");
  expect(formatTileRootKindBadge("androidMediaStore")).toBe("MediaStore");
  expect(formatTileRootKindBadge("androidSafTree")).toBe("SAF");

  // PtiloDownloadStorageAdapter.tsx (snake_case kind)
  expect(adapterRootKindBadgeLabel("fs_path")).toBe("本地目录");
  expect(adapterRootKindBadgeLabel("android_media_store")).toBe("MediaStore");
  expect(adapterRootKindBadgeLabel("android_saf_tree")).toBe("SAF");

  // PtiloDownloadStorageTilesAdapter.tsx (alternate root kind variant)
  expect(formatTilesAdapterRootKindBadge("appDefault")).toBe("应用默认");
  expect(formatTilesAdapterRootKindBadge("androidSafTree")).toBe("SAF 目录");
  expect(formatTilesAdapterRootKindBadge("customDirectory")).toBe("自定义目录");

  // nomedia roles across tiles & adapter stay symmetric
  for (const [role, expected] of [
    ["app_data", "应用内部数据 (app_data)"],
    ["downloads", "可见下载目录 (downloads)"],
    ["models", "端侧模型目录 (models)"],
    ["cache", "临时缓存目录 (cache)"],
    ["custom_role", "custom_role"],
  ] as const) {
    expect(formatTileNomediaRoleLabel(role)).toBe(expected);
    expect(adapterNomediaRoleLabel(role)).toBe(expected);
  }
});

test("NSH-48: download status grouping, active predicate, and progress clamp", () => {
  expect(getDownloadStatusGroup("downloading")).toBe("downloading");
  expect(getDownloadStatusGroup("running")).toBe("downloading");
  expect(getDownloadStatusGroup("queued")).toBe("waiting");
  expect(getDownloadStatusGroup("paused")).toBe("paused");
  expect(getDownloadStatusGroup("failed")).toBe("failed");
  expect(getDownloadStatusGroup("cancelled")).toBe("failed");
  expect(getDownloadStatusGroup("completed")).toBe("completed");
  expect(getDownloadStatusGroup("unknown_state")).toBe("downloading");
  expect(getDownloadStatusGroup(null)).toBe("downloading");
  expect(getDownloadStatusGroup(undefined)).toBe("downloading");

  expect(isDownloadTaskActive(makeTask({ status: "downloading" }))).toBe(true);
  expect(isDownloadTaskActive(makeTask({ status: "running" }))).toBe(true);
  expect(isDownloadTaskActive(makeTask({ status: "queued" }))).toBe(true);
  expect(isDownloadTaskActive(makeTask({ status: "paused" }))).toBe(false);
  expect(isDownloadTaskActive(makeTask({ status: "failed" }))).toBe(false);
  expect(isDownloadTaskActive(makeTask({ status: "cancelled" }))).toBe(false);
  expect(isDownloadTaskActive(makeTask({ status: "completed" }))).toBe(false);
  expect(isDownloadTaskActive(null)).toBe(false);
  expect(isDownloadTaskActive(undefined)).toBe(false);

  expect(clampDownloadProgress(-0.5)).toBe(0);
  expect(clampDownloadProgress(0.42)).toBe(0.42);
  expect(clampDownloadProgress(1.8)).toBe(1);
  expect(clampDownloadProgress(Number.NaN)).toBe(0);
  expect(clampDownloadProgress(Number.POSITIVE_INFINITY)).toBe(0);
  expect(clampDownloadProgress(null)).toBe(0);
});

test("NSH-48: ptiloFilterDownloads, ptiloGroupDownloads, and ptiloSortByGroup", () => {
  const tasks: PtiloDownloadTaskSummary[] = [
    makeTask({ taskId: "a", title: "Work A", workId: 1, status: "running", sourceId: "pixiv", sourceDisplayName: "Pixiv" }),
    makeTask({ taskId: "b", title: "", workId: 2, status: "queued", sourceId: "gelbooru", sourceDisplayName: "" }),
    makeTask({ taskId: "c", title: "Work A", workId: 1, status: "paused", sourceId: "pixiv", sourceDisplayName: "Pixiv" }),
    makeTask({ taskId: "d", title: "Work D", workId: 4, status: "cancelled", sourceId: "danbooru", sourceDisplayName: "Danbooru" }),
    makeTask({ taskId: "e", title: "Work E", workId: 5, status: "completed", sourceId: "danbooru", sourceDisplayName: "Danbooru" }),
  ];

  expect(ptiloFilterDownloads(tasks, "all").map((t) => t.taskId)).toEqual(["a", "b", "c", "d", "e"]);
  expect(ptiloFilterDownloads(tasks, "downloading").map((t) => t.taskId)).toEqual(["a"]);
  expect(ptiloFilterDownloads(tasks, "waiting").map((t) => t.taskId)).toEqual(["b"]);
  expect(ptiloFilterDownloads(tasks, "paused").map((t) => t.taskId)).toEqual(["c"]);
  expect(ptiloFilterDownloads(tasks, "failed").map((t) => t.taskId)).toEqual(["d"]);
  expect(ptiloFilterDownloads(tasks, "completed").map((t) => t.taskId)).toEqual(["e"]);

  expect(Object.keys(ptiloGroupDownloads(tasks, "none"))).toEqual([""]);

  const byWork = ptiloGroupDownloads(tasks, "work");
  expect(Object.keys(byWork)).toEqual(["Work A", "#2", "Work D", "Work E"]);
  expect(byWork["Work A"].map((t) => t.taskId)).toEqual(["a", "c"]);

  const bySource = ptiloGroupDownloads(tasks, "source");
  expect(Object.keys(bySource)).toEqual(["Pixiv", "gelbooru", "Danbooru"]);
  expect(bySource["Danbooru"].map((t) => t.taskId)).toEqual(["d", "e"]);

  expect(ptiloSortByGroup(tasks, "work").map((t) => t.taskId)).toEqual(["a", "c", "b", "d", "e"]);
});

test("NSH-48: PtiloDownloadSpeedMeter tracks active byte deltas cleanly", () => {
  const meter = new PtiloDownloadSpeedMeter();
  expect(meter.bytesPerSec).toBe(0);

  // First sample establishes baseline without fabricating speed.
  meter.sample(
    [
      makeTask({ taskId: "a", status: "downloading", downloadedBytes: 1000 }),
      makeTask({ taskId: "p", status: "paused", downloadedBytes: 500 }),
    ],
    1000,
  );
  expect(meter.bytesPerSec).toBe(0);

  // +2000 active bytes over 2000 ms => 1000 B/s; paused task changes ignored.
  meter.sample(
    [
      makeTask({ taskId: "a", status: "downloading", downloadedBytes: 3000 }),
      makeTask({ taskId: "p", status: "paused", downloadedBytes: 9999 }),
    ],
    3000,
  );
  expect(meter.bytesPerSec).toBe(1000);

  // Non-positive elapsed time keeps previous speed.
  meter.sample([makeTask({ taskId: "a", status: "downloading", downloadedBytes: 5000 })], 3000);
  expect(meter.bytesPerSec).toBe(1000);

  // Byte regression on same active task yields 0 delta instead of negative speed.
  meter.sample([makeTask({ taskId: "a", status: "downloading", downloadedBytes: 100 })], 4000);
  expect(meter.bytesPerSec).toBe(0);

  // No active tasks resets speed to 0.
  meter.sample([makeTask({ taskId: "a", status: "completed", downloadedBytes: 3000 })], 5000);
  expect(meter.bytesPerSec).toBe(0);
});

test("NSH-48: thumbnail, timestamp, scheme, and save-while-reading helpers", () => {
  expect(isDownloadImagePath("/tmp/a.PNG")).toBe(true);
  expect(isDownloadImagePath("/tmp/b.jpeg")).toBe(true);
  expect(isDownloadImagePath("/tmp/c.webp")).toBe(true);
  expect(isDownloadImagePath("/tmp/d.mp4")).toBe(false);
  expect(isDownloadImagePath("/tmp/noext")).toBe(false);
  expect(isDownloadImagePath("/tmp/trailing.")).toBe(false);
  expect(isDownloadImagePath(null)).toBe(false);

  expect(resolveNetworkThumbnailUrl("   ")).toBeNull();
  expect(resolveNetworkThumbnailUrl("/local/1.png")).toBeNull();
  expect(resolveNetworkThumbnailUrl(undefined)).toBeNull();

  const now = new Date(2026, 11, 29, 14, 30, 0).getTime();
  expect(formatDownloadHistoryTimestamp(0, now)).toBe("");
  expect(formatDownloadHistoryTimestamp(now - 20_000, now)).toBe("刚刚");
  expect(formatDownloadHistoryTimestamp(now - 15 * 60_000, now)).toBe("15 分钟前");
  expect(formatDownloadHistoryTimestamp(now - 3 * 3_600_000, now)).toBe("3 小时前");
  // Accepts seconds-based Unix timestamps as well as milliseconds.
  expect(formatDownloadHistoryTimestamp(Math.floor((now - 5 * 60_000) / 1000), now)).toBe("5 分钟前");

  expect(normalizePtiloSaveWhileReadingSiteId("  Pixiv ")).toBe("pixiv");
  expect(ptiloSaveWhileReadingSettingKey("  Pixiv ")).toBe("download.saveWhileReading.pixiv");
  expect(ptiloSaveWhileReadingSitesFor(["Pixiv", "pixiv", "  ", "custom_site"]).map((s) => s.id)).toEqual([
    "pixiv",
    "custom_site",
  ]);

  expect(getDownloadScheme(true).surface).not.toBe(getDownloadScheme(false).surface);
});
