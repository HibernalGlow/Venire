/**
 * Real backend adapter for `PtiloSearchBoardView`.
 * Connects directly to Venire's Rust engine (`libptilo_uniffi.dylib`) via `dispatchRpc`.
 * Zero mock presets, zero mock history, zero silent fallback to unrelated recommend feeds.
 */

import type { PtiloOverlayArtworkData } from "../../packages/venire-ui/src/components/cards";
import {
  dispatchRpc,
  getBackendStatus,
  prefetchRemoteImages,
  resolveCachedImageUrl,
} from "../src/ptiloBackend";
import { parseSmartSearchRoute } from "../src/ptilo/search.gen";

export type SearchHeaderMode = "search" | "local";
export type SearchMediaPill = "all" | "illust" | "manga" | "ugoira" | "novel";
export type SearchCategoryTab = "works" | "artist" | "novel";
export type SearchInputMode = "智能" | "精确" | "画师" | "ID";
export type GroupMode = "grouped" | "timeline";
export type SearchSource = "Pixiv" | "Danbooru" | "Gelbooru" | "Yande.re" | "Konachan";

export const SOURCE_OPTIONS: readonly SearchSource[] = [
  "Pixiv",
  "Danbooru",
  "Gelbooru",
  "Yande.re",
  "Konachan",
];

export interface PresetItem {
  readonly id: string;
  readonly label: string;
  readonly query: string;
  readonly count: string;
  readonly providerId?: string;
}

export interface PresetGroup {
  readonly category: string;
  readonly icon: "role" | "design" | "hash";
  readonly items: readonly PresetItem[];
}

export interface HistoryItem {
  readonly label: string;
  readonly pinned?: boolean;
}

export interface HistoryGroup {
  readonly category: string;
  readonly icon: "role" | "tag";
  readonly items: readonly HistoryItem[];
}

export interface SearchArtistResult {
  readonly id: number;
  readonly name: string;
  readonly account: string;
  readonly avatarUrl: string;
  readonly isFollowed: boolean;
}

export interface SearchNovelResult {
  readonly id: number;
  readonly title: string;
  readonly authorName: string;
  readonly caption: string;
  readonly totalBookmarks: number;
  readonly totalViews: number;
  readonly textLength: number;
  readonly tags: readonly string[];
}

export interface SearchFilterState {
  readonly sortLabel: string;
  readonly usersTier: string;
  readonly minBookmarks: string;
  readonly aiMode: "all" | "hide";
  readonly r18Mode: "all" | "hide";
}

export interface SearchWorksResult {
  readonly items: PtiloOverlayArtworkData[];
  readonly nextOffset: number | null;
  readonly nextPage: number | null;
  readonly nextCursor?: string | null;
  readonly hasMore: boolean;
  readonly sourceMethod: string;
  readonly smartRoute?: { kind: string; id: string } | null;
  readonly note?: string;
}

export interface SearchArtistsResult {
  readonly items: SearchArtistResult[];
  readonly nextOffset: number | null;
  readonly nextCursor?: string | null;
  readonly hasMore: boolean;
  readonly unsupported?: boolean;
  readonly reason?: string;
}

export interface SearchNovelsResult {
  readonly items: SearchNovelResult[];
  readonly nextOffset: number | null;
  readonly nextCursor?: string | null;
  readonly hasMore: boolean;
  readonly unsupported?: boolean;
  readonly reason?: string;
}

export interface HistoryMutationResult {
  readonly ok: boolean;
  readonly error?: string;
}

export interface PresetsLoadResult {
  readonly groups: PresetGroup[];
  readonly lastLocalRankingPresetId: string | null;
  readonly error?: string;
}

export interface HistoryLoadResult {
  readonly groups: HistoryGroup[];
  readonly error?: string;
}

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

export function sourceToProviderId(source: SearchSource): string {
  return SOURCE_CONFIG[source]?.providerId ?? "pixiv";
}

export type SearchRequestChannel =
  | "works"
  | "artists"
  | "novels"
  | "local_ranking"
  | "history"
  | "presets";

export interface SearchRequestGuard {
  /** Issues a new monotonically increasing sequence token for the latest request. */
  readonly next: () => number;
  /** Returns true only when `seq` is still the most recently issued token. */
  readonly isLatest: (seq: number) => boolean;
  /** Invalidates all currently in-flight tokens without issuing a usable request. */
  readonly invalidate: () => number;
  /** Returns the current sequence counter. */
  readonly current: () => number;
}

/**
 * Pure monotonic sequence guard preventing slow/out-of-order async responses
 * or stale rejections from overwriting newer search results.
 */
export function createSearchRequestGuard(): SearchRequestGuard {
  let latest = 0;
  return {
    next: () => {
      latest += 1;
      return latest;
    },
    isLatest: (seq: number) => seq === latest,
    invalidate: () => {
      latest += 1;
      return latest;
    },
    current: () => latest,
  };
}

export interface LatestTaskOutcome<T> {
  readonly stale: boolean;
  readonly seq: number;
  readonly value?: T;
}

/**
 * Runs an async task under the supplied `SearchRequestGuard` and marks the
 * outcome as `{ stale: true, seq }` if a newer request started before completion.
 * Stale rejections are swallowed so they never clobber newer UI state.
 */
export async function runLatestSearchTask<T>(
  guard: SearchRequestGuard,
  task: (seq: number) => Promise<T>,
): Promise<LatestTaskOutcome<T>> {
  const seq = guard.next();
  try {
    const value = await task(seq);
    if (!guard.isLatest(seq)) {
      return { stale: true, seq };
    }
    return { stale: false, seq, value };
  } catch (err) {
    if (!guard.isLatest(seq)) {
      return { stale: true, seq };
    }
    throw err;
  }
}

const CHANNEL_GUARDS: Record<SearchRequestChannel, SearchRequestGuard> = {
  works: createSearchRequestGuard(),
  artists: createSearchRequestGuard(),
  novels: createSearchRequestGuard(),
  local_ranking: createSearchRequestGuard(),
  history: createSearchRequestGuard(),
  presets: createSearchRequestGuard(),
};

export function getSearchChannelGuard(channel: SearchRequestChannel): SearchRequestGuard {
  return CHANNEL_GUARDS[channel];
}

export function formatSearchErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const clean = raw.trim();
  if (!clean) return "检索失败，请稍后重试。";
  const lower = clean.toLowerCase();
  if (lower.includes("timeout") || lower.includes("timed out") || lower.includes("etimedout")) {
    return "请求超时，请检查网络或代理后重试。";
  }
  if (
    lower.includes("network") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound") ||
    lower.includes("fetch failed")
  ) {
    return "网络连接失败，请确认网络可用后重试。";
  }
  if (lower.includes("429") || lower.includes("rate limit") || lower.includes("too many requests")) {
    return "请求过于频繁（429），请稍后再试。";
  }
  if (lower.includes("401") || lower.includes("403") || lower.includes("unauthorized")) {
    return "访问受限或登录已过期，请检查站点凭据。";
  }
  return clean;
}

export function isBackendAvailable(): { ok: boolean; error?: string } {
  const status = getBackendStatus();
  if (status.available) return { ok: true };
  return {
    ok: false,
    error: status.error || "Rust 后端 (libptilo_uniffi) 当前不可用",
  };
}

interface RawIllustSummary {
  id?: number | string;
  title?: string;
  authorId?: number | string;
  authorFollowed?: boolean | null;
  authorName?: string;
  width?: number;
  height?: number;
  pageCount?: number;
  totalBookmarks?: number;
  totalViews?: number;
  isAi?: boolean;
  isR18?: boolean;
  tags?: string[];
  tagDetails?: { name?: string; translatedName?: string | null }[];
  previewUrl?: string;
  pageUrls?: string[];
  pagePreviewUrls?: string[];
  seriesId?: number | null;
  seriesTitle?: string | null;
  type?: string;
}

interface RawBooruPost {
  id?: string | number;
  title?: string;
  author?: string;
  artist?: string;
  previewUrl?: string;
  sampleUrl?: string;
  fileUrl?: string;
  width?: number;
  height?: number;
  score?: number;
  tags?: string[];
  rating?: string;
}

function mapIllust(raw: RawIllustSummary): PtiloOverlayArtworkData {
  const numId = Number(raw.id ?? 0);
  const previewUrl = (
    raw.previewUrl ??
    raw.pagePreviewUrls?.[0] ??
    raw.pageUrls?.[0] ??
    ""
  ).trim();
  const tags =
    Array.isArray(raw.tagDetails) && raw.tagDetails.length > 0
      ? raw.tagDetails
          .map((t) => (t.translatedName || t.name || "").trim())
          .filter(Boolean)
          .slice(0, 6)
          .map((name) => ({ name }))
      : (raw.tags ?? [])
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 6)
          .map((name) => ({ name }));

  return {
    id: `illust:${numId}`,
    title: (raw.title || `作品 #${numId}`).trim(),
    artistName: (raw.authorName || "未知画师").trim(),
    artistRelation: raw.authorFollowed ? "followed" : "neutral",
    bookmarkCount: Number(raw.totalBookmarks ?? 0),
    cover: previewUrl,
    pageCount: Math.max(1, Number(raw.pageCount ?? raw.pageUrls?.length ?? 1)),
    isAnimatedGif: raw.type === "ugoira",
    isR18: Boolean(raw.isR18),
    isAi: Boolean(raw.isAi),
    hasSeries: Boolean(raw.seriesId || raw.seriesTitle),
    tags,
  };
}

function mapBooruPost(raw: RawBooruPost, source: SearchSource): PtiloOverlayArtworkData {
  const rawId = String(raw.id ?? "");
  const previewUrl = (raw.previewUrl ?? raw.sampleUrl ?? raw.fileUrl ?? "").trim();
  const tags = (raw.tags ?? []).slice(0, 6).map((name) => ({ name }));
  return {
    id: `booru:${source.toLowerCase()}:${rawId}`,
    title: (raw.title || tags[0]?.name || `${source} #${rawId}`).trim(),
    artistName: (raw.artist || raw.author || source).trim(),
    artistRelation: "neutral",
    bookmarkCount: Number(raw.score ?? 0),
    cover: previewUrl,
    pageCount: 1,
    isR18: raw.rating === "e" || raw.rating === "explicit",
    tags,
  };
}

function extractRawList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    if (Array.isArray(rec.items)) return rec.items as T[];
    if (Array.isArray(rec.posts)) return rec.posts as T[];
  }
  return [];
}

function applyUsersTier(query: string, usersTier: string, source: SearchSource): string {
  const trimmed = query.trim();
  if (source !== "Pixiv" || !usersTier || usersTier === "不限") return trimmed;
  if (/\d+users入り/.test(trimmed)) return trimmed;
  const tag = `${usersTier.replace("+", "")}users入り`;
  return trimmed ? `${trimmed} ${tag}` : tag;
}

function parseMinBookmarks(raw: string): number {
  const num = Number.parseInt(raw.replace(/[^\d]/g, ""), 10);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export async function loadSearchPresets(): Promise<PresetsLoadResult> {
  const avail = isBackendAvailable();
  if (!avail.ok) {
    return { groups: [], lastLocalRankingPresetId: null, error: avail.error };
  }
  try {
    const data = await dispatchRpc<{
      items?: Array<{
        id?: string;
        name?: string;
        query?: string;
        collectedCount?: number;
        providerId?: string;
      }>;
      lastLocalRankingPresetId?: string | null;
    }>("search.presets.list", {});
    const rows = Array.isArray(data?.items) ? data.items : [];
    const items: PresetItem[] = rows
      .filter((r) => (r.name || r.query || "").trim().length > 0)
      .map((r, idx) => ({
        id: String(r.id ?? `preset-${idx}`),
        label: (r.name || r.query || "").trim(),
        query: (r.query || r.name || "").trim(),
        count: `${r.collectedCount ?? 0}篇`,
        providerId: r.providerId,
      }));
    return {
      groups:
        items.length > 0
          ? [{ category: "已保存预设", icon: "hash", items }]
          : [],
      lastLocalRankingPresetId:
        typeof data?.lastLocalRankingPresetId === "string"
          ? data.lastLocalRankingPresetId
          : null,
    };
  } catch (err) {
    return {
      groups: [],
      lastLocalRankingPresetId: null,
      error: formatSearchErrorMessage(err),
    };
  }
}

export async function loadSearchHistory(source: SearchSource): Promise<HistoryLoadResult> {
  const avail = isBackendAvailable();
  if (!avail.ok) return { groups: [], error: avail.error };
  const providerId = sourceToProviderId(source);
  try {
    const data = await dispatchRpc<{
      history?: string[];
      pinned?: string[];
    }>("search.history.list", { providerId });
    const pinnedList = Array.isArray(data?.pinned)
      ? data.pinned.map((t) => t.trim()).filter(Boolean)
      : [];
    const historyList = Array.isArray(data?.history)
      ? data.history.map((t) => t.trim()).filter(Boolean)
      : [];
    const groups: HistoryGroup[] = [];
    if (pinnedList.length > 0) {
      groups.push({
        category: "置顶",
        icon: "role",
        items: pinnedList.map((label) => ({ label, pinned: true })),
      });
    }
    if (historyList.length > 0) {
      groups.push({
        category: "最近搜索",
        icon: "tag",
        items: historyList.map((label) => ({ label, pinned: false })),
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

function normalizeCursor(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const clean = raw.trim();
  return clean.length > 0 ? clean : null;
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
    void recordHistoryTerm(opts.source, rawQuery);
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
    const filtered = minBm > 0
      ? rawItems.filter((item) => Number(item.totalBookmarks ?? 0) >= minBm)
      : rawItems;
    const mapped = filtered.map(mapIllust);
    prefetchRemoteImages(
      mapped.map((m) => (typeof m.cover === "string" ? m.cover : "")),
      12,
    );
    const nextCursor = normalizeCursor(data?.nextCursor);
    const hasMore = Boolean(nextCursor) || rawItems.length >= limit;
    return {
      items: mapped,
      nextOffset: hasMore ? offset + rawItems.length : null,
      nextPage: null,
      nextCursor,
      hasMore,
      sourceMethod: "search.illustrations",
      smartRoute,
      note:
        opts.mediaPill === "ugoira"
          ? "Pixiv 搜索接口暂不支持仅筛动图，已返回全部匹配作品"
          : undefined,
    };
  }

  // Booru sources
  const cfg = SOURCE_CONFIG[opts.source];
  const page = opts.page ?? 1;
  const method = rawQuery.length > 0 ? "booru.search" : "booru.popular";
  const params: Record<string, unknown> =
    method === "booru.search"
      ? {
          sourceId: cfg.providerId,
          engine: cfg.engine,
          tags: rawQuery,
          page,
          limit,
        }
      : {
          sourceId: cfg.providerId,
          engine: cfg.engine,
          range: "day",
          page,
          limit,
        };
  const data = await dispatchRpc<unknown>(method, params);
  const rawPosts = extractRawList<RawBooruPost>(data);
  const minBm = parseMinBookmarks(opts.filters.minBookmarks);
  const filtered = minBm > 0
    ? rawPosts.filter((p) => Number(p.score ?? 0) >= minBm)
    : rawPosts;
  const mapped = filtered.map((p) => mapBooruPost(p, opts.source));
  const hasMore = rawPosts.length >= limit;
  return {
    items: mapped,
    nextOffset: null,
    nextPage: hasMore ? page + 1 : null,
    hasMore,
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
    void recordHistoryTerm(opts.source, clean);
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
    void recordHistoryTerm(opts.source, clean);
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

export async function executeLocalRankingSearch(opts: {
  presetId: string;
  keyword: string;
  filters: SearchFilterState;
  mediaPill: SearchMediaPill;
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
  const mediaType =
    opts.mediaPill === "illust" || opts.mediaPill === "manga"
      ? opts.mediaPill
      : "";
  const data = await dispatchRpc<{
    items?: RawIllustSummary[];
    totalCount?: number;
  }>("local_ranking.list", {
    presetId: opts.presetId,
    sort: sortMap[opts.filters.sortLabel] ?? "bookmarks",
    hideAi: opts.filters.aiMode === "hide",
    hideR18: opts.filters.r18Mode === "hide",
    mediaType,
    keyword: opts.keyword.trim(),
    limit,
    offset,
  });
  const rawItems = extractRawList<RawIllustSummary>(data);
  const totalCount = Number(data?.totalCount ?? rawItems.length);
  const mapped = rawItems.map(mapIllust);
  const hasMore = offset + rawItems.length < totalCount;
  return {
    items: mapped,
    nextOffset: hasMore ? offset + rawItems.length : null,
    nextPage: null,
    hasMore,
    sourceMethod: "local_ranking.list",
  };
}

export interface AutocompleteTagItem {
  readonly name: string;
  readonly translatedName?: string | null;
}

export interface TagListLoadResult {
  readonly items: AutocompleteTagItem[];
  readonly error?: string;
}

export interface PresetMutationResult {
  readonly ok: boolean;
  readonly error?: string;
}

export interface SaveSearchPresetInput {
  readonly id?: string;
  readonly name: string;
  readonly query: string;
  readonly providerId?: string;
  readonly [key: string]: unknown;
}

function normalizeTagList(data: unknown): AutocompleteTagItem[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === "object"
      ? Array.isArray((data as Record<string, unknown>).items)
        ? ((data as Record<string, unknown>).items as unknown[])
        : Array.isArray((data as Record<string, unknown>).tags)
          ? ((data as Record<string, unknown>).tags as unknown[])
          : []
      : [];
  const out: AutocompleteTagItem[] = [];
  for (const row of rows) {
    if (typeof row === "string") {
      const name = row.trim();
      if (name) out.push({ name });
    } else if (row && typeof row === "object") {
      const rec = row as Record<string, unknown>;
      const name = String(rec.name ?? rec.tag ?? "").trim();
      if (!name) continue;
      const translated =
        typeof rec.translatedName === "string" && rec.translatedName.trim()
          ? rec.translatedName.trim()
          : typeof rec.translated_name === "string" && rec.translated_name.trim()
            ? rec.translated_name.trim()
            : null;
      out.push({ name, translatedName: translated });
    }
  }
  return out;
}

export async function fetchSearchAutocomplete(word: string): Promise<TagListLoadResult> {
  const clean = word.trim();
  if (!clean) return { items: [] };
  const avail = isBackendAvailable();
  if (!avail.ok) return { items: [], error: avail.error };
  try {
    const data = await dispatchRpc<unknown>("search.autocomplete", { word: clean });
    return { items: normalizeTagList(data) };
  } catch (err) {
    return { items: [], error: formatSearchErrorMessage(err) };
  }
}

export async function loadTrendingTags(): Promise<TagListLoadResult> {
  const avail = isBackendAvailable();
  if (!avail.ok) return { items: [], error: avail.error };
  try {
    const data = await dispatchRpc<unknown>("search.trending_tags", {});
    return { items: normalizeTagList(data) };
  } catch (err) {
    return { items: [], error: formatSearchErrorMessage(err) };
  }
}

export async function saveSearchPreset(
  preset: SaveSearchPresetInput,
): Promise<PresetMutationResult> {
  if (!preset.name.trim() && !preset.query.trim()) {
    return { ok: false, error: "预设名称与关键词不能同时为空。" };
  }
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  try {
    await dispatchRpc("search.presets.save", { preset });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function deleteSearchPreset(id: string): Promise<PresetMutationResult> {
  const clean = id.trim();
  if (!clean) return { ok: false, error: "预设 ID 不能为空。" };
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  try {
    await dispatchRpc("search.presets.delete", { id: clean });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function reorderSearchPresets(
  ids: readonly string[],
): Promise<PresetMutationResult> {
  const clean = ids.map((id) => id.trim()).filter(Boolean);
  if (clean.length === 0) return { ok: false, error: "排序列表不能为空。" };
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  try {
    await dispatchRpc("search.presets.reorder", { ids: clean });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function markSearchPresetRead(id: string): Promise<PresetMutationResult> {
  const clean = id.trim();
  if (!clean) return { ok: false, error: "预设 ID 不能为空。" };
  const avail = isBackendAvailable();
  if (!avail.ok) return { ok: false, error: avail.error };
  try {
    await dispatchRpc("search.presets.mark_read", { id: clean });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSearchErrorMessage(err) };
  }
}

export async function filterWorksLocalV3(opts: {
  items: readonly unknown[];
  minBookmarks?: number;
  ratioPattern?: string;
  aiMode?: "all" | "hide" | "only";
  startDate?: string;
  endDate?: string;
}): Promise<{ items: unknown[]; error?: string }> {
  if (!Array.isArray(opts.items) || opts.items.length === 0) {
    return { items: [] };
  }
  const avail = isBackendAvailable();
  if (!avail.ok) return { items: [], error: avail.error };
  try {
    const data = await dispatchRpc<unknown>("search.filter_v3_local", {
      items: opts.items,
      minBookmarks: opts.minBookmarks ?? 0,
      ratioPattern: opts.ratioPattern ?? "",
      aiMode: opts.aiMode ?? "all",
      startDate: opts.startDate ?? "",
      endDate: opts.endDate ?? "",
    });
    return { items: extractRawList<unknown>(data) };
  } catch (err) {
    return { items: [], error: formatSearchErrorMessage(err) };
  }
}

export { resolveCachedImageUrl };
