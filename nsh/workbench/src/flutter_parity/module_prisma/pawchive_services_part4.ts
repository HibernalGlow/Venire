/**
 * 1:1 TypeScript parity port of:
 * - `pawchive_artist_bridge.dart`
 * - `prisma_artists_entry.dart`
 * Re-exported from `./pawchive_services.ts`.
 */

import {
  CreatorCatalogSort,
  CreatorPage,
  CreatorProfile,
  CreatorQuery,
  CreatorRef,
  CreatorSummary,
  CreatorWorkFilter,
  CreatorWorksPage,
  type CreatorCatalogCapability,
  type CreatorWorkSearchCapability,
} from '../venire_source_contracts/creator_catalog';
import { ContentSourceRegistry } from '../venire_source_contracts/source_models_and_registry';
import {
  CreatorArchiveService,
  MediaWork,
  MediaWorkKind,
  SourceCreatorPostsQuery,
  SourceCreatorProfile,
  SourceSearchQuery,
} from '../venire_source_contracts/source_models';
import {
  ArtistAnnouncement,
  ArtistLink,
  ArtistProfile,
  ArtistSortOrder,
  ArtistTag,
  ArtistWorkQuery,
} from './prisma_models';
import { PawchiveSourceAdapter } from './pawchive_services_part3';

// =============================================================================
// 5. pawchive_artist_bridge.dart
// =============================================================================

export interface CreatorCatalogRefreshable {
  onCatalogRefreshed(listener: () => void): () => void;
}

export class PawchiveArtistBridge
  implements CreatorCatalogCapability, CreatorWorkSearchCapability, CreatorCatalogRefreshable
{
  static readonly providerId = 'pawchive';
  private static readonly _defaultWorksPageSize = 50;

  private readonly _adapter: PawchiveSourceAdapter;
  private readonly _favorites: Set<CreatorRef>;
  private readonly _onFavoritesChanged?: (favorites: ReadonlySet<CreatorRef>) => Promise<void> | void;
  private readonly _favListeners = new Set<(favorites: ReadonlySet<CreatorRef>) => void>();

  constructor(
    adapter: PawchiveSourceAdapter,
    init: {
      readonly initialFavorites?: Iterable<CreatorRef>;
      readonly onFavoritesChanged?: (favorites: ReadonlySet<CreatorRef>) => Promise<void> | void;
    } = {},
  ) {
    this._adapter = adapter;
    this._favorites = new Set(init.initialFavorites ?? []);
    this._onFavoritesChanged = init.onFavoritesChanged;
  }

  get id(): string { return PawchiveArtistBridge.providerId; }
  get name(): string { return this._adapter.descriptor.displayName; }
  get baseUrl(): string { return this._adapter.descriptor.baseUrl; }

  onCatalogRefreshed(listener: () => void): () => void {
    return this._adapter.onCreatorsRefreshed(listener);
  }

  async listCreators(params: { query?: CreatorQuery } = {}): Promise<CreatorPage> {
    const query = params.query ?? new CreatorQuery();
    const creators = await this._adapter.listCreators({
      service: query.service,
      query: query.query.trim().length === 0 ? undefined : query.query.trim(),
      page: query.page,
      limit: query.limit,
    });
    const sorted = [...creators];
    if (query.sort === CreatorCatalogSort.updatedDesc) {
      sorted.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
    } else if (query.sort === CreatorCatalogSort.nameAsc) {
      sorted.sort((a, b) => a.displayName.toLowerCase().localeCompare(b.displayName.toLowerCase()));
    }
    return new CreatorPage({
      items: sorted.map((p) => this._toSummary(p)),
      page: query.page,
      hasMore: creators.length >= query.limit,
    });
  }

  async searchWorks(params: {
    query: string;
    service?: CreatorArchiveService;
    page?: number;
    limit?: number;
  }): Promise<CreatorWorksPage> {
    const text = params.query.trim();
    if (text.length === 0) return new CreatorWorksPage({ items: [], offset: 0, hasMore: false });
    const page = params.page ?? 1;
    const limit = params.limit ?? 30;
    const zeroPage = page <= 0 ? 0 : page - 1;
    const result = await this._adapter.search(
      new SourceSearchQuery({
        sourceId: PawchiveSourceAdapter.defaultDescriptor.id,
        query: text,
        page: zeroPage,
        limit,
        creatorService: params.service ?? CreatorArchiveService.all,
      }),
    );
    return new CreatorWorksPage({
      items: result.works,
      offset: zeroPage * limit,
      hasMore: result.works.length >= limit,
    });
  }

  async recommendedCreators(): Promise<readonly CreatorSummary[]> {
    const creators = await this._adapter.listCreators({
      service: CreatorArchiveService.all,
      page: 1,
      limit: 12,
    });
    const withPreviews = async (c: SourceCreatorProfile): Promise<CreatorSummary> => {
      try {
        const posts = await this._adapter.fetchCreatorPosts(
          new SourceCreatorPostsQuery({
            service: c.service,
            artistId: c.id,
            artistName: c.displayName,
            page: 0,
            limit: 4,
          }),
        );
        return this._toSummary(c, posts.filter((w) => w.previewUrl.length > 0).slice(0, 3));
      } catch {
        return this._toSummary(c);
      }
    };
    const batch = 6;
    const out: CreatorSummary[] = [];
    for (let i = 0; i < creators.length; i += batch) {
      out.push(...(await Promise.all(creators.slice(i, i + batch).map(withPreviews))));
    }
    return out;
  }

  async fetchCreator(ref: CreatorRef): Promise<CreatorProfile> {
    const [profile, tags, links, announcements] = await Promise.all([
      this._adapter.getCreatorProfile(ref.service, ref.creatorId),
      this._adapter.fetchCreatorTags(ref.service, ref.creatorId),
      this._adapter.fetchCreatorLinks(ref.service, ref.creatorId),
      this._adapter.fetchCreatorAnnouncements(ref.service, ref.creatorId),
    ]);
    return new CreatorProfile({
      ref,
      name: profile?.name ?? ref.creatorId,
      displayName: profile?.displayName ?? ref.creatorId,
      url: profile?.url ?? '',
      avatarUrl: profile?.avatarUrl ?? '',
      bannerUrl: profile?.bannerUrl ?? '',
      postCount: profile?.postCount,
      updatedAt: profile?.updatedAt,
      tags,
      links,
      announcements,
    });
  }

  async fetchWorks(
    ref: CreatorRef,
    params: { offset?: number; filter?: CreatorWorkFilter } = {},
  ): Promise<CreatorWorksPage> {
    const offset = params.offset ?? 0;
    const filter = params.filter ?? CreatorWorkFilter.all;
    const page = offset < 0 ? 0 : Math.floor(offset / PawchiveArtistBridge._defaultWorksPageSize);
    const works = await this._adapter.fetchCreatorPosts(
      new SourceCreatorPostsQuery({
        service: ref.service,
        artistId: ref.creatorId,
        page,
        limit: PawchiveArtistBridge._defaultWorksPageSize,
      }),
    );
    const filtered = works.filter((w) => this._matchesFilter(w, filter));
    return new CreatorWorksPage({
      items: filtered,
      offset,
      hasMore: works.length >= PawchiveArtistBridge._defaultWorksPageSize,
    });
  }

  async *watchFavorites(): AsyncIterable<ReadonlySet<CreatorRef>> {
    yield new Set(this._favorites);
    let resolver: ((next: ReadonlySet<CreatorRef>) => void) | null = null;
    const listener = (snapshot: ReadonlySet<CreatorRef>) => {
      if (resolver) {
        const r = resolver;
        resolver = null;
        r(snapshot);
      }
    };
    this._favListeners.add(listener);
    try {
      while (true) {
        yield await new Promise<ReadonlySet<CreatorRef>>((resolve) => {
          resolver = resolve;
        });
      }
    } finally {
      this._favListeners.delete(listener);
    }
  }

  async toggleFavorite(ref: CreatorRef): Promise<void> {
    const existing = [...this._favorites].find((f) => f.equals(ref));
    if (existing) {
      this._favorites.delete(existing);
    } else {
      this._favorites.add(ref);
    }
    const snapshot: ReadonlySet<CreatorRef> = new Set(this._favorites);
    for (const listener of [...this._favListeners]) listener(snapshot);
    if (this._onFavoritesChanged) await this._onFavoritesChanged(snapshot);
  }

  replaceFavorites(next: Iterable<CreatorRef>): void {
    this._favorites.clear();
    for (const ref of next) this._favorites.add(ref);
    const snapshot: ReadonlySet<CreatorRef> = new Set(this._favorites);
    for (const listener of [...this._favListeners]) listener(snapshot);
  }

  dispose(): void {
    this._favListeners.clear();
  }

  async listArtists(opts: {
    service?: string;
    services?: readonly string[];
    query?: string;
    sort?: ArtistSortOrder;
    page?: number;
    limit?: number;
  } = {}): Promise<ArtistProfile[]> {
    const creators = await this._adapter.listCreators({
      service: this._resolveService(opts.service, opts.services),
      query: opts.query,
      page: opts.page ?? 1,
      limit: opts.limit ?? 30,
    });
    return creators.map((p) => this._toProfile(p));
  }

  async getArtistPosts(query: ArtistWorkQuery, page = 0, limit = 50): Promise<readonly MediaWork[]> {
    return this._adapter.fetchCreatorPosts(
      new SourceCreatorPostsQuery({
        service: query.service,
        artistId: query.artistId,
        artistName: query.artistName,
        page,
        limit,
        queryText: query.queryText,
        tagFilter: query.tagFilter,
      }),
    );
  }

  async getArtistTags(service: string, artistId: string): Promise<ArtistTag[]> {
    const tags = await this._adapter.fetchCreatorTags(service, artistId);
    return tags.map((t) => new ArtistTag({ tag: t.tag, postCount: t.postCount }));
  }

  async getArtistLinks(service: string, artistId: string): Promise<ArtistLink[]> {
    const links = await this._adapter.fetchCreatorLinks(service, artistId);
    return links.map(
      (l) => new ArtistLink({
        id: l.id,
        service: l.service,
        name: l.name,
        publicId: l.publicId.length === 0 ? undefined : l.publicId,
        indexed: l.indexedAt,
        updated: l.updatedAt,
      }),
    );
  }

  async getArtistAnnouncements(service: string, artistId: string): Promise<ArtistAnnouncement[]> {
    const items = await this._adapter.fetchCreatorAnnouncements(service, artistId);
    return items.map(
      (a) => new ArtistAnnouncement({
        service: a.service,
        userId: a.userId,
        content: a.content,
        hash: a.hash.length === 0 ? undefined : a.hash,
        added: a.addedAt,
      }),
    );
  }

  async getArtistProfile(service: string, artistId: string): Promise<ArtistProfile | null> {
    const p = await this._adapter.getCreatorProfile(service, artistId);
    return p ? this._toProfile(p) : null;
  }

  private _resolveService(service?: string, services?: readonly string[]): CreatorArchiveService {
    const candidates = [
      ...(service && service.length > 0 ? [service] : []),
      ...(services ?? []),
    ];
    if (candidates.length !== 1) return CreatorArchiveService.all;
    const key = candidates[0].toLowerCase();
    for (const val of Object.values(CreatorArchiveService)) {
      if (val.toLowerCase() === key) return val;
    }
    return CreatorArchiveService.all;
  }

  private _matchesFilter(work: MediaWork, filter: CreatorWorkFilter): boolean {
    switch (filter) {
      case CreatorWorkFilter.all:
        return true;
      case CreatorWorkFilter.images:
        return (
          work.kind === MediaWorkKind.singleImage ||
          work.kind === MediaWorkKind.imageGallery ||
          work.kind === MediaWorkKind.chapteredManga
        );
      case CreatorWorkFilter.video:
        return work.kind === MediaWorkKind.audioVideo;
      case CreatorWorkFilter.attachments:
        return work.attachments.some((a) => a.kind !== 'photo' && a.kind !== 'gif');
      case CreatorWorkFilter.text:
        return (
          work.kind === MediaWorkKind.novel ||
          (work.previewUrl.length === 0 &&
            work.originalUrl.length === 0 &&
            work.description.trim().length > 0)
        );
    }
  }

  private _toSummary(p: SourceCreatorProfile, previewWorks: readonly MediaWork[] = []): CreatorSummary {
    return new CreatorSummary({
      ref: new CreatorRef({
        providerId: PawchiveArtistBridge.providerId,
        service: p.service,
        creatorId: p.id,
      }),
      name: p.name,
      displayName: p.displayName,
      url: p.url,
      avatarUrl: p.avatarUrl,
      bannerUrl: p.bannerUrl,
      postCount: p.postCount,
      updatedAt: p.updatedAt,
      previewWorks,
    });
  }

  private _toProfile(p: SourceCreatorProfile): ArtistProfile {
    return new ArtistProfile({
      id: p.id,
      providerId: PawchiveArtistBridge.providerId,
      service: p.service,
      name: p.name,
      displayName: p.displayName,
      url: p.url,
      avatarUrl: p.avatarUrl.length === 0 ? undefined : p.avatarUrl,
      bannerUrl: p.bannerUrl.length === 0 ? undefined : p.bannerUrl,
      updatedAt: p.updatedAt,
      postCount: p.postCount,
    });
  }
}

// =============================================================================
// 6. prisma_artists_entry.dart
// =============================================================================

export type CreatorProfileOpener = (creator: CreatorSummary) => void;
export type CreatorWorkOpener = (work: MediaWork, all: readonly MediaWork[]) => void;
export type CreatorWorkReaderOpener = (work: MediaWork, options?: { readonly playbackSurface?: string }) => void;

export interface PrismaArtistsCatalogOptions {
  readonly registry?: ContentSourceRegistry;
  readonly title?: string;
  readonly onBack?: () => void;
  readonly backTooltip?: string;
  readonly onOpenCreator?: CreatorProfileOpener;
  readonly onOpenWork?: CreatorWorkOpener;
  readonly onOpenInReader?: (work: MediaWork) => void;
  readonly onOpenInReaderWithSurface?: CreatorWorkReaderOpener;
  readonly openAccounts?: () => Promise<void> | void;
  readonly onClosed?: () => void;
}

export interface PrismaArtistsCatalogScope {
  readonly title: string;
  readonly source: PawchiveSourceAdapter;
  readonly catalog: PawchiveArtistBridge;
  readonly onBack?: () => void;
  readonly backTooltip?: string;
  readonly onOpenCreator?: CreatorProfileOpener;
  readonly onOpenWork?: CreatorWorkOpener;
  readonly onOpenInReader?: (work: MediaWork) => void;
  readonly onOpenInReaderWithSurface?: CreatorWorkReaderOpener;
  readonly openAccounts?: () => Promise<void> | void;
  dispose(): void;
}

export function canOpenPrismaArtistsCatalog(registry: ContentSourceRegistry): boolean {
  return registry.byId(PawchiveArtistBridge.providerId) instanceof PawchiveSourceAdapter;
}

export function buildPrismaArtistsCatalog(
  options: PrismaArtistsCatalogOptions = {},
): PrismaArtistsCatalogScope | null {
  const reg = options.registry ?? ContentSourceRegistry.instance;
  const source = reg.byId(PawchiveArtistBridge.providerId);
  if (!(source instanceof PawchiveSourceAdapter)) return null;
  const bridge = new PawchiveArtistBridge(source);
  return {
    title: options.title ?? '创作者',
    source,
    catalog: bridge,
    onBack: options.onBack,
    backTooltip: options.backTooltip,
    onOpenCreator: options.onOpenCreator,
    onOpenWork: options.onOpenWork,
    onOpenInReader: options.onOpenInReader,
    onOpenInReaderWithSurface: options.onOpenInReaderWithSurface,
    openAccounts: options.openAccounts,
    dispose: () => {
      bridge.dispose();
      options.onClosed?.();
    },
  };
}

export function openPrismaArtistsCatalog(
  options: PrismaArtistsCatalogOptions = {},
): boolean {
  const scope = buildPrismaArtistsCatalog(options);
  if (!scope) return false;
  return true;
}
