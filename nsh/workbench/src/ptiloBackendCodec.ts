/**
 * Pure wire-format codec, envelope decoding, error normalization,
 * URL/parameter helpers, and domain types for `ptiloBackend.ts`.
 */

import type { ImageAsset } from "nsh";
import type { PtiloOverlayArtworkData } from "../../packages/venire-ui/src/components/cards";
import {
  createMediaDescriptor,
  type VenireMediaDescriptor,
  type VenireMediaKind,
} from "../../packages/venire-ui/src/components/detail/media_playback_session";
import type { PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail/detail_tokens";

export interface LivePtiloArtwork extends PtiloOverlayArtworkData {
  readonly illustId: number;
  readonly isManga?: boolean;
  readonly novelId?: number;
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
  readonly sourceId?: string;
  readonly translatedTitle?: string;
  readonly translatedArtistName?: string;
  readonly sourceLabel: string;
  readonly isBookmarked: boolean;
  readonly authorFollowed: boolean;
  /** Raw provider file type hint (e.g. "ugoira", "video", "mp4", "webm"). */
  readonly primaryFileType?: string;
  /** Normalized primary media kind for Detail & Reader playback. */
  readonly mediaKind?: VenireMediaKind;
  /** Optional explicit per-page media descriptors (e.g. Telegram Quill, Skwir, multi-media posts). */
  readonly mediaItems?: readonly VenireMediaDescriptor[];
}

/** Match cardCarouselUrlsFor without changing page numbers or fetching originals eagerly. */
export function artworkPreviewCovers(art: LivePtiloArtwork): readonly (string | ImageAsset)[] {
  const previews = art.pagePreviewUrls ?? [];
  const pages = art.pageUrls ?? [];
  const cover = typeof art.cover === "string" ? art.cover : art.previewUrl || art.cover;
  if (art.isAnimatedGif || art.mediaKind === "video" || art.mediaKind === "ugoira") return [cover];
  const result: (string | ImageAsset)[] = [cover || previews[0] || pages[0]];
  const count = Math.min(200, Math.max(previews.length, pages.length));
  for (let i = 1; i < count; i++) {
    const item = art.mediaItems?.[i];
    const src = previews[i]?.trim() || item?.posterUrl ||
      (item && (item.kind !== "image" || item.needsProbe) ? undefined : pages[i]?.trim());
    // Keep the preview index aligned with the original even on mixed media.
    if (!src) break;
    result.push(src);
  }
  return result;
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

export interface FetchFeedOptions {
  readonly accountId?: number;
  readonly refresh?: boolean;
  readonly onEnter?: boolean;
  readonly restore?: boolean;
  readonly batchId?: string;
  readonly offset?: number;
  readonly continueHistory?: boolean;
  readonly cursor?: string | null;
  readonly novelCursor?: string | null;
  readonly restrict?: string;
}

export type RpcDispatcher = <T = unknown>(
  method: string,
  params?: Record<string, unknown>,
) => Promise<T>;

export interface RawTagDetail {
  name?: string;
  translatedName?: string | null;
}

export interface RawIllustSummary {
  sourceId?: string;
  id?: number | string;
  title?: string;
  authorId?: number | string;
  authorFollowed?: boolean | null;
  translatedTitle?: string | null;
  translatedArtistName?: string | null;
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

export interface RawBooruPost {
  id?: string | number;
  nativeId?: string | number;
  title?: string;
  author?: string;
  translatedTitle?: string | null;
  translatedArtistName?: string | null;
  authorName?: string;
  artist?: string;
  originalUrl?: string;
  previewUrl?: string;
  sampleUrl?: string;
  fileUrl?: string;
  width?: number;
  height?: number;
  score?: number;
  totalBookmarks?: number;
  tags?: string[];
  rating?: string;
  isR18?: boolean;
  sourceId?: string;
  publishedAt?: string | null;
  primaryFileType?: string;
  mimeType?: string;
  contentType?: string;
  mediaHeaders?: Record<string,string>;
  pageUrls?: string[];
  attachments?: { id?: string | number; name?: string; url?: string; kind?: string;
    previewOnly?: boolean; previewUrl?: string; mimeType?: string; contentType?: string }[];
}

export function normalizeBooruSourceKey(raw: string): string {
  const lowered = raw.trim().toLowerCase();
  if (lowered === "yande.re") return "yandere";
  if (lowered === "konachan.net") return "konachan";
  if (lowered === "konachan.com") return "konachan_com";
  return lowered.replace(/^booru\./, "").replace(/^prisma\./, "");
}

export function canonicalBooruArtworkId(
  sourceIdOrLabel: string,
  nativeId: string | number,
): string {
  return `booru:${normalizeBooruSourceKey(sourceIdOrLabel)}:${String(nativeId).trim()}`;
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

export interface RawNovelSummary {
  sourceId?: string;
  id?: number | string;
  title?: string;
  caption?: string;
  authorId?: number | string;
  authorFollowed?: boolean | null;
  translatedTitle?: string | null;
  translatedArtistName?: string | null;
  authorName?: string;
  authorAvatarUrl?: string;
  totalBookmarks?: number;
  totalViews?: number;
  isBookmarked?: boolean;
  isAi?: boolean;
  isR18?: boolean;
  tags?: readonly (string | { name?: string; translatedName?: string | null })[];
  tagDetails?: RawTagDetail[];
  coverUrl?: string;
  imageUrl?: string;
  previewUrl?: string;
  seriesId?: number | null;
  seriesTitle?: string | null;
  createDate?: string;
  textLength?: number;
}

export interface RawTrendingTag {
  tag?: string;
  translatedName?: string | null;
  previewUrl?: string;
  workId?: number | string;
  workTitle?: string;
}

export interface RawComment {
  userId?: number;
  parentCommentId?: number | null;
  id?: number | string;
  comment?: string;
  text?: string;
  date?: string;
  timestamp?: string;
  user?: { name?: string };
  userName?: string;
  author?: string;
}

export interface ArtworkDetailReply {
  summary: RawIllustSummary;
  pageSlots?: string[];
  pageUrls?: string[];
  caption?: string;
}

export function decodeReply<T>(method: string, raw: string): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    if (method.startsWith("translation.")) throw new Error("Invalid translation response");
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
      const error = new Error(msg);
      if (typeof errObj?.code === "string") Object.assign(error, {code:errObj.code});
      throw error;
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
  return `file://${localPath.split("/").map(encodeURIComponent).join("/")}`;
}

export function mapIllustSummary(
  raw: RawIllustSummary,
  fallbackCover: string | ImageAsset,
  rankIndex?: number,
  imageCache?: ReadonlyMap<string, string>,
): LivePtiloArtwork {
  const numId = Number(raw.id ?? 0);
  const authorId = Number(raw.authorId ?? 0);
  const previewUrl = (raw.previewUrl ?? raw.pagePreviewUrls?.[0] ?? raw.pageUrls?.[0] ?? "").trim();
  const cachedCover = previewUrl ? imageCache?.get(previewUrl) : undefined;
  const tagChips =
    Array.isArray(raw.tagDetails) && raw.tagDetails.length > 0
      ? raw.tagDetails
          .map((t) => {
            const name = (t.name || t.translatedName || "").trim();
            const translated = (t.translatedName || "").trim();
            return name
              ? { name, ...(translated && translated !== name ? { label: translated } : {}) }
              : null;
          })
          .filter((t): t is { name: string; label?: string } => Boolean(t))
          .slice(0, 10)
      : (raw.tags ?? [])
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 10)
          .map((name) => ({ name }));

  const isUgoira = raw.type === "ugoira";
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
    ...(raw.type === "manga" ? {isManga: true} : {}),
    isAnimatedGif: isUgoira,
    primaryFileType: isUgoira ? "ugoira" : undefined,
    mediaKind: isUgoira ? "ugoira" : "image",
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
    sourceId: raw.sourceId?.trim() || "pixiv",
    translatedTitle: raw.translatedTitle?.trim() || undefined,
    translatedArtistName: raw.translatedArtistName?.trim() || undefined,
    sourceLabel: "Pixiv",
    isBookmarked: Boolean(raw.isBookmarked),
    authorFollowed: Boolean(raw.authorFollowed),
  };
}

export function mapNovelSummary(
  raw: RawNovelSummary,
  fallbackCover: string | ImageAsset,
  imageCache?: ReadonlyMap<string, string>,
): LivePtiloArtwork {
  const numId = Number(raw.id ?? 0);
  const authorId = Number(raw.authorId ?? 0);
  const previewUrl = (raw.coverUrl ?? raw.imageUrl ?? raw.previewUrl ?? "").trim();
  const cachedCover = previewUrl ? imageCache?.get(previewUrl) : undefined;
  const tagChips =
    Array.isArray(raw.tagDetails) && raw.tagDetails.length > 0
      ? raw.tagDetails
          .map((t) => {
            const name = (t.name || t.translatedName || "").trim();
            const translated = (t.translatedName || "").trim();
            return name
              ? { name, ...(translated && translated !== name ? { label: translated } : {}) }
              : null;
          })
          .filter((t): t is { name: string; label?: string } => Boolean(t))
          .slice(0, 10)
      : (raw.tags ?? [])
          .map((t) => {
            if (typeof t === "string") {
              const name = t.trim();
              return name ? { name } : null;
            }
            const name = (t?.name || t?.translatedName || "").trim();
            const translated = (t?.translatedName || "").trim();
            return name
              ? { name, ...(translated && translated !== name ? { label: translated } : {}) }
              : null;
          })
          .filter((t): t is { name: string; label?: string } => Boolean(t))
          .slice(0, 10);

  return {
    id: `novel:${numId}`,
    illustId: 0,
    novelId: numId,
    authorId,
    title: (raw.title || `小说 #${numId}`).trim(),
    artistName: (raw.authorName || "未知作者").trim(),
    artistRelation: raw.authorFollowed ? "followed" : "neutral",
    bookmarkCount: Number(raw.totalBookmarks ?? 0),
    cover: cachedCover ?? fallbackCover,
    previewUrl,
    pageUrls: previewUrl ? [previewUrl] : [],
    pagePreviewUrls: previewUrl ? [previewUrl] : [],
    pageCount: 1,
    isR18: Boolean(raw.isR18),
    isAi: Boolean(raw.isAi),
    hasSeries: Boolean(raw.seriesId || raw.seriesTitle),
    seriesId: raw.seriesId ?? undefined,
    seriesTitle: raw.seriesTitle ?? undefined,
    tags: tagChips,
    width: 0,
    height: 0,
    totalViews: Number(raw.totalViews ?? 0),
    createDate: raw.createDate ?? "",
    sourceId: raw.sourceId?.trim() || "pixiv",
    translatedTitle: raw.translatedTitle?.trim() || undefined,
    translatedArtistName: raw.translatedArtistName?.trim() || undefined,
    sourceLabel: "Pixiv Novel",
    isBookmarked: Boolean(raw.isBookmarked),
    authorFollowed: Boolean(raw.authorFollowed),
    mediaKind: "image",
  };
}

export function mapBooruPost(
  raw: RawBooruPost,
  sourceLabel: string,
  fallbackCover: string | ImageAsset,
  imageCache?: ReadonlyMap<string, string>,
): LivePtiloArtwork {
  const nativeId = String(raw.nativeId ?? raw.id ?? "").trim();
  const sourceKey = normalizeBooruSourceKey(raw.sourceId || sourceLabel);
  const originalUrl = (raw.originalUrl || raw.fileUrl || "").trim();
  const attachments = raw.attachments ?? [];
  const rejected = new Set(attachments.filter(a=>a.previewOnly || /^(audio|archive|link|other)$/i.test(a.kind ?? "")).map(a=>a.url));
  // Keep provider order. Some sources repeat the primary file in attachments.
  const files = attachments.map(a=>a.url ?? "").filter(url=>url && !rejected.has(url));
  const pages = raw.pageUrls ?? [];
  const originals = [...new Set([
    ...(files.every(url=>pages.includes(url)) ? pages : [...files, ...pages]),
    originalUrl,
  ].map(url=>url.trim()).filter(url=>url && !rejected.has(url)))];
  const artworkId = nativeId;
  const mediaItems = originals.map((src,i) => {
    const file = attachments.find(a=>a.url===src);
    const primary = src===originalUrl || (!originalUrl && i===0);
    const poster = file?.previewUrl || (primary ? raw.previewUrl || raw.sampleUrl : undefined);
    const identity = file?.id ?? (file?.name && attachments.filter(a=>a.name===file.name).length===1 ? file.name : undefined);
    return { postId:nativeId, ...createMediaDescriptor({
      src, posterUrl:poster===src ? undefined : poster, headers:raw.mediaHeaders,
      hints:{ siteKey:sourceKey, primaryFileType:file?.kind || (primary ? raw.primaryFileType : undefined),
        mimeType:file?.mimeType || file?.contentType || (primary ? raw.mimeType || raw.contentType : undefined) },
      fallbackId:nativeId ? `${artworkId}:${identity == null ? "p"+i : "file:"+identity}` : undefined,
    }) };
  });
  const previewUrl = (mediaItems[0]?.posterUrl || (mediaItems[0]?.kind==="image" && !mediaItems[0]?.needsProbe ?
    originals[0] : undefined) || (!originals.length ? raw.previewUrl || raw.sampleUrl : "") || "").trim();
  const cachedCover = previewUrl ? imageCache?.get(previewUrl) : undefined;
  const tags = (raw.tags ?? []).slice(0, 6).map((name) => ({ name }));
  const bookmarkCount = Number(raw.totalBookmarks ?? raw.score ?? 0);
  const mediaKind = mediaItems[0]?.kind ?? "image";

  return {
    id: canonicalBooruArtworkId(sourceKey, nativeId),
    sourceId: sourceKey,
    translatedTitle: raw.translatedTitle?.trim() || undefined,
    translatedArtistName: raw.translatedArtistName?.trim() || undefined,
    illustId: Number(nativeId) || 0,
    authorId: 0,
    title: (raw.title || tags[0]?.name || `${sourceLabel} #${nativeId}`).trim(),
    artistName: (raw.authorName || raw.artist || raw.author || sourceLabel).trim(),
    artistRelation: "neutral",
    bookmarkCount,
    cover: cachedCover ?? fallbackCover,
    previewUrl,
    pageUrls: originals.length ? originals : previewUrl ? [previewUrl] : [],
    originalFileUrls: originals,
    pagePreviewUrls: mediaItems.map(item => item.posterUrl ?? ""),
    mediaItems,
    pageCount: Math.max(1, originals.length),
    isAnimatedGif: mediaKind === "video" || mediaKind === "ugoira",
    primaryFileType: raw.primaryFileType,
    mediaKind,
    isR18: isExternalRatingR18(raw),
    tags,
    width: Number(raw.width ?? 0),
    height: Number(raw.height ?? 0),
    totalViews: 0,
    createDate: raw.publishedAt ?? "",
    sourceLabel,
    isBookmarked: false,
    authorFollowed: false,
  };
}

export function isCloudRecommendationPlaceholder(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const rec = raw as Record<string, unknown>;
  return rec.__cloudPlaceholder === true || rec.placeholder === true || rec.isPlaceholder === true;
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

function detailCount(count: number | undefined, length: number) {
  return Math.min(200, Math.max(1, Math.trunc(count || 1), length));
}

export function buildArtworkMediaItems(
  art: LivePtiloArtwork,
  overrideSlots?: readonly string[],
  overrideIsUgoira?: boolean,
): readonly VenireMediaDescriptor[] {
  if (art.mediaItems && !overrideSlots?.length) {
    return art.mediaItems;
  }
  const siteKey = art.sourceLabel.trim().toLowerCase();
  const isPixiv = siteKey === "pixiv";
  const isUgoira =
    Boolean(overrideIsUgoira) ||
    art.mediaKind === "ugoira" ||
    art.primaryFileType === "ugoira" ||
    (Boolean(art.isAnimatedGif) && isPixiv && art.illustId > 0);
  const sourceUrls =
    overrideSlots && overrideSlots.length > 0
      ? overrideSlots
      : art.originalFileUrls && art.originalFileUrls.length > 0
        ? art.originalFileUrls
        : art.pageUrls;
  const coverPoster =
    typeof art.cover === "string" && art.cover.trim().length > 0
      ? art.cover.trim()
      : art.previewUrl || undefined;
  if (isUgoira) {
    const primarySrc = sourceUrls[0] || art.previewUrl || coverPoster || "";
    return [
      createMediaDescriptor({
        src: primarySrc,
        posterUrl: art.pagePreviewUrls[0] || coverPoster,
        hints: {
          isUgoira: true,
          primaryFileType: "ugoira",
          ugoiraIllustId: art.illustId > 0 ? art.illustId : undefined,
          siteKey,
        },
        fallbackId: art.id,
        width: art.width > 0 ? art.width : undefined,
        height: art.height > 0 ? art.height : undefined,
      }),
    ];
  }
  const count = Math.max(sourceUrls.length, art.pagePreviewUrls.length);
  if (count === 0) return [];
  return Array.from({ length: count }, (_, i) => {
    const src = (sourceUrls[i] ?? "").trim();
    const poster =
      art.pagePreviewUrls[i]?.trim() || (i === 0 ? coverPoster : undefined);
    return createMediaDescriptor({
      src,
      posterUrl: poster && poster !== src ? poster : undefined,
      hints: {
        primaryFileType: i === 0 ? art.primaryFileType : undefined,
        siteKey,
      },
      fallbackId: `${art.id}:p${i}`,
      width: i === 0 && art.width > 0 ? art.width : undefined,
      height: i === 0 && art.height > 0 ? art.height : undefined,
    });
  });
}

export function buildBaseDetailData(art: LivePtiloArtwork): PtiloArtworkDetailData {
  // A bundled feed placeholder must never stand in for an unrelated live work.
  const cover = typeof art.cover === "string" || !art.previewUrl ? art.cover : undefined;
  const mediaItems = buildArtworkMediaItems(art);
  const isUgoira = mediaItems.some((m) => m.kind === "ugoira");
  const ugoiraIllustId = isUgoira && art.illustId > 0 ? art.illustId : undefined;
  return {
    id: art.id,
    title: art.title,
    artistName: art.artistName,
    artistHandle: art.authorId > 0 ? `ID ${art.authorId}` : `@${art.artistName}`,
    artistInitial: Array.from(art.artistName)[0] ?? "画",
    artistAccentHex: art.artistRelation === "followed" ? "#3186FF" : "#00B853",
    pixivUserId: art.authorId > 0 ? String(art.authorId) : undefined,
    seriesTitle: art.seriesTitle,
    pageCount: detailCount(art.pageCount, Math.max(art.pageUrls.length, mediaItems.length)),
    likes: undefined,
    bookmarks: art.bookmarkCount,
    views: art.totalViews,
    resolution:
      art.width > 0 && art.height > 0 ? `${art.width}×${art.height}` : "加载中",
    publishDate: art.createDate ? art.createDate.slice(0, 10) : "—",
    sourceLabel: art.sourceLabel,
    sourceId: art.sourceId,
    translatedTitle: art.translatedTitle,
    translatedArtistName: art.translatedArtistName,
    description: "",
    pageColors: ["#3E513B", "#2C4E5A", "#4A5B2A"],
    pageImages: cover ? [cover] : undefined,
    mediaItems: mediaItems.length > 0 ? mediaItems : undefined,
    isUgoira,
    ugoiraIllustId,
    tags: (art.tags ?? []).map((t) => ({
      label: t.name,
      translatedLabel: t.label,
      tone: t.kind === "favorite" ? "favorite" : "normal",
    })),
    comments: [],
  };
}

export function mapArtworkDetail(art: LivePtiloArtwork, result: ArtworkDetailReply) {
  const summary = result?.summary;
  if (!summary || Number(summary.id) !== art.illustId) throw new Error("作品 ID 不匹配");
  // Rust compacts pageUrls (and previews), while pageSlots retains missing positions.
  const slots = [result.pageSlots, result.pageUrls, summary.pageUrls, art.pageUrls]
    .find((urls) => Array.isArray(urls) && urls.length > 0) ?? [];
  if (slots.some((url) => typeof url !== "string")) throw new Error("图片地址格式错误");
  const isUgoira = summary.type === "ugoira" || Boolean(art.isAnimatedGif);
  const base = buildBaseDetailData(art);
  const mediaItems = buildArtworkMediaItems(art, slots, isUgoira);
  const width = Number(summary.width ?? art.width);
  const height = Number(summary.height ?? art.height);
  const artist = summary.authorName?.trim() || art.artistName;
  const tags = summary.tagDetails?.length
    ? summary.tagDetails.map((t) => ({label: t.name?.trim() ?? "", translatedLabel: t.translatedName?.trim() || undefined}))
    : summary.tags?.map((name) => ({label: name.trim()}));
  const data: PtiloArtworkDetailData = {
    ...base,
    sourceId: summary.sourceId?.trim() || base.sourceId,
    translatedTitle: summary.translatedTitle?.trim() || base.translatedTitle,
    translatedArtistName: summary.translatedArtistName?.trim() || base.translatedArtistName,
    readerSlots: slots,
    mediaItems: mediaItems.length > 0 ? mediaItems : base.mediaItems,
    isUgoira,
    ugoiraIllustId: isUgoira && art.illustId > 0 ? art.illustId : base.ugoiraIllustId,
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

export function encodeSettingValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) || (value !== null && typeof value === "object")) {
    return JSON.stringify(value);
  }
  return String(value);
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

export function normalizeWorkspaceRegistryPayload(data: Record<string, unknown>): WorkspaceRegistryPayload {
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
