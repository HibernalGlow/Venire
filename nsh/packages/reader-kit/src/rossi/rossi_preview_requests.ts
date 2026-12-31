import type { RossiSourceDescriptor } from "./rossi_native_session";

type Listener = (uri: string) => void;
type Request = { session: number; page: number; failedUri: string; listeners: Set<Listener>; started: boolean };

// Only mounted cells hold subscriptions. A recycled cell releases its place in
// the queue immediately. The strip, slider and overview can share one read.
export function createPreviewRequests(load: (id: number, page: number, failedUri: string) => Promise<string>) {
  const pending = new Map<string, Request>();
  let running = 0;
  function pump() {
    for (const [key, request] of pending) {
      if (running >= 3) break;
      if (request.started) continue;
      request.started = true;
      running++;
      void Promise.resolve().then(() => request.listeners.size ? load(request.session, request.page, request.failedUri) : "")
        .catch(() => "")
        .then(uri => {
          pending.delete(key);
          running--;
          pump();
          for (const listener of request.listeners) listener(uri);
        });
    }
  }
  return (session: number, page: number, listener: Listener, failedUri = "") => {
    const key = session + "/" + page + (failedUri ? "/retry/" + failedUri : "");
    const request = pending.get(key) ?? { session, page, failedUri, listeners: new Set<Listener>(), started: false };
    request.listeners.add(listener);
    pending.set(key, request);
    pump();
    return () => {
      request.listeners.delete(listener);
      if (!request.started && !request.listeners.size) pending.delete(key);
    };
  };
}

export type PreviewRequests = ReturnType<typeof createPreviewRequests>;

// Keep resolved detail files on the same Image URI and decoded-cache key as
// the inspector. Opaque plugin references must go through its resolver first.
export function createReaderPreviewRequests(
  source: RossiSourceDescriptor,
  resolve: ((src: string) => Promise<string>) | undefined,
  native: (session: number, page: number) => Promise<string>,
) {
  async function picture(src?: string) {
    if (!src) return "";
    if (src.startsWith("/")) return "file://" + src;
    if (src.startsWith("file:///")) return src;
    if (resolve && src.startsWith("venire-breeze://")) {
      try { return await resolve(src); } catch { return ""; }
    }
    return "";
  }
  return createPreviewRequests(async (id, index, failedUri) => {
    const page = source.kind === "local" ? undefined : source.pages[index];
    if (!failedUri) {
      const shared = await picture(page?.thumbnailUrl);
      if (shared) return shared;
    }
    // Also handle a file evicted between resolution and Image.onLoad.
    // Retry via the reader decoder for unsupported detail file formats.
    let uri = "";
    try { uri = await native(id, index); } catch { /* the display path can still resolve the page */ }
    // A trimmed native bitmap can be regenerated under its original session/page key.
    // The mounted thumbnail permits a single retry.
    if (uri && (uri !== failedUri || uri.startsWith("venire-thumb://"))) return uri;
    if (!page || ("standalone" in page && page.standalone)) return "";
    return picture(page.src);
  });
}
