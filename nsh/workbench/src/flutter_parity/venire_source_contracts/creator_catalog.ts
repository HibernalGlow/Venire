/**
 * 1:1 TypeScript parity port of
 * `flutter/packages/venire_source_contracts/lib/src/creator_catalog.dart`.
 *
 * Pure TypeScript with zero Flutter/DOM/NSH runtime dependencies.
 * Matches all exported enum, class, interface, and member names verbatim.
 */

import {
  CreatorArchiveService,
  MediaWork,
  SourceCreatorAnnouncement,
  SourceCreatorLink,
  SourceCreatorTag,
} from './source_models';

export {
  CreatorArchiveService,
  MediaWork,
  SourceCreatorAnnouncement,
  SourceCreatorLink,
  SourceCreatorTag,
} from './source_models';

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** 创作者唯一引用：(providerId, service, creatorId)。 */
export class CreatorRef {
  readonly providerId: string;
  readonly service: string;
  readonly creatorId: string;

  constructor(params: {
    providerId: string;
    service: string;
    creatorId: string;
  }) {
    this.providerId = params.providerId;
    this.service = params.service;
    this.creatorId = params.creatorId;
  }

  get pairKey(): string {
    return `${this.service.toLowerCase()}:${this.creatorId.toLowerCase()}`;
  }

  equals(other: unknown): boolean {
    if (this === other) return true;
    return (
      other instanceof CreatorRef &&
      this.providerId === other.providerId &&
      this.service.toLowerCase() === other.service.toLowerCase() &&
      this.creatorId.toLowerCase() === other.creatorId.toLowerCase()
    );
  }

  get hashCode(): number {
    return hashString(
      `${this.providerId}\0${this.service.toLowerCase()}\0${this.creatorId.toLowerCase()}`,
    );
  }

  toString(): string {
    return `CreatorRef(${this.providerId}/${this.service}/${this.creatorId})`;
  }
}

/** 创作者目录排序方式。 */
export enum CreatorCatalogSort {
  popularityDesc = 'popularityDesc',
  updatedDesc = 'updatedDesc',
  nameAsc = 'nameAsc',
}

export const CreatorCatalogSortLabel: Readonly<Record<CreatorCatalogSort, string>> = {
  [CreatorCatalogSort.popularityDesc]: '按热度',
  [CreatorCatalogSort.updatedDesc]: '最近更新',
  [CreatorCatalogSort.nameAsc]: '按名称',
};

/** 创作者作品过滤维度。 */
export enum CreatorWorkFilter {
  all = 'all',
  images = 'images',
  video = 'video',
  attachments = 'attachments',
  text = 'text',
}

export const CreatorWorkFilterLabel: Readonly<Record<CreatorWorkFilter, string>> = {
  [CreatorWorkFilter.all]: '全部',
  [CreatorWorkFilter.images]: '插画',
  [CreatorWorkFilter.video]: '视频',
  [CreatorWorkFilter.attachments]: '附件',
  [CreatorWorkFilter.text]: '文字帖',
};

/** 创作者目录查询参数。 */
export class CreatorQuery {
  readonly query: string;
  readonly service: CreatorArchiveService;
  readonly sort: CreatorCatalogSort;
  readonly page: number;
  readonly limit: number;

  constructor(params: {
    query?: string;
    service?: CreatorArchiveService;
    sort?: CreatorCatalogSort;
    page?: number;
    limit?: number;
  } = {}) {
    this.query = params.query ?? '';
    this.service = params.service ?? CreatorArchiveService.all;
    this.sort = params.sort ?? CreatorCatalogSort.popularityDesc;
    this.page = params.page ?? 1;
    this.limit = params.limit ?? 30;
  }

  copyWith(patch: {
    query?: string;
    service?: CreatorArchiveService;
    sort?: CreatorCatalogSort;
    page?: number;
    limit?: number;
  }): CreatorQuery {
    return new CreatorQuery({
      query: patch.query ?? this.query,
      service: patch.service ?? this.service,
      sort: patch.sort ?? this.sort,
      page: patch.page ?? this.page,
      limit: patch.limit ?? this.limit,
    });
  }
}

/** 创作者列表/推荐卡片摘要。 */
export class CreatorSummary {
  readonly ref: CreatorRef;
  readonly name: string;
  readonly displayName: string;
  readonly url: string;
  readonly avatarUrl: string;
  readonly bannerUrl: string;
  readonly postCount?: number | null;
  readonly updatedAt?: Date | null;
  readonly previewWorks: readonly MediaWork[];

  constructor(params: {
    ref: CreatorRef;
    name: string;
    displayName?: string;
    url?: string;
    avatarUrl?: string;
    bannerUrl?: string;
    postCount?: number | null;
    updatedAt?: Date | null;
    previewWorks?: readonly MediaWork[];
  }) {
    this.ref = params.ref;
    this.name = params.name;
    this.displayName = params.displayName ?? '';
    this.url = params.url ?? '';
    this.avatarUrl = params.avatarUrl ?? '';
    this.bannerUrl = params.bannerUrl ?? '';
    this.postCount = params.postCount;
    this.updatedAt = params.updatedAt;
    this.previewWorks = params.previewWorks ?? [];
  }

  get effectiveName(): string {
    return this.displayName.trim().length > 0 ? this.displayName : this.name;
  }
}

/** 创作者目录分页结果。 */
export class CreatorPage {
  readonly items: readonly CreatorSummary[];
  readonly page: number;
  readonly hasMore: boolean;
  readonly totalCount?: number | null;

  constructor(params: {
    items: readonly CreatorSummary[];
    page: number;
    hasMore: boolean;
    totalCount?: number | null;
  }) {
    this.items = params.items;
    this.page = params.page;
    this.hasMore = params.hasMore;
    this.totalCount = params.totalCount;
  }
}

/** 创作者主页完整档案（含标签、关联账号与公告）。 */
export class CreatorProfile {
  readonly ref: CreatorRef;
  readonly name: string;
  readonly displayName: string;
  readonly url: string;
  readonly avatarUrl: string;
  readonly bannerUrl: string;
  readonly postCount?: number | null;
  readonly updatedAt?: Date | null;
  readonly tags: readonly SourceCreatorTag[];
  readonly links: readonly SourceCreatorLink[];
  readonly announcements: readonly SourceCreatorAnnouncement[];

  constructor(params: {
    ref: CreatorRef;
    name: string;
    displayName?: string;
    url?: string;
    avatarUrl?: string;
    bannerUrl?: string;
    postCount?: number | null;
    updatedAt?: Date | null;
    tags?: readonly SourceCreatorTag[];
    links?: readonly SourceCreatorLink[];
    announcements?: readonly SourceCreatorAnnouncement[];
  }) {
    this.ref = params.ref;
    this.name = params.name;
    this.displayName = params.displayName ?? '';
    this.url = params.url ?? '';
    this.avatarUrl = params.avatarUrl ?? '';
    this.bannerUrl = params.bannerUrl ?? '';
    this.postCount = params.postCount;
    this.updatedAt = params.updatedAt;
    this.tags = params.tags ?? [];
    this.links = params.links ?? [];
    this.announcements = params.announcements ?? [];
  }

  get effectiveName(): string {
    return this.displayName.trim().length > 0 ? this.displayName : this.name;
  }
}

/** 创作者作品分页结果。 */
export class CreatorWorksPage {
  readonly items: readonly MediaWork[];
  readonly offset: number;
  readonly hasMore: boolean;

  constructor(params: {
    items: readonly MediaWork[];
    offset: number;
    hasMore: boolean;
  }) {
    this.items = params.items;
    this.offset = params.offset;
    this.hasMore = params.hasMore;
  }
}

/**
 * 可选能力：按关键词搜索创作者的作品（帖子），让目录搜索同时覆盖画师与作品。
 *
 * 只实现 `CreatorCatalogCapability` 的目录仍可只搜画师；实现本接口后，
 * 目录搜索框会在画师结果之外追加「相关作品」。
 */
export interface CreatorWorkSearchCapability {
  searchWorks(params: {
    query: string;
    service?: CreatorArchiveService;
    page?: number;
    limit?: number;
  }): Promise<CreatorWorksPage>;
}

/** 与界面无关的创作者目录能力契约（Pawchive / Kemono / Coomer 复用）。 */
export interface CreatorCatalogCapability {
  listCreators(params?: { query?: CreatorQuery }): Promise<CreatorPage>;
  recommendedCreators(): Promise<readonly CreatorSummary[]>;
  fetchCreator(ref: CreatorRef): Promise<CreatorProfile>;
  fetchWorks(
    ref: CreatorRef,
    params?: { offset?: number; filter?: CreatorWorkFilter },
  ): Promise<CreatorWorksPage>;
  watchFavorites(): AsyncIterable<ReadonlySet<CreatorRef>>;
  toggleFavorite(ref: CreatorRef): Promise<void>;
}
