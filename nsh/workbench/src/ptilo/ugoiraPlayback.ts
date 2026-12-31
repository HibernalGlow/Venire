import { toFileUrl, type RpcDispatcher } from "../ptiloBackendCodec";

export interface PtiloUgoiraPlaybackResult {
  readonly gifPath: string;
  /** Only discard the exact generation whose local file failed to decode. */
  readonly invalidate: () => void;
  readonly frameCount?: number;
  readonly frames?: readonly { readonly file?: string; readonly delayMs?: number; readonly delay?: number }[];
}

const ugoiraResolveCache = new Map<number, PtiloUgoiraPlaybackResult>();
const ugoiraResolveInflight = new Map<number, Promise<PtiloUgoiraPlaybackResult | null>>();

export async function resolveGif(
  illustId: number,
  rpc: RpcDispatcher,
): Promise<PtiloUgoiraPlaybackResult | null> {
  if (!Number.isSafeInteger(illustId) || illustId <= 0) return null;
  const id = Math.trunc(illustId);
  const cached = ugoiraResolveCache.get(id);
  if (cached) return cached;
  const pending = ugoiraResolveInflight.get(id);
  if (pending) return pending;

  const task = (async (): Promise<PtiloUgoiraPlaybackResult | null> => {
    try {
      const resolved = await rpc<{
        gifPath?: string;
        path?: string;
        frameCount?: number;
        frames?: { file?: string; delayMs?: number; delay?: number }[];
      }>("illustration.ugoira_resolve_gif", { illustId: id });
      const rawPath = (resolved?.gifPath ?? resolved?.path ?? "").trim();
      if (/^(?:\/|file:\/\/\/)/.test(rawPath)) {
        const result: PtiloUgoiraPlaybackResult = {
          gifPath: toFileUrl(rawPath),
          invalidate: () => {
            if (ugoiraResolveCache.get(id) === result) ugoiraResolveCache.delete(id);
          },
          frameCount: resolved?.frameCount ?? resolved?.frames?.length,
          frames: Array.isArray(resolved?.frames) ? resolved.frames : undefined,
        };
        if (ugoiraResolveCache.size >= 32) {
          const oldest = ugoiraResolveCache.keys().next().value;
          if (oldest !== undefined) ugoiraResolveCache.delete(oldest);
        }
        ugoiraResolveCache.set(id, result);
        return result;
      }
    } catch {
      // The provider already tries cached GIF and frame reconstruction.
      // Metadata alone cannot be played. A retry must reach the provider again.
    }
    return null;
  })().finally(() => {
    ugoiraResolveInflight.delete(id);
  });

  ugoiraResolveInflight.set(id, task);
  return task;
}
