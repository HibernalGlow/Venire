/**
 * 1:1 TypeScript port of `flutter/packages/venire_source_contracts/lib/src/source_models.dart`.
 * Preserves all public enums, classes, field names, defaults, getters, and `copyWith`.
 */

/** 内容源分类（按 ADR-0004 四路聚合规范）。 */
export enum ContentSourceCategory {
  pixiv = 'pixiv',
  booru = 'booru',
  creatorArchive = 'creatorArchive',
  manga = 'manga',
  lightNovel = 'lightNovel',
  local = 'local',
}

export const ContentSourceCategoryLabels: Readonly<Record<ContentSourceCategory, string>> = Object.freeze({
  [ContentSourceCategory.pixiv]: 'Pixiv',
  [ContentSourceCategory.booru]: 'Booru 图站',
  [ContentSourceCategory.creatorArchive]: '创作者归档',
  [ContentSourceCategory.manga]: '章节漫画',
  [ContentSourceCategory.lightNovel]: '轻小说',
  [ContentSourceCategory.local]: '本地文件库',
});

/** 统一媒体作品形态（ADR-0004）。 */
export enum MediaWorkKind {
  singleImage = 'singleImage',
  imageGallery = 'imageGallery',
  chapteredManga = 'chapteredManga',
  novel = 'novel',
  audioVideo = 'audioVideo',
}

export const MediaWorkKindLabels: Readonly<Record<MediaWorkKind, string>> = Object.freeze({
  [MediaWorkKind.singleImage]: '单图',
  [MediaWorkKind.imageGallery]: '多图集',
  [MediaWorkKind.chapteredManga]: '章节漫画',
  [MediaWorkKind.novel]: '轻小说',
  [MediaWorkKind.audioVideo]: '音视频',
});

/** 能力支持程度声明。 */
export enum CapabilitySupport {
  native = 'native',
  emulated = 'emulated',
  unsupported = 'unsupported',
}

/** 创作者归档平台筛选（适用于 Pawchive / Kemono / Coomer）。 */
export enum CreatorArchiveService {
  all = 'all',
  patreon = 'patreon',
  fanbox = 'fanbox',
  fantia = 'fantia',
  gumroad = 'gumroad',
  subscribestar = 'subscribestar',
  discord = 'discord',
  boosty = 'boosty',
  onlyfans = 'onlyfans',
  fansly = 'fansly',
}

export const CreatorArchiveServiceLabels: Readonly<Record<CreatorArchiveService, string>> = Object.freeze({
  [CreatorArchiveService.all]: '全部平台',
  [CreatorArchiveService.patreon]: 'Patreon',
  [CreatorArchiveService.fanbox]: 'Pixiv Fanbox',
  [CreatorArchiveService.fantia]: 'Fantia',
  [CreatorArchiveService.gumroad]: 'Gumroad',
  [CreatorArchiveService.subscribestar]: 'SubscribeStar',
  [CreatorArchiveService.discord]: 'Discord',
  [CreatorArchiveService.boosty]: 'Boosty',
  [CreatorArchiveService.onlyfans]: 'OnlyFans',
  [CreatorArchiveService.fansly]: 'Fansly',
});

/** 内容分级。 */
export enum ContentRating {
  general = 'general',
  sensitive = 'sensitive',
  questionable = 'questionable',
  explicit = 'explicit',
}

export const ContentRatingLabels: Readonly<Record<ContentRating, string>> = Object.freeze({
  [ContentRating.general]: '全年龄',
  [ContentRating.sensitive]: '敏感',
  [ContentRating.questionable]: '存疑',
  [ContentRating.explicit]: 'R-18',
});

/** 各图源声明的能力矩阵。 */
export class ProviderCapabilities {
  readonly tagSearch: CapabilitySupport;
  readonly tagAutocomplete: CapabilitySupport;
  readonly creatorArchives: CapabilitySupport;
  readonly multiAttachments: CapabilitySupport;
  readonly chapterNavigation: CapabilitySupport;
  readonly ranking: CapabilitySupport;
  readonly md5Deduplication: CapabilitySupport;
  readonly directNetworkBypass: CapabilitySupport;
  readonly requiresCredentials: boolean;

  constructor(init: Partial<ProviderCapabilities> = {}) {
    this.tagSearch = init.tagSearch ?? CapabilitySupport.native;
    this.tagAutocomplete = init.tagAutocomplete ?? CapabilitySupport.native;
    this.creatorArchives = init.creatorArchives ?? CapabilitySupport.unsupported;
    this.multiAttachments = init.multiAttachments ?? CapabilitySupport.unsupported;
    this.chapterNavigation = init.chapterNavigation ?? CapabilitySupport.unsupported;
    this.ranking = init.ranking ?? CapabilitySupport.emulated;
    this.md5Deduplication = init.md5Deduplication ?? CapabilitySupport.native;
    this.directNetworkBypass = init.directNetworkBypass ?? CapabilitySupport.native;
    this.requiresCredentials = init.requiresCredentials ?? false;
  }
}

export type SourceSiteCredentialsInit = {
  readonly enabled?: boolean;
  readonly customBaseUrl?: string;
  readonly apiKey?: string;
  readonly userId?: string;
  readonly username?: string;
  readonly cookie?: string;
  readonly allowNsfw?: boolean;
};

/** 每站点独立凭据、镜像域名与开关配置。 */
export class SourceSiteCredentials {
  readonly enabled: boolean;
  readonly customBaseUrl: string;
  readonly apiKey: string;
  readonly userId: string;
  readonly username: string;
  /** 站点会话或过盾 Cookie（仅存钥匙串，不落 SQLite）。 */
  readonly cookie: string;
  readonly allowNsfw: boolean;

  constructor(init: SourceSiteCredentialsInit = {}) {
    this.enabled = init.enabled ?? true;
    this.customBaseUrl = init.customBaseUrl ?? '';
    this.apiKey = init.apiKey ?? '';
    this.userId = init.userId ?? '';
    this.username = init.username ?? '';
    this.cookie = init.cookie ?? '';
    this.allowNsfw = init.allowNsfw ?? false;
  }

  get hasCredentials(): boolean {
    return (
      this.apiKey.trim().length > 0 ||
      this.userId.trim().length > 0 ||
      this.username.trim().length > 0 ||
      this.cookie.trim().length > 0
    );
  }

  copyWith(patch: SourceSiteCredentialsInit = {}): SourceSiteCredentials {
    return new SourceSiteCredentials({ ...this, ...patch });
  }
}

/** 单个内容源的静态描述符。 */
export class ContentSourceDescriptor {
  readonly id: string;
  readonly displayName: string;
  readonly category: ContentSourceCategory;
  readonly baseUrl: string;
  readonly originProvider: string;
  readonly description: string;
  readonly capabilities: ProviderCapabilities;
  readonly supportedServices: readonly CreatorArchiveService[];
  readonly accentColorHex: number;
  readonly supportsCustomMirror: boolean;
  readonly defaultNsfw: boolean;
  readonly zeroBasedPagination: boolean;

  constructor(init: {
    readonly id: string; readonly displayName: string; readonly category: ContentSourceCategory;
    readonly baseUrl: string; readonly originProvider: string; readonly description: string;
    readonly capabilities: ProviderCapabilities; readonly supportedServices?: readonly CreatorArchiveService[];
    readonly accentColorHex?: number; readonly supportsCustomMirror?: boolean;
    readonly defaultNsfw?: boolean; readonly zeroBasedPagination?: boolean;
  }) {
    this.id = init.id; this.displayName = init.displayName; this.category = init.category;
    this.baseUrl = init.baseUrl; this.originProvider = init.originProvider; this.description = init.description;
    this.capabilities = init.capabilities; this.supportedServices = init.supportedServices ?? [];
    this.accentColorHex = init.accentColorHex ?? 0xff5d7a44;
    this.supportsCustomMirror = init.supportsCustomMirror ?? true;
    this.defaultNsfw = init.defaultNsfw ?? false; this.zeroBasedPagination = init.zeroBasedPagination ?? false;
  }
}

/** 创作者归档帖子的多附件条目（如 ZIP / PSD / 原图 / 音频 / 外链）。 */
export class CreatorPostAttachment {
  readonly name: string; readonly url: string; readonly kind: string;
  readonly sizeBytes: number; readonly previewUrl: string; readonly previewOnly: boolean;

  constructor(init: {
    readonly name: string; readonly url: string; readonly kind: string;
    readonly sizeBytes?: number; readonly previewUrl?: string; readonly previewOnly?: boolean;
  }) {
    this.name = init.name; this.url = init.url; this.kind = init.kind;
    this.sizeBytes = init.sizeBytes ?? 0; this.previewUrl = init.previewUrl ?? '';
    this.previewOnly = init.previewOnly ?? false;
  }
}

/** 作品评论条目（用于 Pawchive 等支持评论的站点）。 */
export class SourceWorkComment {
  readonly id: string; readonly workId: string; readonly sourceId: string;
  readonly authorName: string; readonly body: string; readonly publishedAt?: Date;

  constructor(init: {
    readonly id: string; readonly workId: string; readonly sourceId: string;
    readonly authorName: string; readonly body: string; readonly publishedAt?: Date;
  }) {
    this.id = init.id; this.workId = init.workId; this.sourceId = init.sourceId;
    this.authorName = init.authorName; this.body = init.body; this.publishedAt = init.publishedAt;
  }
}

/** 创作者档案摘要（对应 Pawchive /api/v1/creators 等）。 */
export class SourceCreatorProfile {
  readonly id: string; readonly sourceId: string; readonly service: string;
  readonly name: string; readonly displayName: string; readonly url: string;
  readonly avatarUrl: string; readonly bannerUrl: string;
  readonly updatedAt?: Date; readonly postCount?: number;

  constructor(init: {
    readonly id: string; readonly sourceId: string; readonly service: string;
    readonly name: string; readonly displayName: string; readonly url: string;
    readonly avatarUrl?: string; readonly bannerUrl?: string;
    readonly updatedAt?: Date; readonly postCount?: number;
  }) {
    this.id = init.id; this.sourceId = init.sourceId; this.service = init.service;
    this.name = init.name; this.displayName = init.displayName; this.url = init.url;
    this.avatarUrl = init.avatarUrl ?? ''; this.bannerUrl = init.bannerUrl ?? '';
    this.updatedAt = init.updatedAt; this.postCount = init.postCount;
  }
}

/** 创作者标签统计（对应 /api/v1/{service}/user/{id}/tags）。 */
export class SourceCreatorTag {
  readonly tag: string;
  readonly postCount: number;

  constructor(init: { readonly tag: string; readonly postCount?: number }) {
    this.tag = init.tag;
    this.postCount = init.postCount ?? 0;
  }
}

/** 创作者关联账号（对应 /api/v1/{service}/user/{id}/links）。 */
export class SourceCreatorLink {
  readonly id: string; readonly service: string; readonly name: string;
  readonly publicId: string; readonly indexedAt?: Date; readonly updatedAt?: Date;

  constructor(init: {
    readonly id: string; readonly service: string; readonly name: string;
    readonly publicId?: string; readonly indexedAt?: Date; readonly updatedAt?: Date;
  }) {
    this.id = init.id; this.service = init.service; this.name = init.name;
    this.publicId = init.publicId ?? ''; this.indexedAt = init.indexedAt; this.updatedAt = init.updatedAt;
  }
}

/** 创作者公告（对应 /api/v1/{service}/user/{id}/announcements）。 */
export class SourceCreatorAnnouncement {
  readonly service: string; readonly userId: string; readonly content: string;
  readonly addedAt?: Date; readonly hash: string;

  constructor(init: {
    readonly service: string; readonly userId: string; readonly content: string;
    readonly addedAt?: Date; readonly hash?: string;
  }) {
    this.service = init.service; this.userId = init.userId; this.content = init.content;
    this.addedAt = init.addedAt; this.hash = init.hash ?? '';
  }
}

/** 创作者作品列表查询参数。 */
export class SourceCreatorPostsQuery {
  readonly service: string; readonly artistId: string; readonly artistName: string;
  readonly page: number; readonly limit: number;
  readonly queryText?: string; readonly tagFilter?: string;

  constructor(init: {
    readonly service: string; readonly artistId: string; readonly artistName?: string;
    readonly page?: number; readonly limit?: number;
    readonly queryText?: string; readonly tagFilter?: string;
  }) {
    this.service = init.service; this.artistId = init.artistId; this.artistName = init.artistName ?? '';
    this.page = init.page ?? 0; this.limit = init.limit ?? 50;
    this.queryText = init.queryText; this.tagFilter = init.tagFilter;
  }
}

/** 漫画或轻小说的章节摘要。 */
export class MediaChapterSummary {
  readonly chapterId: string; readonly number: string; readonly title: string;
  readonly volume: string; readonly language: string; readonly scanlationGroup: string;
  readonly pageCount: number;

  constructor(init: {
    readonly chapterId: string; readonly number: string; readonly title: string;
    readonly volume?: string; readonly language?: string;
    readonly scanlationGroup?: string; readonly pageCount?: number;
  }) {
    this.chapterId = init.chapterId; this.number = init.number; this.title = init.title;
    this.volume = init.volume ?? ''; this.language = init.language ?? 'zh';
    this.scanlationGroup = init.scanlationGroup ?? ''; this.pageCount = init.pageCount ?? 0;
  }
}

export interface MediaWorkInit {
  readonly id: string; readonly sourceId: string; readonly sourceDisplayName: string;
  readonly category: ContentSourceCategory; readonly kind: MediaWorkKind;
  readonly title: string; readonly artistId: string; readonly artistName: string;
  readonly tags: readonly string[]; readonly translatedTitle?: string;
  readonly translatedArtistName?: string; readonly aspectRatio?: number;
  readonly width?: number; readonly height?: number; readonly fileSize?: number;
  readonly originUrl?: string; readonly uploaderName?: string;
  readonly tagGroups?: Readonly<Record<string, readonly string[]>>;
  readonly pageCount?: number; readonly score?: number; readonly bookmarkCount?: number;
  readonly md5?: string; readonly rating?: ContentRating; readonly isAi?: boolean;
  readonly previewUrl?: string; readonly sampleUrl?: string; readonly originalUrl?: string;
  readonly pageUrls?: readonly string[]; readonly description?: string;
  readonly sourceUrl?: string; readonly publishedAt?: Date; readonly artistAvatarUrl?: string;
  readonly primaryFileType?: string; readonly mediaHeaders?: Readonly<Record<string, string>>;
  readonly comments?: readonly SourceWorkComment[];
  readonly creatorService?: CreatorArchiveService;
  readonly attachments?: readonly CreatorPostAttachment[];
  readonly chapters?: readonly MediaChapterSummary[];
  readonly accentTopHex?: number; readonly accentBottomHex?: number;
}

/** 统一跨源作品模型，供 Ptilo / Prisma / Rossi 共享。 */
export class MediaWork {
  readonly id: string; readonly sourceId: string; readonly sourceDisplayName: string;
  readonly category: ContentSourceCategory; readonly kind: MediaWorkKind;
  readonly title: string; readonly translatedTitle?: string;
  readonly artistId: string; readonly artistName: string; readonly translatedArtistName?: string;
  readonly aspectRatio: number; readonly width?: number; readonly height?: number;
  readonly fileSize?: number; readonly originUrl: string; readonly uploaderName: string;
  readonly tagGroups: Readonly<Record<string, readonly string[]>>;
  readonly pageCount: number; readonly score: number; readonly bookmarkCount: number;
  readonly tags: readonly string[]; readonly md5?: string; readonly rating: ContentRating;
  readonly isAi: boolean; readonly previewUrl: string; readonly sampleUrl: string;
  readonly originalUrl: string; readonly pageUrls: readonly string[];
  readonly description: string; readonly sourceUrl: string; readonly publishedAt?: Date;
  readonly artistAvatarUrl: string; readonly primaryFileType: string;
  readonly mediaHeaders: Readonly<Record<string, string>>;
  readonly comments: readonly SourceWorkComment[];
  readonly creatorService?: CreatorArchiveService;
  readonly attachments: readonly CreatorPostAttachment[];
  readonly chapters: readonly MediaChapterSummary[];
  readonly accentTopHex: number; readonly accentBottomHex: number;

  constructor(init: MediaWorkInit) {
    this.id = init.id; this.sourceId = init.sourceId; this.sourceDisplayName = init.sourceDisplayName;
    this.category = init.category; this.kind = init.kind; this.title = init.title;
    this.translatedTitle = init.translatedTitle; this.artistId = init.artistId; this.artistName = init.artistName;
    this.translatedArtistName = init.translatedArtistName; this.aspectRatio = init.aspectRatio ?? 0.75;
    this.width = init.width; this.height = init.height; this.fileSize = init.fileSize;
    this.originUrl = init.originUrl ?? ''; this.uploaderName = init.uploaderName ?? '';
    this.tagGroups = init.tagGroups ?? {}; this.pageCount = init.pageCount ?? 1;
    this.score = init.score ?? 0; this.bookmarkCount = init.bookmarkCount ?? 0;
    this.tags = init.tags; this.md5 = init.md5; this.rating = init.rating ?? ContentRating.general;
    this.isAi = init.isAi ?? false; this.previewUrl = init.previewUrl ?? '';
    this.sampleUrl = init.sampleUrl ?? ''; this.originalUrl = init.originalUrl ?? '';
    this.pageUrls = init.pageUrls ?? []; this.description = init.description ?? '';
    this.sourceUrl = init.sourceUrl ?? ''; this.publishedAt = init.publishedAt;
    this.artistAvatarUrl = init.artistAvatarUrl ?? ''; this.primaryFileType = init.primaryFileType ?? '';
    this.mediaHeaders = init.mediaHeaders ?? {}; this.comments = init.comments ?? [];
    this.creatorService = init.creatorService; this.attachments = init.attachments ?? [];
    this.chapters = init.chapters ?? []; this.accentTopHex = init.accentTopHex ?? 0xff4a6648;
    this.accentBottomHex = init.accentBottomHex ?? 0xff222e21;
  }

  get isR18(): boolean { return this.rating === ContentRating.explicit; }
  get canonicalKey(): string { return `${this.sourceId}:${this.id}`; }
  get resolvedPageUrls(): readonly string[] {
    if (this.pageUrls.length > 0) return this.pageUrls;
    return this.originalUrl.length > 0 ? [this.originalUrl] : [];
  }

  copyWith(patch: Partial<MediaWorkInit> = {}): MediaWork {
    return new MediaWork({ ...this, ...patch });
  }
}

/** 跨源统一搜索请求。 */
export class SourceSearchQuery {
  readonly sourceId: string; readonly query: string; readonly page: number;
  readonly limit: number; readonly includeR18: boolean; readonly hideAi: boolean;
  readonly minScore?: number; readonly sort: string;
  readonly creatorService: CreatorArchiveService; readonly language: string;

  constructor(init: {
    readonly sourceId: string; readonly query?: string; readonly page?: number;
    readonly limit?: number; readonly includeR18?: boolean; readonly hideAi?: boolean;
    readonly minScore?: number; readonly sort?: string;
    readonly creatorService?: CreatorArchiveService; readonly language?: string;
  }) {
    this.sourceId = init.sourceId; this.query = init.query ?? '';
    this.page = init.page ?? 1; this.limit = init.limit ?? 24;
    this.includeR18 = init.includeR18 ?? false; this.hideAi = init.hideAi ?? false;
    this.minScore = init.minScore; this.sort = init.sort ?? 'popular_desc';
    this.creatorService = init.creatorService ?? CreatorArchiveService.all;
    this.language = init.language ?? 'all';
  }
}

/** 方言转译结果，用于搜索前向用户透明展示目标站点实际执行的查询语法。 */
export class TranslatedSiteQuery {
  readonly sourceId: string; readonly effectiveBaseUrl: string;
  readonly wireQuery: string; readonly requestPreview: string; readonly notes: readonly string[];

  constructor(init: {
    readonly sourceId: string; readonly effectiveBaseUrl: string;
    readonly wireQuery: string; readonly requestPreview: string; readonly notes?: readonly string[];
  }) {
    this.sourceId = init.sourceId; this.effectiveBaseUrl = init.effectiveBaseUrl;
    this.wireQuery = init.wireQuery; this.requestPreview = init.requestPreview;
    this.notes = init.notes ?? [];
  }
}

/** 跨源搜索响应。 */
export class SourceSearchResult {
  readonly sourceId: string; readonly translated: TranslatedSiteQuery;
  readonly works: readonly MediaWork[]; readonly totalEstimate: number; readonly hasNextPage: boolean;

  constructor(init: {
    readonly sourceId: string; readonly translated: TranslatedSiteQuery;
    readonly works: readonly MediaWork[]; readonly totalEstimate?: number; readonly hasNextPage?: boolean;
  }) {
    this.sourceId = init.sourceId; this.translated = init.translated;
    this.works = init.works; this.totalEstimate = init.totalEstimate ?? 0;
    this.hasNextPage = init.hasNextPage ?? false;
  }
}
