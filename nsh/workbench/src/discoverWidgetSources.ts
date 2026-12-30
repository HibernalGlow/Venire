import { shaftRankSources } from "./shaftRankSources";
import { resource } from "nsh";
import type { PtiloDiscoverRankingPeriod, PtiloShaftRankChannelId } from "../pages/ptilo_discover_page_shared";
import { dispatchRpc, resolveCachedImageUrl, type RpcDispatcher } from "./ptiloBackend";
import { mapIllustSummary, type RawIllustSummary } from "./ptiloBackendCodec";

type Article = {
  id: number; title: string; category: string; subcategoryLabel: string;
  publishDate: string; thumbnailUrl: string; articleUrl: string;
};
type Artist = {
  user: { id: number; name: string; account: string };
  previews: {previewUrl: string}[]; totalBookmarks: number; workCount: number; followCount: number;
};

const rankingModes = {
  day: "day", month: "month", week: "week", original: "week_original", rookie: "week_rookie",
} as const;
type ImageResolver = (url: string) => Promise<string | null>;
export function discoverWidgetSources(rpc: RpcDispatcher = dispatchRpc, resolve: ImageResolver = resolveCachedImageUrl) {
  const cover = async (url: string) => url ? await resolve(url) ?? url : "";
  return {
    ...shaftRankSources(rpc, cover),
    async ranking(period: PtiloDiscoverRankingPeriod) {
      const page = await rpc<{items: RawIllustSummary[]}>("ranking.feed", {
        mode: rankingModes[period], limit: 24, offset: 0, filterMuted: true,
      });
      return Promise.all(page.items.map(async (raw, index) =>
        mapIllustSummary(raw, await cover(raw.previewUrl ?? raw.pagePreviewUrls?.[0] ?? ""), index)));
    },
    async articles() {
      const page = await rpc<{items: Article[]}>("spotlight.articles", { category: "all", limit: 6 });
      return Promise.all(page.items.slice(0, 6).map(async a => ({
        id: String(a.id), title: a.title, categoryLabel: a.subcategoryLabel || a.category,
        publishDate: a.publishDate, thumbnail: await cover(a.thumbnailUrl), articleUrl: a.articleUrl,
      })));
    },
    async artists(channel: PtiloShaftRankChannelId) {
      const trending = channel === "trendingArtist";
      if (!trending && channel !== "artistTotal" && channel !== "artistAvg") return [];
      const page = await rpc<{items: Artist[]; error?: string}>(
        trending ? "shaft_discover.trending_artists" : "shaft_discover.artists",
        trending ? { window: "week", limit: 12 } : { sort: channel === "artistAvg" ? "avg" : "total", limit: 12 },
      );
      if (page.error) throw new Error(page.error);
      return Promise.all(page.items.map(async a => ({
        id: String(a.user.id), userId: a.user.id, name: a.user.name, account: a.user.account,
        metricLabel: String(trending ? a.followCount : a.totalBookmarks), workCount: a.workCount,
        covers: await Promise.all((a.previews ?? []).slice(0, 3).map(p => cover(p.previewUrl))),
      })));
    },
  };
}

/** Each resource binds one existing Rust endpoint, without re-ranking other feeds.
 * Guard retained results while a new account, period or channel loads. */
export function bindDiscoverWidgets(
  account: () => number | null,
  period: () => PtiloDiscoverRankingPeriod,
  channel: () => PtiloShaftRankChannelId | null,
) {
  const api = discoverWidgetSources();
  function bind<K extends string, V>(source: () => K | null, fetch: (key: K) => Promise<V[]>) {
    const request = () => {
      const id = account(), key = source();
      return id === null || !key ? null : { id, key };
    };
    const reply = resource(request, async ({ id, key }) => ({ id, key, items: await fetch(key) }));
    return {
      items() {
        const value = reply();
        return value && value.id === account() && value.key === source() ? value.items : [];
      },
      refresh() { if (request()) reply.refetch(); },
      error: () => request() ? reply.error() : undefined,
      loading: () => !!request() && reply.loading(),
    };
  }
  const day = bind(() => "day" as const, api.ranking);
  const month = bind(() => "month" as const, api.ranking);
  const extra = bind(() => ["day", "month"].includes(period()) ? null : period(), api.ranking);
  const spotlight = bind(() => "all" as const, api.articles);
  const artists = bind(channel, api.artists);
  const bindings = [day, month, extra, spotlight, artists];
  return {
    day: day.items, month: month.items, spotlight: spotlight.items, artists: artists.items,
    ranking: () => period() === "day" ? day.items() : period() === "month" ? month.items() : extra.items(),
    refresh() { for (const source of bindings) source.refresh(); },
    loading: () => bindings.some(b => b.loading()),
    error() {
      const e = bindings.find(b => b.error())?.error();
      return e ? String(e) : null;
    },
  };
}
