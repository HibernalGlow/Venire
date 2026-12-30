import { describe, expect, test } from "nsh/test";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  K_PTILO_SAVE_WHILE_READING_KEY_PREFIX,
  K_PTILO_SAVE_WHILE_READING_SITES,
  PTILO_DOWNLOAD_SCHEME_DARK,
  PTILO_DOWNLOAD_SCHEME_LIGHT,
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
} from "./ptilo_download_models";

function makeTask(
  overrides: Partial<PtiloDownloadTaskSummary> = {},
): PtiloDownloadTaskSummary {
  return {
    taskId: "t-1",
    title: "Sample Work",
    workId: 101,
    status: "downloading",
    outputPath: "/tmp/sample.jpg",
    progress: 0.5,
    totalBytes: 1000,
    downloadedBytes: 500,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "12345",
    mediaUrl: "https://example.com/image.jpg",
    updatedAt: 1_700_000_000_000,
    ...overrides,
  };
}

describe("ptilo_download_models theme & labels", () => {
  test("getDownloadScheme returns dark and light schemes", () => {
    expect(getDownloadScheme(true)).toBe(PTILO_DOWNLOAD_SCHEME_DARK);
    expect(getDownloadScheme(false)).toBe(PTILO_DOWNLOAD_SCHEME_LIGHT);
    expect(PTILO_DOWNLOAD_SCHEME_DARK.surface).toBe("#11140E");
    expect(PTILO_DOWNLOAD_SCHEME_LIGHT.surface).toBe("#F9FAEF");
  });

  test("DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS exposes expected Chinese labels", () => {
    expect(DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.all).toBe("全部");
    expect(DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.downloading).toBe("下载中");
    expect(DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.waiting).toBe("排队中");
    expect(DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.paused).toBe("已暂停");
    expect(DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.failed).toBe("失败");
    expect(DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.cancelled).toBe("已取消");
    expect(DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.retryFailed).toBe("重试失败项");
  });
});

describe("status classification & progress clamping", () => {
  test("getDownloadStatusGroup maps all known and fallback statuses", () => {
    expect(getDownloadStatusGroup("downloading")).toBe("downloading");
    expect(getDownloadStatusGroup("running")).toBe("downloading");
    expect(getDownloadStatusGroup("queued")).toBe("waiting");
    expect(getDownloadStatusGroup("paused")).toBe("paused");
    expect(getDownloadStatusGroup("failed")).toBe("failed");
    expect(getDownloadStatusGroup("cancelled")).toBe("failed");
    expect(getDownloadStatusGroup("completed")).toBe("completed");
    expect(getDownloadStatusGroup("unknown")).toBe("downloading");
    expect(getDownloadStatusGroup(null)).toBe("downloading");
    expect(getDownloadStatusGroup(undefined)).toBe("downloading");
  });

  test("isDownloadTaskActive returns true only for active groups", () => {
    expect(isDownloadTaskActive(null)).toBe(false);
    expect(isDownloadTaskActive(undefined)).toBe(false);
    expect(isDownloadTaskActive({ status: "downloading" })).toBe(true);
    expect(isDownloadTaskActive({ status: "running" })).toBe(true);
    expect(isDownloadTaskActive({ status: "queued" })).toBe(true);
    expect(isDownloadTaskActive({ status: "paused" })).toBe(false);
    expect(isDownloadTaskActive({ status: "failed" })).toBe(false);
    expect(isDownloadTaskActive({ status: "cancelled" })).toBe(false);
    expect(isDownloadTaskActive({ status: "completed" })).toBe(false);
  });

  test("clampDownloadProgress clamps bounds and rejects non-finite values", () => {
    expect(clampDownloadProgress(null)).toBe(0);
    expect(clampDownloadProgress(undefined)).toBe(0);
    expect(clampDownloadProgress(Number.NaN)).toBe(0);
    expect(clampDownloadProgress(Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampDownloadProgress(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(clampDownloadProgress(-0.25)).toBe(0);
    expect(clampDownloadProgress(0)).toBe(0);
    expect(clampDownloadProgress(0.42)).toBe(0.42);
    expect(clampDownloadProgress(1)).toBe(1);
    expect(clampDownloadProgress(1.8)).toBe(1);
  });
});

describe("formatting, filtering & grouping helpers", () => {
  test("ptiloFormatBytes formats B through TB and handles non-positive/non-finite", () => {
    expect(ptiloFormatBytes(0)).toBe("0 B");
    expect(ptiloFormatBytes(-10)).toBe("0 B");
    expect(ptiloFormatBytes(Number.NaN)).toBe("0 B");
    expect(ptiloFormatBytes(512)).toBe("512 B");
    expect(ptiloFormatBytes(1024)).toBe("1.0 KB");
    expect(ptiloFormatBytes(1536)).toBe("1.5 KB");
    expect(ptiloFormatBytes(1024 * 1024)).toBe("1.0 MB");
    expect(ptiloFormatBytes(1024 ** 3)).toBe("1.0 GB");
    expect(ptiloFormatBytes(1024 ** 4)).toBe("1.0 TB");
    expect(ptiloFormatBytes(2 * 1024 ** 5)).toBe("2048.0 TB");
  });

  test("ptiloFilterDownloads filters by status group and clones on all", () => {
    const tasks = [
      makeTask({ taskId: "a", status: "downloading" }),
      makeTask({ taskId: "b", status: "running" }),
      makeTask({ taskId: "c", status: "queued" }),
      makeTask({ taskId: "d", status: "paused" }),
      makeTask({ taskId: "e", status: "failed" }),
      makeTask({ taskId: "f", status: "cancelled" }),
      makeTask({ taskId: "g", status: "completed" }),
    ];

    const all = ptiloFilterDownloads(tasks, "all");
    expect(all.length).toBe(7);
    expect(all).not.toBe(tasks);

    expect(ptiloFilterDownloads(tasks, "downloading").map((t) => t.taskId)).toEqual(["a", "b"]);
    expect(ptiloFilterDownloads(tasks, "waiting").map((t) => t.taskId)).toEqual(["c"]);
    expect(ptiloFilterDownloads(tasks, "paused").map((t) => t.taskId)).toEqual(["d"]);
    expect(ptiloFilterDownloads(tasks, "failed").map((t) => t.taskId)).toEqual(["e", "f"]);
    expect(ptiloFilterDownloads(tasks, "completed").map((t) => t.taskId)).toEqual(["g"]);
  });

  test("ptiloGroupDownloads and ptiloSortByGroup handle none, work, and source groupings", () => {
    const tasks = [
      makeTask({ taskId: "1", title: "Alpha", workId: 1, sourceId: "pixiv", sourceDisplayName: "Pixiv" }),
      makeTask({ taskId: "2", title: "", workId: 2, sourceId: "danbooru", sourceDisplayName: "" }),
      makeTask({ taskId: "3", title: "Alpha", workId: 1, sourceId: "pixiv", sourceDisplayName: "Pixiv" }),
    ];

    const noneGrouped = ptiloGroupDownloads(tasks, "none");
    expect(Object.keys(noneGrouped)).toEqual([""]);
    expect(noneGrouped[""].map((t) => t.taskId)).toEqual(["1", "2", "3"]);

    const byWork = ptiloGroupDownloads(tasks, "work");
    expect(Object.keys(byWork)).toEqual(["Alpha", "#2"]);
    expect(byWork["Alpha"].map((t) => t.taskId)).toEqual(["1", "3"]);
    expect(byWork["#2"].map((t) => t.taskId)).toEqual(["2"]);
    expect(ptiloSortByGroup(tasks, "work").map((t) => t.taskId)).toEqual(["1", "3", "2"]);

    const bySource = ptiloGroupDownloads(tasks, "source");
    expect(Object.keys(bySource)).toEqual(["Pixiv", "danbooru"]);
    expect(bySource["Pixiv"].map((t) => t.taskId)).toEqual(["1", "3"]);
    expect(bySource["danbooru"].map((t) => t.taskId)).toEqual(["2"]);
    expect(ptiloSortByGroup(tasks, "source").map((t) => t.taskId)).toEqual(["1", "3", "2"]);
  });
});

describe("PtiloDownloadSpeedMeter", () => {
  test("computes speed deltas across active tasks and resets when idle", () => {
    const meter = new PtiloDownloadSpeedMeter();
    expect(meter.bytesPerSec).toBe(0);

    const t1 = makeTask({ taskId: "1", status: "downloading", downloadedBytes: 100 });
    const t2 = makeTask({ taskId: "2", status: "queued", downloadedBytes: 50 });
    const tPaused = makeTask({ taskId: "3", status: "paused", downloadedBytes: 900 });

    // First sample establishes baseline only
    meter.sample([t1, t2, tPaused], 1000);
    expect(meter.bytesPerSec).toBe(0);

    // Non-positive elapsed time is ignored
    meter.sample([makeTask({ ...t1, downloadedBytes: 500 })], 1000);
    expect(meter.bytesPerSec).toBe(0);

    // +400 on t1 and +100 on t2 over 2000ms => 250 B/s
    meter.sample(
      [
        makeTask({ ...t1, downloadedBytes: 500 }),
        makeTask({ ...t2, downloadedBytes: 150 }),
        makeTask({ ...tPaused, downloadedBytes: 2000 }),
      ],
      3000,
    );
    expect(meter.bytesPerSec).toBe(250);

    // Regression in downloadedBytes contributes 0 delta
    meter.sample(
      [makeTask({ ...t1, downloadedBytes: 200 })],
      4000,
    );
    expect(meter.bytesPerSec).toBe(0);

    // No active tasks resets speed to 0
    meter.sample([tPaused], 5000);
    expect(meter.bytesPerSec).toBe(0);
  });
});

describe("thumbnail & timestamp helpers", () => {
  test("isDownloadImagePath validates image extensions case-insensitively", () => {
    expect(isDownloadImagePath(null)).toBe(false);
    expect(isDownloadImagePath(undefined)).toBe(false);
    expect(isDownloadImagePath("")).toBe(false);
    expect(isDownloadImagePath("noext")).toBe(false);
    expect(isDownloadImagePath("trailingdot.")).toBe(false);
    expect(isDownloadImagePath("/path/to/file.mp4")).toBe(false);
    expect(isDownloadImagePath("  /path/photo.JPG  ")).toBe(true);
    expect(isDownloadImagePath("a.png")).toBe(true);
    expect(isDownloadImagePath("a.jpeg")).toBe(true);
    expect(isDownloadImagePath("a.webp")).toBe(true);
    expect(isDownloadImagePath("a.gif")).toBe(true);
    expect(isDownloadImagePath("a.bmp")).toBe(true);
  });

  test("resolveNetworkThumbnailUrl trims and accepts http(s) URLs only", () => {
    expect(resolveNetworkThumbnailUrl(null)).toBe(null);
    expect(resolveNetworkThumbnailUrl(undefined)).toBe(null);
    expect(resolveNetworkThumbnailUrl("   ")).toBe(null);
    expect(resolveNetworkThumbnailUrl("/local/file.png")).toBe(null);
    expect(resolveNetworkThumbnailUrl("file:///tmp/a.png")).toBe(null);
    expect(resolveNetworkThumbnailUrl("  https://example.com/a.webp  ")).toBe(
      "https://example.com/a.webp",
    );
    expect(resolveNetworkThumbnailUrl("http://example.com/a.jpg")).toBe(
      "http://example.com/a.jpg",
    );
  });

  test("formatDownloadHistoryTimestamp handles invalid, relative, yesterday, same-year, and prior-year dates", () => {
    const now = new Date(2026, 5, 15, 14, 30, 0, 0).getTime();

    expect(formatDownloadHistoryTimestamp(0, now)).toBe("");
    expect(formatDownloadHistoryTimestamp(-100, now)).toBe("");
    expect(formatDownloadHistoryTimestamp(Number.NaN, now)).toBe("");

    // Just now and minutes ago
    expect(formatDownloadHistoryTimestamp(now - 20_000, now)).toBe("刚刚");
    expect(formatDownloadHistoryTimestamp(now - 5 * 60_000, now)).toBe("5 分钟前");

    // Seconds input normalized to ms
    expect(formatDownloadHistoryTimestamp(Math.floor((now - 120_000) / 1000), now)).toBe("2 分钟前");

    // Same day hours ago
    expect(formatDownloadHistoryTimestamp(now - 3 * 3_600_000, now)).toBe("3 小时前");

    // Yesterday with zero-padded HH:mm
    const yesterday = new Date(2026, 5, 14, 9, 5, 0, 0).getTime();
    expect(formatDownloadHistoryTimestamp(yesterday, now)).toBe("昨天 09:05");

    // Earlier in the same year
    const sameYear = new Date(2026, 2, 7, 8, 9, 0, 0).getTime();
    expect(formatDownloadHistoryTimestamp(sameYear, now)).toBe("3/7 08:09");

    // Prior year
    const priorYear = new Date(2024, 0, 5, 12, 0, 0, 0).getTime();
    expect(formatDownloadHistoryTimestamp(priorYear, now)).toBe("2024-01-05");
  });
});

describe("save-while-reading site helpers", () => {
  test("normalizePtiloSaveWhileReadingSiteId and ptiloSaveWhileReadingSettingKey", () => {
    expect(K_PTILO_SAVE_WHILE_READING_KEY_PREFIX).toBe("download.saveWhileReading.");
    expect(normalizePtiloSaveWhileReadingSiteId("  PiXiV ")).toBe("pixiv");
    expect(ptiloSaveWhileReadingSettingKey("  DanBooru ")).toBe(
      "download.saveWhileReading.danbooru",
    );
  });

  test("ptiloSaveWhileReadingSitesFor deduplicates, normalizes, and falls back for unknown sites", () => {
    expect(K_PTILO_SAVE_WHILE_READING_SITES.length).toBe(7);

    const result = ptiloSaveWhileReadingSitesFor([
      "  PIXIV ",
      "pixiv",
      "",
      "   ",
      "yandere",
      "CustomSite",
      "customsite",
    ]);

    expect(result).toEqual([
      { id: "pixiv", labelZh: "Pixiv", labelEn: "Pixiv" },
      { id: "yandere", labelZh: "Yande.re", labelEn: "Yande.re" },
      { id: "customsite", labelZh: "customsite", labelEn: "customsite" },
    ]);
  });
});
