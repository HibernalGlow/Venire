/**
 * Real Rust-backed RPC client for the Ptilo Artist Detail Workspace (`_PtiloArtistWorkspace`).
 * Mirrors `vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace.dart` RPC calls 1:1.
 */

import type {
  ArtistMangaSeriesGroup,
  ArtistNovelItem,
  ArtistNovelSeriesGroup,
  PtiloArtistProfileData,
  PtiloArtistTagFacet,
  RelatedArtistSummary,
} from "../../packages/venire-ui/src/components/detail";
import { dispatchRpc, getImageUrlCache, type LivePtiloArtwork } from "./ptiloBackend";
import { mapIllustSummary, type RawIllustSummary } from "./ptiloBackendCodec";

export interface ArtistBundleResult {
  readonly profile: PtiloArtistProfileData | null;
  readonly avatarUrl?: string;
  readonly backgroundImageUrl?: string;
  readonly isFollowed: boolean;
  readonly illusts: readonly LivePtiloArtwork[];
  readonly nextIllustCursor?: string | null;
}

export interface ArtistWorksPageResult {
  readonly items: readonly LivePtiloArtwork[];
  readonly nextCursor?: string | null;
}

export interface ArtistNovelsResult {
  readonly novels: readonly ArtistNovelItem[];
  readonly series: readonly ArtistNovelSeriesGroup[];
}

interface RawUserProfile {
  id?: number | string;
  name?: string;
  account?: string;
  region?: string;
  comment?: string;
  isFollowed?: boolean;
  is_followed?: boolean;
  isPremium?: boolean;
  is_premium?: boolean;
  profileImageUrl?: string;
  avatarUrl?: string;
  backgroundImageUrl?: string;
  background_image_url?: string;
  totalIllusts?: number;
  totalManga?: number;
  totalNovels?: number;
  totalFollowUsers?: number;
  totalIllustBookmarksPublic?: number;
  twitterAccount?: string;
  webpage?: string;
}

interface RawNovelItem {
  id?: number | string;
  title?: string;
  imageUrl?: string;
  coverUrl?: string;
  seriesId?: number | null;
  seriesTitle?: string | null;
  tags?: readonly (string | { name?: string })[];
}

interface RawRelatedArtist {
  id?: number | string;
  userId?: number | string;
  name?: string;
  account?: string;
  avatarUrl?: string;
  profileImageUrl?: string;
  isFollowed?: boolean;
  sharedTags?: readonly string[];
  sampleUrls?: readonly string[];
  illusts?: readonly { previewUrl?: string; imageUrl?: string }[];
}

export function parsePixivUserId(raw: string | number): number | null {
  const clean = String(raw).replace(/^artist:/, "").replace(/^pixiv:/, "").trim();
  const n = Number.parseInt(clean, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function mapRawWork(raw: RawIllustSummary): LivePtiloArtwork {
  return mapIllustSummary(raw, raw.previewUrl ?? "", undefined, getImageUrlCache());
}

function toProfileData(raw?: RawUserProfile | null): PtiloArtistProfileData | null {
  if (!raw) return null;
  const id = parsePixivUserId(raw.id ?? 0) ?? 0;
  return {
    id,
    name: raw.name?.trim() || `画师 ${id}`,
    account: raw.account,
    region: raw.region,
    comment: raw.comment,
    twitterAccount: raw.twitterAccount,
    webpage: raw.webpage,
    isPremium: Boolean(raw.isPremium ?? raw.is_premium),
    totalIllusts: raw.totalIllusts ?? 0,
    totalManga: raw.totalManga ?? 0,
    totalNovels: raw.totalNovels ?? 0,
    totalFollowUsers: raw.totalFollowUsers ?? 0,
    totalIllustBookmarksPublic: raw.totalIllustBookmarksPublic ?? 0,
  };
}

export async function fetchArtistWorkspaceBundle(
  userId: number,
  forceRefresh = false,
): Promise<ArtistBundleResult> {
  const res = await dispatchRpc<{
    profile?: RawUserProfile;
    illusts?: { items?: RawIllustSummary[]; nextCursor?: string | null };
  }>("user.workspace_bundle", { userId, forceRefresh });
  const rawProfile = res?.profile ?? null;
  const illustItems = (res?.illusts?.items ?? []).map(mapRawWork);
  return {
    profile: toProfileData(rawProfile),
    avatarUrl: rawProfile?.profileImageUrl ?? rawProfile?.avatarUrl,
    backgroundImageUrl:
      rawProfile?.backgroundImageUrl ?? rawProfile?.background_image_url,
    isFollowed: Boolean(rawProfile?.isFollowed ?? rawProfile?.is_followed),
    illusts: illustItems,
    nextIllustCursor: res?.illusts?.nextCursor ?? null,
  };
}

export async function fetchArtistIllustrations(
  userId: number,
  cursor?: string | null,
  offset?: number,
): Promise<ArtistWorksPageResult> {
  const res = await dispatchRpc<{
    items?: RawIllustSummary[];
    nextCursor?: string | null;
  }>("user.illustrations", {
    userId,
    limit: 30,
    ...(cursor ? { cursor } : {}),
    ...(offset !== undefined ? { offset } : {}),
  });
  return {
    items: (res?.items ?? []).map(mapRawWork),
    nextCursor: res?.nextCursor ?? null,
  };
}

export async function fetchArtistManga(
  userId: number,
): Promise<ArtistWorksPageResult> {
  const res = await dispatchRpc<{
    items?: RawIllustSummary[];
    nextCursor?: string | null;
  }>("user.manga", { userId, limit: 30 });
  return {
    items: (res?.items ?? []).map(mapRawWork),
    nextCursor: res?.nextCursor ?? null,
  };
}

export async function fetchArtistBookmarks(
  userId: number,
): Promise<ArtistWorksPageResult> {
  const res = await dispatchRpc<{
    items?: RawIllustSummary[];
    nextCursor?: string | null;
  }>("user.bookmarks", { userId, limit: 30 });
  return {
    items: (res?.items ?? []).map(mapRawWork),
    nextCursor: res?.nextCursor ?? null,
  };
}

export async function fetchArtistNovels(
  userId: number,
): Promise<ArtistNovelsResult> {
  const res = await dispatchRpc<{ items?: RawNovelItem[] }>("user.novels", {
    userId,
    limit: 30,
  });
  const novels: ArtistNovelItem[] = (res?.items ?? []).map((n) => ({
    id: String(n.id ?? ""),
    title: n.title?.trim() || "未命名小说",
    coverUrl: n.coverUrl ?? n.imageUrl,
    seriesId: n.seriesId ?? null,
    seriesTitle: n.seriesTitle ?? null,
    tags: (n.tags ?? [])
      .map((t) => (typeof t === "string" ? t : (t.name ?? "")))
      .filter((t) => t.length > 0),
  }));

  const seriesMap = new Map<string, ArtistNovelSeriesGroup>();
  for (const n of novels) {
    const title = n.seriesTitle?.trim();
    if (!title) continue;
    const prev = seriesMap.get(title);
    if (prev) {
      seriesMap.set(title, {
        ...prev,
        chapterCount: prev.chapterCount + 1,
      });
    } else {
      seriesMap.set(title, {
        title,
        seriesId: n.seriesId ?? null,
        chapterCount: 1,
      });
    }
  }

  return { novels, series: Array.from(seriesMap.values()) };
}

export async function fetchRelatedArtists(
  userId: number,
): Promise<readonly RelatedArtistSummary[]> {
  const res = await dispatchRpc<{ items?: RawRelatedArtist[] }>(
    "user.related",
    { userId },
  );
  return (res?.items ?? []).map((u) => {
    const id = String(u.id ?? u.userId ?? "");
    const sampleUrls =
      u.sampleUrls && u.sampleUrls.length > 0
        ? u.sampleUrls
        : (u.illusts ?? [])
            .map((i) => i.previewUrl ?? i.imageUrl ?? "")
            .filter((s) => s.length > 0)
            .slice(0, 3);
    return {
      artistId: id,
      name: u.name?.trim() || `画师 ${id}`,
      account: u.account,
      avatarUrl: u.avatarUrl ?? u.profileImageUrl,
      isFollowed: Boolean(u.isFollowed),
      sharedTags: u.sharedTags,
      sampleUrls,
    };
  });
}

export async function toggleArtistFollowRpc(
  userId: number,
  currentlyFollowed: boolean,
): Promise<boolean> {
  if (currentlyFollowed) {
    await dispatchRpc("user.unfollow", { userId });
    return false;
  }
  await dispatchRpc("user.follow", { userId, restrict: "public" });
  return true;
}

export async function toggleArtistMuteRpc(
  userId: number,
  name: string,
  nextMuted: boolean,
): Promise<boolean> {
  if (nextMuted) {
    await dispatchRpc("mute.user.add", { userId, name });
    return true;
  }
  await dispatchRpc("mute.user.remove", { userId });
  return false;
}

export async function batchKeepWorksRpc(
  artworks: readonly LivePtiloArtwork[],
): Promise<void> {
  for (const art of artworks) {
    await dispatchRpc("keep.toggle", {
      illustId: Number.parseInt(art.id, 10) || art.id,
      title: art.title,
    });
  }
}

export async function batchDownloadWorksRpc(
  artworks: readonly LivePtiloArtwork[],
): Promise<void> {
  for (const art of artworks) {
    await dispatchRpc("download.artwork", {
      illustId: Number.parseInt(art.id, 10) || art.id,
    });
  }
}

export function deriveMangaSeriesGroups(
  works: readonly LivePtiloArtwork[],
): readonly ArtistMangaSeriesGroup[] {
  const map = new Map<string, ArtistMangaSeriesGroup>();
  for (const w of works) {
    const anyWork = w as unknown as {
      seriesId?: number | null;
      seriesTitle?: string | null;
    };
    const title = anyWork.seriesTitle?.trim();
    if (!title) continue;
    const prev = map.get(title);
    if (prev) {
      map.set(title, {
        ...prev,
        workCount: prev.workCount + 1,
        totalPages: prev.totalPages + (w.pageCount || 1),
      });
    } else {
      map.set(title, {
        seriesId: anyWork.seriesId ?? null,
        title,
        workCount: 1,
        totalPages: w.pageCount || 1,
        coverUrl: w.previewUrl || undefined,
      });
    }
  }
  return Array.from(map.values());
}

export function deriveArtistTagFacets(
  works: readonly LivePtiloArtwork[],
): readonly PtiloArtistTagFacet[] {
  const counts = new Map<string, number>();
  for (const w of works) {
    for (const tag of w.tags ?? []) {
      const clean = tag.trim();
      if (!clean) continue;
      counts.set(clean, (counts.get(clean) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([name, count]) => ({ name, count }));
}
