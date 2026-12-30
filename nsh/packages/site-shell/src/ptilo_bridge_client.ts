/**
 * Thin NSH Host bridge client for Ptilo's shared Rust/JVM backend.
 *
 * Zero backend logic is re-implemented here: every call forwards directly to
 * the exact JSON-RPC method names served by `PtiloBackendRouter.invoke(...)`
 * (`bridges/ptilo_bridge/lib/src/ptilo_backend_router.dart`).
 */

export type PtiloRpcMethod =
  | 'source.capabilities'
  | 'source.media.classify'
  | 'source.media.filter'
  | 'source.media.translate_query'
  | 'booru.capabilities'
  | 'booru.presets'
  | 'booru.search'
  | 'booru.fanout_search'
  | 'booru.popular'
  | 'booru.autocomplete'
  | 'feed.home'
  | 'feed.following'
  | 'feed.new_illusts'
  | 'feed.layout.get'
  | 'feed.layout.set'
  | 'ranking.dimensions'
  | 'ranking.feed'
  | 'ranking.collected_snapshot'
  | 'search.parse_smart_route'
  | 'search.illustrations'
  | 'search.novels'
  | 'search.users'
  | 'search.autocomplete'
  | 'search.trending_tags'
  | 'search.unified_merge'
  | 'search.filter_v3_local'
  | 'search.history.list'
  | 'search.history.record'
  | 'search.presets.list';

export interface PtiloHostTransport {
  invoke<TResult = unknown>(
    method: PtiloRpcMethod,
    params?: Record<string, unknown>,
  ): Promise<TResult>;
}

export class PtiloBridgeClient {
  constructor(private readonly transport: PtiloHostTransport) {}

  getSourceCapabilities(): Promise<unknown> {
    return this.transport.invoke('source.capabilities');
  }

  fetchHomeFeed(params: { siteId: string; cursor?: string }): Promise<unknown> {
    return this.transport.invoke('feed.home', params);
  }

  fetchFollowingFeed(params: { siteId: string; cursor?: string }): Promise<unknown> {
    return this.transport.invoke('feed.following', params);
  }

  fetchRankingFeed(params: { mode: string; date?: string; cursor?: string }): Promise<unknown> {
    return this.transport.invoke('ranking.feed', params);
  }

  parseSmartSearchRoute(input: string): Promise<unknown> {
    return this.transport.invoke('search.parse_smart_route', { input });
  }

  runUnifiedSearch(params: {
    query: string;
    siteIds: readonly string[];
    mediaType?: string;
    cursor?: string;
  }): Promise<unknown> {
    return this.transport.invoke('search.unified_merge', params);
  }

  runBooruFanoutSearch(params: {
    query: string;
    siteIds: readonly string[];
    page?: number;
  }): Promise<unknown> {
    const tags = params.query.trim().split(/\s+/).filter(Boolean);
    return this.transport.invoke('booru.fanout_search', {
      ...params,
      sources: params.siteIds,
      tags,
    });
  }

  getTrendingTags(siteId: string): Promise<unknown> {
    return this.transport.invoke('search.trending_tags', { siteId });
  }

  listSearchHistory(): Promise<unknown> {
    return this.transport.invoke('search.history.list');
  }
}
