/**
 * Startup cache persistence for the NSH workbench shell.
 *
 * Replaces static placeholder fixtures (`appFallbackData.ts`) with the last
 * successfully loaded feed/tag/state snapshot stored inside Rust's shared
 * `~/.freya/` settings store (`settings.get` / `settings.set`).
 */

import {
  fetchSetting,
  saveSetting,
  type LivePtiloArtwork,
  type LiveTrendingTag,
} from "./ptiloBackend";

const STARTUP_CACHE_KEY = "nsh.startupCache.v1";
const MAX_CACHED_ARTWORKS = 30;
const MAX_CACHED_TAGS = 8;

export interface AppStartupCacheSnapshot {
  readonly version: 1;
  readonly savedAt: number;
  readonly artworks: readonly LivePtiloArtwork[];
  readonly trendingTags: readonly LiveTrendingTag[];
  readonly bookmarkedIds: readonly string[];
  readonly followedArtists: readonly string[];
  readonly feedSourceBadge: string;
  readonly recommendBatchId: string | null;
}

function isUsableImageUri(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (value.startsWith("file://") ||
      value.startsWith("http://") ||
      value.startsWith("https://") ||
      value.startsWith("asset:"))
  );
}

function isDirectRenderableUri(value: unknown): value is string {
  return isUsableImageUri(value) && !value.includes("pximg.net");
}

function sanitizeArtwork(item: LivePtiloArtwork): LivePtiloArtwork {
  const safeCover = isDirectRenderableUri(item.cover)
    ? item.cover
    : isDirectRenderableUri(item.previewUrl)
      ? item.previewUrl
      : "";
  return {
    ...item,
    mediaItems: item.mediaItems?.map(({headers, ...descriptor})=>descriptor),
    cover: safeCover,
    pageUrls: Array.isArray(item.pageUrls) ? item.pageUrls.filter((u) => typeof u === "string") : [],
    pagePreviewUrls: Array.isArray(item.pagePreviewUrls)
      ? item.pagePreviewUrls.filter((u) => typeof u === "string")
      : [],
  };
}

function sanitizeTrendingTag(tag: LiveTrendingTag): LiveTrendingTag {
  const previews = Array.isArray(tag.previews)
    ? tag.previews.filter((p): p is string => isDirectRenderableUri(p))
    : [];
  if (previews.length === 0 && isDirectRenderableUri(tag.previewUrl)) {
    previews.push(tag.previewUrl);
  }
  return {
    ...tag,
    previews,
  };
}

function isValidArtworkRecord(value: unknown): value is LivePtiloArtwork {
  if (!value || typeof value !== "object") return false;
  const rec = value as Record<string, unknown>;
  return typeof rec.id === "string" && rec.id.length > 0 && typeof rec.title === "string";
}

function isValidTrendingTagRecord(value: unknown): value is LiveTrendingTag {
  if (!value || typeof value !== "object") return false;
  const rec = value as Record<string, unknown>;
  return typeof rec.id === "string" && rec.id.length > 0 && typeof rec.zh === "string";
}

export async function fetchStartupCache(): Promise<AppStartupCacheSnapshot | null> {
  try {
    const raw = await fetchSetting(STARTUP_CACHE_KEY);
    if (!raw || raw.trim().length === 0) return null;
    const parsed = JSON.parse(raw) as Partial<AppStartupCacheSnapshot> | null;
    if (!parsed || typeof parsed !== "object") return null;

    const artworks = Array.isArray(parsed.artworks)
      ? parsed.artworks.filter(isValidArtworkRecord).slice(0, MAX_CACHED_ARTWORKS).map(sanitizeArtwork)
      : [];
    const trendingTags = Array.isArray(parsed.trendingTags)
      ? parsed.trendingTags
          .filter(isValidTrendingTagRecord)
          .slice(0, MAX_CACHED_TAGS)
          .map(sanitizeTrendingTag)
      : [];
    const bookmarkedIds = Array.isArray(parsed.bookmarkedIds)
      ? parsed.bookmarkedIds.filter((id): id is string => typeof id === "string" && id.length > 0)
      : [];
    const followedArtists = Array.isArray(parsed.followedArtists)
      ? parsed.followedArtists.filter((name): name is string => typeof name === "string" && name.length > 0)
      : [];

    if (artworks.length === 0 && trendingTags.length === 0) {
      return null;
    }

    return {
      version: 1,
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : 0,
      artworks,
      trendingTags,
      bookmarkedIds,
      followedArtists,
      feedSourceBadge: typeof parsed.feedSourceBadge === "string" ? parsed.feedSourceBadge : "",
      recommendBatchId: typeof parsed.recommendBatchId === "string" ? parsed.recommendBatchId : null,
    };
  } catch {
    return null;
  }
}

export async function saveStartupCache(
  snapshot: Omit<AppStartupCacheSnapshot, "version" | "savedAt">,
): Promise<void> {
  const payload: AppStartupCacheSnapshot = {
    version: 1,
    savedAt: Date.now(),
    artworks: snapshot.artworks.slice(0, MAX_CACHED_ARTWORKS).map(sanitizeArtwork),
    trendingTags: snapshot.trendingTags.slice(0, MAX_CACHED_TAGS).map(sanitizeTrendingTag),
    bookmarkedIds: Array.from(new Set(snapshot.bookmarkedIds)),
    followedArtists: Array.from(new Set(snapshot.followedArtists)),
    feedSourceBadge: snapshot.feedSourceBadge,
    recommendBatchId: snapshot.recommendBatchId,
  };
  await saveSetting(STARTUP_CACHE_KEY, payload);
}
