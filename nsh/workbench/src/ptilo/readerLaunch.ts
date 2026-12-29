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

export function openReaderProgress(bridge: ProgressBridge, launch: ReaderLaunch) {
  const source = launch.source;
  const key = source.kind === "local" ? source.path : source.sourceId + ":" + source.artworkId;
  function send(payload: Record<string, unknown>) {
    const result = JSON.parse(bridge.dispatch(JSON.stringify({
      domain: "reader_progress", payload: {key, ...payload},
    })));
    if (!result.ok) throw new Error(result.error ?? "Reader progress unavailable");
  }
  function view(): {key: string; page: number; bookmarks: number[]} {
    return JSON.parse(bridge.getViewModel()).data.reader_progress;
  }
  send({action: "open", requested: launch.requested, count: launch.count});
  return {
    descriptor: {...source, page: view().page},
    setPage: (page: number) => send({action: "page", page}),
    bookmarked: (page: number) => view().bookmarks.includes(page),
    toggle: (page: number) => send({action: "toggle_bookmark", page}),
  };
}
