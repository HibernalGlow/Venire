import { expect, test } from "nsh/test";
import {
  mapFreyaDownloadRecord,
  mapVenireDownloadTask,
  normalizeDownloadStatus,
  projectFreyaDownloadList,
  projectVenireDownloadQueue,
  summarizeDownloadTasks,
} from "../packages/venire-ui/src/components/me/download_queue_adapter";

test("NSH-48: normalizeDownloadStatus maps venire_state_core and freya_download_core statuses safely", () => {
  expect(normalizeDownloadStatus("queued")).toBe("queued");
  expect(normalizeDownloadStatus("pending")).toBe("queued");
  expect(normalizeDownloadStatus("running")).toBe("running");
  expect(normalizeDownloadStatus("downloading")).toBe("downloading");
  expect(normalizeDownloadStatus("paused")).toBe("paused");
  expect(normalizeDownloadStatus("completed")).toBe("completed");
  expect(normalizeDownloadStatus("succeeded")).toBe("completed");
  expect(normalizeDownloadStatus("failed")).toBe("failed");
  expect(normalizeDownloadStatus("error")).toBe("failed");
  expect(normalizeDownloadStatus("cancelled")).toBeNull();
  expect(normalizeDownloadStatus("unknown")).toBeNull();
});

test("NSH-48: projectVenireDownloadQueue handles empty, active, failed retry, and completed states", () => {
  const empty = projectVenireDownloadQueue({
    summary: {
      total: 0,
      queued: 0,
      running: 0,
      paused: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
      overall_progress: 0,
    },
    tasks: [],
  });
  expect(empty.tasks).toEqual([]);
  expect(empty.activeCount).toBe(0);
  expect(empty.completedCount).toBe(0);
  expect(empty.failedCount).toBe(0);
  expect(empty.progressPct).toBe(0);

  const populated = projectVenireDownloadQueue({
    summary: {
      total: 4,
      queued: 0,
      running: 1,
      paused: 0,
      completed: 1,
      failed: 1,
      cancelled: 1,
      overall_progress: 0.625,
    },
    tasks: [
      {
        task_id: "dl_1",
        title: "Artwork A",
        status: "running",
        progress: 1.4,
        bytes_downloaded: 512,
        total_bytes: 1024,
      },
      {
        task_id: "dl_2",
        title: "Artwork B",
        status: "failed",
        progress: 0.25,
        bytes_downloaded: 256,
        total_bytes: 1024,
        error: "HTTP 503",
      },
      {
        task_id: "dl_3",
        title: "Artwork C",
        status: "completed",
        progress: 0.8,
        bytes_downloaded: 2048,
        total_bytes: 2048,
      },
      {
        task_id: "dl_4",
        title: "Artwork Cancelled",
        status: "cancelled",
        progress: 0.1,
      },
    ],
  });

  expect(populated.tasks.length).toBe(3);
  expect(populated.activeCount).toBe(1);
  expect(populated.failedCount).toBe(1);
  expect(populated.completedCount).toBe(1);
  expect(populated.progressPct).toBe(63);
  expect(populated.tasks[0].progress).toBe(1);
  expect(populated.tasks[1].errorMessage).toBe("HTTP 503");
  expect(populated.tasks[2].progress).toBe(1);
  expect(mapVenireDownloadTask({ task_id: "   ", status: "queued" })).toBeNull();
});

test("NSH-48: projectFreyaDownloadList maps booru_download.list records and computes fallback progress", () => {
  const state = projectFreyaDownloadList([
    {
      canonicalKey: "danbooru:1001",
      title: "Cloud Horizon",
      state: "downloading",
      progress: 0.5,
      bytesDownloaded: 500,
      totalBytes: 1000,
      updatedAtMs: 200,
    },
    {
      canonicalKey: "pixiv:2002",
      title: "Midnight Cafe",
      status: "failed",
      progress: 0,
      errorMessage: "timeout",
      updatedAt: 150,
    },
  ]);

  expect(state.tasks.length).toBe(2);
  expect(state.activeCount).toBe(1);
  expect(state.failedCount).toBe(1);
  expect(state.completedCount).toBe(0);
  expect(state.progressPct).toBe(25);
  expect(state.tasks[0].taskId).toBe("danbooru:1001");
  expect(state.tasks[1].errorMessage).toBe("timeout");
  expect(mapFreyaDownloadRecord({ canonicalKey: "", status: "queued" })).toBeNull();

  const summary = summarizeDownloadTasks(state.tasks);
  expect(summary.progressPct).toBe(25);
});
