import type { VenireMediaDescriptor as Media } from "../../../packages/venire-ui/src/components/detail/media_playback_session";

type Probe = (item: Media) => Promise<string>;
type Refresh = (item: Media) => Promise<Media | undefined>;

// A Reader can finish restoring bookmarks just after detail's probe completed.
// Keep successes weakly scoped to the descriptor. Never cache failures.
export function createOriginalResolver(probe: Probe, refresh: Refresh) {
  const pending = new WeakMap<Media, Promise<Media>>();
  const successes = new WeakMap<Media, { media:Media; until:number }>();
  const resolve = (item: Media): Promise<Media> => {
    const hit = successes.get(item);
    if (hit && Date.now() < hit.until) return Promise.resolve(hit.media);
    if (!item.needsProbe) return Promise.resolve(item);
    const inflight = pending.get(item);
    if (inflight) return inflight;
    const request = (async () => {
      let candidate = item;
      let result = await probe(candidate);
      if (result === "expired") {
        const replacement = await refresh(item);
        if (!replacement || replacement.mediaKey !== item.mediaKey) throw new Error("Media unavailable");
        candidate = replacement;
        result = await probe(candidate);
      }
      if (result !== "image" && result !== "video") throw new Error("Unknown media type");
      const resolved: Media = {
        ...candidate, kind:result, needsProbe:false,
        retryOriginal: () => {
          successes.delete(item);
          return resolve(item);
        },
      };
      successes.set(item, {media:resolved, until:Date.now()+30_000});
      return resolved;
    })().finally(() => pending.delete(item));
    pending.set(item, request);
    return request;
  };
  return resolve;
}
