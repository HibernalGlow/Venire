import { artworkRequest, downloadRequest } from "./downloadClient";
import { resolveGif } from "./ptilo/ugoiraPlayback";
/**
 * Typed client bridging NSH TSX screens to Venire's original Rust backend
 * (`ptilo-engine` / `libptilo_uniffi.dylib`) via `venire-ptilo-native`.
 */

import { Reader } from "venire-reader";
import { createOriginalResolver } from "./ptilo/originalMedia";
import { SPECIAL_WORKSPACES } from "./specialWorkspaces";
import type { ImageAsset } from "nsh";
import { PtiloArtworkFacade, PtiloBackend } from "venire-ptilo-native";
import { registerNativeRpcCache } from "./rpcCache";

registerNativeRpcCache(PtiloBackend as unknown as Parameters<typeof registerNativeRpcCache>[0]);

export * from "./ptiloBackendAuth";
import type { AuthStatusResult, BackendStatusInfo } from "./ptiloBackendAuth";

import {
  decodeReply,
  encodeSettingValue,
  isCloudRecommendationPlaceholder,
  mapArtworkDetail,
  mapBooruPost,
  mapIllustSummary,
  mapNovelSummary,
  normalizeWorkspaceRecord,
  normalizeWorkspaceRegistryPayload,
  toFileUrl,
} from "./ptiloBackendCodec";
import type {
  ArtworkDetailReply,
  FeedTabKey,
  FetchFeedOptions,
  LivePtiloArtwork,
  LiveTrendingTag,
  RawBooruPost,
  RawComment,
  RawIllustSummary,
  RawNovelSummary,
  RawTrendingTag,
  RecommendationHistoryFeedOptions,
  RecommendationHistoryFeedResult,
  RpcDispatcher,
  WorkspaceDefRecord,
  WorkspaceRegistryPayload,
  WorkspaceSessionSnapshot,
} from "./ptiloBackendCodec";

export {
  buildBaseDetailData,
  decodeReply,
  encodeSettingValue,
  mapArtworkDetail,
  normalizeWorkspaceRecord,
  toFileUrl,
} from "./ptiloBackendCodec";
export type {
  ArtworkDetailReply,
  FeedTabKey,
  FetchFeedOptions,
  LivePtiloArtwork,
  LiveTrendingTag,
  RecommendationHistoryFeedOptions,
  RecommendationHistoryFeedResult,
  RpcDispatcher,
  WorkspaceDefRecord,
  WorkspaceProviderBinding,
  WorkspaceRegistryPayload,
  WorkspaceSessionSnapshot,
} from "./ptiloBackendCodec";

// Keep viewport URI hints bounded even when many workspaces are visited.
// Actual image bytes and the persistent disk cache stay in the provider.
const imageUrlCache = new Map<string, string>();
const MAX_IMAGE_URL_HINTS = 1024;
const imageInflight = new Map<string, Promise<string | null>>();

export function getCachedImageUrl(remoteUrl: string): string | undefined {
  const clean = remoteUrl.trim();
  if (!clean) return undefined;
  if (clean.startsWith("file://") || clean.startsWith("asset:")) return clean;
  return imageUrlCache.get(clean);
}

export function getImageUrlCache(): ReadonlyMap<string, string> {
  return imageUrlCache;
}

export function getBackendStatus(): BackendStatusInfo {
  try {
    const raw = PtiloBackend.backendStatus();
    const parsed = JSON.parse(raw) as Partial<BackendStatusInfo>;
    return {
      ok: Boolean(parsed.ok),
      available: Boolean(parsed.available),
      libPath: parsed.libPath,
      error: parsed.error,
    };
  } catch (err) {
    return {
      ok: false,
      available: false,
      error: String(err),
    };
  }
}

export async function dispatchRpc<T = unknown>(
  method: string,
  params?: Record<string, unknown>,
): Promise<T> {
  const payload = JSON.stringify(params ?? {});
  const raw = await PtiloBackend.dispatchJson(method, payload);
  return decodeReply<T>(method, raw);
}

export async function resolveCachedImageUrl(
  remoteUrl: string,
  sourceId?: string,
  maxRetries = 1,
): Promise<string | null> {
  const clean = remoteUrl.trim();
  if (!clean) return null;
  if (clean.startsWith("file://") || clean.startsWith("asset:")) {
    return clean;
  }
  const hit = imageUrlCache.get(clean);
  if (hit) {
    imageUrlCache.delete(clean);
    imageUrlCache.set(clean, hit);
    return hit;
  }

  const pending = imageInflight.get(clean);
  if (pending) return pending;

  const task = (async () => {
    const lowerSource = sourceId?.toLowerCase();
    const isPixiv =
      !lowerSource ||
      lowerSource === "pixiv" ||
      lowerSource === "pixiv novel" ||
      clean.includes("pximg.net");
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const res = isPixiv
          ? decodeReply<{ path?: string }>("media.fetch_image", await PtiloArtworkFacade.mediaFetchImage(clean))
          : await dispatchRpc<{ path?: string }>("media.fetch_external_image", { url: clean, sourceId });
        if (res && typeof res.path === "string" && res.path.length > 0) {
          const fileUri = toFileUrl(res.path);
          imageUrlCache.set(clean, fileUri);
          if (imageUrlCache.size > MAX_IMAGE_URL_HINTS) imageUrlCache.delete(imageUrlCache.keys().next().value!);
          return fileUri;
        }
        return null;
      } catch (err) {
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          continue;
        }
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[ptiloBackend] resolveCachedImageUrl failed for ${clean}:`, msg);
        return null;
      }
    }
    return null;
  })().finally(() => {
    imageInflight.delete(clean);
  });

  imageInflight.set(clean, task);
  return task;
}

export function prefetchRemoteImages(urls: readonly string[], maxCount = 12): void {
  const unique = Array.from(
    new Set(urls.map((u) => u.trim()).filter((u) => u.startsWith("http"))),
  ).slice(0, maxCount);
  if (unique.length === 0) return;
  void dispatchRpc("media.prefetch_images", {
    urls: unique,
    maxCount: unique.length,
  }).catch((err) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[ptiloBackend] media.prefetch_images (${unique.length} urls) failed:`, msg);
  });
}

/**
 * Hydrates remote artwork cover URLs to local `file://` URIs with:
 * - Rust-side batch prefetch warmup (only for Pixiv HTTP URLs)
 * - Bounded JS concurrency to avoid IPC storms
 * - Batched flush callback so grids re-render in small groups instead of N times
 */
export function hydrateArtworkCoverUrls(
  items: readonly { readonly id: string; readonly previewUrl?: string; readonly cover?: unknown }[],
  opts: {
    readonly sourceId?: string;
    readonly concurrency?: number;
    readonly flushIntervalMs?: number;
    readonly isActive?: () => boolean;
    readonly onBatch: (resolvedById: ReadonlyMap<string, string>) => void;
  },
): void {
  const pending: { id: string; url: string }[] = [];
  for (const item of items) {
    const candidate =
      (typeof item.previewUrl === "string" && item.previewUrl.startsWith("http")
        ? item.previewUrl
        : typeof item.cover === "string" && item.cover.startsWith("http")
          ? item.cover
          : ""
      ).trim();
    if (!candidate) continue;
    const hit = imageUrlCache.get(candidate);
    if (hit) {
      pending.push({ id: item.id, url: candidate });
      continue;
    }
    pending.push({ id: item.id, url: candidate });
  }
  if (pending.length === 0) return;

  const isPixiv =
    !opts.sourceId ||
    opts.sourceId.toLowerCase() === "pixiv" ||
    opts.sourceId.toLowerCase() === "pixiv novel";

  const immediate = new Map<string, string>();
  const toFetch: { id: string; url: string }[] = [];
  for (const entry of pending) {
    const hit = imageUrlCache.get(entry.url);
    if (hit) immediate.set(entry.id, hit);
    else toFetch.push(entry);
  }
  if (immediate.size > 0 && (!opts.isActive || opts.isActive())) {
    opts.onBatch(immediate);
  }
  if (toFetch.length === 0) return;

  if (isPixiv) {
    prefetchRemoteImages(toFetch.map((e) => e.url), Math.min(16, toFetch.length));
  }

  const concurrency = Math.max(1, Math.min(12, opts.concurrency ?? 8));
  const flushMs = Math.max(16, opts.flushIntervalMs ?? 48);
  let cursor = 0;
  let buffer = new Map<string, string>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (buffer.size === 0) return;
    if (opts.isActive && !opts.isActive()) {
      buffer.clear();
      return;
    }
    const batch = buffer;
    buffer = new Map<string, string>();
    opts.onBatch(batch);
  };

  const scheduleFlush = () => {
    if (timer) return;
    timer = setTimeout(flush, flushMs);
  };

  const worker = async () => {
    while (cursor < toFetch.length) {
      if (opts.isActive && !opts.isActive()) return;
      const entry = toFetch[cursor++];
      const localUri = await resolveCachedImageUrl(entry.url, opts.sourceId);
      if (opts.isActive && !opts.isActive()) return;
      if (localUri) {
        buffer.set(entry.id, localUri);
        scheduleFlush();
      }
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, toFetch.length) }, () => worker());
  void Promise.all(workers).finally(flush);
}

export async function fetchAuthStatus(): Promise<AuthStatusResult> {
  const data = await dispatchRpc<Partial<AuthStatusResult>>("auth.status");
  return {
    authenticated: Boolean(data?.authenticated),
    activeAccount: data?.activeAccount ?? null,
    totalAccounts: typeof data?.totalAccounts === "number" ? data.totalAccounts : 0,
  };
}

export async function fetchRecommendationHistoryFeed(
  opts: RecommendationHistoryFeedOptions,
  fallbackCovers: readonly (string | ImageAsset)[],
  rpc: RpcDispatcher = dispatchRpc,
): Promise<RecommendationHistoryFeedResult> {
  const pickFallback = (idx: number) =>
    fallbackCovers.length > 0 ? fallbackCovers[idx % fallbackCovers.length] : "";
  const recType = opts.recommendationType ?? "illust";
  const params: Record<string, unknown> = {
    accountId: opts.accountId,
    recommendationType: recType,
    refresh: Boolean(opts.refresh),
    onEnter: Boolean(opts.onEnter),
  };
  if (opts.batchId) params.batchId = opts.batchId;
  if (typeof opts.offset === "number") params.offset = opts.offset;
  if (typeof opts.limit === "number") params.limit = opts.limit;
  if (opts.continueHistory) params.continueHistory = true;

  const data = await rpc<{
    items?: RawIllustSummary[];
    batchId?: string | null;
    nextOffset?: number | null;
    hasCloudPlaceholders?: boolean;
  }>("recommendation_history.feed", params);

  const rawItems = Array.isArray(data?.items) ? data.items : [];
  const realItems = rawItems.filter((item) => !isCloudRecommendationPlaceholder(item));
  const items = realItems
    .slice(0, opts.limit ?? 30)
    .map((item, idx) => mapIllustSummary(item, pickFallback(idx), undefined, imageUrlCache));
  const nextOffset = typeof data?.nextOffset === "number" ? data.nextOffset : null;
  return {
    items,
    batchId: typeof data?.batchId === "string" ? data.batchId : null,
    nextOffset,
    nextCursor: nextOffset !== null ? `ptilo:local-history:${nextOffset}` : null,
    hasCloudPlaceholders: Boolean(data?.hasCloudPlaceholders),
    sourceMethod: "recommendation_history.feed",
  };
}

interface RecommendationPreview {
  id: string | number;
  name?: string;
  authorName?: string;
  avatarUrl?: string;
  authorAvatarUrl?: string;
  isFollowed?: boolean;
  works?: { previewUrl?: string }[];
}

// The tab controller and the board can request the same feed in one turn.
// Only share the pending transport, never retain another account's results.
const pendingFeeds = new Map<string, Promise<RecommendationPreview[]>>();
export async function fetchAuxiliaryRecommendations(
  recommendationType: "artist" | "novel",
  opts: { accountId: number; refresh?: boolean; onEnter?: boolean },
  rpc: RpcDispatcher = dispatchRpc,
): Promise<RecommendationPreview[]> {
  if (opts.accountId <= 0) return [];
  const params = {
    accountId: opts.accountId, recommendationType,
    refresh: Boolean(opts.refresh), onEnter: Boolean(opts.onEnter),
  };
  const key = JSON.stringify(params);
  const live = rpc === dispatchRpc;
  const pending = live && pendingFeeds.get(key);
  if (pending) return pending;
  const task = rpc<{ items?: RecommendationPreview[] }>("recommendation_history.feed", params)
    .then(reply => reply?.items ?? []);
  if (live) pendingFeeds.set(key, task);
  try { return await task; }
  finally { if (live) pendingFeeds.delete(key); }
}

/** Interleave following illustration and novel feeds 1:1 (mirrors Flutter `_activeFollowingList`). */
export function mergeFollowingStreams(
  illusts: readonly LivePtiloArtwork[],
  novels: readonly LivePtiloArtwork[],
): LivePtiloArtwork[] {
  if (novels.length === 0) return [...illusts];
  if (illusts.length === 0) return [...novels];
  const merged: LivePtiloArtwork[] = [];
  const maxLen = Math.max(illusts.length, novels.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < illusts.length) merged.push(illusts[i]);
    if (i < novels.length) merged.push(novels[i]);
  }
  return merged;
}

export async function fetchFollowingNovels(
  opts: { restrict?: string; limit?: number; cursor?: string | null; refresh?: boolean },
  fallbackCovers: readonly (string | ImageAsset)[],
  rpc: RpcDispatcher = dispatchRpc,
): Promise<{
  items: LivePtiloArtwork[];
  nextCursor: string | null;
  sourceMethod: string;
}> {
  const pickFallback = (idx: number) =>
    fallbackCovers.length > 0 ? fallbackCovers[idx % fallbackCovers.length] : "";
  const limit = opts.limit ?? 30;
  const params: Record<string, unknown> = {
    restrict: opts.restrict ?? "all",
    limit,
  };
  if (opts.cursor) params.cursor = opts.cursor;
  if (opts.refresh) params.forceRefresh = true;
  const data = await rpc<{ items?: RawNovelSummary[]; nextCursor?: string | null }>(
    "novel.following",
    params,
  );
  const rawItems = Array.isArray(data?.items) ? data.items : [];
  const items = rawItems
    .slice(0, limit)
    .map((item, idx) => mapNovelSummary(item, pickFallback(idx), imageUrlCache));
  return { items, nextCursor: data?.nextCursor ?? null, sourceMethod: "novel.following" };
}

export async function fetchFeed(
  tab: FeedTabKey,
  fallbackCovers: readonly (string | ImageAsset)[],
  opts?: FetchFeedOptions,
  rpc: RpcDispatcher = dispatchRpc,
): Promise<{
  items: LivePtiloArtwork[];
  nextCursor: string | null;
  nextNovelCursor?: string | null;
  illustItems?: LivePtiloArtwork[];
  novelItems?: LivePtiloArtwork[];
  sourceMethod: string;
  batchId?: string | null;
  nextOffset?: number | null;
}> {
  const pickFallback = (idx: number) =>
    fallbackCovers.length > 0 ? fallbackCovers[idx % fallbackCovers.length] : "";

  const forceRefresh = opts?.refresh === true;
  const runMethod = async (method: string, params: Record<string, unknown>) => {
    const data = await rpc<{ items?: RawIllustSummary[]; nextCursor?: string | null }>(
      method,
      forceRefresh ? { ...params, forceRefresh: true } : params,
    );
    const rawItems = Array.isArray(data?.items) ? data.items : [];
    const items = rawItems.slice(0, 24).map((item, idx) =>
      mapIllustSummary(
        item,
        pickFallback(idx),
        tab === "ranking" ? idx : undefined,
        imageUrlCache,
      ),
    );
    return { items, nextCursor: data?.nextCursor ?? null, sourceMethod: method };
  };

  if (tab === "ranking") {
    return runMethod("ranking.feed", { mode: "day", limit: 24, offset: 0, filterMuted: true });
  }
  if (tab === "library") {
    return runMethod("bookmark.list", { restrict: "public", limit: 24 });
  }
  if (tab === "following") {
    const restrict = opts?.restrict ?? "all";
    const isLoadMore = opts?.refresh === false && (Boolean(opts?.cursor) || Boolean(opts?.novelCursor));
    const shouldFetchIllust = !isLoadMore || Boolean(opts?.cursor);
    const shouldFetchNovel = !isLoadMore || Boolean(opts?.novelCursor);
    const illustParams: Record<string, unknown> = { restrict, limit: 30 };
    if (opts?.cursor) illustParams.cursor = opts.cursor;
    const [illustSettled, novelSettled] = await Promise.allSettled([
      shouldFetchIllust
        ? runMethod("feed.following", illustParams)
        : Promise.resolve({ items: [] as LivePtiloArtwork[], nextCursor: null, sourceMethod: "feed.following" }),
      shouldFetchNovel
        ? fetchFollowingNovels({ restrict, limit: 30, cursor: opts?.novelCursor ?? null, refresh: forceRefresh }, fallbackCovers, rpc)
        : Promise.resolve({ items: [] as LivePtiloArtwork[], nextCursor: null, sourceMethod: "novel.following" }),
    ]);
    const illustItems = illustSettled.status === "fulfilled" ? illustSettled.value.items : [];
    const novelItems = novelSettled.status === "fulfilled" ? novelSettled.value.items : [];
    const merged = mergeFollowingStreams(illustItems, novelItems);
    if (merged.length > 0 || isLoadMore) {
      const nextCursor =
        illustSettled.status === "fulfilled" ? illustSettled.value.nextCursor : null;
      const nextNovelCursor =
        novelSettled.status === "fulfilled" ? novelSettled.value.nextCursor : null;
      return {
        items: merged,
        illustItems,
        novelItems,
        nextCursor,
        nextNovelCursor,
        sourceMethod:
          novelItems.length > 0
            ? illustItems.length > 0
              ? "feed.following+novel.following"
              : "novel.following"
            : "feed.following",
      };
    }
    return runMethod("feed.walkthrough", {});
  }
  if (tab === "recommend") {
    const accountId = opts?.accountId ?? 0;
    if (accountId > 0) {
      const res = await fetchRecommendationHistoryFeed(
        {
          accountId,
          recommendationType: "illust",
          refresh: Boolean(opts?.refresh),
          onEnter: Boolean(opts?.onEnter),
          restore: Boolean(opts?.restore),
          batchId: opts?.batchId,
          offset: opts?.offset,
          continueHistory: opts?.continueHistory,
          limit: 30,
        },
        fallbackCovers,
        rpc,
      );
      if (res.items.length > 0) {
        return {
          items: res.items,
          nextCursor: res.nextCursor,
          sourceMethod: res.sourceMethod,
          batchId: res.batchId,
          nextOffset: res.nextOffset,
        };
      }
    }
    return runMethod("feed.walkthrough", {});
  }
  // discover
  try {
    const res = await runMethod("feed.new_illusts", { contentType: "illust", limit: 24 });
    if (res.items.length > 0) return res;
  } catch {
    // Fallback to guest walkthrough if not authenticated
  }
  return runMethod("feed.walkthrough", {});
}

export async function fetchTrendingTags(
  fallbackCovers: readonly (string | ImageAsset)[],
  forceRefresh = false,
): Promise<LiveTrendingTag[]> {
  const data = await dispatchRpc<RawTrendingTag[] | { items?: RawTrendingTag[] }>(
    "search.trending_tags",
    forceRefresh ? { forceRefresh: true } : {},
  );
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : [];
  const families: readonly ("blue" | "green" | "red" | "yellow")[] = [
    "blue",
    "green",
    "red",
    "yellow",
  ];

  return list.slice(0, 8).map((item, idx) => {
    const rawTag = (item.tag ?? "").trim();
    const zh = (item.translatedName || rawTag || `标签 ${idx + 1}`).trim();
    const previewUrl = (item.previewUrl ?? "").trim();
    const cached = previewUrl ? imageUrlCache.get(previewUrl) : undefined;
    const previews = cached
      ? [cached]
      : fallbackCovers.length > 0
        ? [
            fallbackCovers[idx % fallbackCovers.length],
            fallbackCovers[(idx + 1) % fallbackCovers.length],
            fallbackCovers[(idx + 2) % fallbackCovers.length],
          ]
        : [];
    return {
      id: `trend:${rawTag || idx}`,
      zh,
      jp: rawTag ? `#${rawTag}` : `#${zh}`,
      previewUrl,
      previews,
      family: families[idx % families.length],
    };
  });
}

export async function searchWorks(
  opts: {
    query: string;
    source: string;
    mediaPill: "all" | "illust" | "manga" | "ugoira" | "novel";
    sortLabel?: string;
  },
  fallbackCovers: readonly (string | ImageAsset)[],
): Promise<LivePtiloArtwork[]> {
  const query = opts.query.trim();
  const pickFallback = (idx: number) =>
    fallbackCovers.length > 0 ? fallbackCovers[idx % fallbackCovers.length] : "";

  if (query.length > 0) {
    void dispatchRpc("search.history.record", {
      query,
      provider: opts.source.toLowerCase(),
    }).catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[ptiloBackend] search.history.record (${opts.source}) failed:`, msg);
    });
  }

  if (opts.source === "Pixiv") {
    const sortMap: Record<string, string> = {
      按热度: "popular_desc",
      最新: "date_desc",
      最早: "date_asc",
    };
    const sort = sortMap[opts.sortLabel ?? "最新"] ?? "date_desc";
    const contentType =
      opts.mediaPill === "manga"
        ? "manga"
        : opts.mediaPill === "illust"
          ? "illust"
          : undefined;
    const data = await dispatchRpc<{ items?: RawIllustSummary[] }>("search.illustrations", {
      query: query || "オリジナル",
      sort,
      ...(contentType ? { contentType } : {}),
    });
    const rawItems = Array.isArray(data?.items) ? data.items : [];
    return rawItems.slice(0, 24).map((item, idx) =>
      mapIllustSummary(item, pickFallback(idx), undefined, imageUrlCache),
    );
  }

  // Booru sources
  const sourceMap: Record<string, { sourceId: string; engine: string }> = {
    Danbooru: { sourceId: "danbooru", engine: "danbooru" },
    Gelbooru: { sourceId: "gelbooru", engine: "gelbooru" },
    "Yande.re": { sourceId: "yandere", engine: "moebooru" },
    Konachan: { sourceId: "konachan", engine: "moebooru" },
  };
  const cfg = sourceMap[opts.source] ?? { sourceId: "danbooru", engine: "danbooru" };
  const isSearch = query.length > 0;
  const method = isSearch ? "booru.search" : "booru.popular";
  const params: Record<string, unknown> = isSearch
    ? {
        sourceId: cfg.sourceId,
        engine: cfg.engine,
        query,
        tags: query.split(/\s+/).filter(Boolean),
        page: 1,
        limit: 24,
      }
    : {
        sourceId: cfg.sourceId,
        engine: cfg.engine,
        range: "day",
        page: 1,
        limit: 24,
      };
  const data = await dispatchRpc<{ items?: RawBooruPost[]; posts?: RawBooruPost[] } | RawBooruPost[]>(
    method,
    params,
  );
  const rawPosts = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.posts)
        ? data.posts
        : [];
  return rawPosts.slice(0, 24).map((p, idx) =>
    mapBooruPost(p, opts.source, pickFallback(idx), imageUrlCache),
  );
}

export async function fetchReaderSeries(seriesId: number) {
  const reply = await dispatchRpc<{items: RawIllustSummary[]}>("illust.series", {seriesId});
  return reply.items.map(item => mapIllustSummary(item, "", undefined, imageUrlCache));
}

export async function fetchArtworkShelf(art: LivePtiloArtwork, kind: "artistWorks" | "relatedWorks") {
  const artist = kind === "artistWorks";
  const reply = await dispatchRpc<{items: RawIllustSummary[]}>(
    artist ? "user.illustrations" : "illustration.related",
    artist ? {userId: art.authorId} : {illustId: art.illustId},
  );
  if (!Array.isArray(reply?.items)) throw new Error("Invalid artwork shelf");
  return reply.items.map(item => mapIllustSummary(item, "", undefined, imageUrlCache));
}

export async function downloadArtwork(art: LivePtiloArtwork) {
  const request = artworkRequest(art);
  if (!request) throw Error("No downloadable original");
  await downloadRequest(request);
}

export const resolveOriginalMedia = createOriginalResolver(
  async item => {
    const reader = Reader as unknown as {
      mediaProbe(src:string, headers:Readonly<Record<string,string>>):Promise<string>;
    };
    return reader.mediaProbe(item.src,item.headers ?? {});
  },
  async item => {
    if (!item.siteKey || !item.postId) return;
    const raw = await dispatchRpc<RawBooruPost>("booru.post_detail", {
      sourceId:item.siteKey, engine:item.siteKey, postId:item.postId,
    });
    return mapBooruPost(raw,item.siteKey,"").mediaItems?.find(media=>media.mediaKey===item.mediaKey);
  },
);

export async function fetchArtworkDetail(art: LivePtiloArtwork) {
  const method = "illustration.detail";
  const raw = await PtiloArtworkFacade.illustrationDetail(art.illustId);
  return mapArtworkDetail(art, decodeReply<ArtworkDetailReply>(method, raw));
}

export type { PtiloUgoiraPlaybackResult } from "./ptilo/ugoiraPlayback";
export function resolvePtiloUgoiraPlayback(illustId: number, rpc: RpcDispatcher = dispatchRpc) {
  return resolveGif(illustId, rpc);
}

export async function fetchArtworkComments(art: LivePtiloArtwork, offset = 0): Promise<import("../../packages/venire-ui/src/components/detail/detail_tokens").DetailCommentItem[]> {
  const method = "illustration.comments";
  const rows = offset > 0
    ? await dispatchRpc<RawComment[]>(method, {illustId:art.illustId,offset})
    : decodeReply<RawComment[]>(method, await PtiloArtworkFacade.illustrationComments(art.illustId));
  if (!Array.isArray(rows)) throw new Error("评论格式错误");
  return rows.map((c, idx) => ({
    id: String(c.id ?? "c-" + (offset+idx)),
    authorId: c.userId,
    parentCommentId: c.parentCommentId ? String(c.parentCommentId) : undefined,
    author: c.userName || c.user?.name || c.author || "Pixiv 用户",
    timestamp: (c.date || c.timestamp || "").slice(0, 16),
    text: (c.comment || c.text || "").trim(),
  }));
}

export async function setBookmark(illustId: number, nextBookmarked: boolean): Promise<void> {
  if (illustId <= 0) return;
  if (nextBookmarked) {
    decodeReply("bookmark.add", await PtiloArtworkFacade.bookmarkAdd(illustId, "public"));
  } else {
    decodeReply("bookmark.remove", await PtiloArtworkFacade.bookmarkRemove(illustId));
  }
}

export async function toggleKeep(artworkId: number): Promise<boolean> {
  const accountId = (await fetchAuthStatus()).activeAccount?.userId ?? 0;
  const method = "keep.toggle";
  const result = decodeReply<{kept: boolean}>(
    method,
    await PtiloArtworkFacade.keepToggle(accountId, "pixiv", artworkId),
  );
  if (typeof result?.kept !== "boolean") throw new Error("保留状态缺失");
  return result.kept;
}

export async function setFollow(userId: number, nextFollowed: boolean): Promise<void> {
  if (userId <= 0) return;
  if (nextFollowed) {
    decodeReply("user.follow", await PtiloArtworkFacade.userFollow(userId, "public"));
  } else {
    decodeReply("user.unfollow", await PtiloArtworkFacade.userUnfollow(userId));
  }
}

// ---------------------------------------------------------------------------
// Shared ~/.freya/ Settings & Workspace Registry RPCs (single source of truth)
// ---------------------------------------------------------------------------

export async function fetchSetting(key: string): Promise<string | null> {
  const data = await dispatchRpc<{ value?: unknown } | string | null>("settings.get", { key });
  if (typeof data === "string") return data;
  if (data && typeof data === "object" && "value" in data) {
    const val = data.value;
    return val === null || val === undefined ? null : encodeSettingValue(val);
  }
  return null;
}

export async function saveSetting(key: string, value: unknown): Promise<void> {
  await dispatchRpc("settings.set", { key, value: encodeSettingValue(value) });
}

export async function exportSettingsSnapshot(
  includeAccount = false,
): Promise<Record<string, unknown>> {
  const raw = await dispatchRpc<Record<string, unknown> | { json?: string } | string>(
    "settings.export",
    includeAccount ? { includeAccount: true } : {},
  );
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    parsed = JSON.parse(raw);
  } else if (raw && typeof raw === "object" && typeof (raw as { json?: unknown }).json === "string") {
    parsed = JSON.parse((raw as { json: string }).json);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }
  const clean = { ...(parsed as Record<string, unknown>) };
  delete clean.ptiloAccount;
  return clean;
}

export async function fetchWorkspaces(): Promise<WorkspaceRegistryPayload> {
  const data = await dispatchRpc<Record<string, unknown>>("workspace.list", {});
  return normalizeWorkspaceRegistryPayload(data ?? {});
}

export async function fetchActiveWorkspace(): Promise<WorkspaceDefRecord | null> {
  const data = await dispatchRpc<Record<string, unknown> | null>("workspace.active", {});
  if (!data || typeof data !== "object") return null;
  if ("workspace" in data && data.workspace && typeof data.workspace === "object") {
    return normalizeWorkspaceRecord(data.workspace as Record<string, unknown>);
  }
  if ("id" in data) {
    return normalizeWorkspaceRecord(data);
  }
  return null;
}

export async function switchWorkspace(workspaceId: string): Promise<WorkspaceRegistryPayload> {
  const select = async () => normalizeWorkspaceRegistryPayload(
    await dispatchRpc<Record<string, unknown>>("workspace.switch", { workspaceId }) ?? {},
  );
  const result = await select();
  if (result.activeWorkspaceId === workspaceId || result.workspaces.some(w => w.id === workspaceId)) {
    return result;
  }
  // Older engines accept unknown IDs, returning the previous workspace unchanged.
  const workspace = SPECIAL_WORKSPACES.find(w => w.id === workspaceId);
  if (!workspace) return result;
  await dispatchRpc("workspace.upsert", { workspace });
  return select();
}

export async function fetchWorkspaceSession(workspaceId: string): Promise<WorkspaceSessionSnapshot> {
  const data = await dispatchRpc<WorkspaceSessionSnapshot | { snapshot?: WorkspaceSessionSnapshot }>(
    "workspace.session.get",
    { workspaceId },
  );
  if (data && typeof data === "object" && "snapshot" in data && data.snapshot && typeof data.snapshot === "object") {
    return data.snapshot as WorkspaceSessionSnapshot;
  }
  return data && typeof data === "object" ? (data as WorkspaceSessionSnapshot) : {};
}

export async function saveWorkspaceSession(
  workspaceId: string,
  snapshot: WorkspaceSessionSnapshot,
): Promise<void> {
  await dispatchRpc("workspace.session.save", { workspaceId, snapshot });
}
