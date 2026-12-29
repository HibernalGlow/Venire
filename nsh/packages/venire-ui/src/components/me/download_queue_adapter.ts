/**
 * Pure UI-facing adapter converting Rust download contracts into
 * `PtiloDownloadTaskSummary` rows for `PtiloMePage`, `MeDownloadsWidget`,
 * and `PtiloDownloadActiveStrip`.
 *
 * Supported input contracts:
 * - `core/venire_state_core/src/domain/download.rs` (`DownloadQueueView` / `DownloadTask`)
 * - `core/freya_download_core` / `ptilo-engine` `booru_download.list` records
 *
 * Design rules (`NSH-48`):
 * - Read-only projection in TSX; zero filesystem writes or Freya path concatenation.
 * - Legacy Flutter compatibility: preserves unknown/missing fields safely.
 */

import type {
  PtiloDownloadTaskStatus,
  PtiloDownloadTaskSummary,
} from "./PtiloDownloadActiveStrip";

/** Mirrors `core/venire_state_core::domain::download::DownloadStatus`. */
export type VenireDownloadStatus =
  | "queued"
  | "running"
  | "paused"
  | "completed"
  | "failed"
  | "cancelled";

/** Mirrors `core/venire_state_core::domain::download::DownloadTask`. */
export interface VenireDownloadTaskDto {
  readonly task_id: string;
  readonly source?: string;
  readonly title?: string;
  readonly target_path?: string;
  readonly status: string;
  readonly progress?: number;
  readonly bytes_downloaded?: number;
  readonly total_bytes?: number | null;
  readonly error?: string | null;
  readonly attempt?: number;
  readonly updated_at?: number;
}

/** Mirrors `core/venire_state_core::domain::download::DownloadSummary`. */
export interface VenireDownloadSummaryDto {
  readonly total: number;
  readonly queued: number;
  readonly running: number;
  readonly paused: number;
  readonly completed: number;
  readonly failed: number;
  readonly cancelled: number;
  readonly overall_progress: number;
}

/** Mirrors `core/venire_state_core::domain::download::DownloadQueueView`. */
export interface VenireDownloadQueueView {
  readonly summary?: Partial<VenireDownloadSummaryDto>;
  readonly tasks: readonly VenireDownloadTaskDto[];
}

/** Shape returned by `ptilo-engine` `booru_download.list` (`freya_download_core`). */
export interface FreyaBooruDownloadRecord {
  readonly destFilePath?: string;
  readonly canonicalKey?: string;
  readonly taskId?: string;
  readonly sourceId?: string;
  readonly source?: string;
  readonly title?: string;
  readonly status?: string;
  readonly state?: string;
  readonly progress?: number;
  readonly bytesDownloaded?: number;
  readonly downloadedBytes?: number;
  readonly totalBytes?: number | null;
  readonly error?: string | null;
  readonly errorMessage?: string | null;
  readonly updatedAt?: number;
  readonly updatedAtMs?: number;
}

export interface NormalizedDownloadQueueState {
  readonly tasks: readonly PtiloDownloadTaskSummary[];
  readonly activeCount: number;
  readonly completedCount: number;
  readonly failedCount: number;
  readonly progressPct: number;
}

function clamp01(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function nonNegativeInt(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

/**
 * Normalizes status values from `venire_state_core` or `freya_download_core`
 * into the `PtiloDownloadTaskStatus` enum used by Me download components.
 * Returns `null` for `cancelled` or unrecognized terminal entries so they
 * are not miscounted as active or failed downloads.
 */
export function normalizeDownloadStatus(raw: string | undefined): PtiloDownloadTaskStatus | null {
  switch ((raw ?? "").trim().toLowerCase()) {
    case "downloading":
      return "downloading";
    case "running":
    case "in_progress":
      return "running";
    case "queued":
    case "pending":
      return "queued";
    case "paused":
      return "paused";
    case "completed":
    case "done":
    case "succeeded":
      return "completed";
    case "failed":
    case "error":
      return "failed";
    default:
      return null;
  }
}

export function mapVenireDownloadTask(
  dto: VenireDownloadTaskDto,
  fallbackUpdatedAt = 0,
): PtiloDownloadTaskSummary | null {
  const status = normalizeDownloadStatus(dto.status);
  if (!status) return null;
  const id = dto.task_id.trim();
  if (!id) return null;
  return {
    taskId: id,
    title: dto.title?.trim() || id,
    targetPath: dto.target_path,
    status,
    progress: status === "completed" ? 1 : clamp01(dto.progress),
    downloadedBytes: nonNegativeInt(dto.bytes_downloaded),
    totalBytes: nonNegativeInt(dto.total_bytes),
    updatedAt:
      typeof dto.updated_at === "number" && Number.isFinite(dto.updated_at)
        ? dto.updated_at
        : fallbackUpdatedAt,
    errorMessage: dto.error?.trim() || undefined,
  };
}

export function mapFreyaDownloadRecord(
  record: FreyaBooruDownloadRecord,
  fallbackUpdatedAt = 0,
): PtiloDownloadTaskSummary | null {
  const status = normalizeDownloadStatus(record.status ?? record.state);
  if (!status) return null;
  const id = (record.canonicalKey ?? record.taskId ?? "").trim();
  if (!id) return null;
  return {
    taskId: id,
    title: record.title?.trim() || id,
    targetPath: record.destFilePath,
    status,
    progress: status === "completed" ? 1 : clamp01(record.progress),
    downloadedBytes: nonNegativeInt(record.bytesDownloaded ?? record.downloadedBytes),
    totalBytes: nonNegativeInt(record.totalBytes),
    updatedAt:
      typeof record.updatedAtMs === "number" && Number.isFinite(record.updatedAtMs)
        ? record.updatedAtMs
        : typeof record.updatedAt === "number" && Number.isFinite(record.updatedAt)
          ? record.updatedAt
          : fallbackUpdatedAt,
    errorMessage: (record.errorMessage ?? record.error)?.trim() || undefined,
  };
}

export function summarizeDownloadTasks(
  tasks: readonly PtiloDownloadTaskSummary[],
  explicitOverallProgress?: number,
): NormalizedDownloadQueueState {
  const activeCount = tasks.filter(
    (t) =>
      t.status === "downloading" ||
      t.status === "running" ||
      t.status === "queued" ||
      t.status === "paused",
  ).length;
  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const failedCount = tasks.filter((t) => t.status === "failed").length;

  let progressPct = 0;
  if (typeof explicitOverallProgress === "number" && Number.isFinite(explicitOverallProgress)) {
    const normalized =
      explicitOverallProgress <= 1 ? explicitOverallProgress * 100 : explicitOverallProgress;
    progressPct = Math.max(0, Math.min(100, Math.round(normalized)));
  } else if (tasks.length > 0) {
    const total = tasks.reduce((acc, task) => acc + clamp01(task.progress), 0);
    progressPct = Math.round((total / tasks.length) * 100);
  }

  return {
    tasks,
    activeCount,
    completedCount,
    failedCount,
    progressPct,
  };
}

export function projectVenireDownloadQueue(
  view: VenireDownloadQueueView | null | undefined,
): NormalizedDownloadQueueState {
  if (!view || !Array.isArray(view.tasks)) {
    return summarizeDownloadTasks([]);
  }
  const tasks: PtiloDownloadTaskSummary[] = [];
  for (let i = 0; i < view.tasks.length; i += 1) {
    const mapped = mapVenireDownloadTask(view.tasks[i], view.tasks.length - i);
    if (mapped) tasks.push(mapped);
  }
  return summarizeDownloadTasks(tasks, view.summary?.overall_progress);
}

export function projectFreyaDownloadList(
  records: readonly FreyaBooruDownloadRecord[] | null | undefined,
): NormalizedDownloadQueueState {
  if (!records || !Array.isArray(records)) {
    return summarizeDownloadTasks([]);
  }
  const tasks: PtiloDownloadTaskSummary[] = [];
  for (let i = 0; i < records.length; i += 1) {
    const mapped = mapFreyaDownloadRecord(records[i], records.length - i);
    if (mapped) tasks.push(mapped);
  }
  return summarizeDownloadTasks(tasks);
}
