/**
 * Reusable Rust-backed `collection.filter` client & `collection.unifiedFiltersJson`
 * persistence helpers for all local collections (artist workspace, library, etc.).
 */

import type { ArtistNovelItem } from "../../packages/venire-ui/src/components/detail/ptilo_artist_novel_series_section";
import {
  EMPTY_PTILO_UNIFIED_FILTER,
  K_COLLECTION_FILTERS_STORAGE_KEY,
  buildCollectionFilterRpcParams,
  encodePersistedCollectionFiltersMap,
  isUnifiedFilterActive,
  parsePersistedCollectionFiltersMap,
  type PtiloUnifiedFilter,
} from "../../packages/venire-ui/src/components/dialogs/ptilo_unified_filter_model";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { dispatchRpc, type LivePtiloArtwork, type RpcDispatcher } from "./ptiloBackend";

export function serializeArtworkForCollectionFilter(
  art: LivePtiloArtwork,
  bookmarkedSet: ReadonlySet<string>,
): Record<string, unknown> {
  const tags = (art.tags ?? []).map((t) => t.name).filter((s) => s.trim().length > 0);
  const tagDetails = (art.tags ?? []).map((t) => ({
    name: t.name,
    ...(t.label ? { translatedName: t.label } : {}),
  }));
  const workType = art.novelId
    ? "novel"
    : art.isAnimatedGif || art.mediaKind === "ugoira"
      ? "ugoira"
      : art.isManga ? "manga" : "illust";

  return {
    id: art.id,
    numericId: art.illustId > 0 ? art.illustId : art.novelId ?? 0,
    sourceId: art.sourceId ?? "pixiv",
    title: art.title,
    ...(art.translatedTitle ? { translatedTitle: art.translatedTitle } : {}),
    artistId: art.authorId > 0 ? `artist:${art.authorId}` : "",
    numericArtistId: art.authorId,
    artistName: art.artistName,
    width: art.width,
    height: art.height,
    pageCount: art.pageCount ?? 1,
    totalBookmarks: art.bookmarkCount ?? 0,
    totalViews: art.totalViews ?? 0,
    tags,
    tagDetails,
    isR18: Boolean(art.isR18),
    isAi: Boolean(art.isAi),
    isBookmarked: Boolean(art.isBookmarked || bookmarkedSet.has(art.id)),
    type: workType,
    createDate: art.createDate ?? "",
  };
}

export function serializeNovelForCollectionFilter(
  novel: ArtistNovelItem,
  authorId: number,
  authorName: string,
): Record<string, unknown> {
  const id = novel.id.startsWith("novel:") ? novel.id : `novel:${novel.id}`;
  return {
    id,
    numericId: Number(novel.id.replace(/^novel:/, "")) || 0,
    sourceId: "pixiv",
    title: novel.title,
    artistId: authorId > 0 ? `artist:${authorId}` : "",
    numericArtistId: authorId,
    artistName: authorName,
    width: 0,
    height: 0,
    pageCount: 1,
    totalBookmarks: novel.totalBookmarks ?? 0,
    totalViews: novel.totalViews ?? 0,
    tags: [...(novel.tags ?? [])],
    isR18: Boolean(novel.isR18),
    isAi: Boolean(novel.isAi),
    isBookmarked: Boolean(novel.isBookmarked),
    type: "novel",
    createDate: novel.createDate ?? "",
  };
}

export interface FilterCollectionViaRustOptions {
  readonly scope: string;
  readonly works: readonly LivePtiloArtwork[];
  readonly novels?: readonly ArtistNovelItem[];
  readonly authorId?: number;
  readonly authorName?: string;
  readonly filter: PtiloUnifiedFilter;
  readonly accountId?: number;
  readonly aiTagAssist?: boolean;
  readonly bookmarkedIds?: readonly string[];
  readonly mutedTags?: readonly string[];
  readonly mutedUserIds?: readonly number[];
  readonly mutedWorkIds?: readonly number[];
  readonly rpc?: RpcDispatcher;
}

export interface FilterCollectionViaRustResult {
  readonly works: readonly LivePtiloArtwork[];
  readonly novels: readonly ArtistNovelItem[];
  readonly usedFallback: boolean;
}

function toNumericWorkIds(ids: readonly string[]): number[] {
  const out: number[] = [];
  for (const raw of ids) {
    const clean = raw.replace(/^(?:illust|novel):/, "").trim();
    if (/^[0-9]+$/.test(clean)) {
      const n = Number(clean);
      if (Number.isSafeInteger(n) && n > 0) out.push(n);
    }
  }
  return out;
}

export async function filterCollectionViaRustRpc(
  opts: FilterCollectionViaRustOptions,
): Promise<FilterCollectionViaRustResult> {
  const novels = opts.novels ?? [];
  if (
    !isUnifiedFilterActive(opts.filter) ||
    (opts.works.length === 0 && novels.length === 0)
  ) {
    return { works: opts.works, novels, usedFallback: false };
  }

  const bookmarkedSet = new Set(opts.bookmarkedIds ?? []);
  const serializedItems: Record<string, unknown>[] = [];
  const workById = new Map<string, LivePtiloArtwork>();
  const novelById = new Map<string, ArtistNovelItem>();

  for (const art of opts.works) {
    workById.set(art.id, art);
    serializedItems.push(serializeArtworkForCollectionFilter(art, bookmarkedSet));
  }
  for (const novel of novels) {
    const canonicalId = novel.id.startsWith("novel:")
      ? novel.id
      : `novel:${novel.id}`;
    novelById.set(canonicalId, novel);
    serializedItems.push(
      serializeNovelForCollectionFilter(
        novel,
        opts.authorId ?? 0,
        opts.authorName ?? "",
      ),
    );
  }

  const params = buildCollectionFilterRpcParams({
    scope: opts.scope,
    items: serializedItems,
    filter: opts.filter,
    accountId: opts.accountId,
    aiTagAssist: opts.aiTagAssist,
    bookmarkedIds: opts.filter.hideBookmarked
      ? toNumericWorkIds(opts.bookmarkedIds ?? [])
      : undefined,
    mutedTags: opts.mutedTags,
    mutedUserIds: opts.mutedUserIds,
    mutedWorkIds: opts.mutedWorkIds,
  });

  const rpc = opts.rpc ?? dispatchRpc;
  try {
    const res = await rpc<{ items?: readonly { id?: string | number }[] }>(
      "collection.filter",
      params,
    );
    if (!Array.isArray(res?.items)) {
      return { works: opts.works, novels, usedFallback: true };
    }
    const nextWorks: LivePtiloArtwork[] = [];
    const nextNovels: ArtistNovelItem[] = [];
    for (const entry of res.items) {
      const id = String(entry?.id ?? "");
      const work = workById.get(id);
      if (work) {
        nextWorks.push(work);
        continue;
      }
      const novel = novelById.get(id);
      if (novel) nextNovels.push(novel);
    }
    return { works: nextWorks, novels: nextNovels, usedFallback: false };
  } catch {
    return { works: opts.works, novels, usedFallback: true };
  }
}

export function loadScopedCollectionFilter(
  store: Pick<FreyaSharedStore, "stringValue"> | undefined,
  scopeKey: string,
  fallbackKeys: readonly string[] = [],
): PtiloUnifiedFilter {
  if (!store) return EMPTY_PTILO_UNIFIED_FILTER;
  const raw = store.stringValue(K_COLLECTION_FILTERS_STORAGE_KEY, "");
  const map = parsePersistedCollectionFiltersMap(raw);
  if (map[scopeKey]) return map[scopeKey];
  for (const key of fallbackKeys) {
    if (key && map[key]) return map[key];
  }
  return EMPTY_PTILO_UNIFIED_FILTER;
}

export async function saveScopedCollectionFilter(
  store: Pick<FreyaSharedStore, "stringValue" | "setSettingValue"> | undefined,
  scopeKey: string,
  filter: PtiloUnifiedFilter,
  clearFallbackKeys: readonly string[] = [],
): Promise<void> {
  if (!store) return;
  const raw = store.stringValue(K_COLLECTION_FILTERS_STORAGE_KEY, "");
  const map = parsePersistedCollectionFiltersMap(raw);
  if (isUnifiedFilterActive(filter)) {
    map[scopeKey] = filter;
  } else {
    delete map[scopeKey];
    for (const key of clearFallbackKeys) {
      if (key) delete map[key];
    }
  }
  const encoded = encodePersistedCollectionFiltersMap(map);
  await store.setSettingValue(K_COLLECTION_FILTERS_STORAGE_KEY, encoded);
}
