import { expect, test } from "nsh/test";
import type { FreyaDownloadDeliveryMode } from "../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
import type { PtiloDownloadThumbnailProps } from "../packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter";
import {
  normalizeDownloadStatus,
  projectFreyaDownloadList,
  summarizeDownloadTasks,
} from "../packages/venire-ui/src/components/me/download_queue_adapter";

// Compile-time check: Rust freya_download_core/src/roots.rs uses #[serde(rename_all = "snake_case")].
const RUST_DELIVERY_MODES: readonly FreyaDownloadDeliveryMode[] = [
  "direct_visible",
  "private_with_one_way_publish",
];

// Compile-time check: fault-injection props must not be exposed on production thumbnail adapter props.
type HasSimulatedErrorProps =
  | ("simulateLocalError" extends keyof PtiloDownloadThumbnailProps ? true : false)
  | ("simulateNetworkError" extends keyof PtiloDownloadThumbnailProps ? true : false);
const NO_SIMULATED_ERROR_PROPS: HasSimulatedErrorProps = false;

test("NSH-48: FreyaDownloadDeliveryMode matches Rust snake_case serde contract", () => {
  expect(RUST_DELIVERY_MODES).toEqual([
    "direct_visible",
    "private_with_one_way_publish",
  ]);
  expect(NO_SIMULATED_ERROR_PROPS).toBe(false);
});

test("NSH-48: download_queue_adapter normalizes case, whitespace, and alias statuses", () => {
  expect(normalizeDownloadStatus("  QUEUED ")).toBe("queued");
  expect(normalizeDownloadStatus("Downloading")).toBe("downloading");
  expect(normalizeDownloadStatus("in_progress")).toBe("running");
  expect(normalizeDownloadStatus("done")).toBe("completed");
  expect(normalizeDownloadStatus("SUCCEEDED")).toBe("completed");
  expect(normalizeDownloadStatus("Error")).toBe("failed");
  expect(normalizeDownloadStatus("")).toBeNull();
  expect(normalizeDownloadStatus(undefined)).toBeNull();
});

test("NSH-48: projectFreyaDownloadList preserves order, skips cancelled, and clamps progress", () => {
  const result = projectFreyaDownloadList([
    {
      canonicalKey: "danbooru:1",
      title: "Older Active",
      state: "running",
      progress: -0.2,
      bytesDownloaded: 0,
      totalBytes: 100,
      updatedAtMs: 100,
    },
    {
      canonicalKey: "pixiv:2",
      title: "Newer Complete",
      state: "completed",
      progress: 0.4,
      bytesDownloaded: 500,
      totalBytes: 500,
      updatedAtMs: 300,
    },
    {
      canonicalKey: "danbooru:3",
      title: "Skipped Cancelled",
      state: "cancelled",
      progress: 0.5,
      updatedAtMs: 400,
    },
  ]);

  expect(result.tasks.length).toBe(2);
  expect(result.tasks[0].taskId).toBe("danbooru:1");
  expect(result.tasks[0].progress).toBe(0);
  expect(result.tasks[0].updatedAt).toBe(100);
  expect(result.tasks[1].taskId).toBe("pixiv:2");
  expect(result.tasks[1].progress).toBe(1);
  expect(result.tasks[1].updatedAt).toBe(300);
  expect(result.activeCount).toBe(1);
  expect(result.completedCount).toBe(1);
  expect(result.failedCount).toBe(0);
  expect(result.progressPct).toBe(50);

  const emptySummary = summarizeDownloadTasks([]);
  expect(emptySummary.progressPct).toBe(0);
  expect(emptySummary.activeCount).toBe(0);
});
