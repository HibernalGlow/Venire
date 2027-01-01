/**
 * Pure helpers bridging Wulfperl / Skwir local reading progress with Rossi's
 * UnifiedComicHistory (`recordBreezeReadingProgress` / `loadRossiShelf("history")`).
 */

export const WULFPERL_HISTORY_PLUGIN_ID = "wulfperl";

export interface SkwirProgressSyncItem {
  readonly path: string;
  readonly pageIndex: number;
  readonly pageCount?: number;
}

export function extractWulfperlTitle(filePath: string): string {
  const cleaned = filePath.replace(/\/+$/, "");
  const name = cleaned.split("/").pop();
  return name && name.length > 0 ? name : filePath;
}

export function formatWulfperlChapterTitle(pageIndex: number, pageCount?: number): string {
  const current = Math.max(1, Math.floor(pageIndex) + 1);
  if (typeof pageCount === "number" && Number.isFinite(pageCount) && pageCount > 0) {
    const total = Math.floor(pageCount);
    return `第 ${Math.min(current, total)}/${total} 页`;
  }
  return `第 ${current} 页`;
}

export function parseWulfperlPageCount(row: Readonly<Record<string, unknown>>): number | undefined {
  const direct = row.pageCount ?? row.page_count;
  if (typeof direct === "number" && Number.isFinite(direct) && direct > 0) {
    return Math.floor(direct);
  }
  const title =
    (typeof row.chapterTitle === "string" && row.chapterTitle) ||
    (typeof row.chapter_title === "string" && row.chapter_title) ||
    (typeof row.lastChapterTitle === "string" && row.lastChapterTitle) ||
    "";
  const match = title.match(/(\d+)\s*\/\s*(\d+)/);
  if (match) {
    const total = Number.parseInt(match[2], 10);
    if (Number.isFinite(total) && total > 0) return total;
  }
  return undefined;
}

export function isWulfperlHistoryComic(comic: {
  readonly pluginId?: string;
  readonly comicId?: string;
}): boolean {
  return (
    comic.pluginId === WULFPERL_HISTORY_PLUGIN_ID ||
    (typeof comic.comicId === "string" && comic.comicId.startsWith("/"))
  );
}

export function extractWulfperlProgressItems(
  rows: readonly Readonly<Record<string, unknown>>[],
): readonly SkwirProgressSyncItem[] {
  const seen = new Map<string, SkwirProgressSyncItem>();
  for (const row of rows) {
    const source = String(row.pluginId ?? row.source ?? "");
    const comicId = String(row.comicId ?? row.comic_id ?? row.path ?? "").trim();
    if (!comicId) continue;
    if (source !== WULFPERL_HISTORY_PLUGIN_ID && !comicId.startsWith("/")) continue;

    const rawPage = row.pageIndex ?? row.page_index ?? row.lastPageIndex ?? 0;
    const pageIndex =
      typeof rawPage === "number" && Number.isFinite(rawPage) && rawPage >= 0
        ? Math.floor(rawPage)
        : 0;
    const pageCount = parseWulfperlPageCount(row);
    const existing = seen.get(comicId);
    if (!existing || pageIndex > existing.pageIndex || (pageCount && !existing.pageCount)) {
      seen.set(comicId, pageCount ? { path: comicId, pageIndex, pageCount } : { path: comicId, pageIndex });
    }
  }
  return [...seen.values()];
}
