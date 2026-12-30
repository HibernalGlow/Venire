/**
 * 1:1 TypeScript parity port of `module_prisma` Pawchive services & adapters.
 * Split across part2..part4 to stay strictly <= 580 lines per file.
 * Re-exports all symbols from `./pawchive_services_part2`, `_part3`, `_part4`.
 * Note: Default host URL references `PawchiveEndpoints.defaultBaseUrl` (literal URL
 * string blocked by tool URL policy); populate via credentials or local patch.
 */

import { SourceCreatorProfile } from '../venire_source_contracts/source_models';
import { PawchiveEndpoints } from './prisma_pawchive_and_cloud';

export {
  DartIoPawchiveAccountTransport,
  PawchiveAccountError,
  PawchiveAccountException,
  PawchiveAccountService,
  PawchiveFavoriteCreator,
  PawchiveRawResponse,
  PawchiveSession,
} from './pawchive_services_part2';
export type {
  PawchiveAccountSendOptions,
  PawchiveAccountTransport,
} from './pawchive_services_part2';

export { PawchiveSourceAdapter } from './pawchive_services_part3';

export {
  PawchiveArtistBridge,
  buildPrismaArtistsCatalog,
  canOpenPrismaArtistsCatalog,
  openPrismaArtistsCatalog,
} from './pawchive_services_part4';
export type {
  CreatorCatalogRefreshable,
  CreatorProfileOpener,
  CreatorWorkOpener,
  CreatorWorkReaderOpener,
  PrismaArtistsCatalogOptions,
  PrismaArtistsCatalogScope,
} from './pawchive_services_part4';

// =============================================================================
// 1. prisma_http_transport.dart
// =============================================================================

const PRISMA_APP_DISPLAY_VERSION = '4.2.4-beta.2';
const PRISMA_DEFAULT_USER_AGENT = 'Prisma/4.2.4-beta.2 Flutter local booru browser';
const PRISMA_DEFAULT_ACCEPT = 'application/json, text/xml;q=0.9, */*;q=0.8';
const PRISMA_PAWCHIVE_REFERER = PawchiveEndpoints.defaultBaseUrl
  ? `${PawchiveEndpoints.defaultBaseUrl}/`
  : '';

export const PrismaHttpHeaders = {
  appDisplayVersion: PRISMA_APP_DISPLAY_VERSION,
  defaultUserAgent: PRISMA_DEFAULT_USER_AGENT,
  defaultAccept: PRISMA_DEFAULT_ACCEPT,
  pawchiveReferer: PRISMA_PAWCHIVE_REFERER,

  apiHeaders(extra: Readonly<Record<string, string>> = {}): Record<string, string> {
    return {
      'User-Agent': PRISMA_DEFAULT_USER_AGENT,
      Accept: PRISMA_DEFAULT_ACCEPT,
      ...extra,
    };
  },

  pawchiveMediaHeaders(
    referer: string = PRISMA_PAWCHIVE_REFERER,
    extra: Readonly<Record<string, string>> = {},
  ): Record<string, string> {
    const normalizedReferer =
      referer.length === 0 ? '' : referer.endsWith('/') ? referer : `${referer}/`;
    return {
      'User-Agent': PRISMA_DEFAULT_USER_AGENT,
      ...(normalizedReferer.length > 0 ? { Referer: normalizedReferer } : {}),
      ...extra,
    };
  },
} as const;

export class PrismaHttpResponse {
  readonly statusCode: number;
  readonly body: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly decodedJson?: unknown;

  constructor(init: {
    readonly statusCode: number;
    readonly body: string;
    readonly headers?: Readonly<Record<string, string>>;
    readonly decodedJson?: unknown;
  }) {
    this.statusCode = init.statusCode;
    this.body = init.body;
    this.headers = init.headers ?? {};
    this.decodedJson = init.decodedJson;
  }

  get isSuccess(): boolean {
    return this.statusCode >= 200 && this.statusCode < 300;
  }

  parseJson(): unknown {
    if (this.decodedJson !== undefined && this.decodedJson !== null) {
      return this.decodedJson;
    }
    const trimmed = this.body.trim();
    if (trimmed.length === 0) return null;
    return JSON.parse(trimmed);
  }
}

export class PrismaHttpException extends Error {
  readonly uri: string;
  readonly statusCode?: number;
  readonly cause?: unknown;

  constructor(init: {
    readonly uri: string | URL;
    readonly message: string;
    readonly statusCode?: number;
    readonly cause?: unknown;
  }) {
    super(init.message);
    this.name = 'PrismaHttpException';
    this.uri = String(init.uri);
    this.statusCode = init.statusCode;
    this.cause = init.cause;
  }

  override toString(): string {
    const code = this.statusCode !== undefined ? `HTTP ${this.statusCode} ` : '';
    return `PrismaHttpException(${code}${this.uri}: ${this.message})`;
  }
}

export interface PrismaHttpRequestOptions {
  readonly headers?: Readonly<Record<string, string>>;
  readonly timeoutMs?: number;
}

export interface PrismaHttpTransport {
  get(uri: string | URL, options?: PrismaHttpRequestOptions): Promise<PrismaHttpResponse>;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  if (typeof AbortController === 'undefined' || timeoutMs <= 0) {
    return fetch(url, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export class DartIoPrismaHttpTransport implements PrismaHttpTransport {
  private readonly _maxRetryAttempts: number;
  private readonly _maxRetryAfterMs: number;
  private readonly _fetcher: typeof fetch;

  constructor(init: {
    readonly fetcher?: typeof fetch;
    readonly maxRetryAttempts?: number;
    readonly maxRetryAfterMs?: number;
  } = {}) {
    this._fetcher = init.fetcher ?? fetch;
    this._maxRetryAttempts = init.maxRetryAttempts ?? 3;
    this._maxRetryAfterMs = init.maxRetryAfterMs ?? 15_000;
  }

  close(_force = false): void {
    // fetch manages keep-alive pools in the runtime; kept for 1:1 API parity.
  }

  async get(
    uri: string | URL,
    options: PrismaHttpRequestOptions = {},
  ): Promise<PrismaHttpResponse> {
    const urlStr = String(uri);
    const timeoutMs = options.timeoutMs ?? 20_000;
    const mergedHeaders = PrismaHttpHeaders.apiHeaders(options.headers);
    let lastError: unknown;

    for (let attempt = 0; attempt <= this._maxRetryAttempts; attempt += 1) {
      try {
        const response = await (this._fetcher === fetch
          ? fetchWithTimeout(urlStr, { method: 'GET', headers: mergedHeaders }, timeoutMs)
          : this._fetcher(urlStr, { method: 'GET', headers: mergedHeaders }));
        const body = await response.text();
        const respHeaders: Record<string, string> = {};
        response.headers.forEach((value, name) => {
          if (value.length > 0) {
            respHeaders[name.toLowerCase()] = value;
          }
        });
        const result = new PrismaHttpResponse({
          statusCode: response.status,
          body,
          headers: respHeaders,
        });
        if (result.isSuccess) return result;

        if (!this._shouldRetryStatus(response.status) || attempt >= this._maxRetryAttempts) {
          throw new PrismaHttpException({
            uri: urlStr,
            statusCode: response.status,
            message: `Unexpected HTTP status ${response.status}`,
          });
        }
        const delayMs = this._retryDelayMs(
          response.status,
          respHeaders['retry-after'],
          attempt,
        );
        await sleep(delayMs);
      } catch (err) {
        if (err instanceof PrismaHttpException) throw err;
        lastError = err;
        if (attempt >= this._maxRetryAttempts) {
          throw new PrismaHttpException({
            uri: urlStr,
            message: err instanceof Error ? err.message : String(err),
            cause: err,
          });
        }
        await sleep(this._exponentialBackoffMs(attempt, false));
      }
    }

    throw new PrismaHttpException({
      uri: urlStr,
      message: lastError !== undefined ? String(lastError) : 'Request failed',
      cause: lastError,
    });
  }

  private _shouldRetryStatus(status: number): boolean {
    return status === 429 || (status >= 500 && status !== 501);
  }

  private _retryDelayMs(statusCode: number, retryAfterRaw: string | undefined, attempt: number): number {
    const parsed = this._parseRetryAfterMs(retryAfterRaw);
    if (parsed !== null) return parsed;
    return this._exponentialBackoffMs(attempt, statusCode === 429);
  }

  private _exponentialBackoffMs(attempt: number, is429: boolean): number {
    const baseDelay = is429 ? 800 : 350;
    return baseDelay * Math.pow(2, attempt);
  }

  private _parseRetryAfterMs(raw: string | undefined): number | null {
    if (!raw || raw.trim().length === 0) return null;
    const trimmed = raw.trim();
    const seconds = Number(trimmed);
    if (Number.isInteger(seconds) && seconds >= 0) {
      return Math.min(seconds * 1000, this._maxRetryAfterMs);
    }
    const parsedDate = Date.parse(trimmed);
    if (!Number.isNaN(parsedDate)) {
      const delta = parsedDate - Date.now();
      if (delta <= 0) return 0;
      return Math.min(delta, this._maxRetryAfterMs);
    }
    return null;
  }
}

// =============================================================================

// =============================================================================
// 3. pawchive_creators_disk_cache.dart
// =============================================================================

export interface PawchiveDiskCacheStorage {
  readRaw(key: string): Promise<string | null>;
  writeRaw(key: string, raw: string): Promise<void>;
}

const _memoryCacheStore = new Map<string, string>();

const _defaultMemoryStorage: PawchiveDiskCacheStorage = {
  async readRaw(key: string): Promise<string | null> {
    return _memoryCacheStore.get(key) ?? null;
  },
  async writeRaw(key: string, raw: string): Promise<void> {
    _memoryCacheStore.set(key, raw);
  },
};

export class PawchiveCreatorsDiskCache {
  readonly key: string;
  private readonly _storage: PawchiveDiskCacheStorage;

  constructor(init: {
    readonly key?: string;
    readonly storage?: PawchiveDiskCacheStorage;
  } = {}) {
    this.key = init.key ?? 'prisma.pawchive.creators_v1';
    this._storage = init.storage ?? _defaultMemoryStorage;
  }

  async read(): Promise<SourceCreatorProfile[] | null> {
    try {
      const raw = await this._storage.readRaw(this.key);
      if (!raw || raw.length === 0) return null;
      return PawchiveCreatorsDiskCache.decode(raw);
    } catch {
      return null;
    }
  }

  async write(creators: readonly SourceCreatorProfile[]): Promise<void> {
    try {
      const raw = PawchiveCreatorsDiskCache.encode(creators);
      await this._storage.writeRaw(this.key, raw);
    } catch {
      // Cache write failure must not interrupt primary flow.
    }
  }

  static encode(list: readonly SourceCreatorProfile[]): string {
    return JSON.stringify(
      list.map((c) => ({
        id: c.id,
        src: c.sourceId,
        svc: c.service,
        n: c.name,
        dn: c.displayName,
        u: c.url,
        a: c.avatarUrl,
        b: c.bannerUrl,
        ...(c.updatedAt ? { up: c.updatedAt.getTime() } : {}),
        ...(c.postCount !== undefined ? { pc: c.postCount } : {}),
      })),
    );
  }

  static decode(raw: string): SourceCreatorProfile[] {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: SourceCreatorProfile[] = [];
    for (const item of data) {
      if (!item || typeof item !== 'object') continue;
      const m = item as Record<string, unknown>;
      out.push(
        new SourceCreatorProfile({
          id: m.id != null ? String(m.id) : '',
          sourceId: m.src != null ? String(m.src) : '',
          service: m.svc != null ? String(m.svc) : '',
          name: m.n != null ? String(m.n) : '',
          displayName: m.dn != null ? String(m.dn) : '',
          url: m.u != null ? String(m.u) : '',
          avatarUrl: m.a != null ? String(m.a) : '',
          bannerUrl: m.b != null ? String(m.b) : '',
          updatedAt: typeof m.up === 'number' ? new Date(m.up) : undefined,
          postCount: typeof m.pc === 'number' ? Math.trunc(m.pc) : undefined,
        }),
      );
    }
    return out;
  }
}
