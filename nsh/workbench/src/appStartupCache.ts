/**
 * Startup cache persistence for the NSH workbench shell.
 *
 * Persists per-tab feed snapshots and trending tags inside Rust's physically
 * isolated L1/L2 disk cache (`<freya_home>/projects/ptilo/cache/nsh_rpc_cache/`)
 * so startup & tab switches hydrate immediately without polluting `ptilo_settings_kv`
 * (which is exported for cloud sync).
 */

import {
  fetchSetting,
  type FeedTabKey,
  type LivePtiloArtwork,
  type LiveTrendingTag,
} from "./ptiloBackend";
import { readPersistentCache, writePersistentCache } from "./rpcCache";

const LEGACY_STARTUP_CACHE_KEY = "nsh.startupCache.v1";
const CACHE_SCOPE = "startup";
const CACHE_KEY = "shell.v2";
const STARTUP_TTL_MS = 30 * 60_000;
const STARTUP_STALE_TTL_MS = 30 * 24 * 60 * 60_000;
const MAX_CACHED_ARTWORKS = 40;
const MAX_CACHED_TAGS = 8;
const FEED_TAB_KEYS: readonly FeedTabKey[] = [
  "recommend",
  "discover",
  "following",
  "ranking",
  "library",
];

export interface AppStartupCacheSnapshot {
  readonly version: 1 | 2;
  readonly savedAt: number;
  readonly artworks: readonly LivePtiloArtwork[];
  readonly artworksByTab?: Partial<Record<FeedTabKey, readonly LivePtiloArtwork[]>>;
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
    mediaItems: item.mediaItems?.map(({ headers, ...descriptor }) => descriptor),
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

function normalizeSnapshot(parsed: Partial<AppStartupCacheSnapshot> | null): AppStartupCacheSnapshot | null {
  if (!parsed || typeof parsed !== "object") return null;

  const artworks = Array.isArray(parsed.artworks)
    ? parsed.artworks.filter(isValidArtworkRecord).slice(0, MAX_CACHED_ARTWORKS).map(sanitizeArtwork)
    : [];
  const artworksByTab: Partial<Record<FeedTabKey, readonly LivePtiloArtwork[]>> = {};
  if (parsed.artworksByTab && typeof parsed.artworksByTab === "object") {
    for (const tab of FEED_TAB_KEYS) {
      const list = (parsed.artworksByTab as Record<string, unknown>)[tab];
      if (Array.isArray(list) && list.length > 0) {
        const clean = list
          .filter(isValidArtworkRecord)
          .slice(0, MAX_CACHED_ARTWORKS)
          .map(sanitizeArtwork);
        if (clean.length > 0) artworksByTab[tab] = clean;
      }
    }
  }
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

  if (
    artworks.length === 0 &&
    Object.keys(artworksByTab).length === 0 &&
    trendingTags.length === 0
  ) {
    return null;
  }

  return {
    version: 2,
    savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : 0,
    artworks,
    artworksByTab,
    trendingTags,
    bookmarkedIds,
    followedArtists,
    feedSourceBadge: typeof parsed.feedSourceBadge === "string" ? parsed.feedSourceBadge : "",
    recommendBatchId: typeof parsed.recommendBatchId === "string" ? parsed.recommendBatchId : null,
  };
}

export async function fetchStartupCache(): Promise<AppStartupCacheSnapshot | null> {
  try {
    const diskHit = readPersistentCache<Partial<AppStartupCacheSnapshot>>(CACHE_SCOPE, CACHE_KEY);
    if (diskHit.hit) {
      const normalized = normalizeSnapshot(diskHit.value);
      if (normalized) return normalized;
    }

    // One-time read fallback for users upgrading from legacy settings-based startup cache.
    const raw = await fetchSetting(LEGACY_STARTUP_CACHE_KEY);
    if (!raw || raw.trim().length === 0) return null;
    const parsed = JSON.parse(raw) as Partial<AppStartupCacheSnapshot> | null;
    const normalized = normalizeSnapshot(parsed);
    if (normalized) {
      writePersistentCache(CACHE_SCOPE, CACHE_KEY, normalized, STARTUP_TTL_MS, STARTUP_STALE_TTL_MS);
    }
    return normalized;
  } catch {
    return null;
  }
}

export async function saveStartupCache(
  snapshot: Omit<AppStartupCacheSnapshot, "version" | "savedAt">,
): Promise<void> {
  const sanitizedByTab: Partial<Record<FeedTabKey, readonly LivePtiloArtwork[]>> = {};
  if (snapshot.artworksByTab) {
    for (const tab of FEED_TAB_KEYS) {
      const list = snapshot.artworksByTab[tab];
      if (Array.isArray(list) && list.length > 0) {
        sanitizedByTab[tab] = list.slice(0, MAX_CACHED_ARTWORKS).map(sanitizeArtwork);
      }
    }
  }
  const payload: AppStartupCacheSnapshot = {
    version: 2,
    savedAt: Date.now(),
    artworks: snapshot.artworks.slice(0, MAX_CACHED_ARTWORKS).map(sanitizeArtwork),
    artworksByTab: sanitizedByTab,
    trendingTags: snapshot.trendingTags.slice(0, MAX_CACHED_TAGS).map(sanitizeTrendingTag),
    bookmarkedIds: Array.from(new Set(snapshot.bookmarkedIds)),
    followedArtists: Array.from(new Set(snapshot.followedArtists)),
    feedSourceBadge: snapshot.feedSourceBadge,
    recommendBatchId: snapshot.recommendBatchId,
  };
  writePersistentCache(CACHE_SCOPE, CACHE_KEY, payload, STARTUP_TTL_MS, STARTUP_STALE_TTL_MS);
}
