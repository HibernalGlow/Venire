import { describe, expect, test } from "nsh/test";
import {
  mapFreyaDownloadRecord,
  mapVenireDownloadTask,
  normalizeDownloadStatus,
  projectFreyaDownloadList,
  projectVenireDownloadQueue,
  summarizeDownloadTasks,
  type FreyaBooruDownloadRecord,
  type VenireDownloadQueueView,
} from "./download_queue_adapter.ts";

describe("download_queue_adapter", () => {
  describe("normalizeDownloadStatus", () => {
    test("maps known statuses case-insensitively with trimming", () => {
      expect(normalizeDownloadStatus("downloading")).toBe("downloading");
      expect(normalizeDownloadStatus("  RUNNING ")).toBe("running");
      expect(normalizeDownloadStatus("In_Progress")).toBe("running");
      expect(normalizeDownloadStatus("queued")).toBe("queued");
      expect(normalizeDownloadStatus("PENDING")).toBe("queued");
      expect(normalizeDownloadStatus(" paused ")).toBe("paused");
      expect(normalizeDownloadStatus("completed")).toBe("completed");
      expect(normalizeDownloadStatus("done")).toBe("completed");
      expect(normalizeDownloadStatus("Succeeded")).toBe("completed");
      expect(normalizeDownloadStatus("failed")).toBe("failed");
      expect(normalizeDownloadStatus("ERROR")).toBe("failed");
    });

    test("returns null for cancelled, empty, undefined, and unknown statuses", () => {
      expect(normalizeDownloadStatus("cancelled")).toBe(null);
      expect(normalizeDownloadStatus("canceled")).toBe(null);
      expect(normalizeDownloadStatus("")).toBe(null);
      expect(normalizeDownloadStatus("   ")).toBe(null);
      expect(normalizeDownloadStatus(undefined)).toBe(null);
      expect(normalizeDownloadStatus("retrying_later")).toBe(null);
    });
  });

  describe("mapVenireDownloadTask", () => {
    test("converts valid dto and clamps progress and byte counters", () => {
      const mapped = mapVenireDownloadTask(
        {
          task_id: "  task-1  ",
          title: "  Chapter 1  ",
          target_path: "/downloads/ch1.zip",
          status: "running",
          progress: 1.75,
          bytes_downloaded: 1024.6,
          total_bytes: -50,
          error: "   ",
          updated_at: 12345,
        },
        99,
      );

      expect(mapped).toEqual({
        taskId: "task-1",
        title: "Chapter 1",
        targetPath: "/downloads/ch1.zip",
        status: "running",
        progress: 1,
        downloadedBytes: 1025,
        totalBytes: 0,
        updatedAt: 12345,
        errorMessage: undefined,
      });
    });

    test("forces completed progress to 1 and falls back for missing title/timestamp/non-finite numbers", () => {
      const completed = mapVenireDownloadTask(
        {
          task_id: "done-1",
          title: "   ",
          status: "done",
          progress: 0.2,
          bytes_downloaded: Number.NaN,
          total_bytes: Number.POSITIVE_INFINITY,
          updated_at: Number.NaN,
        },
        42,
      );

      expect(completed).toEqual({
        taskId: "done-1",
        title: "done-1",
        targetPath: undefined,
        status: "completed",
        progress: 1,
        downloadedBytes: 0,
        totalBytes: 0,
        updatedAt: 42,
        errorMessage: undefined,
      });

      const negativeProgress = mapVenireDownloadTask({
        task_id: "neg-1",
        status: "queued",
        progress: -0.35,
        error: "  timeout  ",
      });
      expect(negativeProgress?.progress).toBe(0);
      expect(negativeProgress?.updatedAt).toBe(0);
      expect(negativeProgress?.errorMessage).toBe("timeout");
    });

    test("drops tasks with unknown/cancelled status or blank task_id", () => {
      expect(
        mapVenireDownloadTask({ task_id: "c1", status: "cancelled" }),
      ).toBe(null);
      expect(
        mapVenireDownloadTask({ task_id: "u1", status: "mystery" }),
      ).toBe(null);
      expect(
        mapVenireDownloadTask({ task_id: "   ", status: "queued" }),
      ).toBe(null);
    });
  });

  describe("mapFreyaDownloadRecord", () => {
    test("prefers primary Freya fields and falls back to legacy aliases", () => {
      const primary = mapFreyaDownloadRecord(
        {
          canonicalKey: "  key-primary  ",
          taskId: "task-fallback",
          title: "Artwork A",
          destFilePath: "/booru/a.png",
          status: "in_progress",
          state: "failed",
          progress: 0.4,
          bytesDownloaded: 200.4,
          downloadedBytes: 999,
          totalBytes: 500,
          updatedAtMs: 5000,
          updatedAt: 200,
          errorMessage: "  disk full ",
          error: "ignored",
        },
        10,
      );

      expect(primary).toEqual({
        taskId: "key-primary",
        title: "Artwork A",
        targetPath: "/booru/a.png",
        status: "running",
        progress: 0.4,
        downloadedBytes: 200,
        totalBytes: 500,
        updatedAt: 5000,
        errorMessage: "disk full",
      });

      const alias = mapFreyaDownloadRecord(
        {
          taskId: "task-only",
          state: "error",
          progress: Number.POSITIVE_INFINITY,
          downloadedBytes: 88,
          totalBytes: null,
          updatedAt: 300,
          error: "network reset",
        },
        10,
      );

      expect(alias).toEqual({
        taskId: "task-only",
        title: "task-only",
        targetPath: undefined,
        status: "failed",
        progress: 0,
        downloadedBytes: 88,
        totalBytes: 0,
        updatedAt: 300,
        errorMessage: "network reset",
      });
    });

    test("returns null when status is invalid or identifiers are missing", () => {
      expect(mapFreyaDownloadRecord({ taskId: "x", status: "cancelled" })).toBe(null);
      expect(mapFreyaDownloadRecord({ taskId: "x" })).toBe(null);
      expect(mapFreyaDownloadRecord({ canonicalKey: "  ", status: "queued" })).toBe(null);
    });
  });

  describe("summarizeDownloadTasks & queue projections", () => {
    test("returns zeroed state for null, undefined, and empty inputs", () => {
      const empty = {
        tasks: [],
        activeCount: 0,
        completedCount: 0,
        failedCount: 0,
        progressPct: 0,
      };

      expect(summarizeDownloadTasks([])).toEqual(empty);
      expect(projectVenireDownloadQueue(null)).toEqual(empty);
      expect(projectVenireDownloadQueue(undefined)).toEqual(empty);
      expect(projectVenireDownloadQueue({ tasks: [] })).toEqual(empty);
      expect(projectFreyaDownloadList(null)).toEqual(empty);
      expect(projectFreyaDownloadList(undefined)).toEqual(empty);
      expect(projectFreyaDownloadList([])).toEqual(empty);
    });

    test("projects Venire queue view with filtering, fallback order, and clamped explicit overall_progress", () => {
      const view: VenireDownloadQueueView = {
        summary: { overall_progress: 1.4 },
        tasks: [
          { task_id: "t1", status: "downloading", progress: 0.5 },
          { task_id: "t2", status: "cancelled", progress: 0.9 },
          { task_id: "t3", status: "succeeded", progress: 0.1 },
          { task_id: "t4", status: "failed", progress: 0.2 },
          { task_id: "  ", status: "paused", progress: 0.3 },
          { task_id: "t5", status: "pending", progress: 0 },
        ],
      };

      const state = projectVenireDownloadQueue(view);
      expect(state.tasks.length).toBe(4);
      expect(state.tasks.map((t) => t.taskId)).toEqual(["t1", "t3", "t4", "t5"]);
      expect(state.tasks.map((t) => t.updatedAt)).toEqual([6, 4, 3, 1]);
      expect(state.activeCount).toBe(2);
      expect(state.completedCount).toBe(1);
      expect(state.failedCount).toBe(1);
      expect(state.progressPct).toBe(100);
    });

    test("projects Freya list and computes clamped average progress percentage", () => {
      const records: readonly FreyaBooruDownloadRecord[] = [
        { canonicalKey: "f1", status: "paused", progress: -2 },
        { taskId: "f2", state: "completed", progress: 0.25 },
        { taskId: "f3", status: "unknown" },
        { taskId: "f4", status: "downloading", progress: 0.5 },
      ];

      const state = projectFreyaDownloadList(records);
      expect(state.tasks.map((t) => t.taskId)).toEqual(["f1", "f2", "f4"]);
      expect(state.tasks.map((t) => t.updatedAt)).toEqual([4, 3, 1]);
      expect(state.activeCount).toBe(2);
      expect(state.completedCount).toBe(1);
      expect(state.failedCount).toBe(0);
      // (0 + 1 + 0.5) / 3 = 0.5 -> 50%
      expect(state.progressPct).toBe(50);

      const negExplicit = summarizeDownloadTasks(state.tasks, -0.5);
      expect(negExplicit.progressPct).toBe(0);

      const nanExplicit = summarizeDownloadTasks(state.tasks, Number.NaN);
      expect(nanExplicit.progressPct).toBe(50);
    });
  });
});
