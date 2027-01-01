import type { PtiloShaftRankChannelId } from "../pages/ptilo_discover_page_shared";
import { mapIllustSummary, type RawIllustSummary, type RpcDispatcher } from "./ptiloBackendCodec";

export type WorkChannel = keyof typeof channels;
const channels = {
  mostBookmarked: "bookmark_rank", wallpaper: "wallpaper_rank", ai: "ai_rank",
  ugoira: "ugoira_rank", era: "year_rank", tag: "tag_rank",
} as const;
export function isWorkChannel(channel: PtiloShaftRankChannelId): channel is WorkChannel {
  return Object.prototype.hasOwnProperty.call(channels, channel);
}
type Series = {seriesId: number; title: string; coverUrl: string; userName: string; userId: number;
  workCount: number; totalBookmarks: number; rank: number};
type Facet = {year?: string; tag?: string; displayName?: string};

/** Preserve the Rust service's rank order, translation, cover URLs and facet values. */
export function shaftRankSources(rpc: RpcDispatcher, cover: (url: string) => Promise<string>) {
  async function page<T>(method: string, args: Record<string, unknown>, forceRefresh = false) {
    const reply = await rpc<{items: T[]; error?: string}>(
      "shaft_discover." + method,
      forceRefresh ? { ...args, forceRefresh: true } : args,
    );
    if (reply.error) throw new Error(reply.error);
    return reply.items;
  }
  return {
    async facets(channel: "era" | "tag", forceRefresh = false) {
      const items = await page<Facet>(channel === "era" ? "years" : "tags", {type: "illust", limit: 24}, forceRefresh);
      return items.map(item => {
        const value = item.year ?? item.tag ?? "";
        return { value, label: item.displayName || value };
      });
    },
    async series(forceRefresh = false) {
      const items = await page<Series>("series", {type: "manga", limit: 12}, forceRefresh);
      return Promise.all(items.map(async item => ({ ...item, coverUrl: await cover(item.coverUrl) })));
    },
    async works(channel: WorkChannel, facet?: string, forceRefresh = false) {
      if ((channel === "tag" || channel === "era") && !facet) return [];
      const items = await page<RawIllustSummary>("works", {
        channel: channels[channel], workType: "illust", limit: 12,
        ...(channel === "tag" ? { tag: facet } : channel === "era" ? { year: facet } : {}),
      }, forceRefresh);
      return Promise.all(items.map(async (raw, i) => mapIllustSummary(raw, await cover(raw.previewUrl ?? ""), i)));
    },
  };
}
