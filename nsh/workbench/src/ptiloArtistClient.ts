/**
 * Real Rust-backed RPC client for the Ptilo Artist Detail Workspace (`_PtiloArtistWorkspace`).
 * Mirrors `vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace.dart` RPC calls 1:1.
 */

import type { ArtistMangaSeriesGroup } from "../../packages/venire-ui/src/components/detail/ptilo_artist_manga_series_section";
import type { PtiloArtistTagFacet } from "../../packages/venire-ui/src/components/detail/ptilo_artist_related_sheet";
import type {
  ArtistNovelItem,
  ArtistNovelSeriesGroup,
  PtiloArtistProfileData,
  RelatedArtistSummary,
} from "../../packages/venire-ui/src/components/detail";
import {
  dispatchRpc,
  getCachedImageUrl,
  getImageUrlCache,
  type LivePtiloArtwork,
} from "./ptiloBackend";
import { mapIllustSummary, type RawIllustSummary } from "./ptiloBackendCodec";

export interface ArtistBundleResult {
  readonly profile: PtiloArtistProfileData | null;
  readonly avatarUrl?: string;
  readonly backgroundImageUrl?: string;
  readonly isFollowed?: boolean;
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
  totalBookmarks?: number;
  totalViews?: number;
  isBookmarked?: boolean;
  isR18?: boolean;
  isAi?: boolean;
  createDate?: string;
  textLength?: number;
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
  sampleIllustUrls?: readonly string[];
  sampleUrls?: readonly string[];
  works?: readonly { previewUrl?: string; imageUrl?: string }[];
  illusts?: readonly { previewUrl?: string; imageUrl?: string }[];
}

export function parsePixivUserId(raw: string | number): number | null {
  const clean = String(raw).replace(/^artist:/, "").replace(/^pixiv:/, "").trim();
  const n = /^[0-9]+$/.test(clean) ? Number(clean) : 0;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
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
    isFollowed: rawProfile?.isFollowed ?? rawProfile?.is_followed,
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
    items: (res?.items ?? []).map(raw => mapRawWork({...raw, type: raw.type || "manga"})),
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
    totalBookmarks: typeof n.totalBookmarks === "number" ? n.totalBookmarks : undefined,
    totalViews: typeof n.totalViews === "number" ? n.totalViews : undefined,
    isBookmarked: Boolean(n.isBookmarked),
    isR18: Boolean(n.isR18),
    isAi: Boolean(n.isAi),
    createDate: n.createDate,
    textLength: typeof n.textLength === "number" ? n.textLength : undefined,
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
  forceRefresh = false,
): Promise<readonly RelatedArtistSummary[]> {
  const res = await dispatchRpc<{ items?: RawRelatedArtist[] }>(
    "user.related",
    { userId, ...(forceRefresh ? { forceRefresh: true } : {}) },
  );
  return (res?.items ?? []).map((u) => {
    const id = String(u.id ?? u.userId ?? "");
    const rawAvatar = (u.avatarUrl ?? u.profileImageUrl ?? "").trim();
    const avatarUrl = rawAvatar ? (getCachedImageUrl(rawAvatar) ?? rawAvatar) : undefined;
    const candidates = [
      ...(u.sampleIllustUrls ?? []),
      ...(u.sampleUrls ?? []),
      ...(u.works ?? []).map((w) => w.previewUrl ?? w.imageUrl ?? ""),
      ...(u.illusts ?? []).map((i) => i.previewUrl ?? i.imageUrl ?? ""),
    ];
    const seen = new Set<string>();
    const sampleUrls: string[] = [];
    for (const rawUrl of candidates) {
      const clean = rawUrl.trim();
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      sampleUrls.push(getCachedImageUrl(clean) ?? clean);
      if (sampleUrls.length >= 6) break;
    }
    return {
      artistId: id,
      name: u.name?.trim() || `画师 ${id}`,
      account: u.account,
      avatarUrl,
      isFollowed: u.isFollowed,
      sharedTags: u.sharedTags,
      sampleUrls,
    };
  });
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
  novels?: readonly ArtistNovelItem[],
): readonly PtiloArtistTagFacet[] {
  const counts = new Map<string, { count: number; translatedName?: string }>();
  const bump = (rawName: string, translated?: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    const prev = counts.get(clean);
    const cleanTranslated = translated?.trim() || undefined;
    if (prev) {
      prev.count += 1;
      if (!prev.translatedName && cleanTranslated && cleanTranslated !== clean) {
        prev.translatedName = cleanTranslated;
      }
    } else {
      counts.set(clean, {
        count: 1,
        translatedName: cleanTranslated && cleanTranslated !== clean ? cleanTranslated : undefined,
      });
    }
  };
  for (const w of works) {
    for (const tag of w.tags ?? []) {
      bump(tag.name, tag.label);
    }
  }
  if (novels) {
    for (const n of novels) {
      for (const tag of n.tags ?? []) {
        bump(tag);
      }
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 24)
    .map(([name, meta]) => ({
      name,
      ...(meta.translatedName ? { translatedName: meta.translatedName } : {}),
      count: meta.count,
    }));
}
