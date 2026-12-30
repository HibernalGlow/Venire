/**
 * 1:1 TypeScript port of Venire browser extension models, isolated storage, and
 * Freya file-backed storage adapter (`extension_models.dart`, `extension_storage.dart`,
 * `freya_extension_storage_backend.dart`).
 */

export enum VenireExtensionRunAt {
  documentStart = 'documentStart',
  documentIdle = 'documentIdle',
}

export interface VenireMatchPatternParts {
  readonly scheme: string;
  readonly host: string;
  readonly path: string;
}

export interface VenireUriLike {
  readonly scheme?: string;
  readonly protocol?: string;
  readonly host?: string;
  readonly hostname?: string;
  readonly path?: string;
  readonly pathname?: string;
  readonly userInfo?: string;
  readonly username?: string;
  readonly password?: string;
  readonly href?: string;
  toString(): string;
}

export type VenireExtensionStorageChange = {
  readonly oldValue: unknown;
  readonly newValue: unknown;
};

export type VenireExtensionStorageEvent = {
  readonly extensionId: string;
  readonly changes: Record<string, VenireExtensionStorageChange>;
};

export interface VenireExtensionStorageBackend {
  loadNamespace(extensionId: string): Promise<Record<string, unknown>>;
  saveNamespace(extensionId: string, data: Record<string, unknown>): Promise<void>;
}

export interface VenireExtensionFsAdapter {
  existsSync(path: string): boolean;
  isLinkSync(path: string): boolean;
  lengthSync(path: string): number;
  readFileSync(path: string): string;
  listDirSync(path: string): string[];
  exists(path: string): Promise<boolean>;
  length(path: string): Promise<number>;
  readFile(path: string): Promise<string>;
  writeFile(path: string, content: string): Promise<void>;
  rename(oldPath: string, newPath: string): Promise<void>;
  deleteFile(path: string): Promise<void>;
  deleteDir(path: string): Promise<void>;
  mkdirRecursive(path: string): Promise<void>;
}

export const kFreyaBrowserExtensionStorageSubpath =
  'projects/venire/plugins/browser_extensions/storage';
export const kFreyaBrowserExtensionsSubpath =
  'projects/venire/plugins/browser_extensions/extensions';

const kFreyaDirName = '.freya';
const kAndroidDefaultFreyaRoot = '/storage/emulated/0/.freya';
const kValidExtensionId = /^[A-Za-z0-9._-]{1,64}$/;
const kMatchPattern = /^(\*|https?):\/\/([^/]+)(\/.*)$/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function utf8ByteLength(input: string): number {
  let bytes = 0;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
      bytes += 4;
      i += 1;
    } else bytes += 3;
  }
  return bytes;
}

function jsonEquals(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function normalizeSeparator(platform?: string): string {
  return platform === 'windows' ? '\\' : '/';
}

export function joinPlatform(base: string, segments: readonly string[], sep = '/'): string {
  const trimmed = base.replace(/[/\\]+$/, '');
  return [trimmed, ...segments].join(sep);
}

function ensureDotFreyaSuffix(rawRoot: string, sep = '/'): string {
  const trimmed = rawRoot.trim().replace(/[/\\]+$/, '');
  const parts = trimmed.split(/[/\\]+/);
  return parts.length > 0 && parts[parts.length - 1] === kFreyaDirName
    ? trimmed
    : joinPlatform(trimmed, [kFreyaDirName], sep);
}

export function dirnameOf(filePath: string): string {
  const idx = Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\'));
  return idx <= 0 ? '/' : filePath.slice(0, idx);
}

export function basenameOf(filePath: string): string {
  const clean = filePath.replace(/[/\\]+$/, '');
  const idx = Math.max(clean.lastIndexOf('/'), clean.lastIndexOf('\\'));
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

export function parseWebUriString(raw: string): { scheme: string; host: string; path: string; userInfo: string } | null {
  const m = /^([A-Za-z][A-Za-z0-9+.-]*):\/\/([^/?#]*)([^?#]*)/.exec(raw.trim());
  if (!m) return null;
  const authority = m[2];
  const atIdx = authority.lastIndexOf('@');
  const userInfo = atIdx >= 0 ? authority.slice(0, atIdx) : '';
  const hostPort = atIdx >= 0 ? authority.slice(atIdx + 1) : authority;
  return { scheme: m[1].toLowerCase(), host: hostPort.replace(/:\d+$/, '').toLowerCase().replace(/\.$/, ''), path: m[3] || '/', userInfo };
}

function extractUriParts(uri: string | VenireUriLike): { scheme: string; host: string; path: string; userInfo: string } | null {
  if (typeof uri === 'string') return parseWebUriString(uri);
  const rawScheme = uri.scheme ?? (uri.protocol ? uri.protocol.replace(/:$/, '') : '');
  const rawHost = uri.hostname ?? uri.host ?? '';
  if (!rawScheme || !rawHost) return parseWebUriString(uri.href ?? uri.toString());
  const userInfo = uri.userInfo ?? ((uri.username ?? '') || (uri.password ?? '') ? `${uri.username ?? ''}:${uri.password ?? ''}` : '');
  return { scheme: rawScheme.toLowerCase(), host: rawHost.replace(/:\d+$/, '').toLowerCase().replace(/\.$/, ''), path: uri.path ?? uri.pathname ?? '/', userInfo };
}

export function isSafeWebUri(uri: string | VenireUriLike | null | undefined): boolean {
  if (!uri) return false;
  const parts = extractUriParts(uri);
  return parts !== null && (parts.scheme === 'http' || parts.scheme === 'https') && parts.host.length > 0 && parts.userInfo.length === 0;
}

export function isValidVenireExtensionId(id: string): boolean {
  return kValidExtensionId.test(id);
}

export function parseVenireExtensionMatchPattern(pattern: string): VenireMatchPatternParts | null {
  const match = kMatchPattern.exec(pattern.trim());
  if (!match) return null;
  const scheme = match[1].toLowerCase();
  const host = match[2].toLowerCase().replace(/\.$/, '');
  const path = match[3];
  if (!host || host.includes('@') || host.includes(':')) return null;
  if (host !== '*' && host.includes('*') && !host.startsWith('*.')) return null;
  if (host.startsWith('*.') && (host.length <= 2 || host.slice(2).includes('*'))) return null;
  return { scheme, host, path };
}

export function venireExtensionMatchHost(pattern: string): string | null {
  return parseVenireExtensionMatchPattern(pattern)?.host ?? null;
}

export function venireExtensionMatchesUri(patterns: Iterable<string>, uri: string | VenireUriLike): boolean {
  const parts = extractUriParts(uri);
  if (!parts || (parts.scheme !== 'http' && parts.scheme !== 'https') || !parts.host || parts.userInfo) return false;
  for (const raw of patterns) {
    const parsed = parseVenireExtensionMatchPattern(raw);
    if (!parsed) continue;
    if (parsed.scheme !== '*' && parsed.scheme !== parts.scheme) continue;
    const hostOk = parsed.host === '*' || (parsed.host.startsWith('*.')
      ? parts.host === parsed.host.slice(2) || parts.host.endsWith(`.${parsed.host.slice(2)}`)
      : parts.host === parsed.host);
    if (!hostOk) continue;
    const pathOk = parsed.path === '/*' || parsed.path === '*'
      || new RegExp(`^${parsed.path.split('*').map(escapeRegExp).join('.*')}$`).test(parts.path || '/');
    if (pathOk) return true;
  }
  return false;
}

export interface VenireBrowserExtensionInit {
  readonly id: string;
  readonly name: string;
  readonly version?: string;
  readonly matches: readonly string[];
  readonly js?: readonly string[];
  readonly css?: string;
  readonly runAt?: VenireExtensionRunAt;
  readonly enabled?: boolean;
}

export class VenireBrowserExtension {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly matches: readonly string[];
  readonly js: readonly string[];
  readonly css: string;
  readonly runAt: VenireExtensionRunAt;
  readonly enabled: boolean;

  constructor(init: VenireBrowserExtensionInit) {
    if (!isValidVenireExtensionId(init.id)) throw new RangeError(`Invalid VenireBrowserExtension id: "${init.id}"`);
    this.id = init.id; this.name = init.name; this.version = init.version ?? '1.0.0';
    this.matches = Object.freeze([...init.matches]); this.js = Object.freeze([...(init.js ?? [])]);
    this.css = init.css ?? ''; this.runAt = init.runAt ?? VenireExtensionRunAt.documentIdle;
    this.enabled = init.enabled ?? true;
  }

  static fromManifestJson(
    manifest: Record<string, unknown>,
    options: { id: string; files: Record<string, string>; enabled?: boolean },
  ): VenireBrowserExtension[] {
    const { id, files, enabled = true } = options;
    if (!isValidVenireExtensionId(id)) throw new RangeError(`Invalid extension id: ${id}`);
    const name = typeof manifest.name === 'string' && manifest.name.trim() ? manifest.name.trim() : id;
    const version = typeof manifest.version === 'string' && manifest.version.trim() ? manifest.version.trim() : '1.0.0';
    const rawGroups = manifest.content_scripts;
    if (!Array.isArray(rawGroups) || rawGroups.length === 0) return [];
    const result: VenireBrowserExtension[] = [];
    for (let i = 0; i < rawGroups.length; i += 1) {
      const group = rawGroups[i];
      if (!group || typeof group !== 'object' || Array.isArray(group)) continue;
      const rec = group as Record<string, unknown>;
      if (!Array.isArray(rec.matches)) continue;
      const validMatches = rec.matches.filter((m): m is string => typeof m === 'string' && parseVenireExtensionMatchPattern(m) !== null);
      if (validMatches.length === 0) continue;
      const jsSources = Array.isArray(rec.js) ? rec.js.filter((p): p is string => typeof p === 'string' && p in files).map((p) => files[p]) : [];
      const css = (Array.isArray(rec.css) ? rec.css.filter((p): p is string => typeof p === 'string' && p in files).map((p) => files[p]) : []).join('\n').trim();
      if (jsSources.length === 0 && !css) continue;
      const runAt = rec.run_at === 'document_start' ? VenireExtensionRunAt.documentStart : VenireExtensionRunAt.documentIdle;
      result.push(new VenireBrowserExtension({ id: rawGroups.length === 1 ? id : `${id}.g${i}`, name, version, matches: validMatches, js: jsSources, css, runAt, enabled }));
    }
    return result;
  }
}

export class MemoryVenireExtensionStorageBackend implements VenireExtensionStorageBackend {
  private readonly _store = new Map<string, Record<string, unknown>>();
  async loadNamespace(extensionId: string): Promise<Record<string, unknown>> { return { ...(this._store.get(extensionId) ?? {}) }; }
  async saveNamespace(extensionId: string, data: Record<string, unknown>): Promise<void> { this._store.set(extensionId, { ...data }); }
}

export interface VenireExtensionStorageStream {
  listen(listener: (event: VenireExtensionStorageEvent) => void): () => void;
}

export class VenireBrowserExtensionStorage {
  readonly maxKeysPerExtension: number;
  readonly maxSerializedBytesPerExtension: number;
  private readonly _backend: VenireExtensionStorageBackend;
  private readonly _cache = new Map<string, Record<string, unknown>>();
  private readonly _writeQueues = new Map<string, Promise<unknown>>();
  private readonly _listeners = new Set<(event: VenireExtensionStorageEvent) => void>();
  private _disposed = false;

  constructor(options: { backend?: VenireExtensionStorageBackend; maxKeysPerExtension?: number; maxSerializedBytesPerExtension?: number } = {}) {
    this._backend = options.backend ?? new MemoryVenireExtensionStorageBackend();
    this.maxKeysPerExtension = options.maxKeysPerExtension ?? 64;
    this.maxSerializedBytesPerExtension = options.maxSerializedBytesPerExtension ?? 128 * 1024;
  }

  get changes(): VenireExtensionStorageStream {
    return {
      listen: (listener) => {
        if (this._disposed) return () => {};
        this._listeners.add(listener);
        return () => { this._listeners.delete(listener); };
      },
    };
  }

  private async _ensureLoaded(extensionId: string): Promise<Record<string, unknown>> {
    const cached = this._cache.get(extensionId);
    if (cached) return cached;
    const loaded = await this._backend.loadNamespace(extensionId);
    if (!this._cache.has(extensionId)) this._cache.set(extensionId, loaded);
    return this._cache.get(extensionId)!;
  }

  private _serialized<T>(extensionId: string, action: () => Promise<T>): Promise<T> {
    const prev = this._writeQueues.get(extensionId) ?? Promise.resolve();
    const run = prev.catch(() => undefined).then(action);
    this._writeQueues.set(extensionId, run.catch(() => undefined));
    return run;
  }

  async get(extensionId: string, keys?: readonly string[]): Promise<Record<string, unknown>> {
    if (this._disposed || !isValidVenireExtensionId(extensionId)) return {};
    const data = await this._ensureLoaded(extensionId);
    if (!keys) return { ...data };
    const out: Record<string, unknown> = {};
    for (const k of keys) if (Object.prototype.hasOwnProperty.call(data, k)) out[k] = data[k];
    return out;
  }

  set(extensionId: string, items: Record<string, unknown>): Promise<boolean> {
    if (this._disposed || !isValidVenireExtensionId(extensionId) || Object.keys(items).length === 0) return Promise.resolve(false);
    return this._serialized(extensionId, async () => {
      if (this._disposed) return false;
      const current = await this._ensureLoaded(extensionId);
      const candidate: Record<string, unknown> = { ...current };
      const delta: Record<string, VenireExtensionStorageChange> = {};
      for (const [rawKey, newValue] of Object.entries(items)) {
        const key = rawKey.trim();
        if (!key || key.length > 128) continue;
        const hadKey = Object.prototype.hasOwnProperty.call(candidate, key);
        const oldValue = candidate[key];
        if (hadKey && jsonEquals(oldValue, newValue)) continue;
        candidate[key] = newValue;
        delta[key] = { oldValue: hadKey ? oldValue : undefined, newValue };
      }
      if (Object.keys(delta).length === 0) return true;
      if (Object.keys(candidate).length > this.maxKeysPerExtension) return false;
      let encoded: string;
      try { encoded = JSON.stringify(candidate); } catch { return false; }
      if (utf8ByteLength(encoded) > this.maxSerializedBytesPerExtension) return false;
      for (const k of Object.keys(current)) delete current[k];
      Object.assign(current, candidate);
      await this._backend.saveNamespace(extensionId, current);
      if (!this._disposed) for (const fn of this._listeners) fn({ extensionId, changes: delta });
      return true;
    });
  }

  remove(extensionId: string, keys: readonly string[]): Promise<void> {
    if (this._disposed || !isValidVenireExtensionId(extensionId) || keys.length === 0) return Promise.resolve();
    return this._serialized(extensionId, async () => {
      if (this._disposed) return;
      const current = await this._ensureLoaded(extensionId);
      const delta: Record<string, VenireExtensionStorageChange> = {};
      for (const key of keys) {
        if (!Object.prototype.hasOwnProperty.call(current, key)) continue;
        delta[key] = { oldValue: current[key], newValue: undefined };
        delete current[key];
      }
      if (Object.keys(delta).length === 0) return;
      await this._backend.saveNamespace(extensionId, current);
      if (!this._disposed) for (const fn of this._listeners) fn({ extensionId, changes: delta });
    });
  }

  dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    this._listeners.clear();
  }
}

export function venireExtensionChangesToJson(changes: Record<string, VenireExtensionStorageChange>): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [key, change] of Object.entries(changes)) {
    const entry: Record<string, unknown> = {};
    if (change.oldValue !== undefined && change.oldValue !== null) entry.oldValue = change.oldValue;
    if (change.newValue !== undefined && change.newValue !== null) entry.newValue = change.newValue;
    out[key] = entry;
  }
  return out;
}

export function createMemoryExtensionFsAdapter(): VenireExtensionFsAdapter {
  const files = new Map<string, string>();
  const dirs = new Set<string>(['/']);
  const norm = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '') || '/';
  const ensureParents = (p: string) => {
    let cur = '';
    for (const part of norm(p).split('/').filter(Boolean)) { cur = `${cur}/${part}`; dirs.add(cur); }
  };
  return {
    existsSync: (p) => files.has(norm(p)) || dirs.has(norm(p)),
    isLinkSync: () => false,
    lengthSync: (p) => utf8ByteLength(files.get(norm(p)) ?? ''),
    readFileSync: (p) => files.get(norm(p)) ?? '',
    listDirSync: (p) => {
      const prefix = `${norm(p) === '/' ? '' : norm(p)}/`;
      const names = new Set<string>();
      for (const k of [...files.keys(), ...dirs.values()]) {
        if (!k.startsWith(prefix)) continue;
        const first = k.slice(prefix.length).split('/')[0];
        if (first) names.add(`${prefix}${first}`);
      }
      return [...names].sort();
    },
    exists: async (p) => files.has(norm(p)) || dirs.has(norm(p)),
    length: async (p) => utf8ByteLength(files.get(norm(p)) ?? ''),
    readFile: async (p) => files.get(norm(p)) ?? '',
    writeFile: async (p, content) => { const key = norm(p); ensureParents(dirnameOf(key)); files.set(key, content); },
    rename: async (o, n) => { const ok = norm(o); if (files.has(ok)) { files.set(norm(n), files.get(ok)!); files.delete(ok); } },
    deleteFile: async (p) => { files.delete(norm(p)); },
    deleteDir: async (p) => {
      const base = norm(p);
      for (const k of [...files.keys()]) if (k === base || k.startsWith(`${base}/`)) files.delete(k);
      for (const d of [...dirs.values()]) if (d === base || d.startsWith(`${base}/`)) dirs.delete(d);
    },
    mkdirRecursive: async (p) => { ensureParents(p); },
  };
}

export function resolveFreyaRootDirectory(options: { freyaRootOverride?: string; environment?: Record<string, string | undefined>; platform?: string } = {}): string {
  const sep = normalizeSeparator(options.platform);
  if (options.freyaRootOverride?.trim()) return ensureDotFreyaSuffix(options.freyaRootOverride, sep);
  const env = options.environment ?? {};
  const envOverride = env.FREYA_ROOT?.trim();
  if (envOverride) return ensureDotFreyaSuffix(envOverride, sep);
  if (options.platform === 'android') return kAndroidDefaultFreyaRoot;
  const home = options.platform === 'windows' ? (env.USERPROFILE ?? env.HOME ?? '').trim() : (env.HOME ?? env.USERPROFILE ?? '').trim();
  return home ? joinPlatform(home, [kFreyaDirName], sep) : kFreyaDirName;
}

export function resolveFreyaBrowserExtensionStorageDir(options: { freyaRootOverride?: string; environment?: Record<string, string | undefined>; platform?: string } = {}): string {
  return joinPlatform(resolveFreyaRootDirectory(options), kFreyaBrowserExtensionStorageSubpath.split('/'), normalizeSeparator(options.platform));
}

export function resolveFreyaBrowserExtensionsDir(options: { freyaRootOverride?: string; environment?: Record<string, string | undefined>; platform?: string } = {}): string {
  return joinPlatform(resolveFreyaRootDirectory(options), kFreyaBrowserExtensionsSubpath.split('/'), normalizeSeparator(options.platform));
}

export class FreyaVenireExtensionStorageBackend implements VenireExtensionStorageBackend {
  readonly storageDir: string;
  readonly maxReadBytes: number;
  private readonly _fs: VenireExtensionFsAdapter;

  constructor(options: { storageDir?: string; freyaRootOverride?: string; environment?: Record<string, string | undefined>; platform?: string; maxReadBytes?: number; fs?: VenireExtensionFsAdapter } = {}) {
    this.storageDir = options.storageDir ?? resolveFreyaBrowserExtensionStorageDir(options);
    this.maxReadBytes = options.maxReadBytes ?? 256 * 1024;
    this._fs = options.fs ?? createMemoryExtensionFsAdapter();
  }

  private _fileFor(extensionId: string): string | null {
    if (!isValidVenireExtensionId(extensionId) || extensionId.includes('..') || extensionId.includes('/') || extensionId.includes('\\')) return null;
    return joinPlatform(this.storageDir, [`${extensionId}.json`]);
  }

  private _isSafe(target: string): boolean {
    try { return !this._fs.isLinkSync(target); } catch { return false; }
  }

  async loadNamespace(extensionId: string): Promise<Record<string, unknown>> {
    const file = this._fileFor(extensionId);
    if (!file) return {};
    try {
      if (!this._isSafe(this.storageDir) || !this._isSafe(file)) return {};
      if (!(await this._fs.exists(file))) return {};
      const len = await this._fs.length(file);
      if (len <= 0 || len > this.maxReadBytes) return {};
      const decoded = JSON.parse(await this._fs.readFile(file));
      if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) return {};
      return { ...(decoded as Record<string, unknown>) };
    } catch { return {}; }
  }

  async saveNamespace(extensionId: string, data: Record<string, unknown>): Promise<void> {
    const file = this._fileFor(extensionId);
    if (!file || !this._isSafe(this.storageDir) || !this._isSafe(file)) return;
    if (Object.keys(data).length === 0) {
      try { if (await this._fs.exists(file)) await this._fs.deleteFile(file); } catch { /* ignore */ }
      return;
    }
    await this._fs.mkdirRecursive(this.storageDir);
    if (!this._isSafe(this.storageDir)) return;
    const encoded = `${JSON.stringify(data, null, 2)}\n`;
    const tmp = `${file}.tmp`;
    if (!this._isSafe(tmp)) return;
    await this._fs.writeFile(tmp, encoded);
    try { await this._fs.rename(tmp, file); }
    catch { await this._fs.writeFile(file, encoded); try { if (await this._fs.exists(tmp)) await this._fs.deleteFile(tmp); } catch { /* ignore */ } }
  }
}
