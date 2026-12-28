/**
 * Pure models, formatting helpers, theme tokens, and glyph primitives for
 * Ptilo Group G (`downloads/`, `quick_review/`, `web_media/`, `gesture/`).
 *
 * Ports Dart logic 1:1 from:
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_batch_actions.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_center_tools.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_history_widgets.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_thumbnail.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_save_while_reading.dart`
 */

import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";

export type PtiloDownloadStatusGroup =
  | "all"
  | "downloading"
  | "waiting"
  | "paused"
  | "failed"
  | "completed";

export type PtiloDownloadGrouping = "none" | "work" | "source";

export type PtiloDownloadHistoryFileFilter = "all" | "exists" | "missing";

export type PtiloDownloadTaskStatus =
  | "downloading"
  | "running"
  | "queued"
  | "paused"
  | "failed"
  | "cancelled"
  | "completed";

export interface PtiloDownloadTaskSummary {
  readonly taskId: string;
  readonly title: string;
  readonly workId: number;
  readonly status: PtiloDownloadTaskStatus | string;
  readonly outputPath: string;
  readonly progress: number;
  readonly totalBytes: number;
  readonly downloadedBytes: number;
  readonly sourceId: string;
  readonly sourceDisplayName: string;
  readonly nativeId: string;
  readonly mediaUrl: string;
  readonly errorMessage?: string | null;
  readonly downloadedBy?: string;
  readonly tags?: readonly string[];
  readonly updatedAt: number;
  readonly isFromRossi?: boolean;
}

export interface PtiloDownloadHistoryItem {
  readonly taskId: string;
  readonly title: string;
  readonly canonicalKey: string;
  readonly nativeId: string;
  readonly sourceId: string;
  readonly sourceDisplayName: string;
  readonly destFilePath: string;
  readonly mediaUrl: string;
  readonly status: PtiloDownloadTaskStatus | string;
  readonly totalBytes: number;
  readonly downloadedBytes: number;
  readonly lastDownloadedAt: number;
  readonly downloadCount: number;
  readonly fileExists: boolean;
  readonly canRedownload: boolean;
  readonly clearedFromQueueAt?: number | null;
}

export interface PtiloDownloadCenterLabels {
  readonly all: string;
  readonly downloading: string;
  readonly waiting: string;
  readonly paused: string;
  readonly failed: string;
  readonly cancelled: string;
  readonly remaining: string;
  readonly downloaded: string;
  readonly storage: string;
  readonly speed: string;
  readonly groupNone: string;
  readonly groupWork: string;
  readonly groupSource: string;
  readonly resumeAll: string;
  readonly pauseAll: string;
  readonly cancelAll: string;
  readonly retryFailed: string;
  readonly clearCompleted: string;
  readonly open: string;
  readonly openFolder: string;
  readonly copyPath: string;
  readonly deleteRecord: string;
  readonly deleteWithFiles: string;
  readonly errorDetail: string;
  readonly copied: string;
  readonly deleteConfirmTitle: string;
  readonly deleteConfirmBody: string;
  readonly cancel: string;
  readonly confirmDelete: string;
  readonly start: string;
  readonly pause: string;
  readonly retryDownload: string;
  readonly redownload: string;
  readonly viewDetail: string;
}

export const DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS: PtiloDownloadCenterLabels = {
  all: "全部",
  downloading: "下载中",
  waiting: "排队中",
  paused: "已暂停",
  failed: "失败",
  cancelled: "已取消",
  remaining: "剩余",
  downloaded: "已下载",
  storage: "占用",
  speed: "速度",
  groupNone: "不分组",
  groupWork: "按作品",
  groupSource: "按来源",
  resumeAll: "全部继续",
  pauseAll: "全部暂停",
  cancelAll: "全部取消",
  retryFailed: "重试失败项",
  clearCompleted: "清理已完成",
  open: "打开",
  openFolder: "打开所在目录",
  copyPath: "复制路径",
  deleteRecord: "仅删记录",
  deleteWithFiles: "连同文件删除",
  errorDetail: "失败详情",
  copied: "已复制路径",
  deleteConfirmTitle: "连同文件删除",
  deleteConfirmBody: "将同时移除任务记录和本地文件，操作不可撤销：",
  cancel: "取消",
  confirmDelete: "确认删除",
  start: "继续",
  pause: "暂停",
  retryDownload: "重试下载",
  redownload: "重新下载",
  viewDetail: "查看作品详情",
};

/** Exact `VenirePalettePreset.ptiloSage` color tokens aligned with Flutter screenshots. */
export interface PtiloDownloadColorScheme {
  readonly surface: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly outlineVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiaryContainer: string;
  readonly onTertiaryContainer: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly error: string;
  readonly errorContainer: string;
  readonly onErrorContainer: string;
}

export const PTILO_DOWNLOAD_SCHEME_DARK: PtiloDownloadColorScheme = {
  surface: "#11140E",
  surfaceContainerLow: "#1A1D16",
  surfaceContainer: "#1E211A",
  surfaceContainerHigh: "#282B24",
  surfaceContainerHighest: "#33362E",
  outlineVariant: "#44483E",
  primary: VENIRE_EXPRESSIVE_SURFACES.dark.primary,
  onPrimary: "#1B3704",
  primaryContainer: "#314E19",
  onPrimaryContainer: "#C9EEA7",
  secondaryContainer: "#3F4A34",
  onSecondaryContainer: "#DDEAC9",
  tertiaryContainer: "#1D4948",
  onTertiaryContainer: "#BCEBEC",
  onSurface: "#E2E3D8",
  onSurfaceVariant: "#C4C8BA",
  error: "#FFB4AB",
  errorContainer: "#93000A",
  onErrorContainer: "#FFDAD6",
};

export const PTILO_DOWNLOAD_SCHEME_LIGHT: PtiloDownloadColorScheme = {
  surface: "#F9FAEF",
  surfaceContainerLow: "#F3F5EA",
  surfaceContainer: "#EDEFE4",
  surfaceContainerHigh: "#E7E9DE",
  surfaceContainerHighest: "#E1E3D8",
  outlineVariant: "#C4C8BA",
  primary: "#47672E",
  onPrimary: "#FFFFFF",
  primaryContainer: "#C9EEA7",
  onPrimaryContainer: "#0C2000",
  secondaryContainer: "#DDEAC9",
  onSecondaryContainer: "#161E0C",
  tertiaryContainer: "#BCEBEC",
  onTertiaryContainer: "#002021",
  onSurface: "#191D16",
  onSurfaceVariant: "#44483E",
  error: "#BA1A1A",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#410002",
};

export function getDownloadScheme(isDark: boolean): PtiloDownloadColorScheme {
  return isDark ? PTILO_DOWNLOAD_SCHEME_DARK : PTILO_DOWNLOAD_SCHEME_LIGHT;
}

export function getDownloadStatusGroup(
  status: string | null | undefined,
): Exclude<PtiloDownloadStatusGroup, "all"> {
  switch (status) {
    case "downloading":
    case "running":
      return "downloading";
    case "queued":
      return "waiting";
    case "paused":
      return "paused";
    case "failed":
    case "cancelled":
      return "failed";
    case "completed":
      return "completed";
    default:
      return "downloading";
  }
}

export function isDownloadTaskActive(
  task: Pick<PtiloDownloadTaskSummary, "status"> | null | undefined,
): boolean {
  if (!task) return false;
  const group = getDownloadStatusGroup(task.status);
  return group === "downloading" || group === "waiting";
}

export function clampDownloadProgress(raw: number | null | undefined): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(1, raw));
}

export function ptiloFormatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"] as const;
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function ptiloFilterDownloads(
  tasks: readonly PtiloDownloadTaskSummary[],
  group: PtiloDownloadStatusGroup,
): PtiloDownloadTaskSummary[] {
  if (group === "all") return [...tasks];
  return tasks.filter((t) => getDownloadStatusGroup(t.status) === group);
}

export function ptiloGroupDownloads(
  tasks: readonly PtiloDownloadTaskSummary[],
  grouping: PtiloDownloadGrouping,
): Record<string, PtiloDownloadTaskSummary[]> {
  if (grouping === "none") return { "": [...tasks] };
  const out: Record<string, PtiloDownloadTaskSummary[]> = {};
  for (const task of tasks) {
    const key =
      grouping === "work"
        ? task.title.length > 0
          ? task.title
          : `#${task.workId}`
        : task.sourceDisplayName.length > 0
          ? task.sourceDisplayName
          : task.sourceId;
    if (!out[key]) out[key] = [];
    out[key].push(task);
  }
  return out;
}

export function ptiloSortByGroup(
  tasks: readonly PtiloDownloadTaskSummary[],
  grouping: PtiloDownloadGrouping,
): PtiloDownloadTaskSummary[] {
  const grouped = ptiloGroupDownloads(tasks, grouping);
  const out: PtiloDownloadTaskSummary[] = [];
  for (const list of Object.values(grouped)) {
    out.push(...list);
  }
  return out;
}

/** 1:1 port of Dart `PtiloDownloadSpeedMeter`. */
export class PtiloDownloadSpeedMeter {
  private lastBytes = new Map<string, number>();
  private lastAtMs: number | null = null;
  private currentBytesPerSec = 0;

  get bytesPerSec(): number {
    return this.currentBytesPerSec;
  }

  sample(tasks: readonly PtiloDownloadTaskSummary[], nowMs = Date.now()): void {
    const activeBytes = new Map<string, number>();
    for (const t of tasks) {
      if (isDownloadTaskActive(t)) {
        activeBytes.set(t.taskId, t.downloadedBytes);
      }
    }
    if (activeBytes.size === 0) {
      this.currentBytesPerSec = 0;
    } else if (this.lastAtMs !== null) {
      const ms = nowMs - this.lastAtMs;
      if (ms <= 0) return;
      let delta = 0;
      activeBytes.forEach((b, id) => {
        const prev = this.lastBytes.get(id);
        if (prev !== undefined && b > prev) delta += b - prev;
      });
      this.currentBytesPerSec = (delta * 1000) / ms;
    }
    this.lastBytes = activeBytes;
    this.lastAtMs = nowMs;
  }
}

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "gif", "bmp"]);

/** 1:1 port of `PtiloDownloadThumbnail.isImagePath`. */
export function isDownloadImagePath(path: string | null | undefined): boolean {
  if (!path) return false;
  const trimmed = path.trim();
  const dot = trimmed.lastIndexOf(".");
  if (dot < 0 || dot === trimmed.length - 1) return false;
  return IMAGE_EXTENSIONS.has(trimmed.slice(dot + 1).toLowerCase());
}

export function resolveNetworkThumbnailUrl(
  mediaUrl: string | null | undefined,
): string | null {
  if (!mediaUrl) return null;
  const trimmed = mediaUrl.trim();
  if (trimmed.length === 0 || !trimmed.startsWith("http")) return null;
  return trimmed;
}

/** 1:1 port of `formatDownloadHistoryTimestamp`. */
export function formatDownloadHistoryTimestamp(
  rawMs: number,
  nowMs = Date.now(),
): string {
  if (!Number.isFinite(rawMs) || rawMs <= 0) return "";
  const ms = rawMs > 1_000_000_000_000 ? rawMs : rawMs * 1000;
  const dt = new Date(ms);
  const now = new Date(nowMs);
  const diffMs = nowMs - ms;
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 1) return "刚刚";
  if (diffMinutes < 60) return `${diffMinutes} 分钟前`;
  const diffHours = Math.floor(diffMs / 3_600_000);
  if (diffHours < 24 && dt.getDate() === now.getDate() && dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear()) {
    return `${diffHours} 小时前`;
  }
  const hh = String(dt.getHours()).padStart(2, "0");
  const mm = String(dt.getMinutes()).padStart(2, "0");
  const yesterday = new Date(nowMs - 86_400_000);
  if (
    dt.getFullYear() === yesterday.getFullYear() &&
    dt.getMonth() === yesterday.getMonth() &&
    dt.getDate() === yesterday.getDate()
  ) {
    return `昨天 ${hh}:${mm}`;
  }
  if (dt.getFullYear() === now.getFullYear()) {
    return `${dt.getMonth() + 1}/${dt.getDate()} ${hh}:${mm}`;
  }
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

export const K_PTILO_SAVE_WHILE_READING_KEY_PREFIX = "download.saveWhileReading.";

export interface PtiloSaveWhileReadingSiteDef {
  readonly id: string;
  readonly labelZh: string;
  readonly labelEn: string;
}

export const K_PTILO_SAVE_WHILE_READING_SITES: readonly PtiloSaveWhileReadingSiteDef[] = [
  { id: "x", labelZh: "X / Twitter", labelEn: "X / Twitter" },
  { id: "telegram", labelZh: "Telegram", labelEn: "Telegram" },
  { id: "pixiv", labelZh: "Pixiv", labelEn: "Pixiv" },
  { id: "danbooru", labelZh: "Danbooru", labelEn: "Danbooru" },
  { id: "yandere", labelZh: "Yande.re", labelEn: "Yande.re" },
  { id: "gelbooru", labelZh: "Gelbooru", labelEn: "Gelbooru" },
  { id: "pawchive", labelZh: "Pawchive", labelEn: "Pawchive" },
];

export function normalizePtiloSaveWhileReadingSiteId(sourceId: string): string {
  return sourceId.trim().toLowerCase();
}

export function ptiloSaveWhileReadingSettingKey(sourceId: string): string {
  return `${K_PTILO_SAVE_WHILE_READING_KEY_PREFIX}${normalizePtiloSaveWhileReadingSiteId(sourceId)}`;
}

export function ptiloSaveWhileReadingSitesFor(
  siteIds: readonly string[],
): PtiloSaveWhileReadingSiteDef[] {
  const known = new Map<string, PtiloSaveWhileReadingSiteDef>();
  for (const s of K_PTILO_SAVE_WHILE_READING_SITES) known.set(s.id, s);
  const seen = new Set<string>();
  const out: PtiloSaveWhileReadingSiteDef[] = [];
  for (const raw of siteIds) {
    const id = normalizePtiloSaveWhileReadingSiteId(raw);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(known.get(id) ?? { id, labelZh: id, labelEn: id });
  }
  return out;
}
