import type { LivePtiloArtwork } from "../ptiloBackend";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail/detail_tokens";

export interface BreezeComicChapterRef {
  readonly chapterId: string;
  readonly requestId?: string;
  readonly storageChapterId?: string;
  readonly extern?: Readonly<Record<string, unknown>>;
  readonly title: string;
  readonly order?: number;
}

export interface ReaderLaunch {
  readonly title: string;
  readonly artist?: string;
  readonly tags?: readonly string[];
  readonly requested?: number;
  readonly count?: number;
  readonly source: {
    kind: "ptilo";
    artworkId: string;
    sourceId: string;
    pages: { src: string; thumbnailUrl?: string }[];
  } | {
    kind: "local";
    path: string;
    initialPageName?: string;
  } | {
    kind: "breezeComic";
    comicTitle?: string;
    pluginId: string;
    comicId: string;
    chapterId: string;
    chapterTitle: string;
    chapterOrder: number;
    chapters: readonly BreezeComicChapterRef[];
    pages: { src: string; thumbnailUrl?: string }[];
  };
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
  requested?: number;
}): ReaderLaunch | null {
  if (params.pages.length === 0) return null;
  const pages = params.pages
    .map((src) => src.trim())
    .filter((src) => src.startsWith("venire-breeze://") || imageSource(src) !== undefined)
    .map((src) => ({ src }));
  if (pages.length === 0) return null;
  return {
    title: `${params.title} · ${params.chapterTitle}`,
    artist: params.artist,
    tags: params.tags,
    requested: params.requested,
    count: pages.length,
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
  if (value.startsWith("file:///")) return value.slice(7);
  if (/^(https?:\/\/|\/)/.test(value)) return value;
}

export function artworkReaderLaunch(
  art: LivePtiloArtwork,
  data?: PtiloArtworkDetailData,
  requested?: number,
): ReaderLaunch | null {
  const pixiv = art.sourceLabel.toLowerCase() === "pixiv";
  const slots = pixiv ? data?.readerSlots ?? art.pageUrls : art.originalFileUrls ?? [];
  const count = data?.pageCount ?? art.pageCount ?? slots.length;
  if (!count || slots.length !== count) return null;
  const pages: { src: string; thumbnailUrl?: string }[] = [];
  for (let i = 0; i < slots.length; i++) {
    const src = imageSource(slots[i]);
    // Pixiv's mapper falls back to large/medium when the original is absent.
    // Never infer the extension or pass a display-sized URL as a file.
    if (!src || (pixiv && !/^https?:\/\/[^/?#]+\/img-original\/[^?#]+/i.test(src))) return null;
    // Progressive display: attach cached/preview thumbnail so native reader
    // renders it immediately and seamlessly swaps in the original once loaded.
    const thumbCandidate =
      data?.pageImages?.[i] ??
      art.pagePreviewUrls?.[i] ??
      (i === 0 ? art.cover ?? art.previewUrl : undefined);
    const thumbnailUrl = imageSource(thumbCandidate);
    pages.push(thumbnailUrl && thumbnailUrl !== src ? { src, thumbnailUrl } : { src });
  }
  return {
    requested, count, title: data?.title ?? art.title, artist: art.artistName,
    tags: data?.tags?.map(t => t.label),
    source: {kind: "ptilo", artworkId: art.id, sourceId: art.sourceLabel.toLowerCase(), pages},
  };
}

export function downloadReaderLaunch(task: {
  title: string; status: string; targetPath?: string;
}): ReaderLaunch | null {
  const path = imageSource(task.targetPath);
  if (task.status !== "completed" || !path?.startsWith("/") ||
    !/\.(?:avif|jxl|heic|heif|png|jpe?g|bmp|webp|gif|tiff?|cbz|zip|rar|cbr)$/i.test(path)) return null;
  return {title: task.title, source: {kind: "local", path}};
}

interface ProgressBridge {
  dispatch(event: string): string;
  getViewModel(): string;
}

export interface ReaderStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

function progressKey(launch: ReaderLaunch): string {
  const source = launch.source;
  if (source.kind === "local") return source.path;
  if (source.kind === "breezeComic") {
    return `breeze:${source.pluginId}:${source.comicId}:${source.chapterId}`;
  }
  return source.sourceId + ":" + source.artworkId;
}

export async function restoreReaderProgress(
  bridge: ProgressBridge, launch: ReaderLaunch, storage: ReaderStorage,
  active: () => boolean,
) {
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
    return JSON.parse(bridge.getViewModel()).data.reader_progress;
  }
  send({action: "open", requested: launch.requested, count: launch.count, restored});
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
