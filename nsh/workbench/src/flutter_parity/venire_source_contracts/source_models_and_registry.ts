/**
 * 1:1 TypeScript port of `flutter/packages/venire_source_contracts/lib/src/content_source.dart`
 * with full re-export of `source_models.ts` (`source_models.dart`).
 */

import {
  type ContentSourceCategory,
  type ContentSourceDescriptor,
  CreatorArchiveService,
  type MediaWork,
  type SourceCreatorAnnouncement,
  type SourceCreatorLink,
  type SourceCreatorPostsQuery,
  type SourceCreatorProfile,
  type SourceCreatorTag,
  SourceSearchQuery,
  type SourceSearchResult,
  SourceSiteCredentials,
  type SourceWorkComment,
  type TranslatedSiteQuery,
} from './source_models.ts';

export * from './source_models.ts';

/** 所有外部图站、创作者归档站、漫画站与轻小说站统一实现的适配器接口。 */
export interface ContentSource {
  readonly descriptor: ContentSourceDescriptor;
  translateQuery(query: SourceSearchQuery, credentials?: SourceSiteCredentials): TranslatedSiteQuery;
  search(query: SourceSearchQuery, credentials?: SourceSiteCredentials): Promise<SourceSearchResult>;
  autocompleteTags(prefix: string, limit?: number): Promise<readonly string[]>;
  fetchWorkDetail(workId: string): Promise<MediaWork | null>;
}

/** 可选能力：为作品图片/文件提供防盗链请求头（如 `Referer` / `User-Agent`）。 */
export interface MediaHeaderProvider {
  mediaHeadersForWork(work: MediaWork, credentials?: SourceSiteCredentials): Record<string, string>;
}

/** 可选能力：读取作品评论列表。 */
export interface WorkCommentProvider {
  fetchWorkComments(workId: string, credentials?: SourceSiteCredentials): Promise<readonly SourceWorkComment[]>;
}

export interface ListCreatorsOptions {
  readonly service?: CreatorArchiveService;
  readonly query?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly credentials?: SourceSiteCredentials;
}

/** 可选能力：创作者归档列表、档案、标签、外链与公告。 */
export interface CreatorArchiveProvider {
  listCreators(options?: ListCreatorsOptions): Promise<readonly SourceCreatorProfile[]>;
  getCreatorProfile(
    service: string,
    artistId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<SourceCreatorProfile | null>;
  fetchCreatorPosts(
    query: SourceCreatorPostsQuery,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly MediaWork[]>;
  fetchCreatorTags(
    service: string,
    artistId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly SourceCreatorTag[]>;
  fetchCreatorLinks(
    service: string,
    artistId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly SourceCreatorLink[]>;
  fetchCreatorAnnouncements(
    service: string,
    artistId: string,
    credentials?: SourceSiteCredentials,
  ): Promise<readonly SourceCreatorAnnouncement[]>;
}

export type RegistryChangeListener = () => void;

export interface SearchAcrossSourcesOptions {
  readonly query: string;
  readonly sourceIds?: Iterable<string>;
  readonly includeR18?: boolean;
  readonly hideAi?: boolean;
  readonly minScore?: number;
  readonly creatorService?: CreatorArchiveService;
  readonly deduplicateByMd5?: boolean;
}

/**
 * 跨模块共享的内容源注册中心：
 * - `module_prisma` 将全部站点适配器注册到此中心；
 * - `module_ptilo` 仅依赖 `venire_source_contracts` 即可零耦合继承全部 Prisma 站点适配。
 */
export class ContentSourceRegistry {
  /** 进程级默认共享注册中心（测试中可独立实例化避免串味）。 */
  static readonly instance = new ContentSourceRegistry();

  private readonly _sources = new Map<string, ContentSource>();
  private readonly _credentials = new Map<string, SourceSiteCredentials>();
  private readonly _listeners: RegistryChangeListener[] = [];

  addListener(listener: RegistryChangeListener): void {
    if (!this._listeners.includes(listener)) this._listeners.push(listener);
  }

  removeListener(listener: RegistryChangeListener): void {
    const idx = this._listeners.indexOf(listener);
    if (idx !== -1) this._listeners.splice(idx, 1);
  }

  private _notify(): void {
    for (const listener of [...this._listeners]) listener();
  }

  private _registerOne(source: ContentSource): void {
    const id = source.descriptor.id;
    this._sources.set(id, source);
    if (!this._credentials.has(id)) {
      this._credentials.set(
        id,
        new SourceSiteCredentials({ enabled: true, allowNsfw: source.descriptor.defaultNsfw }),
      );
    }
  }

  register(source: ContentSource): void {
    this._registerOne(source);
    this._notify();
  }

  registerAll(sources: Iterable<ContentSource>): void {
    for (const source of sources) this._registerOne(source);
    this._notify();
  }

  unregister(sourceId: string): void {
    if (this._sources.delete(sourceId)) this._notify();
  }

  clear(): void {
    this._sources.clear();
    this._credentials.clear();
    this._notify();
  }

  byId(sourceId: string): ContentSource | undefined {
    return this._sources.get(sourceId);
  }

  get all(): readonly ContentSource[] {
    return Object.freeze([...this._sources.values()]);
  }

  byCategory(category: ContentSourceCategory): readonly ContentSource[] {
    return [...this._sources.values()].filter((s) => s.descriptor.category === category);
  }

  byOrigin(originProvider: string): readonly ContentSource[] {
    return [...this._sources.values()].filter((s) => s.descriptor.originProvider === originProvider);
  }

  get enabledSources(): readonly ContentSource[] {
    return [...this._sources.values()].filter((s) => this.credentialsFor(s.descriptor.id).enabled);
  }

  credentialsFor(sourceId: string): SourceSiteCredentials {
    return this._credentials.get(sourceId) ?? new SourceSiteCredentials();
  }

  updateCredentials(sourceId: string, credentials: SourceSiteCredentials): void {
    this._credentials.set(sourceId, credentials);
    this._notify();
  }

  /** 跨多个已启用站点执行并发聚合搜索，并按 MD5 自动去重。 */
  async searchAcrossSources(options: SearchAcrossSourcesOptions): Promise<MediaWork[]> {
    const includeR18 = options.includeR18 ?? false;
    const hideAi = options.hideAi ?? false;
    const creatorService = options.creatorService ?? CreatorArchiveService.all;
    const deduplicateByMd5 = options.deduplicateByMd5 ?? true;

    const targets: ContentSource[] =
      options.sourceIds == null
        ? [...this.enabledSources]
        : [...options.sourceIds]
            .map((id) => this._sources.get(id))
            .filter((s): s is ContentSource => s !== undefined && this.credentialsFor(s.descriptor.id).enabled);

    const results = await Promise.all(
      targets.map((source) =>
        source.search(
          new SourceSearchQuery({
            sourceId: source.descriptor.id,
            query: options.query,
            page: source.descriptor.zeroBasedPagination ? 0 : 1,
            includeR18,
            hideAi,
            minScore: options.minScore,
            creatorService,
          }),
          this.credentialsFor(source.descriptor.id),
        ),
      ),
    );

    const seenMd5 = new Set<string>();
    const merged: MediaWork[] = [];
    for (const res of results) {
      for (const work of res.works) {
        const md5 = work.md5;
        if (deduplicateByMd5 && md5 != null && md5.length > 0) {
          if (seenMd5.has(md5)) continue;
          seenMd5.add(md5);
        }
        merged.push(work);
      }
    }
    merged.sort((a, b) => b.score - a.score);
    return merged;
  }
}
