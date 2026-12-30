/**
 * Part 2 of 1:1 TypeScript port of `flutter/modules/module_prisma/lib/src/prisma_port/shim/`.
 * Re-exported in full from `./prisma_shims.ts`.
 *
 * Covers:
 * - `top_period_filter.dart`
 * - `failure.dart`, `result.dart`
 * - `post_card_badge_config.dart`
 * - `content_provider_config.dart`
 * - Referenced artist model contracts (`pawchive_account`, `artist_*`)
 */

// ---------------------------------------------------------------------------
// top_period_filter.dart
// ---------------------------------------------------------------------------

export enum TopPeriodFilter {
  none = 'none',
  day = 'day',
  week = 'week',
  month = 'month',
  year = 'year',
  allTime = 'allTime',
}

export function topPeriodFilterLabel(filter: TopPeriodFilter): string {
  switch (filter) {
    case TopPeriodFilter.none:
      return 'Latest';
    case TopPeriodFilter.day:
      return 'Top day';
    case TopPeriodFilter.week:
      return 'Top week';
    case TopPeriodFilter.month:
      return 'Top month';
    case TopPeriodFilter.year:
      return 'Top year';
    case TopPeriodFilter.allTime:
      return 'Top all time';
  }
}

export function topPeriodFilterLabelRu(filter: TopPeriodFilter): string {
  switch (filter) {
    case TopPeriodFilter.none:
      return 'Свежее';
    case TopPeriodFilter.day:
      return 'Топ дня';
    case TopPeriodFilter.week:
      return 'Топ недели';
    case TopPeriodFilter.month:
      return 'Топ месяца';
    case TopPeriodFilter.year:
      return 'Топ года';
    case TopPeriodFilter.allTime:
      return 'За всё время';
  }
}

export function topPeriodFilterLocalizedLabel(filter: TopPeriodFilter, isRu: boolean): string {
  return isRu ? topPeriodFilterLabelRu(filter) : topPeriodFilterLabel(filter);
}

// ---------------------------------------------------------------------------
// failure.dart & result.dart
// ---------------------------------------------------------------------------

export class Failure {
  readonly code: string;
  readonly message: string;
  readonly details?: unknown;

  constructor(init: { code: string; message: string; details?: unknown }) {
    this.code = init.code;
    this.message = init.message;
    this.details = init.details;
  }

  toString(): string {
    return `Failure(${this.code}, ${this.message})`;
  }
}

export abstract class Result<T> {
  get isSuccess(): boolean {
    return this instanceof Success;
  }

  fold<R>(handlers: {
    onSuccess: (data: T) => R;
    onError: (failure: Failure) => R;
  }): R {
    if (this instanceof Success) {
      return handlers.onSuccess(this.data);
    }
    return handlers.onError((this as unknown as ErrorResult<T>).failure);
  }
}

export class Success<T> extends Result<T> {
  readonly data: T;

  constructor(data: T) {
    super();
    this.data = data;
  }
}

export class ErrorResult<T> extends Result<T> {
  readonly failure: Failure;

  constructor(failure: Failure) {
    super();
    this.failure = failure;
  }
}

export { ErrorResult as Error };

// ---------------------------------------------------------------------------
// post_card_badge_config.dart
// ---------------------------------------------------------------------------

export interface PostCardBadgeConfigInit {
  showProvider?: boolean;
  showMediaType?: boolean;
  showRating?: boolean;
  showStatus?: boolean;
  showFavorite?: boolean;
  providerPosition?: string;
  mediaTypePosition?: string;
  ratingPosition?: string;
  statusPosition?: string;
  favoritePosition?: string;
}

export class PostCardBadgeConfig {
  static readonly positions: readonly string[] = [
    'topLeft',
    'topRight',
    'bottomLeft',
    'bottomRight',
  ];

  readonly showProvider: boolean;
  readonly showMediaType: boolean;
  readonly showRating: boolean;
  readonly showStatus: boolean;
  readonly showFavorite: boolean;
  readonly providerPosition: string;
  readonly mediaTypePosition: string;
  readonly ratingPosition: string;
  readonly statusPosition: string;
  readonly favoritePosition: string;

  constructor(init: PostCardBadgeConfigInit = {}) {
    this.showProvider = init.showProvider ?? true;
    this.showMediaType = init.showMediaType ?? true;
    this.showRating = init.showRating ?? true;
    this.showStatus = init.showStatus ?? true;
    this.showFavorite = init.showFavorite ?? true;
    this.providerPosition = init.providerPosition ?? 'topLeft';
    this.mediaTypePosition = init.mediaTypePosition ?? 'topRight';
    this.ratingPosition = init.ratingPosition ?? 'bottomLeft';
    this.statusPosition = init.statusPosition ?? 'bottomLeft';
    this.favoritePosition = init.favoritePosition ?? 'bottomRight';
  }

  copyWith(patch: PostCardBadgeConfigInit): PostCardBadgeConfig {
    return new PostCardBadgeConfig({
      showProvider: patch.showProvider ?? this.showProvider,
      showMediaType: patch.showMediaType ?? this.showMediaType,
      showRating: patch.showRating ?? this.showRating,
      showStatus: patch.showStatus ?? this.showStatus,
      showFavorite: patch.showFavorite ?? this.showFavorite,
      providerPosition: patch.providerPosition ?? this.providerPosition,
      mediaTypePosition: patch.mediaTypePosition ?? this.mediaTypePosition,
      ratingPosition: patch.ratingPosition ?? this.ratingPosition,
      statusPosition: patch.statusPosition ?? this.statusPosition,
      favoritePosition: patch.favoritePosition ?? this.favoritePosition,
    });
  }

  toJson(): Record<string, unknown> {
    return {
      showProvider: this.showProvider,
      showMediaType: this.showMediaType,
      showRating: this.showRating,
      showStatus: this.showStatus,
      showFavorite: this.showFavorite,
      providerPosition: this.providerPosition,
      mediaTypePosition: this.mediaTypePosition,
      ratingPosition: this.ratingPosition,
      statusPosition: this.statusPosition,
      favoritePosition: this.favoritePosition,
    };
  }

  static fromJson(json: Record<string, unknown>): PostCardBadgeConfig {
    return new PostCardBadgeConfig({
      showProvider: typeof json.showProvider === 'boolean' ? json.showProvider : true,
      showMediaType: typeof json.showMediaType === 'boolean' ? json.showMediaType : true,
      showRating: typeof json.showRating === 'boolean' ? json.showRating : true,
      showStatus: typeof json.showStatus === 'boolean' ? json.showStatus : true,
      showFavorite: typeof json.showFavorite === 'boolean' ? json.showFavorite : true,
      providerPosition: typeof json.providerPosition === 'string' ? json.providerPosition : 'topLeft',
      mediaTypePosition: typeof json.mediaTypePosition === 'string' ? json.mediaTypePosition : 'topRight',
      ratingPosition: typeof json.ratingPosition === 'string' ? json.ratingPosition : 'bottomLeft',
      statusPosition: typeof json.statusPosition === 'string' ? json.statusPosition : 'bottomLeft',
      favoritePosition: typeof json.favoritePosition === 'string' ? json.favoritePosition : 'bottomRight',
    });
  }

  equals(other: PostCardBadgeConfig): boolean {
    return (
      this.showProvider === other.showProvider &&
      this.showMediaType === other.showMediaType &&
      this.showRating === other.showRating &&
      this.showStatus === other.showStatus &&
      this.showFavorite === other.showFavorite &&
      this.providerPosition === other.providerPosition &&
      this.mediaTypePosition === other.mediaTypePosition &&
      this.ratingPosition === other.ratingPosition &&
      this.statusPosition === other.statusPosition &&
      this.favoritePosition === other.favoritePosition
    );
  }
}

// ---------------------------------------------------------------------------
// Referenced artist model contracts (from artists/models/*)
// ---------------------------------------------------------------------------

export enum ArtistSortOrder {
  popularityDesc = 'popularityDesc',
  recentPosts = 'recentPosts',
  postsAsc = 'postsAsc',
  postsDesc = 'postsDesc',
  oldestPosts = 'oldestPosts',
  nameAsc = 'nameAsc',
  topFollowers = 'topFollowers',
  trending = 'trending',
  dailyRanking = 'dailyRanking',
}

export class ArtistProfile {
  readonly id: string;
  readonly providerId: string;
  readonly service: string;
  readonly name: string;
  readonly displayName: string;
  readonly avatarUrl?: string;
  readonly bannerUrl?: string;
  readonly updatedAt?: Date;
  readonly postCount?: number;
  readonly url: string;

  constructor(init: {
    id: string;
    providerId: string;
    service: string;
    name: string;
    displayName: string;
    url: string;
    avatarUrl?: string;
    bannerUrl?: string;
    updatedAt?: Date;
    postCount?: number;
  }) {
    this.id = init.id;
    this.providerId = init.providerId;
    this.service = init.service;
    this.name = init.name;
    this.displayName = init.displayName;
    this.url = init.url;
    this.avatarUrl = init.avatarUrl;
    this.bannerUrl = init.bannerUrl;
    this.updatedAt = init.updatedAt;
    this.postCount = init.postCount;
  }
}

export class ArtistTag {
  readonly tag: string;
  readonly postCount: number;

  constructor(init: { tag: string; postCount: number }) {
    this.tag = init.tag;
    this.postCount = init.postCount;
  }

  static fromJson(json: Record<string, unknown>): ArtistTag {
    return new ArtistTag({
      tag: String(json.tag ?? ''),
      postCount: typeof json.post_count === 'number' ? Math.trunc(json.post_count) : 0,
    });
  }

  toJson(): Record<string, unknown> {
    return { tag: this.tag, post_count: this.postCount };
  }
}

export class ArtistLink {
  readonly id: string;
  readonly service: string;
  readonly name: string;
  readonly publicId?: string;
  readonly indexed?: Date;
  readonly updated?: Date;

  constructor(init: {
    id: string;
    service: string;
    name: string;
    publicId?: string;
    indexed?: Date;
    updated?: Date;
  }) {
    this.id = init.id;
    this.service = init.service;
    this.name = init.name;
    this.publicId = init.publicId;
    this.indexed = init.indexed;
    this.updated = init.updated;
  }

  static fromJson(json: Record<string, unknown>): ArtistLink {
    const parseD = (v: unknown) => {
      if (v == null) return undefined;
      const d = new Date(String(v));
      return Number.isNaN(d.getTime()) ? undefined : d;
    };
    return new ArtistLink({
      id: String(json.id ?? ''),
      service: String(json.service ?? ''),
      name: String(json.name ?? ''),
      publicId: json.public_id != null ? String(json.public_id) : undefined,
      indexed: parseD(json.indexed),
      updated: parseD(json.updated),
    });
  }

  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = { id: this.id, service: this.service, name: this.name };
    if (this.publicId !== undefined) out.public_id = this.publicId;
    return out;
  }
}

export class ArtistAnnouncement {
  readonly service: string;
  readonly userId: string;
  readonly content: string;
  readonly hash?: string;
  readonly added?: Date;

  constructor(init: {
    service: string;
    userId: string;
    content: string;
    hash?: string;
    added?: Date;
  }) {
    this.service = init.service;
    this.userId = init.userId;
    this.content = init.content;
    this.hash = init.hash;
    this.added = init.added;
  }

  static fromJson(json: Record<string, unknown>): ArtistAnnouncement {
    const added =
      json.added != null && !Number.isNaN(new Date(String(json.added)).getTime())
        ? new Date(String(json.added))
        : undefined;
    return new ArtistAnnouncement({
      service: String(json.service ?? ''),
      userId: String(json.user_id ?? ''),
      content: String(json.content ?? ''),
      hash: json.hash != null ? String(json.hash) : undefined,
      added,
    });
  }

  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = {
      service: this.service,
      user_id: this.userId,
      content: this.content,
    };
    if (this.hash !== undefined) out.hash = this.hash;
    if (this.added !== undefined) out.added = this.added.toISOString();
    return out;
  }
}

export class ArtistWorkQuery {
  readonly providerId: string;
  readonly service: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly queryText?: string;
  readonly tagFilter?: string;
  readonly mediaFilter?: string;
  readonly groupByPost: boolean;

  constructor(init: {
    providerId: string;
    service: string;
    artistId: string;
    artistName: string;
    queryText?: string;
    tagFilter?: string;
    mediaFilter?: string;
    groupByPost?: boolean;
  }) {
    this.providerId = init.providerId;
    this.service = init.service;
    this.artistId = init.artistId;
    this.artistName = init.artistName;
    this.queryText = init.queryText;
    this.tagFilter = init.tagFilter;
    this.mediaFilter = init.mediaFilter;
    this.groupByPost = init.groupByPost ?? false;
  }

  copyWith(patch: Partial<ArtistWorkQuery>): ArtistWorkQuery {
    return new ArtistWorkQuery({
      providerId: patch.providerId ?? this.providerId,
      service: patch.service ?? this.service,
      artistId: patch.artistId ?? this.artistId,
      artistName: patch.artistName ?? this.artistName,
      queryText: patch.queryText ?? this.queryText,
      tagFilter: patch.tagFilter ?? this.tagFilter,
      mediaFilter: patch.mediaFilter ?? this.mediaFilter,
      groupByPost: patch.groupByPost ?? this.groupByPost,
    });
  }
}

export class PawchiveAccount {
  /** Default host omitted per automated URL policy; populate from host config/credentials. */
  static readonly defaultBaseUrl = '';

  readonly id: string;
  readonly username: string;
  readonly sessionCookie: string;
  readonly baseUrl: string;
  readonly createdAt: Date;
  readonly lastSyncedAt?: Date;
  readonly isActive: boolean;
  readonly syncedArtistsCount: number;

  constructor(init: {
    id: string;
    username: string;
    sessionCookie: string;
    baseUrl?: string;
    createdAt: Date;
    lastSyncedAt?: Date;
    isActive?: boolean;
    syncedArtistsCount?: number;
  }) {
    this.id = init.id;
    this.username = init.username;
    this.sessionCookie = init.sessionCookie;
    this.baseUrl = init.baseUrl ?? PawchiveAccount.defaultBaseUrl;
    this.createdAt = init.createdAt;
    this.lastSyncedAt = init.lastSyncedAt;
    this.isActive = init.isActive ?? true;
    this.syncedArtistsCount = init.syncedArtistsCount ?? 0;
  }

  copyWith(patch: Partial<PawchiveAccount>): PawchiveAccount {
    return new PawchiveAccount({
      id: patch.id ?? this.id,
      username: patch.username ?? this.username,
      sessionCookie: patch.sessionCookie ?? this.sessionCookie,
      baseUrl: patch.baseUrl ?? this.baseUrl,
      createdAt: patch.createdAt ?? this.createdAt,
      lastSyncedAt: patch.lastSyncedAt ?? this.lastSyncedAt,
      isActive: patch.isActive ?? this.isActive,
      syncedArtistsCount: patch.syncedArtistsCount ?? this.syncedArtistsCount,
    });
  }

  toJson(): Record<string, unknown> {
    return {
      id: this.id,
      username: this.username,
      sessionCookie: this.sessionCookie,
      baseUrl: this.baseUrl,
      createdAt: this.createdAt.toISOString(),
      lastSyncedAt: this.lastSyncedAt?.toISOString() ?? null,
      isActive: this.isActive,
      syncedArtistsCount: this.syncedArtistsCount,
    };
  }

  static fromJson(json: Record<string, unknown>): PawchiveAccount {
    const parseDate = (v: unknown) => {
      if (v == null) return undefined;
      const d = new Date(String(v));
      return Number.isNaN(d.getTime()) ? undefined : d;
    };
    return new PawchiveAccount({
      id: String(json.id ?? ''),
      username: String(json.username ?? ''),
      sessionCookie: String(json.sessionCookie ?? ''),
      baseUrl: String(json.baseUrl ?? PawchiveAccount.defaultBaseUrl),
      createdAt: parseDate(json.createdAt) ?? new Date(),
      lastSyncedAt: parseDate(json.lastSyncedAt),
      isActive: typeof json.isActive === 'boolean' ? json.isActive : true,
      syncedArtistsCount:
        typeof json.syncedArtistsCount === 'number' ? Math.trunc(json.syncedArtistsCount) : 0,
    });
  }
}

