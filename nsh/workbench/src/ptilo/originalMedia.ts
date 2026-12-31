import type { VenireMediaDescriptor as Media } from "../../../packages/venire-ui/src/components/detail/media_playback_session";

type Probe = (item: Media) => Promise<string>;
type Refresh = (item: Media) => Promise<Media | undefined>;

// Only concurrent resolutions share work. A failed probe must never poison retry.
export function createOriginalResolver(probe: Probe, refresh: Refresh) {
  const pending = new WeakMap<Media, Promise<Media>>();
  return (item: Media): Promise<Media> => {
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
      return { ...candidate, kind:result, needsProbe:false } as Media;
    })().finally(() => pending.delete(item));
    pending.set(item, request);
    return request;
  };
}
