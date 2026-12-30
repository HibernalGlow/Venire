/**
 * 1:1 TypeScript parity port of `pawchive_account_service.dart`.
 * Re-exported from `./pawchive_services.ts`.
 */

import { PawchiveEndpoints } from './prisma_pawchive_and_cloud';
import { PrismaHttpHeaders } from './pawchive_services';

function fetchWithTimeoutLocal(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  if (typeof AbortController === 'undefined' || timeoutMs <= 0) return fetch(url, init);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

// =============================================================================
// 2. pawchive_account_service.dart
// =============================================================================

export class PawchiveRawResponse {
  readonly statusCode: number;
  readonly body: string;
  readonly headers: Readonly<Record<string, readonly string[]>>;

  constructor(init: {
    readonly statusCode: number;
    readonly body?: string;
    readonly headers?: Readonly<Record<string, readonly string[]>>;
  }) {
    this.statusCode = init.statusCode;
    this.body = init.body ?? '';
    this.headers = init.headers ?? {};
  }

  header(name: string): readonly string[] {
    return this.headers[name.toLowerCase()] ?? [];
  }
}

export interface PawchiveAccountSendOptions {
  readonly headers?: Readonly<Record<string, string>>;
  readonly form?: Readonly<Record<string, string>>;
}

export interface PawchiveAccountTransport {
  send(
    method: string,
    uri: string | URL,
    options?: PawchiveAccountSendOptions,
  ): Promise<PawchiveRawResponse>;
}

export enum PawchiveAccountError {
  emptyInput = 'emptyInput',
  invalidCredentials = 'invalidCredentials',
  sessionExpired = 'sessionExpired',
  server = 'server',
  network = 'network',
}

export class PawchiveAccountException extends Error {
  readonly kind: PawchiveAccountError;
  readonly detail?: string;
  readonly statusCode?: number;

  constructor(kind: PawchiveAccountError, detail?: string, statusCode?: number) {
    super(detail ?? kind);
    this.name = 'PawchiveAccountException';
    this.kind = kind;
    this.detail = detail;
    this.statusCode = statusCode;
  }

  override toString(): string {
    const http = this.statusCode !== undefined ? ` HTTP ${this.statusCode}` : '';
    const detail = this.detail !== undefined ? `: ${this.detail}` : '';
    return `PawchiveAccountException(${this.kind}${http}${detail})`;
  }
}

export class DartIoPawchiveAccountTransport implements PawchiveAccountTransport {
  private readonly _timeoutMs: number;
  private readonly _fetcher: typeof fetch;

  constructor(init: { readonly timeoutMs?: number; readonly fetcher?: typeof fetch } = {}) {
    this._timeoutMs = init.timeoutMs ?? 20_000;
    this._fetcher = init.fetcher ?? fetch;
  }

  close(_force = false): void {
    // Kept for 1:1 API parity.
  }

  async send(
    method: string,
    uri: string | URL,
    options: PawchiveAccountSendOptions = {},
  ): Promise<PawchiveRawResponse> {
    const urlStr = String(uri);
    const headers: Record<string, string> = { ...(options.headers ?? {}) };
    let body: string | undefined;
    if (options.form) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=utf-8';
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(options.form)) {
        params.append(k, v);
      }
      body = params.toString();
    }
    try {
      const reqInit: RequestInit = {
        method,
        headers,
        body,
        redirect: 'manual',
      };
      const resp = await (this._fetcher === fetch
        ? fetchWithTimeoutLocal(urlStr, reqInit, this._timeoutMs)
        : this._fetcher(urlStr, reqInit));
      const respBody = await resp.text();
      const out: Record<string, string[]> = {};
      resp.headers.forEach((value, key) => {
        const lk = key.toLowerCase();
        out[lk] = [...(out[lk] ?? []), value];
      });
      return new PawchiveRawResponse({
        statusCode: resp.status,
        body: respBody,
        headers: out,
      });
    } catch (err) {
      throw new PawchiveAccountException(PawchiveAccountError.network, String(err));
    }
  }
}

export class PawchiveFavoriteCreator {
  readonly service: string;
  readonly id: string;
  readonly name: string;
  readonly avatarUrl: string;
  readonly bannerUrl: string;
  readonly postCount?: number;
  readonly updatedAt?: Date;

  constructor(init: {
    readonly service: string;
    readonly id: string;
    readonly name: string;
    readonly avatarUrl: string;
    readonly bannerUrl: string;
    readonly postCount?: number;
    readonly updatedAt?: Date;
  }) {
    this.service = init.service;
    this.id = init.id;
    this.name = init.name;
    this.avatarUrl = init.avatarUrl;
    this.bannerUrl = init.bannerUrl;
    this.postCount = init.postCount;
    this.updatedAt = init.updatedAt;
  }

  get pairKey(): string {
    return `${this.service}:${this.id}`.toLowerCase();
  }
}

export class PawchiveSession {
  readonly username: string;
  readonly cookie: string;
  readonly baseUrl: string;
  readonly favorites: readonly PawchiveFavoriteCreator[];

  constructor(init: {
    readonly username: string;
    readonly cookie: string;
    readonly baseUrl: string;
    readonly favorites: readonly PawchiveFavoriteCreator[];
  }) {
    this.username = init.username;
    this.cookie = init.cookie;
    this.baseUrl = init.baseUrl;
    this.favorites = init.favorites;
  }

  get accountId(): string {
    return this.username.toLowerCase();
  }
}

function decodeBase64UrlToString(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  if (typeof atob === 'function') {
    return atob(padded);
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < padded.length; i += 4) {
    const a = chars.indexOf(padded[i]);
    const b = chars.indexOf(padded[i + 1]);
    const c = padded[i + 2] === '=' ? -1 : chars.indexOf(padded[i + 2]);
    const d = padded[i + 3] === '=' ? -1 : chars.indexOf(padded[i + 3]);
    out += String.fromCharCode((a << 2) | (b >> 4));
    if (c >= 0) out += String.fromCharCode(((b & 15) << 4) | (c >> 2));
    if (d >= 0) out += String.fromCharCode(((c & 3) << 6) | d);
  }
  return out;
}

export class PawchiveAccountService {
  static readonly defaultBaseUrl: string = PawchiveEndpoints.defaultBaseUrl;
  private readonly _transport: PawchiveAccountTransport;

  constructor(init: { readonly transport?: PawchiveAccountTransport } = {}) {
    this._transport = init.transport ?? new DartIoPawchiveAccountTransport();
  }

  static normalizeBase(base: string): string {
    const b = base.trim().length === 0 ? PawchiveAccountService.defaultBaseUrl : base.trim();
    return b.endsWith('/') ? b.slice(0, -1) : b;
  }

  static normalizeCookie(raw: string): string {
    let c = raw.trim();
    if (c.startsWith('session=')) c = c.slice('session='.length);
    const semi = c.indexOf(';');
    if (semi !== -1) c = c.slice(0, semi);
    return c.trim();
  }

  static sessionFromSetCookie(setCookies: Iterable<string>): string | null {
    const re = /(?:^|[;,\s])session=([^;,\s]+)/;
    for (const c of setCookies) {
      const m = re.exec(c);
      if (m && m[1].length > 0) return m[1];
    }
    return null;
  }

  static sessionCarriesLoginError(session: string): boolean {
    try {
      let payload = session;
      if (payload.startsWith('.')) payload = payload.slice(1);
      const dot = payload.indexOf('.');
      if (dot !== -1) payload = payload.slice(0, dot);
      const text = decodeBase64UrlToString(payload);
      return text.includes('is incorrect') || text.includes('_flashes');
    } catch {
      return false;
    }
  }

  private _authHeaders(cookie: string, json = false): Record<string, string> {
    return {
      'User-Agent': PrismaHttpHeaders.defaultUserAgent,
      Cookie: `session=${cookie}`,
      ...(json ? { Accept: 'application/json' } : {}),
    };
  }

  async loginWithCredentials(params: {
    readonly username: string;
    readonly password: string;
    readonly baseUrl?: string;
  }): Promise<PawchiveSession> {
    const user = params.username.trim();
    if (user.length === 0 || params.password.length === 0) {
      throw new PawchiveAccountException(PawchiveAccountError.emptyInput);
    }
    const base = PawchiveAccountService.normalizeBase(params.baseUrl ?? PawchiveAccountService.defaultBaseUrl);
    const resp = await this._transport.send('POST', `${base}/account/login`, {
      headers: {
        'User-Agent': PrismaHttpHeaders.defaultUserAgent,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      form: { username: user, password: params.password, location: '/artists' },
    });
    if (resp.statusCode === 401 || resp.statusCode === 403) {
      throw new PawchiveAccountException(PawchiveAccountError.invalidCredentials);
    }
    if (resp.statusCode >= 400) {
      throw new PawchiveAccountException(PawchiveAccountError.server, undefined, resp.statusCode);
    }
    const session = PawchiveAccountService.sessionFromSetCookie(resp.header('set-cookie'));
    const location = resp.header('location').join('');
    if (!session || location.includes('/login') || PawchiveAccountService.sessionCarriesLoginError(session)) {
      throw new PawchiveAccountException(PawchiveAccountError.invalidCredentials);
    }
    const favorites = await this.fetchFavorites({ baseUrl: base, cookie: session });
    return new PawchiveSession({ username: user, cookie: session, baseUrl: base, favorites });
  }

  async loginWithCookie(params: {
    readonly cookie: string;
    readonly username?: string;
    readonly baseUrl?: string;
  }): Promise<PawchiveSession> {
    const clean = PawchiveAccountService.normalizeCookie(params.cookie);
    if (clean.length === 0) {
      throw new PawchiveAccountException(PawchiveAccountError.emptyInput);
    }
    const base = PawchiveAccountService.normalizeBase(params.baseUrl ?? PawchiveAccountService.defaultBaseUrl);
    const favorites = await this.fetchFavorites({ baseUrl: base, cookie: clean });
    const name = (params.username ?? '').trim();
    return new PawchiveSession({
      username: name.length === 0 ? 'Pawchive' : name,
      cookie: clean,
      baseUrl: base,
      favorites,
    });
  }

  async fetchFavorites(params: {
    readonly cookie: string;
    readonly baseUrl?: string;
  }): Promise<PawchiveFavoriteCreator[]> {
    const base = PawchiveAccountService.normalizeBase(params.baseUrl ?? PawchiveAccountService.defaultBaseUrl);
    const url = `${base}/api/v1/account/favorites?type=artist`;
    const resp = await this._transport.send('GET', url, {
      headers: this._authHeaders(PawchiveAccountService.normalizeCookie(params.cookie), true),
    });
    if (resp.statusCode === 401 || resp.statusCode === 403) {
      throw new PawchiveAccountException(PawchiveAccountError.sessionExpired);
    }
    if (resp.statusCode !== 200) {
      throw new PawchiveAccountException(PawchiveAccountError.server, undefined, resp.statusCode);
    }
    return PawchiveAccountService.parseFavorites(resp.body, base);
  }

  static parseFavorites(body: string, base: string): PawchiveFavoriteCreator[] {
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      throw new PawchiveAccountException(PawchiveAccountError.server);
    }
    if (!Array.isArray(data)) {
      throw new PawchiveAccountException(PawchiveAccountError.server);
    }
    const asInt = (v: unknown): number | undefined => {
      if (typeof v === 'number' && Number.isFinite(v)) return Math.trunc(v);
      if (typeof v === 'string' && /^-?\d+$/.test(v.trim())) return parseInt(v.trim(), 10);
      return undefined;
    };
    const asDate = (v: unknown): Date | undefined => {
      if (v === null || v === undefined) return undefined;
      const d = new Date(String(v));
      return Number.isNaN(d.getTime()) ? undefined : d;
    };
    const out: PawchiveFavoriteCreator[] = [];
    for (const raw of data) {
      if (!raw || typeof raw !== 'object') continue;
      const map = raw as Record<string, unknown>;
      const id = map.id != null ? String(map.id) : '';
      const service = map.service != null ? String(map.service) : '';
      if (id.length === 0 || service.length === 0) continue;
      out.push(
        new PawchiveFavoriteCreator({
          service,
          id,
          name: map.name != null ? String(map.name) : id,
          avatarUrl: `${base}/icons/${service}/${id}`,
          bannerUrl: `${base}/banners/${service}/${id}`,
          postCount: asInt(map.favorited) ?? asInt(map.count),
          updatedAt: asDate(map.updated) ?? asDate(map.updated_at),
        }),
      );
    }
    return out;
  }

  async setFavorite(params: {
    readonly cookie: string;
    readonly service: string;
    readonly creatorId: string;
    readonly favorite: boolean;
    readonly baseUrl?: string;
  }): Promise<boolean> {
    const base = PawchiveAccountService.normalizeBase(params.baseUrl ?? PawchiveAccountService.defaultBaseUrl);
    const url = `${base}/api/v1/favorites/creator/${encodeURIComponent(params.service)}/${encodeURIComponent(params.creatorId)}`;
    const resp = await this._transport.send(params.favorite ? 'POST' : 'DELETE', url, {
      headers: this._authHeaders(PawchiveAccountService.normalizeCookie(params.cookie)),
    });
    if (resp.statusCode === 401 || resp.statusCode === 403) {
      throw new PawchiveAccountException(PawchiveAccountError.sessionExpired);
    }
    return resp.statusCode >= 200 && resp.statusCode < 300;
  }

  async pushMissing(params: {
    readonly cookie: string;
    readonly local: Iterable<{ readonly service: string; readonly id: string }>;
    readonly baseUrl?: string;
  }): Promise<number> {
    const remote = await this.fetchFavorites({ cookie: params.cookie, baseUrl: params.baseUrl });
    const have = new Set(remote.map((r) => r.pairKey));
    let pushed = 0;
    for (const l of params.local) {
      const key = `${l.service}:${l.id}`.toLowerCase();
      if (l.service.length === 0 || l.id.length === 0 || have.has(key)) continue;
      have.add(key);
      const ok = await this.setFavorite({
        cookie: params.cookie,
        service: l.service,
        creatorId: l.id,
        favorite: true,
        baseUrl: params.baseUrl,
      });
      if (ok) pushed += 1;
    }
    return pushed;
  }
}

// =============================================================================
