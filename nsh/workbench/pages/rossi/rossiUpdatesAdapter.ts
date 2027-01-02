/**
 * Thin presentation adapter for Rossi Updates (`RossiUpdatesPage.tsx`) and
 * Plugin Store filtering (`RossiPluginsPage.tsx`) (`NSH-95`).
 *
 * Mirrors the exact pure Rust domain formulas in
 * `core/venire_state_core/src/domain/rossi_plugins/updates.rs` so headless
 * tests and offline hosts stay strictly consistent with the Rust core.
 */

export type FollowFilter = "all" | "unread";
export type FollowSort = "last_read" | "last_update";

export interface FollowItemSnapshot {
  readonly uniqueKey: string;
  readonly source: string;
  readonly comicId: string;
  readonly title: string;
  readonly creatorName: string;
  readonly detectedChapterCount: number;
  readonly detectedChapterTitle: string;
  readonly readChapterOrder: number;
  readonly readChapterTitle: string;
  readonly hasUpdate: boolean;
  readonly lastCheckFailed: boolean;
  readonly updateTimeMs: number;
  readonly lastReadAtMs: number;
  readonly deleted: boolean;
  readonly raw: Record<string, unknown>;
}

export interface FollowItemProjection {
  readonly item: FollowItemSnapshot;
  readonly unreadChapterDiff: number;
  readonly progressRatio: number;
  readonly creatorLabel: string | null;
}

export interface FollowBoardSummary {
  readonly totalCount: number;
  readonly unreadCount: number;
  readonly failedCount: number;
  readonly latestCheckMs: number;
}

export interface FollowBoardProjection {
  readonly summary: FollowBoardSummary;
  readonly visible: readonly FollowItemProjection[];
}

export function followReadProgress(readOrder: number, detectedTotal: number): number {
  if (readOrder <= 0 || detectedTotal <= 0) return 0;
  return Math.max(0, Math.min(1, readOrder / detectedTotal));
}

export function parseCreatorName(raw: unknown): string | null {
  if (typeof raw === "string") {
    const t = raw.trim();
    if (!t) return null;
    if (t.startsWith("{")) {
      try {
        return parseCreatorName(JSON.parse(t));
      } catch {
        return t;
      }
    }
    return t;
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const name = String((raw as Record<string, unknown>).name ?? "").trim();
    return name || null;
  }
  return null;
}

export function normalizeFollowSnapshot(row: Record<string, unknown>): FollowItemSnapshot {
  const source = String(row.source ?? "");
  const comicId = String(row.comicId ?? row.id ?? "");
  const uniqueKey = String(row.uniqueKey ?? `${source}:${comicId}`);
  return {
    uniqueKey,
    source,
    comicId,
    title: String(row.title ?? row.name ?? comicId),
    creatorName: parseCreatorName(row.creator ?? row.author) ?? "",
    detectedChapterCount: Number(row.detectedChapterCount ?? row.chapterCount ?? 0) || 0,
    detectedChapterTitle: String(row.detectedChapterTitle ?? row.chapterTitle ?? ""),
    readChapterOrder: Number(row.readChapterOrder ?? row.chapterOrder ?? 0) || 0,
    readChapterTitle: String(row.readChapterTitle ?? row.historyChapterTitle ?? ""),
    hasUpdate: Boolean(row.hasUpdate),
    lastCheckFailed: Boolean(row.lastCheckFailed),
    updateTimeMs: Number(row.updateTime ?? row.updatedAt ?? 0) || 0,
    lastReadAtMs: Number(row.lastReadAt ?? 0) || 0,
    deleted: Boolean(row.deleted),
    raw: row,
  };
}

export function projectFollowBoard(
  items: readonly FollowItemSnapshot[],
  filter: FollowFilter,
  sort: FollowSort,
  query: string,
): FollowBoardProjection {
  const needle = query.trim().toLowerCase();
  let totalCount = 0;
  let unreadCount = 0;
  let failedCount = 0;
  let latestCheckMs = 0;
  const visible: FollowItemProjection[] = [];

  for (const item of items) {
    if (item.deleted) continue;
    totalCount += 1;
    if (item.hasUpdate) unreadCount += 1;
    if (item.lastCheckFailed) failedCount += 1;
    if (item.updateTimeMs > latestCheckMs) latestCheckMs = item.updateTimeMs;

    if (filter === "unread" && !item.hasUpdate) continue;
    if (needle) {
      const hit =
        item.title.toLowerCase().includes(needle) ||
        item.source.toLowerCase().includes(needle) ||
        item.creatorName.toLowerCase().includes(needle) ||
        item.detectedChapterTitle.toLowerCase().includes(needle);
      if (!hit) continue;
    }

    visible.push({
      item,
      unreadChapterDiff: item.hasUpdate
        ? Math.max(1, item.detectedChapterCount - item.readChapterOrder)
        : 0,
      progressRatio: followReadProgress(item.readChapterOrder, item.detectedChapterCount),
      creatorLabel: item.creatorName.trim() || null,
    });
  }

  visible.sort((a, b) => {
    if (sort === "last_read") {
      return (
        b.item.lastReadAtMs - a.item.lastReadAtMs ||
        b.item.updateTimeMs - a.item.updateTimeMs ||
        a.item.title.localeCompare(b.item.title)
      );
    }
    return (
      Number(b.item.hasUpdate) - Number(a.item.hasUpdate) ||
      b.item.updateTimeMs - a.item.updateTimeMs ||
      a.item.title.localeCompare(b.item.title)
    );
  });

  return {
    summary: { totalCount, unreadCount, failedCount, latestCheckMs },
    visible,
  };
}

export function formatFollowCheckTime(timeMs: number, nowMs = Date.now()): string {
  if (!timeMs || timeMs <= 0) return "尚未检查";
  const local = new Date(timeMs);
  const current = new Date(nowMs);
  const hm = `${String(local.getHours()).padStart(2, "0")}:${String(local.getMinutes()).padStart(2, "0")}`;
  if (
    local.getFullYear() === current.getFullYear() &&
    local.getMonth() === current.getMonth() &&
    local.getDate() === current.getDate()
  ) {
    return hm;
  }
  if (local.getFullYear() === current.getFullYear()) {
    return `${local.getMonth() + 1}-${local.getDate()} ${hm}`;
  }
  return `${local.getFullYear()}-${local.getMonth() + 1}-${local.getDate()} ${hm}`;
}

export function formatRelativeTime(timeMs: number, prefix: string, nowMs = Date.now()): string {
  if (!timeMs || timeMs <= 0) return "";
  const diffMin = Math.floor(Math.max(0, nowMs - timeMs) / 60_000);
  if (diffMin < 1) return `${prefix}刚刚`;
  if (diffMin < 60) return `${prefix}${diffMin} 分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${prefix}${diffHour} 小时前`;
  const diffDay = Math.floor(diffHour / 24);
  return `${prefix}${diffDay} 天前`;
}

export interface PluginStoreItem {
  readonly uuid: string;
  readonly name: string;
  readonly version: string;
  readonly repo: string;
  readonly restricted?: boolean;
}

export function filterPluginStoreItems<T extends PluginStoreItem>(
  items: readonly T[],
  query: string,
  showRestricted: boolean,
): { readonly visible: readonly T[]; readonly hiddenRestrictedCount: number } {
  const needle = query.trim().toLowerCase();
  const visible: T[] = [];
  let hiddenRestrictedCount = 0;

  for (const item of items) {
    if (item.restricted && !showRestricted) {
      hiddenRestrictedCount += 1;
      continue;
    }
    if (needle) {
      const hit =
        item.name.toLowerCase().includes(needle) ||
        item.repo.toLowerCase().includes(needle) ||
        item.uuid.toLowerCase().includes(needle);
      if (!hit) continue;
    }
    visible.push(item);
  }
  return { visible, hiddenRestrictedCount };
}
