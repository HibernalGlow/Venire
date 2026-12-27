/**
 * Multi-site, Keep-Alive multi-tab, split-lane, and aggregated search contracts
 * aligned with Ptilo `PtiloSiteArchetype` & `PtiloBreezeContentSource`.
 */

export type SiteArchetype =
  | 'pixiv'
  | 'creator_archive'
  | 'booru'
  | 'comic'
  | 'social'
  | 'custom_multi';

export type SiteOriginProvider = 'ptilo.prisma' | 'rossi.breeze' | 'skwir.local';

export interface SiteDescriptor {
  readonly id: string;
  readonly name: string;
  readonly archetype: SiteArchetype;
  readonly originProvider: SiteOriginProvider;
  readonly supportsAggregatedSearch: boolean;
}

export type AggregatedLayoutMode = 'grouped_lanes' | 'mixed_stream';

export interface SiteTabState {
  readonly tabUid: string;
  readonly kind: 'site' | 'aggregated_search';
  readonly title: string;
  readonly siteIds: readonly string[];
  readonly query?: string;
  readonly aggregatedLayout?: AggregatedLayoutMode;
  readonly scrollOffsetY: number;
}

export interface SplitLaneState {
  readonly primaryTabUid: string;
  readonly secondaryTabUid: string | null;
}
