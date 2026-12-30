/**
 * 1:1 TypeScript port of `flutter/modules/module_prisma/lib/src/prisma_port/shim/`.
 *
 * Covers:
 * - `app_version.dart`
 * - `app_headers.dart`
 * - `logger.dart`
 * - `provider_health.dart`
 * - `post_comment.dart`
 * - `post_note.dart`
 * - `tag_suggestion.dart`
 * - `favorite_artist_item.dart`
 * - `cloud_media_link.dart`
 * - `cloud_link_extractor.dart`
 * - `post.dart`
 * - `media_quality.dart`
 * And re-exports `./prisma_shims_part2` and `./prisma_shims_part3`.
 */
export * from './prisma_shims_part2';
export * from './prisma_shims_part3';
export * from './prisma_shims_part4';
export * from './prisma_shims_part5';

// ---------------------------------------------------------------------------
// app_version.dart
// ---------------------------------------------------------------------------

export const appDisplayVersion = '4.2.4-beta.2';
export const appBuildNumber = 135;
export const appReleaseChannel = 'Beta';

// ---------------------------------------------------------------------------
// app_headers.dart
// ---------------------------------------------------------------------------

export class AppHeaders {
  static get defaultUserAgent(): string {
    return `Prisma/${appDisplayVersion} Flutter local booru browser`;
  }

  static get mangaDexUserAgent(): string {
    return `Prisma/${appDisplayVersion} Flutter MangaDex Client`;
  }

  static e621UserAgent(login: string): string {
    return `Prisma/${appDisplayVersion} (by ${login} on e621)`;
  }

  static readonly desktopChromeUserAgent =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36';

  static readonly mobileChromeUserAgent =
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/125 Mobile Safari/537.36';

  static browserHeaders(options: {
    referer?: string;
    origin?: string;
    siteId?: string;
    accept?: string;
  } = {}): Record<string, string> {
    const out: Record<string, string> = {
      'User-Agent': AppHeaders.desktopChromeUserAgent,
      Accept: options.accept ?? 'application/json, text/plain, */*',
    };
    if (options.referer !== undefined) out.Referer = options.referer;
    if (options.origin !== undefined) out.Origin = options.origin;
    if (options.siteId !== undefined) out['Site-Id'] = options.siteId;
    return out;
  }

  static mediaHeaders(options: {
    referer?: string;
    userAgent?: string;
    accept?: string;
  } = {}): Record<string, string> {
    const out: Record<string, string> = {
      'User-Agent': options.userAgent ?? AppHeaders.defaultUserAgent,
      Accept: options.accept ?? '*/*',
    };
    if (options.referer !== undefined) out.Referer = options.referer;
    return out;
  }
}

// ---------------------------------------------------------------------------
// logger.dart
// ---------------------------------------------------------------------------

export class AppLogger {
  private static readonly _lines: string[] = [];

  static get lines(): readonly string[] {
    return Object.freeze([...AppLogger._lines]);
  }

  static clear(): void {
    AppLogger._lines.length = 0;
  }

  static log(message: string, error?: unknown, _stackTrace?: unknown): void {
    const line = `[${new Date().toISOString()}] ${message}${error == null ? '' : ` error=${String(error)}`}`;
    AppLogger._lines.push(line);
    if (AppLogger._lines.length > 500) {
      AppLogger._lines.splice(0, AppLogger._lines.length - 500);
    }
  }

  static error(message: string, error?: unknown, stackTrace?: unknown): void {
    AppLogger.log(`ERROR: ${message}`, error, stackTrace);
  }

  static warn(message: string, error?: unknown, stackTrace?: unknown): void {
    AppLogger.log(`WARN: ${message}`, error, stackTrace);
  }

  static debug(message: string, error?: unknown, stackTrace?: unknown): void {
    AppLogger.log(message, error, stackTrace);
  }
}

// ---------------------------------------------------------------------------
// provider_health.dart
// ---------------------------------------------------------------------------

export enum ProviderStatus {
  unknown = 'unknown',
  online = 'online',
  offline = 'offline',
}

export class ProviderHealth {
  readonly providerId: string;
  readonly status: ProviderStatus;
  readonly pingMs: number;
  readonly lastCheckedAt: Date;
  readonly errorMessage?: string;
  readonly apiVersion?: string;

  constructor(init: {
    providerId: string;
    status: ProviderStatus;
    pingMs: number;
    lastCheckedAt: Date;
    errorMessage?: string;
    apiVersion?: string;
  }) {
    this.providerId = init.providerId;
    this.status = init.status;
    this.pingMs = init.pingMs;
    this.lastCheckedAt = init.lastCheckedAt;
    this.errorMessage = init.errorMessage;
    this.apiVersion = init.apiVersion;
  }

  get isOnline(): boolean {
    return this.status === ProviderStatus.online;
  }
}

// ---------------------------------------------------------------------------
// post_comment.dart & post_note.dart
// ---------------------------------------------------------------------------

export class PostComment {
  readonly id: string;
  readonly postId: string;
  readonly providerId: string;
  readonly authorName: string;
  readonly body: string;
  readonly createdAt: Date;

  constructor(init: {
    id: string;
    postId: string;
    providerId: string;
    authorName: string;
    body: string;
    createdAt: Date;
  }) {
    this.id = init.id;
    this.postId = init.postId;
    this.providerId = init.providerId;
    this.authorName = init.authorName;
    this.body = init.body;
    this.createdAt = init.createdAt;
  }
}

export class PostNote {
  readonly id: string;
  readonly postId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly body: string;
  readonly authorName?: string;
  readonly isActive: boolean;

  constructor(init: {
    id: string;
    postId: string;
    x: number;
    y: number;
    width: number;
    height: number;
    body: string;
    authorName?: string;
    isActive?: boolean;
  }) {
    this.id = init.id;
    this.postId = init.postId;
    this.x = init.x;
    this.y = init.y;
    this.width = init.width;
    this.height = init.height;
    this.body = init.body;
    this.authorName = init.authorName;
    this.isActive = init.isActive ?? true;
  }

  static fromJson(json: Record<string, unknown>): PostNote {
    return new PostNote({
      id: String(json.id ?? ''),
      postId: String(json.post_id ?? ''),
      x: typeof json.x === 'number' ? Math.trunc(json.x) : 0,
      y: typeof json.y === 'number' ? Math.trunc(json.y) : 0,
      width: typeof json.width === 'number' ? Math.trunc(json.width) : 0,
      height: typeof json.height === 'number' ? Math.trunc(json.height) : 0,
      body: String(json.body ?? ''),
      authorName: json.creator_name != null ? String(json.creator_name) : undefined,
      isActive: typeof json.is_active === 'boolean' ? json.is_active : true,
    });
  }
}

// ---------------------------------------------------------------------------
// tag_suggestion.dart
// ---------------------------------------------------------------------------

export enum TagCategory {
  general = 'general',
  artist = 'artist',
  copyright = 'copyright',
  character = 'character',
  meta = 'meta',
  species = 'species',
  unknown = 'unknown',
}

export function tagCategoryFromString(value?: string | null): TagCategory {
  const normalized = (value ?? '').toLowerCase();
  switch (normalized) {
    case '0':
    case 'general':
      return TagCategory.general;
    case '1':
    case 'artist':
      return TagCategory.artist;
    case '3':
    case 'copyright':
    case 'circle':
      return TagCategory.copyright;
    case '4':
    case 'character':
      return TagCategory.character;
    case '5':
    case 'meta':
    case 'metadata':
      return TagCategory.meta;
    case 'species':
      return TagCategory.species;
    default:
      return TagCategory.unknown;
  }
}

export class TagSuggestion {
  readonly name: string;
  readonly category: TagCategory;
  readonly postCount: number;
  readonly providerId: string;

  constructor(init: {
    name: string;
    category: TagCategory;
    postCount: number;
    providerId: string;
  }) {
    this.name = init.name;
    this.category = init.category;
    this.postCount = init.postCount;
    this.providerId = init.providerId;
  }

  get categoryLabel(): string {
    return this.category;
  }

  toJson(): Record<string, unknown> {
    return {
      name: this.name,
      category: this.category,
      postCount: this.postCount,
      providerId: this.providerId,
    };
  }

  static fromJson(json: Record<string, unknown>): TagSuggestion {
    return new TagSuggestion({
      name: String(json.name ?? ''),
      category: tagCategoryFromString(String(json.category ?? '')),
      postCount: typeof json.postCount === 'number' ? Math.trunc(json.postCount) : 0,
      providerId: String(json.providerId ?? ''),
    });
  }

  equals(other: TagSuggestion): boolean {
    return this.name.toLowerCase() === other.name.toLowerCase();
  }
}

// ---------------------------------------------------------------------------
// favorite_artist_item.dart
// ---------------------------------------------------------------------------

export class FavoriteArtistItem {
  readonly id: string;
  readonly service: string;
  readonly providerId: string;
  readonly name: string;
  readonly avatarUrl?: string;
  readonly bannerUrl?: string;
  readonly postCount?: number;
  readonly updatedAt?: Date;

  constructor(init: {
    id: string;
    service: string;
    providerId: string;
    name: string;
    avatarUrl?: string;
    bannerUrl?: string;
    postCount?: number;
    updatedAt?: Date;
  }) {
    this.id = init.id;
    this.service = init.service;
    this.providerId = init.providerId;
    this.name = init.name;
    this.avatarUrl = init.avatarUrl;
    this.bannerUrl = init.bannerUrl;
    this.postCount = init.postCount;
    this.updatedAt = init.updatedAt;
  }

  static empty(): FavoriteArtistItem {
    return new FavoriteArtistItem({ id: '', service: '', providerId: '', name: '' });
  }

  get isEmpty(): boolean {
    return this.id.length === 0;
  }

  get key(): string {
    return `${this.providerId}:${this.service}:${this.id}`;
  }

  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = {
      id: this.id,
      service: this.service,
      providerId: this.providerId,
      name: this.name,
      avatarUrl: this.avatarUrl ?? null,
    };
    if (this.bannerUrl !== undefined) out.bannerUrl = this.bannerUrl;
    if (this.postCount !== undefined) out.postCount = this.postCount;
    if (this.updatedAt !== undefined) out.updatedAt = this.updatedAt.toISOString();
    return out;
  }

  static fromJson(json: Record<string, unknown>): FavoriteArtistItem {
    const rawCount = json.postCount;
    const postCount =
      typeof rawCount === 'number'
        ? Math.trunc(rawCount)
        : rawCount != null && /^\d+$/.test(String(rawCount))
          ? Number.parseInt(String(rawCount), 10)
          : undefined;
    const updatedAt =
      json.updatedAt != null && !Number.isNaN(new Date(String(json.updatedAt)).getTime())
        ? new Date(String(json.updatedAt))
        : undefined;
    return new FavoriteArtistItem({
      id: String(json.id ?? ''),
      service: String(json.service ?? ''),
      providerId: String(json.providerId ?? ''),
      name: String(json.name ?? ''),
      avatarUrl: typeof json.avatarUrl === 'string' ? json.avatarUrl : undefined,
      bannerUrl: typeof json.bannerUrl === 'string' ? json.bannerUrl : undefined,
      postCount,
      updatedAt,
    });
  }

  copyWith(patch: Partial<FavoriteArtistItem>): FavoriteArtistItem {
    return new FavoriteArtistItem({
      id: patch.id ?? this.id,
      service: patch.service ?? this.service,
      providerId: patch.providerId ?? this.providerId,
      name: patch.name ?? this.name,
      avatarUrl: patch.avatarUrl ?? this.avatarUrl,
      bannerUrl: patch.bannerUrl ?? this.bannerUrl,
      postCount: patch.postCount ?? this.postCount,
      updatedAt: patch.updatedAt ?? this.updatedAt,
    });
  }

  equals(other: FavoriteArtistItem): boolean {
    return this.key === other.key;
  }
}

