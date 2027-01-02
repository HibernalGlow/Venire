import type { LivePtiloArtwork } from "../ptiloBackend";
import { buildArtworkMediaItems } from "../ptiloBackendCodec";
import {
  createMediaDescriptor,
  isVideoMediaUrl,
  type VenireMediaDescriptor,
} from "../../../packages/venire-ui/src/components/detail/media_playback_session";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail/detail_tokens";

export interface BreezeComicChapterRef {
  readonly chapterId: string;
  readonly requestId?: string;
  readonly storageChapterId?: string;
  readonly extern?: Readonly<Record<string, unknown>>;
  readonly title: string;
  readonly order?: number;
}

/** One-shot detail click, resolved by reader_progress when the chapter count is known. */
export interface DetailPreviewSelection {
  readonly slot: number;
  readonly chapters: number;
  readonly covers: number;
  readonly slots: number;
  readonly declared: number;
}

export interface ReaderLaunch {
  readonly title: string;
  readonly artist?: string;
  readonly tags?: readonly string[];
  readonly requested?: number;
  readonly preview?: DetailPreviewSelection;
  readonly count?: number;
  /** Unified per-page media descriptors for GPUI-safe video & Pixiv Ugoira playback. */
  readonly mediaItems?: readonly VenireMediaDescriptor[];
  /** Canonical session key for seamless Detail <-> Reader handoff. */
  readonly playbackMediaKey?: string;
  readonly ugoiraIllustId?: number;
  readonly source: {
    kind: "ptilo";
    artworkId: string;
    sourceId: string;
    pages: { src: string; headers?: Readonly<Record<string,string>>; thumbnailUrl?: string }[];
  } | {
    kind: "local";
    path: string;
    initialPageName?: string;
    matchedPages?: readonly string[];
  } | {
    kind: "breezeComic";
    comicTitle?: string;
    pluginId: string;
    comicId: string;
    chapterId: string;
    chapterTitle: string;
    chapterOrder: number;
    chapters: readonly BreezeComicChapterRef[];
    pages: { src: string; headers?: Readonly<Record<string,string>>; thumbnailUrl?: string; originalName?: string }[];
  };
}

export interface ReaderSessionTarget {
  readonly uniqueKey: string;
  readonly chapterId: string;
}

/** Canonical Crux `rossi_reader_session` identity shared across all entry sources. */
export function resolveReaderSessionTarget(launch: ReaderLaunch): ReaderSessionTarget {
  const src = launch.source;
  if (src.kind === "breezeComic") {
    return { uniqueKey: `${src.pluginId}:${src.comicId}`, chapterId: src.chapterId };
  }
  if (src.kind === "ptilo") {
    return { uniqueKey: `ptilo:${src.sourceId}:${src.artworkId}`, chapterId: "ptilo" };
  }
  return { uniqueKey: `local:${src.path}`, chapterId: "local" };
}

export function breezeComicReaderLaunch(params: {
  title: string;
  artist?: string;
  tags?: readonly string[];
  pluginId: string;
  comicId: string;
  chapterId: string;
  chapterTitle: string;
  chapterOrder: number;
  chapters: readonly BreezeComicChapterRef[];
  pages: readonly string[];
  thumbnailAt?: (index: number) => string | undefined;
  mediaHints?: readonly {originalName?: string; primaryFileType?: string; mimeType?: string; headers?: Readonly<Record<string,string>>}[];
  requested?: number;
  preview?: DetailPreviewSelection;
}): ReaderLaunch | null {
  if (params.pages.length === 0) return null;
  const pages = params.pages
    .map((src) => src.trim())
    .map((src, index) => {
      const value = params.thumbnailAt?.(index);
      const thumbnailUrl = value?.startsWith("venire-breeze://pic?d=") ? value : imageSource(value);
      const originalName = params.mediaHints?.[index]?.originalName;
      const headers = params.mediaHints?.[index]?.headers;
      return {src, ...(headers && !src.startsWith("venire-breeze://") ? {headers} : {}), ...(originalName ? {originalName} : {}),
        ...(thumbnailUrl && thumbnailUrl !== src ? {thumbnailUrl} : {})};
    });
  if (pages.some(({src}) => !src.startsWith("venire-breeze://") && !imageSource(src))) return null;
  const mediaItems = pages.map(({src}, i) => createMediaDescriptor({
    src, headers:params.mediaHints?.[i]?.headers, hints:{...params.mediaHints?.[i],siteKey:params.pluginId}, fallbackId:`${params.comicId}:${params.chapterId}:${i}`,
  }));
  return {
    title: `${params.title} · ${params.chapterTitle}`,
    artist: params.artist,
    tags: params.tags,
    requested: params.requested,
    preview: params.preview,
    count: pages.length,
    mediaItems,
    source: {
      kind: "breezeComic",
      comicTitle: params.title,
      pluginId: params.pluginId,
      comicId: params.comicId,
      chapterId: params.chapterId,
      chapterTitle: params.chapterTitle,
      chapterOrder: params.chapterOrder,
      chapters: params.chapters,
      pages,
    },
  };
}

function imageSource(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  if (value.startsWith("file:///")) {
    try { return decodeURIComponent(value.slice(7)); } catch { return; }
  }
  if (/^(https?:\/\/|\/)/.test(value)) return value;
}

export function artworkReaderLaunch(
  art: LivePtiloArtwork,
  data?: PtiloArtworkDetailData,
  requested?: number,
  thumbnailAt?: (index: number) => string | undefined,
): ReaderLaunch | null {
  const pixiv = art.sourceLabel.toLowerCase() === "pixiv";
  const mediaItems =
    data?.mediaItems && data.mediaItems.length > 0
      ? data.mediaItems
      : buildArtworkMediaItems(art, data?.readerSlots, data?.isUgoira);
  const isUgoira =
    Boolean(data?.isUgoira) ||
    mediaItems.some((m) => m.kind === "ugoira") ||
    (pixiv && Boolean(art.isAnimatedGif) && art.illustId > 0);

  if (isUgoira) {
    const ugoiraDescriptor =
      mediaItems[0] ??
      createMediaDescriptor({
        src: data?.readerSlots?.[0] ?? art.pageUrls[0] ?? art.previewUrl ?? "",
        posterUrl: art.pagePreviewUrls[0] ?? (typeof art.cover === "string" ? art.cover : art.previewUrl),
        hints: {
          isUgoira: true,
          primaryFileType: "ugoira",
          ugoiraIllustId: data?.ugoiraIllustId ?? art.illustId,
          siteKey: art.sourceLabel.toLowerCase(),
        },
        fallbackId: art.id,
      });
    const thumb = imageSource(ugoiraDescriptor.posterUrl ?? art.previewUrl);
    const pageSrc = imageSource(ugoiraDescriptor.src) ?? thumb ?? `ugoira://${art.illustId}`;
    return {
      requested: 0,
      count: 1,
      title: data?.title ?? art.title,
      artist: art.artistName,
      tags: data?.tags?.map((t) => t.label),
      mediaItems: [ugoiraDescriptor],
      playbackMediaKey: ugoiraDescriptor.mediaKey,
      ugoiraIllustId: ugoiraDescriptor.ugoiraIllustId ?? (art.illustId > 0 ? art.illustId : undefined),
      source: {
        kind: "ptilo",
        artworkId: art.id,
        sourceId: art.sourceLabel.toLowerCase(),
        pages: [thumb && thumb !== pageSrc ? { src: pageSrc, thumbnailUrl: thumb } : { src: pageSrc }],
      },
    };
  }

  const hasVideoOrExplicitMedia = mediaItems.some((m) => m.kind === "video");
  const slots = pixiv
    ? data?.readerSlots ?? art.pageUrls
    : art.originalFileUrls && art.originalFileUrls.length > 0
      ? art.originalFileUrls
      : hasVideoOrExplicitMedia
        ? mediaItems.map((m) => m.src)
        : art.mediaItems?.map(m => m.src) ?? [];
  const count = data?.pageCount ?? art.pageCount ?? slots.length;
  if (!count || slots.length !== count) return null;
  const pages: { src: string; headers?: Readonly<Record<string,string>>; thumbnailUrl?: string }[] = [];
  for (let i = 0; i < slots.length; i++) {
    const media = mediaItems[i];
    const src = imageSource(media?.postId ? media.src : slots[i]);
    const isVideoSlot = media?.kind === "video" || isVideoMediaUrl(slots[i]);
    // Pixiv's image mapper falls back to large/medium when the original is absent.
    // Never infer the extension or pass a display-sized URL as a file for static Pixiv images.
    if (!src || (pixiv && !isVideoSlot && !/^https?:\/\/[^/?#]+\/img-original\/[^?#]+/i.test(src))) {
      return null;
    }
    // Progressive display: attach cached/preview thumbnail so native reader
    // renders it immediately and seamlessly swaps in the original once loaded.
    const thumbnailUrl = imageSource(thumbnailAt?.(i)) ?? imageSource(media?.posterUrl)
      ?? imageSource(data?.pageImages?.[i]) ?? imageSource(art.pagePreviewUrls?.[i])
      ?? (i === 0 ? imageSource(art.cover) ?? imageSource(art.previewUrl) : undefined);
    const headers = !pixiv && media?.src === src ? media.headers : undefined;
    pages.push({src, ...(headers ? {headers} : {}), ...(thumbnailUrl && thumbnailUrl !== src ? {thumbnailUrl} : {})});
  }
  const activeIdx = Math.max(0, Math.min(pages.length - 1, requested ?? 0));
  const activeMedia = mediaItems[activeIdx];
  return {
    requested,
    count,
    title: data?.title ?? art.title,
    artist: art.artistName,
    tags: data?.tags?.map((t) => t.label),
    mediaItems: mediaItems.length > 0 ? mediaItems : undefined,
    playbackMediaKey:
      activeMedia && activeMedia.kind !== "image" ? activeMedia.mediaKey : undefined,
    source: { kind: "ptilo", artworkId: art.id, sourceId: pixiv ? "pixiv" : (mediaItems[0]?.siteKey || art.sourceLabel).toLowerCase(), pages },
  };
}

export function downloadReaderLaunch(task: {
  title: string; status: string; targetPath?: string;
}): ReaderLaunch | null {
  const path = imageSource(task.targetPath);
  if (
    task.status !== "completed" ||
    !path?.startsWith("/") ||
    !/\.(?:avif|jxl|heic|heif|png|jpe?g|bmp|webp|gif|tiff?|cbz|zip|rar|cbr|mp4|webm|mov|m4v|mkv|ogv|avi)$/i.test(
      path,
    )
  ) {
    return null;
  }
  if (isVideoMediaUrl(path) || /\.gif$/i.test(path)) {
    const media = createMediaDescriptor({
      src: path,
      hints: { siteKey: "local" },
      fallbackId: path,
      label: task.title,
    });
    return {
      title: task.title,
      count: 1,
      mediaItems: [media],
      playbackMediaKey: media.mediaKey,
      source: { kind: "local", path },
    };
  }
  return { title: task.title, source: { kind: "local", path } };
}

interface ProgressBridge {
  dispatch(event: string): string;
  getDomain?(key: string): string;
  getViewModel(): string;
}

export interface ReaderStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

function isMatchedLocalLaunch(launch: ReaderLaunch): boolean {
  return launch.source.kind === "local" && Boolean(launch.source.matchedPages?.length);
}

function progressKey(launch: ReaderLaunch): string {
  const source = launch.source;
  if (source.kind === "local") {
    return isMatchedLocalLaunch(launch) ? `matched:${source.path}` : source.path;
  }
  if (source.kind === "breezeComic") {
    return `breeze:${source.pluginId}:${source.comicId}:${source.chapterId}`;
  }
  return source.sourceId + ":" + source.artworkId;
}

export async function restoreReaderProgress(
  bridge: ProgressBridge, launch: ReaderLaunch, storage: ReaderStorage,
  active: () => boolean,
) {
  // Never restore or overwrite a full archive's saved page progress with a
  // tag-matched subset whose length and page mapping depend on the active query.
  if (isMatchedLocalLaunch(launch)) {
    if (!active()) return null;
    return openReaderProgress(bridge, { ...launch, requested: launch.requested ?? 0 }, undefined, undefined, active);
  }
  // Breeze progress belongs to UnifiedComicHistory. Only NSH page bookmarks
  // have no Rossi equivalent. A stale NSH page must never override the library.
  const breeze = launch.source.kind === "breezeComic";
  const slot = "rossi.reader.v1:" + progressKey(launch);
  let restored: string | undefined;
  try {
    restored = await storage.getItem(slot) ?? undefined;
  } catch (e) {
    console.warn("Reader progress read failed", e);
  }
  if (!active()) return null;
  return openReaderProgress(bridge, breeze ? {...launch, requested: launch.requested ?? 0} : launch, restored, snapshot => {
    // NSH Storage serializes writes and subsequent reads, including quick reopens.
    const saved = breeze ? JSON.stringify({...JSON.parse(snapshot), page:0}) : snapshot;
    void storage.setItem(slot, saved).catch(e => console.warn("Reader progress write failed", e));
  }, active);
}

export function openReaderProgress(
  bridge: ProgressBridge, launch: ReaderLaunch, restored?: string,
  persist?: (snapshot: string) => void,
  active: () => boolean = () => true,
) {
  const source = launch.source;
  const key = progressKey(launch);
  function send(payload: Record<string, unknown>) {
    if (!active()) return;
    const result = JSON.parse(bridge.dispatch(JSON.stringify({
      domain: "reader_progress", payload: {key, ...payload},
    })));
    if (!result.ok) throw new Error(result.error ?? "Reader progress unavailable");
    if (persist && payload.action !== "open" &&
        (source.kind !== "breezeComic" || payload.action === "toggle_bookmark")) {
      const snapshot = view();
      if (snapshot.key === key) persist(JSON.stringify(snapshot));
    }
  }
  function view(): {key: string; page: number; bookmarks: number[]} {
    return JSON.parse(bridge.getDomain?.("reader_progress") ?? bridge.getViewModel()).data.reader_progress;
  }
  send({action: "open", requested: launch.requested, preview: launch.preview, count: launch.count, restored});
  return {
    descriptor: {...source, page: view().page},
    returnPage: () => {
      if (!active()) return undefined;
      const snapshot = view();
      return snapshot.key === key ? snapshot.page : undefined;
    },
    setPage: (page: number) => send({action: "page", page}),
    bookmarked: (page: number) => view().bookmarks.includes(page),
    toggle: (page: number) => send({action: "toggle_bookmark", page}),
  };
}
