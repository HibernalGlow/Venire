/**
 * Live Rust backend client for `PtiloLibraryPage` (1:1 port of Flutter
 * `vendor/ptilo/flutter/lib/features/library/ptilo_library_bookmarks.dart`
 * and `bridges/ptilo_bridge/lib/src/ptilo_core_client_bookmarks.dart`).
 *
 * Directly invokes `mirror.state`, `mirror.query`, `mirror.sync`, `bookmark.list`,
 * `curation.*`, `keep.list`, `history.list`, `tags.favorites.*`, and `mute.*`
 * against the Single-Rust engine (`ptilo-engine`).
 */

import {
  dispatchRpc,
  prefetchRemoteImages,
  resolveCachedImageUrl,
  type RpcDispatcher,
} from "./ptiloBackend";
import { mapIllustSummary, type RawIllustSummary } from "./ptiloBackendCodec";
import type {
  BookmarkRestrictMode,
  LibraryArtworkItem,
  LibraryCurationFolder,
  LibraryCurationGroup,
  LibraryHistoryItem,
  LibraryMirrorStats,
  LibrarySortKey,
  LibraryTagEntry,
} from "../pages/ptilo_library_page_shared";

export interface RawMirrorStateReply {
  readonly status?: string;
  readonly totalCount?: number;
  readonly scannedCount?: number;
  readonly syncMode?: string;
  readonly lastSyncedAt?: number;
  readonly firstCompletedAt?: number;
}

export interface MirrorPageResult {
  readonly items: LibraryArtworkItem[];
  readonly totalCount: number;
  readonly rawRowCount: number;
  readonly nextBookmarkId: number | null;
}

export function formatMirrorLastSynced(ms: number | undefined | null): string {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return "未同步";
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "未同步";
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const rawHour = d.getHours();
  const period = rawHour < 12 ? "上午" : "下午";
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${y}/${m}/${day} ${period} ${hour12}:${min}`;
}

export function normalizeMirrorStatus(
  rawStatus: string | undefined,
  firstCompletedAt: number | undefined,
  syncing: boolean,
  failed: boolean,
): LibraryMirrorStats["status"] {
  if (failed) return "ERROR";
  if (syncing) return "SYNCING";
  switch (rawStatus) {
    case "READY":
      return (firstCompletedAt ?? 0) > 0 ? "READY" : "PARTIAL";
    case "PARTIAL":
    case "SYNCING":
      return "PARTIAL";
    case "ERROR":
      return "ERROR";
    default:
      return "IDLE";
  }
}

export function mapMirrorRowToArtwork(
  row: Record<string, unknown>,
  local: boolean,
): LibraryArtworkItem | null {
  const createDateMs = Number(row.createDateMs ?? 0);
  const normalized: RawIllustSummary = local
    ? {
        ...(row as RawIllustSummary),
        id: (row.targetId ?? row.id) as number | string | undefined,
        type: (row.workType ?? row.type) as string | undefined,
        previewUrl: (row.coverUrl ?? row.previewUrl) as string | undefined,
        isBookmarked: true,
        totalViews: Number(row.totalView ?? row.totalViews ?? 0),
        isAi: row.aiType === 2 || row.isAi === true,
        isR18: Number(row.xRestrict ?? 0) > 0 || row.isR18 === true,
        ...(createDateMs > 0
          ? { createDate: new Date(createDateMs).toISOString() }
          : {}),
      }
    : (row as RawIllustSummary);

  const mapped = mapIllustSummary(normalized, "");
  if (mapped.illustId <= 0) return null;
  return {
    ...mapped,
    isBookmarked: true,
  };
}

export async function fetchMirrorState(
  accountId: number,
  restrict: BookmarkRestrictMode,
  rpc: RpcDispatcher = dispatchRpc,
): Promise<RawMirrorStateReply> {
  const shelfKey = `illust_${restrict}`;
  const res = await rpc<RawMirrorStateReply>("mirror.state", {
    shelfKey,
    ...(accountId > 0 ? { accountId } : {}),
  });
  return res && typeof res === "object" ? res : {};
}

export async function queryMirrorBookmarks(
  opts: {
    accountId: number;
    restrict: BookmarkRestrictMode;
    keyword?: string;
    sort?: LibrarySortKey;
    offset?: number;
    limit?: number;
  },
  rpc: RpcDispatcher = dispatchRpc,
): Promise<MirrorPageResult> {
  const shelfKey = `illust_${opts.restrict}`;
  const sortMode = opts.sort === "oldest" ? "BOOKMARK_OLDEST" : "BOOKMARK_NEWEST";
  const res = await rpc<{ items?: unknown[]; totalCount?: number }>("mirror.query", {
    filter: {
      ...(opts.accountId > 0 ? { accountId: opts.accountId } : {}),
      shelfKey,
      keyword: (opts.keyword ?? "").trim(),
      sort: sortMode,
    },
    offset: opts.offset ?? 0,
    limit: opts.limit ?? 120,
  });
  const rows = Array.isArray(res?.items) ? res.items : [];
  const items: LibraryArtworkItem[] = [];
  const seen = new Set<string>();
  for (const raw of rows) {
    if (!raw || typeof raw !== "object") continue;
    const mapped = mapMirrorRowToArtwork(raw as Record<string, unknown>, true);
    if (mapped && !seen.has(mapped.id)) {
      seen.add(mapped.id);
      items.push(mapped);
    }
  }
  const totalCount =
    typeof res?.totalCount === "number" ? res.totalCount : items.length;
  return {
    items,
    totalCount,
    rawRowCount: rows.length,
    nextBookmarkId: null,
  };
}

export async function syncMirrorBookmarks(
  opts: {
    accountId: number;
    restrict: BookmarkRestrictMode;
    automatic?: boolean;
  },
  rpc: RpcDispatcher = dispatchRpc,
): Promise<{ action: string; failed: boolean }> {
  const res = await rpc<{ shelves?: Array<{ action?: string }> }>("mirror.sync", {
    mode: opts.automatic ? "auto" : "full",
    ...(opts.accountId > 0 ? { accountId: opts.accountId } : {}),
    restrict: opts.restrict,
  });
  const first = Array.isArray(res?.shelves) ? res.shelves[0] : undefined;
  const action = typeof first?.action === "string" ? first.action : "unknown";
  return { action, failed: !first || action === "error" };
}

export async function fetchOnlineBookmarks(
  opts: {
    accountId: number;
    restrict: BookmarkRestrictMode;
    maxBookmarkId?: number | null;
  },
  rpc: RpcDispatcher = dispatchRpc,
): Promise<MirrorPageResult> {
  const res = await rpc<{ items?: unknown[]; nextBookmarkId?: number | null }>(
    "bookmark.list",
    {
      ...(opts.accountId > 0 ? { accountId: opts.accountId } : {}),
      restrict: opts.restrict,
      ...(opts.maxBookmarkId ? { maxBookmarkId: opts.maxBookmarkId } : {}),
    },
  );
  const rows = Array.isArray(res?.items) ? res.items : [];
  const items: LibraryArtworkItem[] = [];
  const seen = new Set<string>();
  for (const raw of rows) {
    if (!raw || typeof raw !== "object") continue;
    const mapped = mapMirrorRowToArtwork(raw as Record<string, unknown>, false);
    if (mapped && !seen.has(mapped.id)) {
      seen.add(mapped.id);
      items.push(mapped);
    }
  }
  return {
    items,
    totalCount: items.length,
    rawRowCount: rows.length,
    nextBookmarkId:
      typeof res?.nextBookmarkId === "number" ? res.nextBookmarkId : null,
  };
}

export async function fetchLibraryCuration(
  rpc: RpcDispatcher = dispatchRpc,
): Promise<{ groups: LibraryCurationGroup[]; folders: LibraryCurationFolder[] }> {
  const [gRes, fRes] = await Promise.allSettled([
    rpc<{ groups?: Record<string, unknown>[] }>("curation.groups.list", {}),
    rpc<{ folders?: Record<string, unknown>[] }>("curation.folders.list", {}),
  ]);
  const rawGroups =
    gRes.status === "fulfilled" && Array.isArray(gRes.value?.groups)
      ? gRes.value.groups
      : [];
  const rawFolders =
    fRes.status === "fulfilled" && Array.isArray(fRes.value?.folders)
      ? fRes.value.folders
      : [];
  const groups: LibraryCurationGroup[] = rawGroups.map((g) => ({
    groupKey: String(g.groupKey ?? g.key ?? ""),
    name: String(g.name ?? g.groupKey ?? "未命名分组"),
    folderCount: Number(g.folderCount ?? 0),
  }));
  const folders: LibraryCurationFolder[] = rawFolders.map((f) => ({
    id: String(f.id ?? ""),
    name: String(f.name ?? "未命名画单"),
    description: typeof f.description === "string" ? f.description : undefined,
    groupKey: String(f.groupKey ?? ""),
    itemCount: Number(f.itemCount ?? 0),
    isPinned: Boolean(f.isPinned),
  }));
  return { groups, folders };
}

export async function fetchLibraryHistory(
  limit = 200,
  rpc: RpcDispatcher = dispatchRpc,
): Promise<LibraryHistoryItem[]> {
  const res = await rpc<{ items?: Record<string, unknown>[] }>("history.list", {
    limit,
  });
  const rows = Array.isArray(res?.items) ? res.items : [];
  return rows.map((r) => ({
    workId: String(r.workId ?? r.id ?? ""),
    title: String(r.title ?? `作品 #${r.workId ?? ""}`),
    authorName: String(r.authorName ?? "未知画师"),
    sourceId: String(r.sourceId ?? "pixiv"),
    pageCount: Math.max(1, Number(r.pageCount ?? 1)),
    visitedAtMs: Number(r.visitedAtMs ?? r.visitedAt ?? 0),
    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
    cover: typeof r.coverUrl === "string" ? r.coverUrl : undefined,
  }));
}

export async function fetchLibrarySiteTags(
  rpc: RpcDispatcher = dispatchRpc,
): Promise<LibraryTagEntry[]> {
  const [favRes, muteRes, allowRes] = await Promise.allSettled([
    rpc<{ tags?: unknown[] }>("tags.favorites.list", {}),
    rpc<{ tags?: unknown[] }>("mute.list", {}),
    rpc<{ items?: Record<string, unknown>[]; tags?: Record<string, unknown>[] }>(
      "mute.allow_tags.list",
      {},
    ),
  ]);
  const out: LibraryTagEntry[] = [];
  if (favRes.status === "fulfilled" && Array.isArray(favRes.value?.tags)) {
    for (const t of favRes.value.tags) {
      if (typeof t === "string" && t.trim()) {
        out.push({ sourceId: "pixiv", tag: t.trim(), mode: "favorite", enabled: true });
      }
    }
  }
  if (muteRes.status === "fulfilled" && Array.isArray(muteRes.value?.tags)) {
    for (const t of muteRes.value.tags) {
      if (typeof t === "string" && t.trim()) {
        out.push({ sourceId: "pixiv", tag: t.trim(), mode: "muted", enabled: true });
      }
    }
  }
  if (allowRes.status === "fulfilled") {
    const list = Array.isArray(allowRes.value?.items)
      ? allowRes.value.items
      : Array.isArray(allowRes.value?.tags)
        ? allowRes.value.tags
        : [];
    for (const item of list) {
      const tag = String(item?.tag ?? "").trim();
      if (!tag) continue;
      out.push({
        sourceId: String(item?.sourceId ?? "pixiv"),
        tag,
        mode: "allowlist",
        isRegex: Number(item?.filterMode ?? 0) === 1 || item?.isRegex === true,
        enabled: item?.enabled !== false,
      });
    }
  }
  return out;
}

export function hydrateLibraryArtworkCovers(
  items: readonly LibraryArtworkItem[],
  onResolved: (id: string, localUri: string) => void,
  isCurrent: () => boolean,
): void {
  if (items.length === 0) return;
  const urls = items
    .map((i) => i.previewUrl)
    .filter((u): u is string => typeof u === "string" && u.startsWith("http"));
  if (urls.length > 0) prefetchRemoteImages(urls, 24);
  for (const item of items) {
    if (!item.previewUrl || !item.previewUrl.startsWith("http")) continue;
    const sourceLabel = item.sourceLabel || "";
    const sourceId =
      !sourceLabel || sourceLabel === "Pixiv" || sourceLabel === "Pixiv Novel"
        ? undefined
        : sourceLabel.toLowerCase();
    void resolveCachedImageUrl(item.previewUrl, sourceId).then((localUri) => {
      if (!localUri || !isCurrent()) return;
      onResolved(item.id, localUri);
    });
  }
}
