import type { LivePtiloArtwork } from "../ptiloBackend";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail/detail_tokens";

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
    pages: { src: string }[];
  } | {
    kind: "local";
    path: string;
    initialPageName?: string;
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
  const pages: {src: string}[] = [];
  for (const slot of slots) {
    const src = imageSource(slot);
    // Pixiv's mapper falls back to large/medium when the original is absent.
    // Never infer the extension or pass a display-sized URL as a file.
    if (!src || (pixiv && !/^https?:\/\/[^/?#]+\/img-original\/[^?#]+/i.test(src))) return null;
    pages.push({src});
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
  return source.kind === "local" ? source.path : source.sourceId + ":" + source.artworkId;
}

export async function restoreReaderProgress(
  bridge: ProgressBridge, launch: ReaderLaunch, storage: ReaderStorage,
  active: () => boolean,
) {
  const slot = "rossi.reader.v1:" + progressKey(launch);
  let restored: string | undefined;
  try {
    restored = await storage.getItem(slot) ?? undefined;
  } catch (e) {
    console.warn("Reader progress read failed", e);
  }
  if (!active()) return null;
  return openReaderProgress(bridge, launch, restored, snapshot => {
    // NSH Storage serializes writes and subsequent reads, including quick reopens.
    void storage.setItem(slot, snapshot).catch(e => console.warn("Reader progress write failed", e));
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
    if (persist && payload.action !== "open") {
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
