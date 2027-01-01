import { StateFacade } from "venire-state-nshm";
import { shaftRankSources } from "./shaftRankSources";
import { resource } from "nsh";
import type { PtiloDiscoverChannel, PtiloDiscoverMediaLens, PtiloDiscoverRankingPeriod, PtiloShaftRankChannelId } from "../pages/ptilo_discover_page_shared";
import { dispatchRpc, resolveCachedImageUrl, type LivePtiloArtwork, type RpcDispatcher } from "./ptiloBackend";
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

// Bounded cross-remount session cache so switching away from Discover and back
// renders frame-0 instantaneously while Rust L1/L2 handles persistence across restarts.
const MAX_WIDGET_SESSION_ENTRIES = 64;
const widgetSessionCache = new Map<string, readonly unknown[]>();

function readWidgetSession<V>(cacheKey: string): readonly V[] | undefined {
  const hit = widgetSessionCache.get(cacheKey);
  if (!hit) return undefined;
  widgetSessionCache.delete(cacheKey);
  widgetSessionCache.set(cacheKey, hit);
  return hit as readonly V[];
}

function writeWidgetSession<V>(cacheKey: string, items: readonly V[]): void {
  widgetSessionCache.delete(cacheKey);
  widgetSessionCache.set(cacheKey, items);
  while (widgetSessionCache.size > MAX_WIDGET_SESSION_ENTRIES) {
    const oldest = widgetSessionCache.keys().next().value;
    if (oldest === undefined) break;
    widgetSessionCache.delete(oldest);
  }
}

export function clearDiscoverWidgetSessionCache(): void {
  widgetSessionCache.clear();
}

export function discoverWidgetSources(rpc: RpcDispatcher = dispatchRpc, resolve: ImageResolver = resolveCachedImageUrl) {
  const cover = async (url: string) => {
    if (!url) return "";
    const resolved = await resolve(url);
    if (resolved) return resolved;
    return url.includes("pximg.net") ? "" : url;
  };
  return {
    ...shaftRankSources(rpc, cover),
    async channel(name: "recommend" | "following", forceRefresh = false) {
      const base = name === "following" ? { restrict: "all", limit: 24 } : { limit: 24 };
      const page = await rpc<{items: RawIllustSummary[]}>(
        name === "following" ? "feed.following" : "feed.home",
        forceRefresh ? { ...base, forceRefresh: true } : base,
      );
      return Promise.all(page.items.map(async raw =>
        mapIllustSummary(raw, await cover(raw.previewUrl ?? raw.pagePreviewUrls?.[0] ?? ""))));
    },
    async ranking(period: PtiloDiscoverRankingPeriod, forceRefresh = false) {
      const base = { mode: rankingModes[period], limit: 24, offset: 0, filterMuted: true };
      const page = await rpc<{items: RawIllustSummary[]}>(
        "ranking.feed",
        forceRefresh ? { ...base, forceRefresh: true } : base,
      );
      return Promise.all(page.items.map(async (raw, index) =>
        mapIllustSummary(raw, await cover(raw.previewUrl ?? raw.pagePreviewUrls?.[0] ?? ""), index)));
    },
    async articles(forceRefresh = false) {
      const base = { category: "all", limit: 6 };
      const page = await rpc<{items: Article[]}>(
        "spotlight.articles",
        forceRefresh ? { ...base, forceRefresh: true } : base,
      );
      return Promise.all(page.items.slice(0, 6).map(async a => ({
        id: String(a.id), title: a.title, categoryLabel: a.subcategoryLabel || a.category,
        publishDate: a.publishDate, thumbnail: await cover(a.thumbnailUrl), articleUrl: a.articleUrl,
      })));
    },
    async artists(channel: PtiloShaftRankChannelId, forceRefresh = false) {
      const trending = channel === "trendingArtist";
      if (!trending && channel !== "artistTotal" && channel !== "artistAvg") return [];
      const base = trending
        ? { window: "week", limit: 12 }
        : { sort: channel === "artistAvg" ? "avg" : "total", limit: 12 };
      const page = await rpc<{items: Artist[]; error?: string}>(
        trending ? "shaft_discover.trending_artists" : "shaft_discover.artists",
        forceRefresh ? { ...base, forceRefresh: true } : base,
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
  section: () => PtiloDiscoverChannel | null,
) {
  const api = discoverWidgetSources();
  function bind<K extends string, V>(
    widgetName: string,
    source: () => K | null,
    fetch: (key: K, forceRefresh?: boolean) => Promise<V[]>,
  ) {
    let forceNext = false;
    const request = () => {
      const id = account(), key = source();
      return id === null || !key ? null : { id, key };
    };
    const cacheKeyOf = (id: number, key: K) => `${id}:${widgetName}:${key}`;
    const reply = resource(request, async ({ id, key }) => {
      const bypass = forceNext;
      forceNext = false;
      const ck = cacheKeyOf(id, key);
      if (!bypass) {
        const cached = readWidgetSession<V>(ck);
        if (cached && cached.length > 0) {
          return { id, key, items: [...cached] };
        }
      }
      const items = await fetch(key, bypass);
      if (items.length > 0) writeWidgetSession(ck, items);
      return { id, key, items };
    });
    return {
      items() {
        const req = request();
        if (!req || reply.error()) return [];
        const value = reply();
        if (value && value.id === req.id && value.key === req.key) return value.items;
        const cached = readWidgetSession<V>(cacheKeyOf(req.id, req.key));
        return cached ? [...cached] : [];
      },
      refresh() {
        const req = request();
        if (!req) return;
        widgetSessionCache.delete(cacheKeyOf(req.id, req.key));
        forceNext = true;
        reply.refetch();
      },
      error: () => request() ? reply.error() : undefined,
      loading: () => {
        const req = request();
        if (!req) return false;
        const cached = readWidgetSession<V>(cacheKeyOf(req.id, req.key));
        return !cached && reply.loading();
      },
    };
  }
  const day = bind("ranking", () => "day" as const, api.ranking);
  const month = bind("ranking", () => "month" as const, api.ranking);
  const extra = bind("ranking", () => section() !== "ranking" || ["day", "month"].includes(period()) ? null : period(), api.ranking);
  const spotlight = bind("spotlight", () => "all" as const, (_key, forceRefresh) => api.articles(forceRefresh));
  const artists = bind("artists", channel, api.artists);
  const feed = bind("channel", () => {
    const ch = section();
    return ch === "recommend" || ch === "following" ? ch : null;
  }, api.channel);
  const selected = () => section() !== "ranking" ? feed :
    period() === "day" ? day : period() === "month" ? month : extra;
  const bindings = [day, month, extra, spotlight, artists, feed];
  return {
    day: day.items, month: month.items, spotlight: spotlight.items, artists: artists.items,
    selected: () => selected().items(),
    selectedError: () => selected().error(),
    selectedLoading: () => selected().loading(),
    retrySelected: () => selected().refresh(),
    refresh() { for (const source of bindings) source.refresh(); },
    loading: () => bindings.some(b => b.loading()),
    error() {
      const e = bindings.find(b => b.error())?.error();
      return e ? String(e) : null;
    },
  };
}

// Keep image objects in the host. Only the fields needed for lens selection,
// source order and de-duplication are carried over the native boundary.
export function projectDiscoverFeed(
  works: readonly LivePtiloArtwork[], lens: PtiloDiscoverMediaLens, followedOnly = false,
): LivePtiloArtwork[] {
  if (!works.length) return [];
  const items = works.map(({id, tags, sourceLabel, artistRelation, authorFollowed}) =>
    ({id, tags: tags?.map(t => t.name), sourceLabel, artistRelation, authorFollowed}));
  const result = JSON.parse(StateFacade.widgetBoard(JSON.stringify({ op: "discover_feed", items, lens, followedOnly })));
  if (!Array.isArray(result.indices)) throw new Error(result.error ?? "Invalid feed projection");
  return result.indices.map((i: number) => works[i]);
}
