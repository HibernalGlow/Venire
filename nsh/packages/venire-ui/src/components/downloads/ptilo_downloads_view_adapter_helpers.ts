/**
 * Pure mapping, filtering, descriptor, and layout helpers extracted from
 * `PtiloDownloadsViewAdapter.tsx`.
 *
 * Contains zero JSX and zero reactive signals so it can be reused and unit-tested
 * independently of the adapter component.
 */

import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  getDownloadStatusGroup,
  ptiloFilterDownloads,
  ptiloSortByGroup,
  type PtiloDownloadGrouping,
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadStatusGroup,
  type PtiloDownloadTaskSummary,
} from "./ptilo_download_models";

export type PtiloDownloadSiteFilter = "current_site" | "all_sites" | "rossi_only";

export type PtiloDownloadConfirmMode =
  | "none"
  | "clear_completed"
  | "clear_history"
  | "delete_files";

export interface PtiloDownloadTabDescriptor {
  readonly idx: number;
  readonly label: () => string;
}

export interface PtiloDownloadSiteFilterOption {
  readonly key: PtiloDownloadSiteFilter;
  readonly testID: string;
  readonly label: string;
}

export interface PtiloDownloadTaskCounts {
  readonly running: number;
  readonly completed: number;
  readonly failed: number;
}

export const ACTIVE_DOWNLOAD_SUBFILTER_GROUPS = [
  "all",
  "downloading",
  "waiting",
  "paused",
] as const;

export function isDownloadActiveStatus(status: string): boolean {
  return (
    status === "downloading" ||
    status === "queued" ||
    status === "running" ||
    status === "paused"
  );
}

export function isDownloadFailedStatus(status: string): boolean {
  return status === "failed" || status === "cancelled";
}

export function filterVisibleDownloadTasks(
  tasks: readonly PtiloDownloadTaskSummary[],
  siteFilter: PtiloDownloadSiteFilter,
  activeSiteName?: string,
): PtiloDownloadTaskSummary[] {
  if (siteFilter === "rossi_only") {
    return tasks.filter((t) => Boolean(t.isFromRossi));
  }
  if (siteFilter === "current_site" && activeSiteName) {
    const target = activeSiteName.toLowerCase();
    return tasks.filter(
      (t) =>
        t.sourceDisplayName.toLowerCase() === target ||
        t.sourceId.toLowerCase() === target,
    );
  }
  return [...tasks];
}

export function countDownloadTaskBuckets(
  tasks: readonly PtiloDownloadTaskSummary[],
): PtiloDownloadTaskCounts {
  let running = 0;
  let completed = 0;
  let failed = 0;
  for (const t of tasks) {
    if (isDownloadActiveStatus(t.status)) running += 1;
    if (t.status === "completed") completed += 1;
    if (isDownloadFailedStatus(t.status)) failed += 1;
  }
  return { running, completed, failed };
}

export function filterDownloadTasksByTabAndGroup(
  tasks: readonly PtiloDownloadTaskSummary[],
  filterIndex: number,
  statusGroup: PtiloDownloadStatusGroup,
  grouping: PtiloDownloadGrouping,
): PtiloDownloadTaskSummary[] {
  const byTab =
    filterIndex === 1
      ? tasks.filter((t) => isDownloadActiveStatus(t.status))
      : filterIndex === 2
        ? tasks.filter((t) => t.status === "completed")
        : filterIndex === 3
          ? tasks.filter((t) => isDownloadFailedStatus(t.status))
          : tasks;
  return ptiloSortByGroup(ptiloFilterDownloads(byTab, statusGroup), grouping);
}

export function queryDownloadHistory(
  history: readonly PtiloDownloadHistoryItem[],
  siteFilter: PtiloDownloadSiteFilter,
  query: string,
): PtiloDownloadHistoryItem[] {
  const q = query.trim().toLowerCase();
  const list = siteFilter === "rossi_only" ? [] : history;
  if (!q) return [...list];
  return list.filter((it) =>
    [it.title, it.nativeId, it.canonicalKey, it.sourceDisplayName, it.destFilePath]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
}

export function filterDownloadHistoryByFile(
  list: readonly PtiloDownloadHistoryItem[],
  fileFilter: PtiloDownloadHistoryFileFilter,
): PtiloDownloadHistoryItem[] {
  if (fileFilter === "exists") return list.filter((i) => i.fileExists);
  if (fileFilter === "missing") return list.filter((i) => !i.fileExists);
  return [...list];
}

export function getClearableCompletedTasks(
  tasks: readonly PtiloDownloadTaskSummary[],
): PtiloDownloadTaskSummary[] {
  return tasks.filter((t) => t.status === "completed" && !t.isFromRossi);
}

export function shouldShowActiveSubFilter(
  tasks: readonly PtiloDownloadTaskSummary[],
  filterIndex: number,
): boolean {
  return (
    filterIndex === 1 &&
    tasks.some((t) => {
      const g = getDownloadStatusGroup(t.status);
      return g === "waiting" || g === "paused";
    })
  );
}

export function nextDownloadGrouping(
  current: PtiloDownloadGrouping,
): PtiloDownloadGrouping {
  return current === "none" ? "work" : current === "work" ? "source" : "none";
}

export function getActiveSubFilterLabel(
  group: (typeof ACTIVE_DOWNLOAD_SUBFILTER_GROUPS)[number],
): string {
  if (group === "all") return DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.all;
  if (group === "downloading") return DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.downloading;
  if (group === "waiting") return DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.waiting;
  return DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS.paused;
}

export function buildDownloadTabs(
  getVisibleCount: () => number,
  getCounts: () => PtiloDownloadTaskCounts,
  getHistoryCount: () => number,
): readonly PtiloDownloadTabDescriptor[] {
  return [
    { idx: 0, label: () => `全部 (${getVisibleCount()})` },
    { idx: 1, label: () => `进行中 (${getCounts().running})` },
    { idx: 2, label: () => `已完成 (${getCounts().completed})` },
    { idx: 3, label: () => `失败 (${getCounts().failed})` },
    { idx: 4, label: () => `下载记录 (${getHistoryCount()})` },
  ];
}

export function buildDownloadSiteFilterOptions(
  activeSiteName?: string,
  hasRossiSite?: boolean,
): readonly PtiloDownloadSiteFilterOption[] {
  const items: PtiloDownloadSiteFilterOption[] = [];
  if (activeSiteName) {
    items.push({ key: "current_site", testID: "downloads_site_current", label: `仅看 ${activeSiteName}` });
  }
  items.push({ key: "all_sites", testID: "downloads_site_all", label: "全部站点" });
  if (hasRossiSite) {
    items.push({ key: "rossi_only", testID: "downloads_site_rossi", label: "Rossi 漫画" });
  }
  return items;
}

export function buildDownloadCountBadgeText(
  filterIndex: number,
  filteredHistoryCount: number,
  totalHistoryCount: number,
  filteredTasksCount: number,
  visibleTasksCount: number,
): string {
  return filterIndex === 4
    ? `${filteredHistoryCount}/${totalHistoryCount}`
    : `${filteredTasksCount}/${visibleTasksCount}`;
}

export function buildDownloadConfirmCopy(
  mode: PtiloDownloadConfirmMode,
  clearableCount: number,
  historyCount: number,
  pendingOutputPath?: string | null,
): { readonly title: string; readonly body: string; readonly danger: boolean } {
  if (mode === "clear_completed") {
    return {
      title: "清理已完成任务",
      body: `将从队列移除 ${clearableCount} 项已完成任务（保留本地文件与下载记录）。`,
      danger: false,
    };
  }
  if (mode === "clear_history") {
    return {
      title: "清空下载记录",
      body: `将清空当前筛选的 ${historyCount} 条下载记录（不删除本地文件）。`,
      danger: true,
    };
  }
  return {
    title: "连同文件删除",
    body: `将移除任务记录与本地产物：${pendingOutputPath ?? ""}`,
    danger: true,
  };
}

export function dlRowWrapStyle(columnGap: number, rowGap: number) {
  return { flexDirection: "row" as const, flexWrap: "wrap" as const, columnGap, rowGap };
}

export function dlPillStyle(backgroundColor: string, paddingHorizontal: number, paddingVertical: number) {
  return { maxWidth: "100%" as const, paddingHorizontal, paddingVertical, borderRadius: 999, backgroundColor };
}

export function dlIconPillStyle(
  backgroundColor: string,
  columnGap: number,
  paddingHorizontal: number,
  paddingVertical: number,
) {
  return {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    columnGap,
    maxWidth: "100%" as const,
    paddingHorizontal,
    paddingVertical,
    borderRadius: 999,
    backgroundColor,
  };
}

export function dlPillTextStyle(color: string, fontSize: number) {
  return { fontSize, fontWeight: "700" as const, flexShrink: 1, color };
}

export function dlEmptyCardStyle(backgroundColor: string, rowGap?: number) {
  return rowGap !== undefined
    ? { padding: 24, borderRadius: 16, backgroundColor, alignItems: "center" as const, rowGap }
    : { padding: 24, borderRadius: 16, backgroundColor, alignItems: "center" as const };
}
