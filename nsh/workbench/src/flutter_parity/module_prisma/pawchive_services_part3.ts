/**
 * 1:1 TypeScript parity port of `pawchive_source_adapter.dart`.
 * Re-exported from `./pawchive_services.ts`.
 */

import {
  type ContentSource,
  type CreatorArchiveProvider,
  type ListCreatorsOptions,
  type MediaHeaderProvider,
  type WorkCommentProvider,
} from '../venire_source_contracts/source_models_and_registry';
import {
  CapabilitySupport,
  ContentSourceCategory,
  ContentSourceDescriptor,
  CreatorArchiveService,
  CreatorArchiveServiceLabels,
  MediaWork,
  ProviderCapabilities,
  SourceCreatorAnnouncement,
  SourceCreatorLink,
  SourceCreatorPostsQuery,
  SourceCreatorProfile,
  SourceCreatorTag,
  SourceSearchQuery,
  SourceSearchResult,
  SourceSiteCredentials,
  SourceWorkComment,
  TranslatedSiteQuery,
} from '../venire_source_contracts/source_models';
import {
  PawchiveEndpoints,
  PawchiveHealthStatus,
  PawchiveMediaClassifier,
} from './prisma_pawchive_and_cloud';
import {
  DartIoPrismaHttpTransport,
  PawchiveCreatorsDiskCache,
  PrismaHttpException,
  PrismaHttpHeaders,
  type PrismaHttpTransport,
} from './pawchive_services';
import {
  extractPostItems,
  mapPostToMediaWork,
  parseComments,
  parseCreators,
  rankCreators,
} from './pawchive_services_mappers';

// =============================================================================
// 4. pawchive_source_adapter.dart
// =============================================================================

export class PawchiveSourceAdapter
  implements ContentSource, MediaHeaderProvider, WorkCommentProvider, CreatorArchiveProvider
{
  static readonly defaultDescriptor = new ContentSourceDescriptor({
    id: 'pawchive',
    displayName: 'Pawchive',
    category: ContentSourceCategory.creatorArchive,
    baseUrl: PawchiveEndpoints.defaultBaseUrl,
    originProvider: 'prisma',
    description: '创作者聚合归档（Patreon / Fanbox / 多附件 / 评论 / 创作者接口）',
    capabilities: new ProviderCapabilities({
      creatorArchives: CapabilitySupport.native,
      multiAttachments: CapabilitySupport.native,
      md5Deduplication: CapabilitySupport.emulated,
    }),
    supportedServices: [
      CreatorArchiveService.all,
      CreatorArchiveService.patreon,
      CreatorArchiveService.fanbox,
      CreatorArchiveService.fantia,
      CreatorArchiveService.gumroad,
      CreatorArchiveService.subscribestar,
      CreatorArchiveService.discord,
    ],
    accentColorHex: 0xff6a5acd,
    zeroBasedPagination: true,
  });

  static readonly defaultTagVocabulary: readonly string[] = [
    'fanbox',
    'patreon',
    'fantia',
    'psd',
    'ptilopsis',
  ];

  readonly descriptor: ContentSourceDescriptor;
  private readonly _transport: PrismaHttpTransport;
  private readonly _maxDetailCacheEntries: number;
  private readonly _creatorsCacheTtlMs: number;
  private readonly _diskCache?: PawchiveCreatorsDiskCache;

  private readonly _detailCache = new Map<string, MediaWork>();
  private readonly _commentsCache = new Map<string, readonly SourceWorkComment[]>();
  private _cachedCreators: SourceCreatorProfile[] | null = null;
  private _lastCreatorsFetchAt: number | null = null;
  private _diskRead: Promise<SourceCreatorProfile[] | null> | null = null;
  private _creatorsInflight: Promise<SourceCreatorProfile[]> | null = null;
  private readonly _refreshListeners = new Set<() => void>();

  constructor(init: {
    readonly transport?: PrismaHttpTransport;
    readonly descriptor?: ContentSourceDescriptor;
    readonly maxDetailCacheEntries?: number;
    readonly creatorsCacheTtlMs?: number;
    readonly diskCache?: PawchiveCreatorsDiskCache;
  } = {}) {
    this._transport = init.transport ?? new DartIoPrismaHttpTransport();
    this.descriptor = init.descriptor ?? PawchiveSourceAdapter.defaultDescriptor;
    this._maxDetailCacheEntries = init.maxDetailCacheEntries ?? 250;
    this._creatorsCacheTtlMs = init.creatorsCacheTtlMs ?? 30 * 60_000;
    this._diskCache = init.diskCache;
  }

  onCreatorsRefreshed(listener: () => void): () => void {
    this._refreshListeners.add(listener);
    return () => {
      this._refreshListeners.delete(listener);
    };
  }

  private _emitRefreshed(): void {
    for (const listener of [...this._refreshListeners]) listener();
  }

  clearCaches(): void {
    this._detailCache.clear();
    this._commentsCache.clear();
    this._cachedCreators = null;
    this._lastCreatorsFetchAt = null;
  }

  peekCachedDetail(workId: string): MediaWork | undefined {
    const key = this._canonicalPostKey(workId);
    return key ? this._detailCache.get(key) : undefined;
  }

  translateQuery(
    query: SourceSearchQuery,
    credentials?: SourceSiteCredentials,
  ): TranslatedSiteQuery {
    const effectiveBase = this._resolveBaseUrl(credentials);
    const q = query.query.trim();
    const offset = Math.max(0, Math.min(999_999, query.page)) * query.limit;
    const params = new URLSearchParams();
    if (q.length > 0) params.set('q', q);
    params.set('o', String(offset));
    const notes: string[] = [];
    if (query.creatorService !== CreatorArchiveService.all) {
      notes.push(`已按平台筛选：${CreatorArchiveServiceLabels[query.creatorService]}（响应后按 service 过滤）`);
    }
    const wire = [
      ...(query.creatorService !== CreatorArchiveService.all ? [`service:${query.creatorService}`] : []),
      ...(q.length > 0 ? [q] : []),
    ].join(' ');
    return new TranslatedSiteQuery({
      sourceId: this.descriptor.id,
      effectiveBaseUrl: effectiveBase,
      wireQuery: wire,
      requestPreview: `${effectiveBase}/api/v1/posts?${params.toString()}`,
      notes,
    });
  }

  async search(
    query: SourceSearchQuery,
    credentials?: SourceSiteCredentials,
  ): Promise<SourceSearchResult> {
    const effectiveBase = this._resolveBaseUrl(credentials);
    const translated = this.translateQuery(query, credentials);
    const response = await this._transport.get(translated.requestPreview, {
      headers: this._requestHeaders(effectiveBase, credentials),
    });
    const rawPosts = extractPostItems(response.parseJson());
    const mapped: MediaWork[] = [];
    for (const raw of rawPosts) {
      if (!raw || typeof raw !== 'object') continue;
      const json = raw as Record<string, unknown>;
      const service = String(json.service ?? 'fanbox').trim();
      const artistId = String(json.user ?? '').trim();
      const work = mapPostToMediaWork(json, {
        sourceId: this.descriptor.id,
        sourceDisplayName: this.descriptor.displayName,
        service,
        artistId,
        baseUrl: effectiveBase,
        cachedCreators: this._cachedCreators,
      });
      if (!work) continue;
      if (query.creatorService !== CreatorArchiveService.all && work.creatorService !== query.creatorService) {
        continue;
      }
      if (query.hideAi && work.isAi) continue;
      if (query.minScore !== undefined && work.score < query.minScore) continue;
      mapped.push(work);
    }
    if (query.sort === 'popular_desc') {
      mapped.sort((a, b) => b.score - a.score);
    }
    return new SourceSearchResult({
      sourceId: this.descriptor.id,
      translated,
      works: mapped,
      totalEstimate: mapped.length,
      hasNextPage: query.limit > 0 && rawPosts.length >= query.limit,
    });
  }

  async autocompleteTags(prefix: string, limit = 10): Promise<readonly string[]> {
    const p = prefix.trim().toLowerCase();
    if (p.length === 0) return PawchiveSourceAdapter.defaultTagVocabulary.slice(0, limit);
    return PawchiveSourceAdapter.defaultTagVocabulary
      .filter((t) => t.toLowerCase().includes(p))
      .slice(0, limit);
  }

  async fetchWorkDetail(
    workId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<MediaWork | null> {
    const parsed = this._parsePostId(workId);
    if (!parsed) return null;
    const postKey = `${parsed.service}:${parsed.artistId}:${parsed.postId}`;
    const cached = this._detailCache.get(postKey);
    if (cached) return cached;

    const effectiveBase = this._resolveBaseUrl(credentials);
    const headers = this._requestHeaders(effectiveBase, credentials);
    let postJson: Record<string, unknown> | null = null;

    try {
      const resp = await this._transport.get(
        `${effectiveBase}/api/v1/${parsed.service}/user/${parsed.artistId}/post/${parsed.postId}`,
        { headers },
      );
      const decoded = resp.parseJson();
      if (decoded && typeof decoded === 'object') {
        const rawMap = decoded as Record<string, unknown>;
        postJson = rawMap.post && typeof rawMap.post === 'object'
          ? (rawMap.post as Record<string, unknown>)
          : rawMap;
      }
    } catch {
      try {
        const resp = await this._transport.get(
          `${effectiveBase}/api/v1/${parsed.service}/user/${parsed.artistId}/posts?o=0`,
          { headers },
        );
        for (const item of extractPostItems(resp.parseJson())) {
          if (!item || typeof item !== 'object') continue;
          const map = item as Record<string, unknown>;
          if (String(map.id ?? map.post_id ?? '') === parsed.postId) {
            postJson = map;
            break;
          }
        }
      } catch {
        // Fallback lookup failed; return null below.
      }
    }
    if (!postJson) return null;

    const mapped = mapPostToMediaWork(postJson, {
      sourceId: this.descriptor.id,
      sourceDisplayName: this.descriptor.displayName,
      service: parsed.service,
      artistId: parsed.artistId,
      baseUrl: effectiveBase,
      cachedCreators: this._cachedCreators,
    });
    if (!mapped) return null;

    const comments = await this.fetchWorkComments(postKey, credentials);
    const enriched = mapped.copyWith({ comments });
    this._storeBounded(this._detailCache, postKey, enriched);
    return enriched;
  }

  async fetchWorkComments(
    workId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly SourceWorkComment[]> {
    const parsed = this._parsePostId(workId);
    if (!parsed) return [];
    const postKey = `${parsed.service}:${parsed.artistId}:${parsed.postId}`;
    const cached = this._commentsCache.get(postKey);
    if (cached) return cached;

    const effectiveBase = this._resolveBaseUrl(credentials);
    const url = `${effectiveBase}/api/v1/${parsed.service}/user/${parsed.artistId}/post/${parsed.postId}/comments`;
    try {
      const resp = await this._transport.get(url, {
        headers: this._requestHeaders(effectiveBase, credentials),
      });
      const comments = parseComments(resp.parseJson(), parsed.postId, this.descriptor.id);
      this._storeBounded(this._commentsCache, postKey, comments);
      return comments;
    } catch (err) {
      if (err instanceof PrismaHttpException && err.statusCode === 404) return [];
      return [];
    }
  }

  mediaHeadersForWork(
    _work: MediaWork,
    credentials?: SourceSiteCredentials,
  ): Record<string, string> {
    const effectiveBase = this._resolveBaseUrl(credentials);
    return PrismaHttpHeaders.pawchiveMediaHeaders(effectiveBase ? `${effectiveBase}/` : '');
  }

  async listCreators(options: ListCreatorsOptions = {}): Promise<readonly SourceCreatorProfile[]> {
    const service = options.service ?? CreatorArchiveService.all;
    const page = options.page ?? 1;
    const limit = options.limit ?? 30;
    const all = await this._ensureCreatorsLoaded(options.credentials);
    const q = (options.query ?? '').trim().toLowerCase();
    const filtered = all.filter((creator) => {
      const s = creator.service.toLowerCase();
      if (s !== 'patreon' && s !== 'fanbox') return false;
      if (service !== CreatorArchiveService.all && s !== service.toLowerCase()) return false;
      if (q.length === 0) return true;
      return creator.displayName.toLowerCase().includes(q) || creator.id.toLowerCase().includes(q);
    });
    const ranked = rankCreators(filtered, q);
    const offset = Math.max(0, Math.min(999_999, page - 1)) * limit;
    return ranked.slice(offset, offset + limit);
  }

  async getCreatorProfile(
    service: string,
    artistId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<SourceCreatorProfile | null> {
    const creators = await this._ensureCreatorsLoaded(credentials);
    const s = service.trim().toLowerCase();
    const id = artistId.trim().toLowerCase();
    return creators.find((c) => c.service.toLowerCase() === s && c.id.toLowerCase() === id) ?? null;
  }

  async fetchCreatorPosts(
    query: SourceCreatorPostsQuery,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly MediaWork[]> {
    const effectiveBase = this._resolveBaseUrl(credentials);
    const offset = Math.max(0, Math.min(999_999, query.page)) * query.limit;
    const params = new URLSearchParams({ o: String(offset) });
    if (query.tagFilter && query.tagFilter.length > 0) params.set('tag', query.tagFilter);
    if (query.queryText && query.queryText.length > 0) params.set('q', query.queryText);
    const resp = await this._transport.get(
      `${effectiveBase}/api/v1/${query.service}/user/${query.artistId}/posts?${params.toString()}`,
      { headers: this._requestHeaders(effectiveBase, credentials) },
    );
    const mapped: MediaWork[] = [];
    for (const item of extractPostItems(resp.parseJson())) {
      if (!item || typeof item !== 'object') continue;
      const work = mapPostToMediaWork(item as Record<string, unknown>, {
        sourceId: this.descriptor.id,
        sourceDisplayName: this.descriptor.displayName,
        service: query.service,
        artistId: query.artistId,
        artistNameOverride: query.artistName,
        baseUrl: effectiveBase,
        cachedCreators: this._cachedCreators,
      });
      if (work) mapped.push(work);
    }
    mapped.sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));
    return mapped;
  }

  async fetchCreatorTags(
    service: string,
    artistId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly SourceCreatorTag[]> {
    const effectiveBase = this._resolveBaseUrl(credentials);
    try {
      const resp = await this._transport.get(`${effectiveBase}/api/v1/${service}/user/${artistId}/tags`, {
        headers: this._requestHeaders(effectiveBase, credentials),
        timeoutMs: 15_000,
      });
      const data = resp.parseJson();
      if (!Array.isArray(data)) return [];
      return data
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item) => new SourceCreatorTag({
          tag: String(item.tag ?? ''),
          postCount: typeof item.post_count === 'number' ? Math.trunc(item.post_count) : 0,
        }))
        .filter((t) => t.tag.length > 0);
    } catch {
      return [];
    }
  }

  async fetchCreatorLinks(
    service: string,
    artistId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly SourceCreatorLink[]> {
    const effectiveBase = this._resolveBaseUrl(credentials);
    try {
      const resp = await this._transport.get(`${effectiveBase}/api/v1/${service}/user/${artistId}/links`, {
        headers: this._requestHeaders(effectiveBase, credentials),
        timeoutMs: 15_000,
      });
      const data = resp.parseJson();
      if (!Array.isArray(data)) return [];
      return data
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item) => new SourceCreatorLink({
          id: String(item.id ?? ''),
          service: String(item.service ?? ''),
          name: String(item.name ?? ''),
          publicId: String(item.public_id ?? ''),
          indexedAt: PawchiveMediaClassifier.parseDate(item.indexed),
          updatedAt: PawchiveMediaClassifier.parseDate(item.updated),
        }))
        .filter((l) => l.id.length > 0);
    } catch {
      return [];
    }
  }

  async fetchCreatorAnnouncements(
    service: string,
    artistId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly SourceCreatorAnnouncement[]> {
    const effectiveBase = this._resolveBaseUrl(credentials);
    try {
      const resp = await this._transport.get(`${effectiveBase}/api/v1/${service}/user/${artistId}/announcements`, {
        headers: this._requestHeaders(effectiveBase, credentials),
        timeoutMs: 15_000,
      });
      const data = resp.parseJson();
      if (!Array.isArray(data)) return [];
      return data
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item) => new SourceCreatorAnnouncement({
          service: String(item.service ?? ''),
          userId: String(item.user_id ?? ''),
          content: String(item.content ?? ''),
          addedAt: PawchiveMediaClassifier.parseDate(item.added),
          hash: String(item.hash ?? ''),
        }))
        .filter((a) => a.content.length > 0);
    } catch {
      return [];
    }
  }

  async checkHealth(credentials?: SourceSiteCredentials): Promise<PawchiveHealthStatus> {
    const effectiveBase = this._resolveBaseUrl(credentials);
    const startedAt = Date.now();
    try {
      const resp = await this._transport.get(`${effectiveBase}/api/v1/app_version`, {
        headers: this._requestHeaders(effectiveBase, credentials),
        timeoutMs: 10_000,
      });
      const version = resp.body.trim().length === 0 ? 'ok' : resp.body.trim();
      return new PawchiveHealthStatus({
        online: true,
        pingMs: Date.now() - startedAt,
        apiVersion: `pawchive-${version}`,
      });
    } catch (err) {
      return new PawchiveHealthStatus({
        online: false,
        pingMs: Date.now() - startedAt,
        apiVersion: 'pawchive',
        errorMessage: String(err),
      });
    }
  }

  private async _ensureCreatorsLoaded(
    credentials?: SourceSiteCredentials,
  ): Promise<SourceCreatorProfile[]> {
    const disk = this._diskCache;
    if (!this._cachedCreators && disk) {
      const first = this._diskRead === null;
      const snapshot = await (this._diskRead ??= disk.read());
      if (snapshot && snapshot.length > 0) {
        this._cachedCreators ??= snapshot;
        if (first) {
          void this._fetchCreatorsDeduped(credentials).catch(() => undefined);
        }
        return this._cachedCreators;
      }
    }
    return this._fetchCreatorsDeduped(credentials);
  }

  private _fetchCreatorsDeduped(credentials?: SourceSiteCredentials): Promise<SourceCreatorProfile[]> {
    if (!this._creatorsInflight) {
      this._creatorsInflight = this._fetchCreatorsFromNetwork(credentials).finally(() => {
        this._creatorsInflight = null;
      });
    }
    return this._creatorsInflight;
  }

  private async _fetchCreatorsFromNetwork(
    credentials?: SourceSiteCredentials,
  ): Promise<SourceCreatorProfile[]> {
    if (
      this._cachedCreators &&
      this._lastCreatorsFetchAt !== null &&
      Date.now() - this._lastCreatorsFetchAt < this._creatorsCacheTtlMs
    ) {
      return this._cachedCreators;
    }
    const effectiveBase = this._resolveBaseUrl(credentials);
    try {
      const resp = await this._transport.get(`${effectiveBase}/api/v1/creators`, {
        headers: this._requestHeaders(effectiveBase, credentials),
        timeoutMs: 25_000,
      });
      const creators = parseCreators(resp.parseJson(), this.descriptor.id, effectiveBase);
      this._cachedCreators = creators;
      this._lastCreatorsFetchAt = Date.now();
      if (this._diskCache) void this._diskCache.write(creators);
      this._emitRefreshed();
      return creators;
    } catch (err) {
      if (this._cachedCreators) return this._cachedCreators;
      throw err;
    }
  }

  private _requestHeaders(effectiveBase: string, credentials?: SourceSiteCredentials): Record<string, string> {
    const extra: Record<string, string> = {};
    if (effectiveBase.length > 0) extra.Referer = `${effectiveBase}/`;
    if (credentials && credentials.apiKey.trim().length > 0) extra.Cookie = credentials.apiKey.trim();
    return PrismaHttpHeaders.apiHeaders(extra);
  }

  private _resolveBaseUrl(credentials?: SourceSiteCredentials): string {
    const custom = credentials?.customBaseUrl.trim() ?? '';
    if (custom.length > 0) return custom.replace(/\/+$/, '');
    return this.descriptor.baseUrl.replace(/\/+$/, '');
  }

  private _parsePostId(workId: string): { service: string; artistId: string; postId: string } | null {
    const parts = workId.split(':');
    if (parts.length < 3) return null;
    const service = parts[0].trim();
    const artistId = parts[1].trim();
    const postId = parts[2].trim();
    if (!service || !artistId || !postId) return null;
    return { service, artistId, postId };
  }

  private _canonicalPostKey(workId: string): string | null {
    const p = this._parsePostId(workId);
    return p ? `${p.service}:${p.artistId}:${p.postId}` : null;
  }

  private _storeBounded<T>(cache: Map<string, T>, key: string, value: T): void {
    if (cache.size >= this._maxDetailCacheEntries && !cache.has(key)) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, value);
  }
}

// =============================================================================
