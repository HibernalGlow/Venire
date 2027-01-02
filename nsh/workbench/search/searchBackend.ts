import { mapBooruPost as mapLivePost } from "../src/ptiloBackendCodec";
/**
 * Real backend adapter for `PtiloSearchBoardView`.
 * Connects directly to Venire's Rust engine (`libptilo_uniffi.dylib`) via `dispatchRpc`.
 * Zero mock presets, zero mock history, zero silent fallback to unrelated recommend feeds.
 */

import type { PtiloOverlayArtworkData } from "../../packages/venire-ui/src/components/cards";
import {
  dispatchRpc,
  prefetchRemoteImages,
  resolveCachedImageUrl,
} from "../src/ptiloBackend";
import {
  advanceTimelineCursor,
  createInitialTimelineCursor,
  evaluateTimelineQuery,
  type TimelineQueryItem,
} from "../src/ptiloTimelineClient";
import {
  classifySearchError,
  formatSearchErrorMessage,
  resolveBackendUnavailableMessage,
  type SearchErrorKind,
  type SearchErrorPresentation,
} from "./searchErrorHelpers";
import type {
  AutocompleteTagItem,
  GroupMode,
  HistoryGroup,
  HistoryItem,
  HistoryLoadResult,
  HistoryMutationResult,
  LatestTaskOutcome,
  PresetGroup,
  PresetItem,
  PresetMutationResult,
  PresetsLoadResult,
  RawBooruPost,
  RawIllustSummary,
  SaveSearchPresetInput,
  SearchArtistResult,
  SearchArtistsResult,
  SearchCategoryTab,
  SearchFilterState,
  SearchHeaderMode,
  SearchInputMode,
  SearchMediaPill,
  SearchNovelResult,
  SearchNovelsResult,
  SearchRequestChannel,
  SearchRequestGuard,
  SearchSource,
  SearchWorksResult,
  TagListLoadResult,
} from "./searchBackendTypes";
import {
  applyUsersTier,
  createSearchRequestGuard,
  deleteSearchPreset,
  extractRawList,
  fetchSearchAutocomplete,
  filterWorksLocalV3,
  getSearchChannelGuard,
  isBackendAvailable,
  loadSearchPresets,
  loadTrendingTags,
  mapIllust,
  markSearchPresetRead,
  normalizeCursor,
  parseMinBookmarks,
  parseSmartSearchRoute,
  reorderSearchPresets,
  runLatestSearchTask,
  saveSearchPreset,
} from "./searchBackendHelpers";
import {
  buildBooruSearchRequestCore,
  canonicalBooruArtworkIdCore,
  groupHistoryCore,
  normalizeBooruSourceKeyCore,
} from "./searchWorkspaceCore";

export type {
  AutocompleteTagItem,
  GroupMode,
  HistoryGroup,
  HistoryItem,
  HistoryLoadResult,
  HistoryMutationResult,
  LatestTaskOutcome,
  PresetGroup,
  PresetItem,
  PresetMutationResult,
  PresetsLoadResult,
  SaveSearchPresetInput,
  SearchArtistResult,
  SearchArtistsResult,
  SearchCategoryTab,
  SearchErrorKind,
  SearchErrorPresentation,
  SearchFilterState,
  SearchHeaderMode,
  SearchInputMode,
  SearchMediaPill,
  SearchNovelResult,
  SearchNovelsResult,
  SearchRequestChannel,
  SearchRequestGuard,
  SearchSource,
  SearchWorksResult,
  TagListLoadResult,
};

export {
  classifySearchError,
  createSearchRequestGuard,
  deleteSearchPreset,
  fetchSearchAutocomplete,
  filterWorksLocalV3,
  formatSearchErrorMessage,
  getSearchChannelGuard,
  isBackendAvailable,
  loadSearchPresets,
  loadTrendingTags,
  markSearchPresetRead,
  reorderSearchPresets,
  resolveBackendUnavailableMessage,
  resolveCachedImageUrl,
  runLatestSearchTask,
  saveSearchPreset,
};

export const SOURCE_OPTIONS: readonly SearchSource[] = [
  "Pixiv",
  "Danbooru",
  "Gelbooru",
  "Yande.re",
  "Konachan",
];

/** Cross-source UI ids declared in `search_tokens.ts` awaiting unified backend routing. */
export const UNSUPPORTED_CROSS_SOURCE_IDS = ["all_prisma"] as const;

const SOURCE_CONFIG: Record<
  SearchSource,
  { providerId: string; engine: string }
> = {
  Pixiv: { providerId: "pixiv", engine: "pixiv" },
  Danbooru: { providerId: "danbooru", engine: "danbooru" },
  Gelbooru: { providerId: "gelbooru", engine: "gelbooru" },
  "Yande.re": { providerId: "yandere", engine: "moebooru" },
  Konachan: { providerId: "konachan", engine: "moebooru" },
};

export function normalizeBooruSourceKey(raw: string): string {
  return normalizeBooruSourceKeyCore(raw);
}

export function canonicalBooruArtworkId(sourceIdOrLabel: string, nativeId: string | number): string {
  return canonicalBooruArtworkIdCore(sourceIdOrLabel, nativeId);
}

export function isExternalRatingR18(raw: { rating?: string; isR18?: boolean }): boolean {
  if (typeof raw.isR18 === "boolean") return raw.isR18;
  const normalized = (raw.rating ?? "").trim().toLowerCase();
  return (
    normalized === "e" ||
    normalized === "explicit" ||
    normalized === "nsfw" ||
    normalized === "r18"
  );
}

export function sourceToProviderId(source: SearchSource): string {
  return SOURCE_CONFIG[source]?.providerId ?? "pixiv";
}

export function resolveBooruBookmarkCount(raw: Pick<RawBooruPost, "totalBookmarks" | "score">): number {
  return Number(raw.totalBookmarks ?? raw.score ?? 0);
}

export function filterBooruPostsByMinBookmarks(
  posts: readonly RawBooruPost[],
  minBookmarks: number,
): RawBooruPost[] {
  if (minBookmarks <= 0) return posts.slice();
  return posts.filter((p) => resolveBooruBookmarkCount(p) >= minBookmarks);
}

export function mapBooruPost(raw: RawBooruPost, source: SearchSource): PtiloOverlayArtworkData {
  const nativeId = String(raw.nativeId ?? raw.id ?? "").trim();
  const canonicalSource = normalizeBooruSourceKey(sourceToProviderId(source));
  const live = mapLivePost(raw,source,"");
  const previewUrl = live.previewUrl;
  const tags = (raw.tags ?? []).slice(0, 6).map((name) => ({ name }));
  const authorName = (raw.authorName || raw.artist || raw.author || source).trim();
  const bookmarkCount = resolveBooruBookmarkCount(raw);
  return {
    ...live,
    id: canonicalBooruArtworkId(canonicalSource, nativeId),
    title: (raw.title || tags[0]?.name || `${source} #${nativeId}`).trim(),
    artistName: authorName,
    artistRelation: "neutral",
    bookmarkCount,
    cover: previewUrl,
    pageCount: live.pageCount,
    isR18: isExternalRatingR18(raw),
    tags,
  };
}

export function buildBooruSearchParams(opts: {
  query: string;
  source: SearchSource;
  filters: SearchFilterState;
  page: number;
  limit: number;
}): { method: "booru.search" | "booru.popular"; params: Record<string, unknown> } {
  const coreReq = buildBooruSearchRequestCore({
    query: opts.query,
    source: opts.source,
    sortLabel: opts.filters.sortLabel,
    hideR18: opts.filters.r18Mode === "hide",
    page: opts.page,
    limit: opts.limit,
  });
  if (coreReq) return coreReq;
  const cfg = SOURCE_CONFIG[opts.source];
  const rawQuery = opts.query.trim();
  const tags = rawQuery.split(/\s+/).map((t) => t.trim()).filter(Boolean);
  const ratings = opts.filters.r18Mode === "hide" ? ["safe"] : [];
  const sortMap: Record<string, string> = {
    按热度: "popular_desc",
    最新: "date_desc",
    最早: "date_asc",
  };
  const sort = sortMap[opts.filters.sortLabel] ?? "date_desc";

  if (tags.length > 0) {
    const params: Record<string, unknown> = {
      sourceId: cfg.providerId,
      engine: cfg.engine,
      tags,
      query: rawQuery,
      sort,
      page: opts.page,
      limit: opts.limit,
    };
    if (ratings.length > 0) params.ratings = ratings;
    return { method: "booru.search", params };
  }

  const params: Record<string, unknown> = {
    sourceId: cfg.providerId,
    engine: cfg.engine,
    range: "day",
    page: opts.page,
    limit: opts.limit,
  };
  if (ratings.length > 0) params.ratings = ratings;
  return { method: "booru.popular", params };
}

export async function loadSearchHistory(source: SearchSource): Promise<HistoryLoadResult> {
  const avail = isBackendAvailable();
  if (!avail.ok) return { groups: [], error: avail.error };
  const providerId = sourceToProviderId(source);
  try {
    const data = await dispatchRpc<{
      history?: string[];
      pinned?: string[];
      historyEntries?: Array<{ term?: string; updatedAt?: number }>;
      pinnedEntries?: Array<{ term?: string; updatedAt?: number }>;
    }>("search.history.list", { providerId });
    const pinnedItems: HistoryItem[] = Array.isArray(data?.pinnedEntries)
      ? data.pinnedEntries
          .map((e) => ({
            label: (e.term ?? "").trim(),
            pinned: true,
            updatedAt: typeof e.updatedAt === "number" && e.updatedAt > 0 ? e.updatedAt : undefined,
          }))
          .filter((e) => e.label.length > 0)
      : Array.isArray(data?.pinned)
        ? data.pinned
            .map((t) => t.trim())
            .filter(Boolean)
            .map((label) => ({ label, pinned: true }))
        : [];
    const historyItems: HistoryItem[] = Array.isArray(data?.historyEntries)
      ? data.historyEntries
          .map((e) => ({
            label: (e.term ?? "").trim(),
            pinned: false,
            updatedAt: typeof e.updatedAt === "number" && e.updatedAt > 0 ? e.updatedAt : undefined,
          }))
          .filter((e) => e.label.length > 0)
      : Array.isArray(data?.history)
        ? data.history
            .map((t) => t.trim())
            .filter(Boolean)
            .map((label) => ({ label, pinned: false }))
        : [];
    const coreGroups = groupHistoryCore([...pinnedItems, ...historyItems]);
    if (coreGroups) return { groups: coreGroups };
    const groups: HistoryGroup[] = [];
    if (pinnedItems.length > 0) {
      groups.push({
        category: "置顶",
        icon: "role",
        items: pinnedItems,
      });
    }
    if (historyItems.length > 0) {
      groups.push({
        category: "最近搜索",
        icon: "tag",
        items: historyItems,
      });
    }
    return { groups };
  } catch (err) {
    return {
      groups: [],
      error: formatSearchErrorMessage(err),
    };
  }
}

export async function recordHistoryTerm(
  source: SearchSource,
  term: string,
): Promise<HistoryMutationResult> {
  const clean = term.trim();
  if (!clean) return { ok: true };
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  const providerId = sourceToProviderId(source);
  try {
    await dispatchRpc("search.history.record", {
      providerId,
      term: clean,
      maxPerProvider: 20,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function removeHistoryTerm(source: SearchSource, term: string): Promise<void> {
  const providerId = sourceToProviderId(source);
  await dispatchRpc("search.history.remove", { providerId, term });
}

export async function togglePinHistoryTerm(source: SearchSource, term: string): Promise<void> {
  const providerId = sourceToProviderId(source);
  await dispatchRpc("search.history.pin_toggle", {
    providerId,
    term,
    maxPerProvider: 20,
  });
}

export async function clearHistoryTerms(source: SearchSource): Promise<void> {
  const providerId = sourceToProviderId(source);
  await dispatchRpc("search.history.clear", { providerId });
}

export async function executeWorksSearch(opts: {
  query: string;
  source: SearchSource;
  mediaPill: SearchMediaPill;
  inputMode: SearchInputMode;
  filters: SearchFilterState;
  offset?: number;
  page?: number;
  cursor?: string | null;
  limit?: number;
  recordHistory?: boolean;
  onHistoryError?: (error: string) => void;
}): Promise<SearchWorksResult> {
  const limit = opts.limit ?? 24;
  const rawQuery = opts.query.trim();
  const offset = opts.offset ?? 0;
  const page = opts.page ?? 1;
  const cursor = normalizeCursor(opts.cursor);
  const isFirstPage = offset === 0 && page === 1 && !cursor;
  let smartRoute: { kind: string; id: string } | null = null;

  if (rawQuery.length > 0 && isFirstPage && (opts.inputMode === "智能" || opts.inputMode === "ID")) {
    smartRoute = await parseSmartSearchRoute(rawQuery).catch(() => null);
  }

  const shouldRecordHistory = opts.recordHistory ?? isFirstPage;
  if (rawQuery.length > 0 && shouldRecordHistory) {
    void recordHistoryTerm(opts.source, rawQuery).then((res) => {
      if (!res.ok && res.error) opts.onHistoryError?.(res.error);
    });
  }

  if (opts.source === "Pixiv") {
    const effectiveQuery = applyUsersTier(rawQuery, opts.filters.usersTier, "Pixiv");
    if (!effectiveQuery) {
      return {
        items: [],
        nextOffset: null,
        nextPage: null,
        nextCursor: null,
        hasMore: false,
        sourceMethod: "search.illustrations",
        smartRoute,
        note: "请输入关键词或标签后再发起 Pixiv 搜索。",
      };
    }
    const sortMap: Record<string, string> = {
      按热度: "popular_desc",
      最新: "date_desc",
      最早: "date_asc",
    };
    const sort = sortMap[opts.filters.sortLabel] ?? "date_desc";
    const searchTarget =
      opts.inputMode === "精确" ? "exact_match_for_tags" : "partial_match_for_tags";
    const contentType =
      opts.mediaPill === "manga"
        ? "manga"
        : opts.mediaPill === "illust"
          ? "illust"
          : undefined;

    const params: Record<string, unknown> = {
      query: effectiveQuery,
      sort,
      searchTarget,
      aiMode: opts.filters.aiMode === "hide" ? "hide" : "all",
      r18Mode: opts.filters.r18Mode === "hide" ? "safe" : "all",
      limit,
      offset,
    };
    if (contentType) params.contentType = contentType;
    if (cursor) params.cursor = cursor;

    const data = await dispatchRpc<{ items?: RawIllustSummary[]; nextCursor?: string | null }>(
      "search.illustrations",
      params,
    );
    const rawItems = extractRawList<RawIllustSummary>(data);
    const minBm = parseMinBookmarks(opts.filters.minBookmarks);
    const allMapped = rawItems.map(mapIllust);
    const byId = new Map(allMapped.map((item) => [item.id, item]));
    const queryItems: TimelineQueryItem[] = allMapped.map((item) => ({
      id: item.id,
      artistKey: item.artistName,
      artistLabel: item.artistName,
      sourceKey: "pixiv",
      sourceLabel: "Pixiv",
      popularity: item.bookmarkCount,
      title: item.title,
      tags: (item.tags ?? []).map((t) => t.name),
      isAi: Boolean(item.isAi),
      isNovel: false,
    }));
    const evalRes = evaluateTimelineQuery({
      items: queryItems,
      filter: minBm > 0 ? { minPopularity: minBm } : {},
      sort: "preserveOrder",
    });
    const mapped = evalRes.matchedIds
      .map((id) => byId.get(id))
      .filter((item): item is PtiloOverlayArtworkData => Boolean(item));
    prefetchRemoteImages(
      mapped.map((m) => (typeof m.cover === "string" ? m.cover : "")),
      12,
    );
    const nextCursorRaw = normalizeCursor(data?.nextCursor);
    const advanced = advanceTimelineCursor(
      { ...createInitialTimelineCursor("pixiv"), offset, opaqueCursor: cursor },
      {
        incomingCount: mapped.length,
        rawCount: rawItems.length,
        nextCursor: nextCursorRaw,
        pageSize: limit,
      },
    );
    return {
      items: mapped,
      nextOffset: advanced.hasMore ? (advanced.offset ?? offset + rawItems.length) : null,
      nextPage: null,
      nextCursor: advanced.opaqueCursor ?? null,
      hasMore: advanced.hasMore,
      sourceMethod: "search.illustrations",
      smartRoute,
      note:
        opts.mediaPill === "ugoira"
          ? "Pixiv 搜索接口暂不支持仅筛动图，已返回全部匹配作品"
          : undefined,
    };
  }

  // Booru sources (aligned with Rust `media_and_tools.rs` `booru.search` / `booru.popular`)
  const { method, params } = buildBooruSearchParams({
    query: rawQuery,
    source: opts.source,
    filters: opts.filters,
    page,
    limit,
  });
  const data = await dispatchRpc<unknown>(method, params);
  const rawPosts = extractRawList<RawBooruPost>(data);
  const minBm = parseMinBookmarks(opts.filters.minBookmarks);
  const allMapped = rawPosts.map((p) => mapBooruPost(p, opts.source));
  const byId = new Map(allMapped.map((item) => [item.id, item]));
  const queryItems: TimelineQueryItem[] = allMapped.map((item) => ({
    id: item.id,
    artistKey: item.artistName,
    artistLabel: item.artistName,
    sourceKey: sourceToProviderId(opts.source),
    sourceLabel: opts.source,
    popularity: item.bookmarkCount,
    title: item.title,
    tags: (item.tags ?? []).map((t) => t.name),
    isAi: Boolean(item.isAi),
    isNovel: false,
  }));
  const evalRes = evaluateTimelineQuery({
    items: queryItems,
    filter: minBm > 0 ? { minPopularity: minBm } : {},
    sort: "preserveOrder",
  });
  const mapped = evalRes.matchedIds
    .map((id) => byId.get(id))
    .filter((item): item is PtiloOverlayArtworkData => Boolean(item));
  const advanced = advanceTimelineCursor(
    { ...createInitialTimelineCursor("booru"), page },
    {
      incomingCount: mapped.length,
      rawCount: rawPosts.length,
      pageSize: limit,
    },
  );
  return {
    items: mapped,
    nextOffset: null,
    nextPage: advanced.hasMore ? (advanced.page ?? page + 1) : null,
    hasMore: advanced.hasMore,
    sourceMethod: method,
    smartRoute,
  };
}

export async function executeArtistsSearch(opts: {
  query: string;
  source: SearchSource;
  offset?: number;
  cursor?: string | null;
  limit?: number;
  recordHistory?: boolean;
  onHistoryError?: (error: string) => void;
}): Promise<SearchArtistsResult> {
  if (opts.source !== "Pixiv") {
    return {
      items: [],
      nextOffset: null,
      nextCursor: null,
      hasMore: false,
      unsupported: true,
      reason: `${opts.source} 后端暂不支持画师检索，请切换至 Pixiv 或「作品」标签。`,
    };
  }
  const clean = opts.query.trim();
  if (!clean) {
    return { items: [], nextOffset: null, hasMore: false };
  }
  const offset = opts.offset ?? 0;
  const cursor = normalizeCursor(opts.cursor);
  const limit = opts.limit ?? 24;
  if (opts.recordHistory ?? (offset === 0 && !cursor)) {
    void recordHistoryTerm(opts.source, clean).then((res) => {
      if (!res.ok && res.error) opts.onHistoryError?.(res.error);
    });
  }
  const params: Record<string, unknown> = { query: clean, offset, limit };
  if (cursor) params.cursor = cursor;
  const data = await dispatchRpc<{
    items?: SearchArtistResult[];
    users?: SearchArtistResult[];
    nextCursor?: string | null;
  }>("search.users", params);
  const raw = Array.isArray(data?.items)
    ? data.items
    : Array.isArray(data?.users)
      ? data.users
      : [];
  const nextCursor = normalizeCursor(data?.nextCursor);
  const hasMore = Boolean(nextCursor) || raw.length >= limit;
  return {
    items: raw,
    nextOffset: hasMore ? offset + raw.length : null,
    nextCursor,
    hasMore,
  };
}

export async function executeNovelsSearch(opts: {
  query: string;
  source: SearchSource;
  filters: SearchFilterState;
  offset?: number;
  cursor?: string | null;
  limit?: number;
  recordHistory?: boolean;
  onHistoryError?: (error: string) => void;
}): Promise<SearchNovelsResult> {
  if (opts.source !== "Pixiv") {
    return {
      items: [],
      nextOffset: null,
      nextCursor: null,
      hasMore: false,
      unsupported: true,
      reason: `${opts.source} 后端暂不支持小说检索，请切换至 Pixiv 或「作品」标签。`,
    };
  }
  const clean = opts.query.trim();
  if (!clean) {
    return { items: [], nextOffset: null, hasMore: false };
  }
  const offset = opts.offset ?? 0;
  const cursor = normalizeCursor(opts.cursor);
  const limit = opts.limit ?? 24;
  if (opts.recordHistory ?? (offset === 0 && !cursor)) {
    void recordHistoryTerm(opts.source, clean).then((res) => {
      if (!res.ok && res.error) opts.onHistoryError?.(res.error);
    });
  }
  const sortMap: Record<string, string> = {
    按热度: "popular_desc",
    最新: "date_desc",
    最早: "date_asc",
  };
  const params: Record<string, unknown> = {
    query: clean,
    sort: sortMap[opts.filters.sortLabel] ?? "date_desc",
    searchTarget: "partial_match_for_tags",
    offset,
    limit,
  };
  if (cursor) params.cursor = cursor;
  const data = await dispatchRpc<{
    items?: Array<Record<string, unknown>>;
    nextCursor?: string | null;
  }>("search.novels", params);
  const raw = Array.isArray(data?.items) ? data.items : [];
  const items: SearchNovelResult[] = raw.map((n) => ({
    id: Number(n.id ?? 0),
    title: String(n.title ?? `小说 #${String(n.id ?? "")}`),
    authorName: String(n.authorName ?? "未知作者"),
    caption: String(n.caption ?? ""),
    totalBookmarks: Number(n.totalBookmarks ?? 0),
    totalViews: Number(n.totalViews ?? 0),
    textLength: Number(n.textLength ?? 0),
    tags: Array.isArray(n.tags) ? n.tags.map(String) : [],
  }));
  const nextCursor = normalizeCursor(data?.nextCursor);
  const hasMore = Boolean(nextCursor) || raw.length >= limit;
  return {
    items,
    nextOffset: hasMore ? offset + raw.length : null,
    nextCursor,
    hasMore,
  };
}

export type {
  LocalRankingRevisionItem,
  LocalRankingRunStatusSnapshot,
  LocalRankingSortKey,
  LocalRankingTimeRangeKey,
} from "./searchBackendTypes";

export async function executeLocalRankingSearch(opts: {
  presetId: string;
  keyword: string;
  filters: SearchFilterState;
  mediaPill: SearchMediaPill;
  sortKey?: import("./searchBackendTypes").LocalRankingSortKey;
  timeRange?: import("./searchBackendTypes").LocalRankingTimeRangeKey;
  offset?: number;
  limit?: number;
}): Promise<SearchWorksResult> {
  const offset = opts.offset ?? 0;
  const limit = opts.limit ?? 24;
  const sortMap: Record<string, string> = {
    按热度: "bookmarks",
    最新: "date",
    最早: "date_asc",
  };
  const sort = opts.sortKey ?? sortMap[opts.filters.sortLabel] ?? "bookmarks";
  const mediaType =
    opts.mediaPill === "illust" || opts.mediaPill === "manga"
      ? opts.mediaPill
      : "";
  const params: Record<string, unknown> = {
    presetId: opts.presetId,
    sort,
    hideAi: opts.filters.aiMode === "hide",
    hideR18: opts.filters.r18Mode === "hide",
    mediaType,
    keyword: opts.keyword.trim(),
    limit,
    offset,
  };
  if (opts.timeRange && opts.timeRange !== "all") {
    params.timeRange = opts.timeRange;
  }
  const data = await dispatchRpc<{
    items?: RawIllustSummary[];
    totalCount?: number;
  }>("local_ranking.list", params);
  const rawItems = extractRawList<RawIllustSummary>(data);
  const totalCount = Number(data?.totalCount ?? rawItems.length);
  const mapped = rawItems.map((raw, idx) => ({
    ...mapIllust(raw),
    rankBadge: offset + idx + 1,
  }));
  prefetchRemoteImages(
    mapped.map((m) => (typeof m.cover === "string" ? m.cover : "")),
    16,
  );
  const hasMore = offset + rawItems.length < totalCount;
  return {
    items: mapped,
    totalCount,
    nextOffset: hasMore ? offset + rawItems.length : null,
    nextPage: null,
    hasMore,
    sourceMethod: "local_ranking.list",
  };
}

export async function collectLocalRanking(opts: {
  presetId: string;
  mode?: "incremental" | "full" | "backfill";
  unrestricted?: boolean;
  resume?: boolean;
}): Promise<Record<string, unknown>> {
  return dispatchRpc<Record<string, unknown>>("local_ranking.collect", {
    presetId: opts.presetId,
    mode: opts.mode ?? "incremental",
    unrestricted: Boolean(opts.unrestricted),
    resume: Boolean(opts.resume),
  });
}

export async function controlLocalRankingRun(
  presetId: string,
  action: "pause" | "resume" | "cancel",
): Promise<Record<string, unknown>> {
  return dispatchRpc<Record<string, unknown>>("local_ranking.run.control", {
    presetId,
    action,
  });
}

export async function getLocalRankingRunStatus(
  presetId: string,
): Promise<import("./searchBackendTypes").LocalRankingRunStatusSnapshot | null> {
  try {
    const raw = await dispatchRpc<Record<string, unknown> | null>(
      "local_ranking.run.status",
      { presetId },
    );
    if (!raw || typeof raw !== "object") return null;
    const run = (
      raw.run && typeof raw.run === "object"
        ? (raw.run as Record<string, unknown>)
        : raw
    ) as Record<string, unknown>;
    return {
      presetId,
      status: String(run.status ?? ""),
      pages: Number(run.pages ?? 0),
      newWorks: Number(run.newWorks ?? 0),
      updatedWorks: Number(run.updatedWorks ?? 0),
      retryAt: typeof run.retryAt === "number" ? run.retryAt : null,
      updatedAt: typeof run.updatedAt === "number" ? run.updatedAt : null,
      reason: typeof run.reason === "string" ? run.reason : null,
      error: typeof run.error === "string" ? run.error : null,
    };
  } catch {
    return null;
  }
}

export async function clearLocalRanking(presetId: string): Promise<void> {
  await dispatchRpc("local_ranking.clear", { presetId });
}

export async function listLocalRankingRevisions(
  presetId: string,
): Promise<import("./searchBackendTypes").LocalRankingRevisionItem[]> {
  try {
    const data = await dispatchRpc<
      | { items?: import("./searchBackendTypes").LocalRankingRevisionItem[] }
      | import("./searchBackendTypes").LocalRankingRevisionItem[]
    >("local_ranking.revisions.list", { presetId });
    if (Array.isArray(data)) return data;
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return [];
  }
}

const LOCAL_RANKING_CANONICAL_CONFIG_KEYS: ReadonlySet<string> = new Set([
  "automatic",
  "onOpen",
  "onStartup",
  "onNetworkRestored",
  "incrementalMinutes",
  "refreshMinutes",
  "maxPages",
  "captureSnapshots",
  "newestMinutes",
  "recentMinutes",
  "olderMinutes",
  "maxDetailsPerRun",
  "unrestrictedTimeRange",
]);

/**
 * Loads `rawJson.collectionConfig` from `~/.freya/` via `local_ranking.config.get`
 * while preserving unknown legacy Flutter fields in `rawJsonExtra`.
 */
export async function getLocalRankingConfig(
  presetId: string,
): Promise<import("./searchBackendTypes").LocalRankingConfigEnvelope> {
  const { normalizeLocalRankingConfig } = await import(
    "../../packages/venire-ui/src/components/local_ranking"
  );
  const raw = await dispatchRpc<Record<string, unknown> | null>(
    "local_ranking.config.get",
    { presetId },
  );
  const source =
    raw && typeof raw === "object" && raw.config && typeof raw.config === "object"
      ? (raw.config as Record<string, unknown>)
      : raw && typeof raw === "object"
        ? raw
        : {};
  const rawJsonExtra: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (!LOCAL_RANKING_CANONICAL_CONFIG_KEYS.has(key)) {
      rawJsonExtra[key] = value;
    }
  }
  return {
    config: normalizeLocalRankingConfig(source),
    rawJsonExtra,
  };
}

/**
 * Persists the 13 canonical `collectionConfig` keys to `~/.freya/` via
 * `local_ranking.config.set`, merging on top of preserved `rawJsonExtra`.
 */
export async function saveLocalRankingConfig(
  presetId: string,
  config: Partial<import("../../packages/venire-ui/src/components/local_ranking").PtiloLocalRankingConfig>,
  rawJsonExtra: Readonly<Record<string, unknown>> = {},
): Promise<import("./searchBackendTypes").LocalRankingConfigEnvelope> {
  const { normalizeLocalRankingConfig } = await import(
    "../../packages/venire-ui/src/components/local_ranking"
  );
  const normalized = normalizeLocalRankingConfig(config as Record<string, unknown>);
  const payload: Record<string, unknown> = {
    ...rawJsonExtra,
    ...normalized,
  };
  const saved = await dispatchRpc<Record<string, unknown> | null>(
    "local_ranking.config.set",
    { presetId, config: payload },
  );
  const source =
    saved && typeof saved === "object" && saved.config && typeof saved.config === "object"
      ? (saved.config as Record<string, unknown>)
      : payload;
  const nextExtra: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (!LOCAL_RANKING_CANONICAL_CONFIG_KEYS.has(key)) {
      nextExtra[key] = value;
    }
  }
  return {
    config: normalizeLocalRankingConfig(source),
    rawJsonExtra: nextExtra,
  };
}

