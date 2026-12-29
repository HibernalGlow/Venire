/**
 * Typed client bridging NSH TSX screens to Venire's original Rust backend
 * (`ptilo-engine` / `libptilo_uniffi.dylib`) via `venire-ptilo-native`.
 */

import type { ImageAsset } from "nsh";
import { PtiloArtworkFacade, PtiloBackend } from "venire-ptilo-native";
import type { PtiloOverlayArtworkData } from "../../packages/venire-ui/src/components/cards";
import type { PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail";

export * from "./ptiloBackendAuth";
import type { AuthStatusResult, BackendStatusInfo } from "./ptiloBackendAuth";

export interface LivePtiloArtwork extends PtiloOverlayArtworkData {
  readonly illustId: number;
  readonly authorId: number;
  readonly previewUrl: string;
  readonly pageUrls: readonly string[];
  /** File URLs from the provider, without the UI preview/sample fallback. */
  readonly originalFileUrls?: readonly string[];
  readonly pagePreviewUrls: readonly string[];
  readonly width: number;
  readonly height: number;
  readonly totalViews: number;
  readonly createDate: string;
  readonly seriesTitle?: string;
  readonly seriesId?: number;
  readonly sourceLabel: string;
  readonly isBookmarked: boolean;
  readonly authorFollowed: boolean;
}

export interface LiveTrendingTag {
  readonly id: string;
  readonly zh: string;
  readonly jp: string;
  readonly previewUrl: string;
  readonly previews: readonly (string | ImageAsset)[];
  readonly family: "blue" | "green" | "red" | "yellow";
}

export type FeedTabKey = "recommend" | "discover" | "following" | "ranking" | "library";

export interface WorkspaceProviderBinding {
  readonly providerId?: string;
  readonly instanceId?: string;
  readonly enabled?: boolean;
}

export interface WorkspaceDefRecord {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly subtitle: string;
  readonly providers: readonly WorkspaceProviderBinding[];
  readonly features: readonly string[];
  readonly visibleTabNames: readonly string[];
  readonly homeTabName: string;
  readonly defaultGalleryScope: string;
  readonly defaultSearchInstanceId?: string;
  readonly accentColorArgb: number;
  readonly accentColorHex: string;
  readonly badgeText: string;
  readonly builtIn: boolean;
  readonly pinned: boolean;
  readonly lastUsedAt: number;
  readonly isSingleSite: boolean;
  readonly isStandaloneSite: boolean;
}

export interface WorkspaceRegistryPayload {
  readonly activeWorkspaceId: string;
  readonly workspaces: readonly WorkspaceDefRecord[];
  readonly orderedWorkspaces: readonly WorkspaceDefRecord[];
  readonly categoryOrder: readonly string[];
  readonly hiddenSiteKeys: readonly string[];
}

export interface WorkspaceSessionSnapshot extends Record<string, unknown> {
  readonly activeTab?: string;
  readonly searchQuery?: string;
  readonly activeSearchSourceId?: string;
  readonly activeExternalFeedMode?: number;
}

export interface RecommendationHistoryFeedOptions {
  readonly accountId: number;
  readonly recommendationType?: "illust" | "novel" | "artist";
  readonly refresh?: boolean;
  readonly onEnter?: boolean;
  readonly restore?: boolean;
  readonly batchId?: string;
  readonly offset?: number;
  readonly limit?: number;
  readonly continueHistory?: boolean;
}

export interface RecommendationHistoryFeedResult {
  readonly items: LivePtiloArtwork[];
  readonly batchId: string | null;
  readonly nextOffset: number | null;
  readonly nextCursor: string | null;
  readonly hasCloudPlaceholders: boolean;
  readonly sourceMethod: string;
}

interface RawTagDetail {
  name?: string;
  translatedName?: string | null;
}

interface RawIllustSummary {
  id?: number | string;
  title?: string;
  authorId?: number | string;
  authorFollowed?: boolean | null;
  authorName?: string;
  authorAvatarUrl?: string;
  width?: number;
  height?: number;
  pageCount?: number;
  totalBookmarks?: number;
  totalViews?: number;
  isBookmarked?: boolean;
  isAi?: boolean;
  isR18?: boolean;
  tags?: string[];
  tagDetails?: RawTagDetail[];
  previewUrl?: string;
  pageUrls?: string[];
  pagePreviewUrls?: string[];
  seriesId?: number | null;
  seriesTitle?: string | null;
  type?: string;
  createDate?: string;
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
  sourceId?: string;
}

interface RawTrendingTag {
  tag?: string;
  translatedName?: string | null;
  previewUrl?: string;
  workId?: number | string;
  workTitle?: string;
}

interface RawComment {
  id?: number | string;
  comment?: string;
  text?: string;
  date?: string;
  timestamp?: string;
  user?: { name?: string };
  userName?: string;
  author?: string;
}

const imageUrlCache = new Map<string, string>();
const imageInflight = new Map<string, Promise<string | null>>();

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

export function decodeReply<T>(method: string, raw: string): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON from ptilo-engine (${method}): ${raw.slice(0, 160)}`);
  }

  if (parsed && typeof parsed === "object") {
    const rec = parsed as Record<string, unknown>;
    if (rec.ok === false) {
      const errObj = rec.error as Record<string, unknown> | undefined;
      const msg =
        (typeof errObj?.message === "string" && errObj.message) ||
        (typeof rec.message === "string" && rec.message) ||
        `ptilo-engine error on ${method}`;
      throw new Error(msg);
    }
    if (rec.ok === true && "data" in rec) {
      return rec.data as T;
    }
  }
  return parsed as T;
}

export function toFileUrl(localPath: string): string {
  if (!localPath) return "";
  if (
    localPath.startsWith("file://") ||
    localPath.startsWith("http://") ||
    localPath.startsWith("https://") ||
    localPath.startsWith("asset:")
  ) {
    return localPath;
  }
  return `file://${localPath}`;
}

export async function resolveCachedImageUrl(
  remoteUrl: string,
  sourceId?: string,
): Promise<string | null> {
  const clean = remoteUrl.trim();
  if (!clean) return null;
  if (clean.startsWith("file://") || clean.startsWith("asset:")) {
    return clean;
  }
  const hit = imageUrlCache.get(clean);
  if (hit) return hit;

  const pending = imageInflight.get(clean);
  if (pending) return pending;

  const task = (async () => {
    try {
      const isPixiv =
        !sourceId ||
        sourceId.toLowerCase() === "pixiv" ||
        clean.includes("pximg.net");
      const res = isPixiv
        ? decodeReply<{ path?: string }>("media.fetch_image", await PtiloArtworkFacade.mediaFetchImage(clean))
        : await dispatchRpc<{ path?: string }>("media.fetch_external_image", { url: clean, sourceId });
      if (res && typeof res.path === "string" && res.path.length > 0) {
        const fileUri = toFileUrl(res.path);
        imageUrlCache.set(clean, fileUri);
        return fileUri;
      }
      return null;
    } catch {
      return null;
    } finally {
      imageInflight.delete(clean);
    }
  })();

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

export async function fetchAuthStatus(): Promise<AuthStatusResult> {
  const data = await dispatchRpc<Partial<AuthStatusResult>>("auth.status");
  return {
    authenticated: Boolean(data?.authenticated),
    activeAccount: data?.activeAccount ?? null,
    totalAccounts: typeof data?.totalAccounts === "number" ? data.totalAccounts : 0,
  };
}

function mapIllustSummary(
  raw: RawIllustSummary,
  fallbackCover: string | ImageAsset,
  rankIndex?: number,
): LivePtiloArtwork {
  const numId = Number(raw.id ?? 0);
  const authorId = Number(raw.authorId ?? 0);
  const previewUrl = (raw.previewUrl ?? raw.pagePreviewUrls?.[0] ?? raw.pageUrls?.[0] ?? "").trim();
  const cachedCover = previewUrl ? imageUrlCache.get(previewUrl) : undefined;
  const tagChips =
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
    illustId: numId,
    authorId,
    title: (raw.title || `作品 #${numId}`).trim(),
    artistName: (raw.authorName || "未知画师").trim(),
    artistRelation: raw.authorFollowed ? "followed" : "neutral",
    bookmarkCount: Number(raw.totalBookmarks ?? 0),
    cover: cachedCover ?? fallbackCover,
    previewUrl,
    pageUrls: Array.isArray(raw.pageUrls) ? raw.pageUrls : previewUrl ? [previewUrl] : [],
    pagePreviewUrls: Array.isArray(raw.pagePreviewUrls)
      ? raw.pagePreviewUrls
      : previewUrl
        ? [previewUrl]
        : [],
    pageCount: Math.max(1, Number(raw.pageCount ?? raw.pageUrls?.length ?? 1)),
    isAnimatedGif: raw.type === "ugoira",
    isR18: Boolean(raw.isR18),
    isAi: Boolean(raw.isAi),
    hasSeries: Boolean(raw.seriesId || raw.seriesTitle),
    seriesId: raw.seriesId ?? undefined,
    rankBadge: rankIndex !== undefined ? rankIndex + 1 : undefined,
    tags: tagChips,
    width: Number(raw.width ?? 0),
    height: Number(raw.height ?? 0),
    totalViews: Number(raw.totalViews ?? 0),
    createDate: raw.createDate ?? "",
    seriesTitle: raw.seriesTitle ?? undefined,
    sourceLabel: "Pixiv",
    isBookmarked: Boolean(raw.isBookmarked),
    authorFollowed: Boolean(raw.authorFollowed),
  };
}

function mapBooruPost(
  raw: RawBooruPost,
  sourceLabel: string,
  fallbackCover: string | ImageAsset,
): LivePtiloArtwork {
  const rawId = String(raw.id ?? Math.random().toString(36).slice(2));
  const previewUrl = (raw.previewUrl ?? raw.sampleUrl ?? raw.fileUrl ?? "").trim();
  const fullUrl = (raw.fileUrl ?? raw.sampleUrl ?? previewUrl).trim();
  const cachedCover = previewUrl ? imageUrlCache.get(previewUrl) : undefined;
  const tags = (raw.tags ?? []).slice(0, 6).map((name) => ({ name }));

  return {
    id: `booru:${sourceLabel.toLowerCase()}:${rawId}`,
    illustId: Number(raw.id ?? 0) || 0,
    authorId: 0,
    title: (raw.title || tags[0]?.name || `${sourceLabel} #${rawId}`).trim(),
    artistName: (raw.artist || raw.author || sourceLabel).trim(),
    artistRelation: "neutral",
    bookmarkCount: Number(raw.score ?? 0),
    cover: cachedCover ?? fallbackCover,
    previewUrl,
    pageUrls: fullUrl ? [fullUrl] : [],
    originalFileUrls: raw.fileUrl?.trim() ? [raw.fileUrl.trim()] : [],
    pagePreviewUrls: previewUrl ? [previewUrl] : [],
    pageCount: 1,
    isR18: raw.rating === "e" || raw.rating === "explicit",
    tags,
    width: Number(raw.width ?? 0),
    height: Number(raw.height ?? 0),
    totalViews: Number(raw.score ?? 0),
    createDate: "",
    sourceLabel,
    isBookmarked: false,
    authorFollowed: false,
  };
}

function isCloudRecommendationPlaceholder(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const rec = raw as Record<string, unknown>;
  return rec.__cloudPlaceholder === true || rec.placeholder === true || rec.isPlaceholder === true;
}

export type RpcDispatcher = <T = unknown>(
  method: string,
  params?: Record<string, unknown>,
) => Promise<T>;

export async function fetchRecommendationHistoryFeed(
  opts: RecommendationHistoryFeedOptions,
  fallbackCovers: readonly (string | ImageAsset)[],
  rpc: RpcDispatcher = dispatchRpc,
): Promise<RecommendationHistoryFeedResult> {
  const pickFallback = (idx: number) => fallbackCovers[idx % fallbackCovers.length];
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
    .map((item, idx) => mapIllustSummary(item, pickFallback(idx)));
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

export async function fetchAuxiliaryRecommendations(
  recommendationType: "artist" | "novel",
  opts: { accountId: number; refresh?: boolean; onEnter?: boolean },
  rpc: RpcDispatcher = dispatchRpc,
): Promise<void> {
  if (opts.accountId <= 0) return;
  await rpc("recommendation_history.feed", {
    accountId: opts.accountId,
    recommendationType,
    refresh: Boolean(opts.refresh),
    onEnter: Boolean(opts.onEnter),
  });
}

export interface FetchFeedOptions {
  readonly accountId?: number;
  readonly refresh?: boolean;
  readonly onEnter?: boolean;
  readonly restore?: boolean;
  readonly batchId?: string;
  readonly offset?: number;
  readonly continueHistory?: boolean;
}

export async function fetchFeed(
  tab: FeedTabKey,
  fallbackCovers: readonly (string | ImageAsset)[],
  opts?: FetchFeedOptions,
  rpc: RpcDispatcher = dispatchRpc,
): Promise<{
  items: LivePtiloArtwork[];
  nextCursor: string | null;
  sourceMethod: string;
  batchId?: string | null;
  nextOffset?: number | null;
}> {
  const pickFallback = (idx: number) => fallbackCovers[idx % fallbackCovers.length];

  const runMethod = async (method: string, params: Record<string, unknown>) => {
    const data = await rpc<{ items?: RawIllustSummary[]; nextCursor?: string | null }>(
      method,
      params,
    );
    const rawItems = Array.isArray(data?.items) ? data.items : [];
    const items = rawItems.slice(0, 24).map((item, idx) =>
      mapIllustSummary(
        item,
        pickFallback(idx),
        tab === "ranking" ? idx : undefined,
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
    try {
      const res = await runMethod("feed.following", { restrict: "all", limit: 24 });
      if (res.items.length > 0) return res;
    } catch {
      // Fallback when unauthenticated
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
): Promise<LiveTrendingTag[]> {
  const data = await dispatchRpc<RawTrendingTag[] | { items?: RawTrendingTag[] }>(
    "search.trending_tags",
    {},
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
    const f0 = fallbackCovers[idx % fallbackCovers.length];
    const f1 = fallbackCovers[(idx + 1) % fallbackCovers.length];
    const f2 = fallbackCovers[(idx + 2) % fallbackCovers.length];
    return {
      id: `trend:${rawTag || idx}`,
      zh,
      jp: rawTag ? `#${rawTag}` : `#${zh}`,
      previewUrl,
      previews: [cached ?? f0, f1, f2],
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
  const pickFallback = (idx: number) => fallbackCovers[idx % fallbackCovers.length];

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
    return rawItems.slice(0, 24).map((item, idx) => mapIllustSummary(item, pickFallback(idx)));
  }

  // Booru sources
  const sourceMap: Record<string, { sourceId: string; engine: string }> = {
    Danbooru: { sourceId: "danbooru", engine: "danbooru" },
    Gelbooru: { sourceId: "gelbooru", engine: "gelbooru" },
    "Yande.re": { sourceId: "yandere", engine: "moebooru" },
    Konachan: { sourceId: "konachan", engine: "moebooru" },
  };
  const cfg = sourceMap[opts.source] ?? { sourceId: "danbooru", engine: "danbooru" };
  const method = query.length > 0 ? "booru.search" : "booru.popular";
  const data = await dispatchRpc<{ items?: RawBooruPost[]; posts?: RawBooruPost[] } | RawBooruPost[]>(
    method,
    {
      sourceId: cfg.sourceId,
      engine: cfg.engine,
      query,
      tags: query,
      page: 1,
      limit: 24,
    },
  );
  const rawPosts = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.posts)
        ? data.posts
        : [];
  return rawPosts.slice(0, 24).map((p, idx) => mapBooruPost(p, opts.source, pickFallback(idx)));
}

function stripHtmlCaption(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export interface ArtworkDetailReply {
  summary: RawIllustSummary;
  pageSlots?: string[];
  pageUrls?: string[];
  caption?: string;
}

export function mapArtworkDetail(art: LivePtiloArtwork, result: ArtworkDetailReply) {
  const summary = result?.summary;
  if (!summary || Number(summary.id) !== art.illustId) throw new Error("作品 ID 不匹配");
  // Rust compacts pageUrls (and previews), while pageSlots retains missing positions.
  const slots = [result.pageSlots, result.pageUrls, summary.pageUrls, art.pageUrls]
    .find((urls) => Array.isArray(urls) && urls.length > 0) ?? [];
  if (slots.some((url) => typeof url !== "string")) throw new Error("图片地址格式错误");
  const base = buildBaseDetailData(art);
  const width = Number(summary.width ?? art.width);
  const height = Number(summary.height ?? art.height);
  const artist = summary.authorName?.trim() || art.artistName;
  const tags = summary.tagDetails?.length
    ? summary.tagDetails.map((t) => ({label: t.name?.trim() ?? "", translatedLabel: t.translatedName?.trim() || undefined}))
    : summary.tags?.map((name) => ({label: name.trim()}));
  const data: PtiloArtworkDetailData = {
    ...base,
    readerSlots: slots,
    title: summary.title?.trim() || base.title,
    artistName: artist,
    artistInitial: Array.from(artist)[0] ?? "画",
    artistHandle: summary.authorId ? "ID " + summary.authorId : base.artistHandle,
    pixivUserId: summary.authorId ? String(summary.authorId) : base.pixivUserId,
    tags: tags?.filter((t) => t.label) ?? base.tags,
    pageCount: detailCount(summary.pageCount ?? base.pageCount, slots.length),
    bookmarks: Number(summary.totalBookmarks ?? base.bookmarks),
    views: Number(summary.totalViews ?? base.views),
    resolution: width > 0 && height > 0 ? width + "×" + height : base.resolution,
    publishDate: summary.createDate?.slice(0, 10) || base.publishDate,
    seriesTitle: summary.seriesTitle ?? base.seriesTitle,
    seriesId: summary.seriesId ?? art.seriesId,
    description: stripHtmlCaption(result.caption ?? ""),
  };
  return {data, slots};
}

export async function fetchReaderSeries(seriesId: number) {
  const reply = await dispatchRpc<{items: RawIllustSummary[]}>("illust.series", {seriesId});
  return reply.items.map(item => mapIllustSummary(item, ""));
}

export async function fetchArtworkDetail(art: LivePtiloArtwork) {
  const method = "illustration.detail";
  const raw = await PtiloArtworkFacade.illustrationDetail(art.illustId);
  return mapArtworkDetail(art, decodeReply<ArtworkDetailReply>(method, raw));
}

export async function fetchArtworkComments(art: LivePtiloArtwork) {
  const method = "illustration.comments";
  const raw = await PtiloArtworkFacade.illustrationComments(art.illustId);
  const rows = decodeReply<RawComment[]>(method, raw);
  if (!Array.isArray(rows)) throw new Error("评论格式错误");
  return rows.map((c, idx) => ({
    id: String(c.id ?? "c-" + idx),
    author: c.userName || c.user?.name || c.author || "Pixiv 用户",
    timestamp: (c.date || c.timestamp || "").slice(0, 16),
    text: (c.comment || c.text || "").trim(),
  }));
}

function detailCount(count: number | undefined, length: number) {
  return Math.min(200, Math.max(1, Math.trunc(count || 1), length));
}

export function buildBaseDetailData(art: LivePtiloArtwork): PtiloArtworkDetailData {
  // A bundled feed placeholder must never stand in for an unrelated live work.
  const cover = typeof art.cover === "string" || !art.previewUrl ? art.cover : undefined;
  return {
    id: art.id,
    title: art.title,
    artistName: art.artistName,
    artistHandle: art.authorId > 0 ? `ID ${art.authorId}` : `@${art.artistName}`,
    artistInitial: Array.from(art.artistName)[0] ?? "画",
    artistAccentHex: art.artistRelation === "followed" ? "#3186FF" : "#00B853",
    pixivUserId: art.authorId > 0 ? String(art.authorId) : undefined,
    seriesTitle: art.seriesTitle,
    pageCount: detailCount(art.pageCount, art.pageUrls.length),
    likes: undefined,
    bookmarks: art.bookmarkCount,
    views: art.totalViews,
    resolution:
      art.width > 0 && art.height > 0 ? `${art.width}×${art.height}` : "加载中",
    publishDate: art.createDate ? art.createDate.slice(0, 10) : "Pixiv",
    sourceLabel: art.sourceLabel,
    description: "",
    pageColors: ["#3E513B", "#2C4E5A", "#4A5B2A"],
    pageImages: cover ? [cover] : undefined,
    tags: (art.tags ?? []).map((t) => ({
      label: t.name,
      tone: t.kind === "favorite" ? "favorite" : "normal",
    })),
    comments: [],
  };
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

export function encodeSettingValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) || (value !== null && typeof value === "object")) {
    return JSON.stringify(value);
  }
  return String(value);
}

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

function argbToHex(argb: number, fallback: string): string {
  if (!Number.isFinite(argb) || argb === 0) return fallback;
  const rgb = (argb >>> 0) & 0xffffff;
  return `#${rgb.toString(16).padStart(6, "0").toUpperCase()}`;
}

export function normalizeWorkspaceRecord(raw: Record<string, unknown>): WorkspaceDefRecord {
  const nav = raw.navigation && typeof raw.navigation === "object"
    ? (raw.navigation as Record<string, unknown>)
    : {};
  const prefs = raw.preferences && typeof raw.preferences === "object"
    ? (raw.preferences as Record<string, unknown>)
    : {};
  const id = String(raw.id ?? "ptilo");
  let name = String(raw.name ?? "Pixiv");
  let icon = String(raw.icon ?? "PX");
  if (id === "ptilo" && name.trim().toLowerCase() === "ptilo") {
    name = "Pixiv";
    if (icon.trim().toUpperCase() === "PT") icon = "PX";
  }
  const providers = Array.isArray(raw.providers)
    ? (raw.providers as WorkspaceProviderBinding[]).filter((p) => p && typeof p === "object")
    : [];
  const enabledInstances = providers
    .filter((p) => p.enabled !== false)
    .map((p) => String(p.instanceId ?? "").trim())
    .filter(Boolean);
  const isSingleSite = enabledInstances.length <= 1;
  const isStandaloneSite = (id === "telegram" || id === "x") && providers.length === 0;
  const accentColorArgb = Number(prefs.accentColorArgb ?? raw.accentColorArgb ?? 0) || 0;
  const accentColorHex = argbToHex(
    accentColorArgb,
    id === "ptilo" ? "#3186FF" : id === "booruflow" ? "#00B853" : "#FFCA00",
  );
  const badgeText = isSingleSite
    ? (isStandaloneSite ? (id === "telegram" ? "消息" : "社交") : id === "ptilo" ? "Pixiv" : "单站")
    : `${enabledInstances.length}源`;

  return {
    id,
    name,
    icon,
    subtitle: String(raw.subtitle ?? ""),
    providers,
    features: Array.isArray(raw.features) ? raw.features.map(String) : [],
    visibleTabNames: Array.isArray(nav.visibleTabNames) ? nav.visibleTabNames.map(String) : [],
    homeTabName: String(nav.homeTabName ?? "RECOMMEND"),
    defaultGalleryScope: String(prefs.defaultGalleryScope ?? "ALL_ENABLED"),
    defaultSearchInstanceId:
      typeof prefs.defaultSearchInstanceId === "string" ? prefs.defaultSearchInstanceId : undefined,
    accentColorArgb,
    accentColorHex,
    badgeText,
    builtIn: raw.builtIn === true,
    pinned: raw.pinned === true,
    lastUsedAt: Number(raw.lastUsedAt ?? 0) || 0,
    isSingleSite,
    isStandaloneSite,
  };
}

function normalizeWorkspaceRegistryPayload(data: Record<string, unknown>): WorkspaceRegistryPayload {
  const rawAll = Array.isArray(data.workspaces) ? data.workspaces : [];
  const workspaces = rawAll
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === "object"))
    .map(normalizeWorkspaceRecord);
  const rawOrdered = Array.isArray(data.orderedWorkspaces) ? data.orderedWorkspaces : [];
  const orderedWorkspaces = rawOrdered.length > 0
    ? rawOrdered
        .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === "object"))
        .map(normalizeWorkspaceRecord)
    : workspaces;
  return {
    activeWorkspaceId: String(data.activeWorkspaceId ?? workspaces[0]?.id ?? "ptilo"),
    workspaces,
    orderedWorkspaces,
    categoryOrder: Array.isArray(data.categoryOrder) ? data.categoryOrder.map(String) : [],
    hiddenSiteKeys: Array.isArray(data.hiddenSiteKeys) ? data.hiddenSiteKeys.map(String) : [],
  };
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
  const data = await dispatchRpc<Record<string, unknown>>("workspace.switch", { workspaceId });
  return normalizeWorkspaceRegistryPayload(data ?? {});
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
