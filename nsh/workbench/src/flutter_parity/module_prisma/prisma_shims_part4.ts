/**
 * Part 4 of 1:1 TypeScript port of `flutter/modules/module_prisma/lib/src/prisma_port/shim/`.
 * Covers: `content_provider_config.dart`, `settings_service.dart`, `credential_store.dart`,
 * `dio_client.dart`, `content_provider.dart`, `backend.dart`.
 * Re-exported in full from `./prisma_shims.ts`.
 */

import {
  type ArtistAnnouncement,
  type ArtistLink,
  type ArtistProfile,
  ArtistSortOrder,
  type ArtistTag,
  type ArtistWorkQuery,
  ErrorResult,
  Failure,
  Result,
  Success,
  TopPeriodFilter,
} from './prisma_shims_part2';
import { AppSettings } from './prisma_shims_part3';
import type { Post, PostComment, PostNote, ProviderHealth, TagSuggestion } from './prisma_shims';

// ---------------------------------------------------------------------------
// content_provider_config.dart
// ---------------------------------------------------------------------------

export interface ContentProviderConfigInit {
  id: string;
  name: string;
  baseUrl: string;
  apiType: string;
  enabled: boolean;
  priority: number;
  timeoutSeconds: number;
  customHeaders: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export class ContentProviderConfig {
  readonly id: string;
  readonly name: string;
  readonly baseUrl: string;
  readonly apiType: string;
  readonly enabled: boolean;
  readonly priority: number;
  readonly timeoutSeconds: number;
  readonly customHeaders: Record<string, string>;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(init: ContentProviderConfigInit) {
    this.id = init.id;
    this.name = init.name;
    this.baseUrl = init.baseUrl;
    this.apiType = init.apiType;
    this.enabled = init.enabled;
    this.priority = init.priority;
    this.timeoutSeconds = init.timeoutSeconds;
    this.customHeaders = { ...init.customHeaders };
    this.createdAt = init.createdAt;
    this.updatedAt = init.updatedAt;
  }

  get supportedTopPeriods(): Set<TopPeriodFilter> {
    switch (this.apiType.toLowerCase()) {
      case 'danbooru':
      case 'e621':
      case 'mangadex':
      case 'moebooru':
        return new Set([
          TopPeriodFilter.none,
          TopPeriodFilter.day,
          TopPeriodFilter.week,
          TopPeriodFilter.month,
          TopPeriodFilter.year,
          TopPeriodFilter.allTime,
        ]);
      case 'pixiv':
        return new Set([
          TopPeriodFilter.none,
          TopPeriodFilter.day,
          TopPeriodFilter.week,
          TopPeriodFilter.month,
        ]);
      case 'paheal':
      case 'rule34_paheal':
      case 'pawchive':
      case 'fapello':
      case 'xvideos':
        return new Set([TopPeriodFilter.none]);
      default:
        return new Set([TopPeriodFilter.none, TopPeriodFilter.allTime]);
    }
  }

  copyWith(patch: Partial<ContentProviderConfigInit>): ContentProviderConfig {
    return new ContentProviderConfig({
      id: patch.id ?? this.id,
      name: patch.name ?? this.name,
      baseUrl: patch.baseUrl ?? this.baseUrl,
      apiType: patch.apiType ?? this.apiType,
      enabled: patch.enabled ?? this.enabled,
      priority: patch.priority ?? this.priority,
      timeoutSeconds: patch.timeoutSeconds ?? this.timeoutSeconds,
      customHeaders: patch.customHeaders ?? this.customHeaders,
      createdAt: patch.createdAt ?? this.createdAt,
      updatedAt: patch.updatedAt ?? this.updatedAt,
    });
  }

  toJson(): Record<string, unknown> {
    return {
      id: this.id,
      name: this.name,
      baseUrl: this.baseUrl,
      apiType: this.apiType,
      enabled: this.enabled,
      priority: this.priority,
      timeoutSeconds: this.timeoutSeconds,
      customHeaders: this.customHeaders,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  static fromJson(json: Record<string, unknown>): ContentProviderConfig {
    const headers: Record<string, string> = {};
    if (json.customHeaders && typeof json.customHeaders === 'object') {
      for (const [k, v] of Object.entries(json.customHeaders as Record<string, unknown>)) {
        headers[k] = String(v);
      }
    }
    return new ContentProviderConfig({
      id: String(json.id),
      name: String(json.name),
      baseUrl: String(json.baseUrl),
      apiType: String(json.apiType),
      enabled: typeof json.enabled === 'boolean' ? json.enabled : true,
      priority: typeof json.priority === 'number' ? Math.trunc(json.priority) : 0,
      timeoutSeconds: typeof json.timeoutSeconds === 'number' ? Math.trunc(json.timeoutSeconds) : 20,
      customHeaders: headers,
      createdAt: new Date(String(json.createdAt)),
      updatedAt: new Date(String(json.updatedAt)),
    });
  }
}

export function resolveSupportedTopPeriods(
  activeConfigs: Iterable<ContentProviderConfig>,
): Set<TopPeriodFilter> {
  const list = Array.from(activeConfigs);
  if (list.length === 0) {
    return new Set([TopPeriodFilter.none, TopPeriodFilter.allTime]);
  }
  if (list.length === 1) {
    return list[0].supportedTopPeriods;
  }
  let common = new Set(list[0].supportedTopPeriods);
  for (const p of list.slice(1)) {
    const periods = p.supportedTopPeriods;
    common = new Set(Array.from(common).filter((x) => periods.has(x)));
  }
  if (list.some((p) => p.supportedTopPeriods.has(TopPeriodFilter.allTime))) {
    common.add(TopPeriodFilter.allTime);
  }
  common.add(TopPeriodFilter.none);
  return common;
}

// ---------------------------------------------------------------------------
// settings_service.dart & credential_store.dart & dio_client.dart
// ---------------------------------------------------------------------------

export interface KeyValueStore {
  getString(key: string): Promise<string | null>;
  setString(key: string, value: string): Promise<void>;
}

const memorySettingsStore = new Map<string, string>();
const defaultKvStore: KeyValueStore = {
  async getString(key) {
    return memorySettingsStore.get(key) ?? null;
  },
  async setString(key, value) {
    memorySettingsStore.set(key, value);
  },
};

export class SettingsService {
  static readonly storageKey = 'venire.prisma_port.app_settings';
  private readonly _store: KeyValueStore;

  constructor(store: KeyValueStore = defaultKvStore) {
    this._store = store;
  }

  async getSettings(): Promise<Result<AppSettings>> {
    try {
      const raw = await this._store.getString(SettingsService.storageKey);
      if (!raw) return new Success(AppSettings.defaults);
      return new Success(AppSettings.fromJson(JSON.parse(raw) as Record<string, unknown>));
    } catch (e) {
      return new ErrorResult(
        new Failure({ code: 'prisma_port.settings', message: String(e), details: e }),
      );
    }
  }

  async updateSettings(settings: AppSettings): Promise<Result<void>> {
    try {
      await this._store.setString(SettingsService.storageKey, JSON.stringify(settings.toJson()));
      return new Success(undefined);
    } catch (e) {
      return new ErrorResult(
        new Failure({ code: 'prisma_port.settings', message: String(e), details: e }),
      );
    }
  }
}

export interface SecureStoreAdapter {
  read(key: string): Promise<string | null>;
  write(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

const memorySecureStore = new Map<string, string>();
const defaultSecureStore: SecureStoreAdapter = {
  async read(key) {
    return memorySecureStore.get(key) ?? null;
  },
  async write(key, value) {
    memorySecureStore.set(key, value);
  },
  async delete(key) {
    memorySecureStore.delete(key);
  },
};

export class CredentialStore {
  static readonly keyPrefix = 'prisma.provider.';
  private readonly _store: SecureStoreAdapter;

  constructor(store: SecureStoreAdapter = defaultSecureStore) {
    this._store = store;
  }

  async read(providerId: string): Promise<Record<string, string>> {
    try {
      const raw = await this._store.read(`${CredentialStore.keyPrefix}${providerId}`);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) out[k] = String(v);
      return out;
    } catch {
      return {};
    }
  }

  async write(providerId: string, secrets: Record<string, string>): Promise<boolean> {
    try {
      const key = `${CredentialStore.keyPrefix}${providerId}`;
      if (Object.keys(secrets).length === 0) {
        await this._store.delete(key);
      } else {
        await this._store.write(key, JSON.stringify(secrets));
      }
      return true;
    } catch {
      return false;
    }
  }

  async delete(providerId: string): Promise<boolean> {
    return this.write(providerId, {});
  }
}

export interface DioConfig {
  connectTimeoutMs: number;
  receiveTimeoutMs: number;
  headers: Record<string, string>;
}

export class DioClient {
  readonly config: DioConfig;

  constructor(userAgent = 'Prisma/4.2.4-beta.2 Flutter local booru browser') {
    this.config = {
      connectTimeoutMs: 15_000,
      receiveTimeoutMs: 30_000,
      headers: { 'User-Agent': userAgent },
    };
  }
}

// ---------------------------------------------------------------------------
// content_provider.dart
// ---------------------------------------------------------------------------

export interface CancelToken {
  readonly isCancelled: boolean;
  cancel(reason?: unknown): void;
}

export interface ContentProvider {
  readonly id: string;
  readonly name: string;
  readonly baseUrl: string;
  readonly supportedTopPeriods?: ReadonlySet<TopPeriodFilter>;
  searchPosts(params: {
    tags: string[];
    page: number;
    limit?: number;
    rating?: string;
    topPeriod?: TopPeriodFilter;
    cancelToken?: CancelToken;
  }): Promise<Post[]>;
  getPost(id: string): Promise<Post | null>;
  checkHealth(): Promise<ProviderHealth>;
}

export interface PostPageProvider {
  postPageUrl(post: Post): string | null;
}

export interface MediaHeadersProvider {
  mediaHeaders(post: Post): Record<string, string>;
}

export interface CommentProvider {
  getComments(postId: string): Promise<PostComment[]>;
}

export interface NoteProvider {
  getNotes(postId: string): Promise<PostNote[]>;
}

export interface TagSuggestionProvider {
  suggestTags(query: string, limit?: number): Promise<TagSuggestion[]>;
}

export interface TagMetadataProvider {
  categorizeTags(tags: string[]): Promise<Record<string, string[]>>;
}

export interface TagLimitProvider {
  readonly maxSearchTags: number;
}

export interface ArtistProvider {
  listArtists(params?: {
    service?: string;
    services?: string[];
    query?: string;
    sort?: ArtistSortOrder;
    page?: number;
    limit?: number;
  }): Promise<ArtistProfile[]>;
  searchArtists(
    query: string,
    params?: {
      service?: string;
      services?: string[];
      sort?: ArtistSortOrder;
      page?: number;
      limit?: number;
    },
  ): Promise<ArtistProfile[]>;
  getArtistPosts(params: {
    query: ArtistWorkQuery;
    page?: number;
    limit?: number;
  }): Promise<Post[]>;
  getArtistPostComments(service: string, artistId: string, postId: string): Promise<PostComment[]>;
  getArtistTags?(service: string, artistId: string): Promise<ArtistTag[]>;
  getArtistLinks?(service: string, artistId: string): Promise<ArtistLink[]>;
  getArtistAnnouncements?(service: string, artistId: string): Promise<ArtistAnnouncement[]>;
  getArtistProfile?(service: string, artistId: string): Promise<ArtistProfile | null>;
  getArtistsCount?(params?: {
    service?: string;
    services?: string[];
    query?: string;
  }): Promise<number | null>;
}

export interface MangaChapterProvider {
  fetchChapters(mangaId: string): Promise<unknown>;
  fetchChapterPages(chapterId: string): Promise<string[]>;
}

export interface NovelChapterProvider {
  fetchChapters(novelId: string): Promise<unknown>;
  fetchChapterContent(chapterId: string): Promise<string>;
}

export interface MultiPageProvider {
  getPostPages(post: Post): Promise<Post[]>;
}

// ---------------------------------------------------------------------------
// backend.dart services
// ---------------------------------------------------------------------------

export class ProviderManager {
  private readonly _configs: ContentProviderConfig[];
  private readonly _artistProviders: ArtistProvider[];

  constructor(init: {
    configs?: ContentProviderConfig[];
    artistProviders?: ArtistProvider[];
  } = {}) {
    this._configs = init.configs ?? [];
    this._artistProviders = init.artistProviders ?? [];
  }

  async loadArtistConfigs(enabledOnly = true): Promise<Result<ContentProviderConfig[]>> {
    const list = this._configs
      .filter((c) => !enabledOnly || c.enabled)
      .sort((a, b) => a.priority - b.priority);
    return new Success(list);
  }

  async activeArtistProviders(): Promise<Result<readonly ArtistProvider[]>> {
    return new Success(Object.freeze([...this._artistProviders]));
  }
}

export class CacheService {
  async cachePosts(_posts: Post[]): Promise<void> {
    // no-op during the port stage
  }
}

export class DownloadManagerService {}

export class FavoriteService {
  async addFavorite(
    _post: Post,
    _options?: { settings?: AppSettings; downloadManager?: DownloadManagerService },
  ): Promise<Result<void>> {
    return new Success(undefined);
  }

  async removeFavorite(_postId: string, _providerId: string): Promise<Result<void>> {
    return new Success(undefined);
  }
}
