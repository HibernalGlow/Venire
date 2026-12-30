/**
 * 1:1 TypeScript parity port of
 * `flutter/packages/venire_source_contracts/lib/src/breeze_plugin_bridge.dart`.
 *
 * Pure TypeScript with zero Flutter/DOM/Node/NSH runtime dependencies.
 */

export interface MediaChapterSummary {
  readonly chapterId: string;
  readonly number: string;
  readonly title: string;
  readonly volume?: string;
  readonly language?: string;
  readonly scanlationGroup?: string;
  readonly pageCount?: number;
}

export interface MediaWork {
  readonly id: string;
  readonly sourceId: string;
  readonly sourceDisplayName: string;
  readonly title: string;
  readonly artistId?: string;
  readonly artistName?: string;
  readonly tags?: readonly string[];
  readonly chapters?: readonly MediaChapterSummary[];
  readonly [key: string]: unknown;
}

export interface ContentSourceDescriptor {
  readonly id: string;
  readonly displayName: string;
  readonly baseUrl: string;
  readonly originProvider: string;
  readonly description: string;
  readonly [key: string]: unknown;
}

export type BreezePluginChangeListener = () => void;
export interface BreezePluginChangeStream {
  subscribe(listener: BreezePluginChangeListener): () => void;
}

function utf8ToBytes(str: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
        i++;
      }
    }
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return new Uint8Array(bytes);
}

function bytesToUtf8(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b1 = bytes[i++];
    if (b1 < 0x80) out += String.fromCharCode(b1);
    else if (b1 >= 0xc0 && b1 < 0xe0) {
      const b2 = bytes[i++];
      out += String.fromCharCode(((b1 & 0x1f) << 6) | (b2 & 0x3f));
    } else if (b1 >= 0xe0 && b1 < 0xf0) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      out += String.fromCharCode(((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
    } else {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      const b4 = bytes[i++];
      const cp = ((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f);
      const offset = cp - 0x10000;
      out += String.fromCharCode(0xd800 + (offset >> 10), 0xdc00 + (offset & 0x3ff));
    }
  }
  return out;
}

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function base64UrlEncode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64_ALPHABET[b0 >> 2];
    out += B64_ALPHABET[((b0 & 0x03) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? B64_ALPHABET[((b1 & 0x0f) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? B64_ALPHABET[b2 & 0x3f] : '=';
  }
  return out;
}

function base64UrlDecode(input: string): Uint8Array | null {
  const clean = input.replace(/=+$/, '');
  const rem = clean.length % 4;
  if (rem === 1) return null;
  const padded = rem === 0 ? clean : clean + '='.repeat(4 - rem);
  const out: number[] = [];
  const decodeChar = (c: string): number => {
    if (c === '=') return -1;
    if (c === '+') return 62;
    if (c === '/') return 63;
    return B64_ALPHABET.indexOf(c);
  };
  for (let i = 0; i < padded.length; i += 4) {
    const v0 = decodeChar(padded[i]);
    const v1 = decodeChar(padded[i + 1]);
    const v2 = decodeChar(padded[i + 2]);
    const v3 = decodeChar(padded[i + 3]);
    if (v0 < 0 || v1 < 0 || (padded[i + 2] !== '=' && v2 < 0) || (padded[i + 3] !== '=' && v3 < 0)) {
      return null;
    }
    out.push((v0 << 2) | (v1 >> 4));
    if (v2 >= 0) out.push(((v1 & 0x0f) << 4) | (v2 >> 2));
    if (v3 >= 0) out.push(((v2 & 0x03) << 6) | v3);
  }
  return new Uint8Array(out);
}

/** Canonical sourceId prefix for Rossi Breeze comic plugins exposed in Ptilo. */
export const kVenireBreezeSourcePrefix = 'breeze.';

/** Virtual image URL scheme resolved via `VenireBreezePluginBridge.resolvePictureFile`. */
export const kVenireBreezePictureScheme = 'venire-breeze';

export function venireBreezeSourceId(pluginId: string): string {
  const trimmed = pluginId.trim();
  if (trimmed.length === 0) return kVenireBreezeSourcePrefix;
  if (trimmed.startsWith(kVenireBreezeSourcePrefix)) return trimmed;
  return `${kVenireBreezeSourcePrefix}${trimmed}`;
}

export function isVenireBreezeSourceId(sourceId: string | null | undefined): boolean {
  if (sourceId == null) return false;
  const trimmed = sourceId.trim().toLowerCase();
  return (
    trimmed.startsWith(kVenireBreezeSourcePrefix) &&
    trimmed.length > kVenireBreezeSourcePrefix.length
  );
}

export function extractVenireBreezePluginId(sourceId: string | null | undefined): string | null {
  if (sourceId == null) return null;
  const trimmed = sourceId.trim();
  if (!trimmed.toLowerCase().startsWith(kVenireBreezeSourcePrefix)) return null;
  const id = trimmed.slice(kVenireBreezeSourcePrefix.length).trim();
  return id.length === 0 ? null : id;
}

export class BreezePictureRef {
  readonly pluginId: string;
  readonly url: string;
  readonly path: string;
  readonly cartoonId: string;
  readonly chapterId: string;
  readonly storageChapterId: string;
  readonly pictureType: string;
  readonly extern: Readonly<Record<string, unknown>>;

  constructor(params: {
    pluginId: string;
    url?: string;
    path?: string;
    cartoonId?: string;
    chapterId?: string;
    storageChapterId?: string;
    pictureType?: string;
    extern?: Record<string, unknown>;
  }) {
    this.pluginId = params.pluginId;
    this.url = params.url ?? '';
    this.path = params.path ?? '';
    this.cartoonId = params.cartoonId ?? '';
    this.chapterId = params.chapterId ?? '';
    this.storageChapterId = params.storageChapterId ?? '';
    this.pictureType = params.pictureType ?? 'cover';
    this.extern = params.extern ? { ...params.extern } : {};
  }

  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = { p: this.pluginId };
    if (this.url.length > 0) out.u = this.url;
    if (this.path.length > 0) out.k = this.path;
    if (this.cartoonId.length > 0) out.c = this.cartoonId;
    if (this.chapterId.length > 0) out.e = this.chapterId;
    if (this.storageChapterId.length > 0) out.s = this.storageChapterId;
    if (this.pictureType !== 'cover') out.t = this.pictureType;
    if (Object.keys(this.extern).length > 0) out.x = { ...this.extern };
    return out;
  }

  static fromJson(json: Record<string, unknown>): BreezePictureRef {
    const rawExtern = json.x;
    const extern =
      rawExtern != null && typeof rawExtern === 'object' && !Array.isArray(rawExtern)
        ? { ...(rawExtern as Record<string, unknown>) }
        : {};
    return new BreezePictureRef({
      pluginId: json.p != null ? String(json.p) : '',
      url: json.u != null ? String(json.u) : '',
      path: json.k != null ? String(json.k) : '',
      cartoonId: json.c != null ? String(json.c) : '',
      chapterId: json.e != null ? String(json.e) : '',
      storageChapterId: json.s != null ? String(json.s) : '',
      pictureType: json.t != null ? String(json.t) : 'cover',
      extern,
    });
  }
}

export class VenireBreezePictureUrl {
  private constructor() {}

  static isBreezePictureUrl(raw: string | null | undefined): boolean {
    if (raw == null) return false;
    return raw.trim().toLowerCase().startsWith(`${kVenireBreezePictureScheme}://`);
  }

  static encode(ref: BreezePictureRef): string {
    const encoded = base64UrlEncode(utf8ToBytes(JSON.stringify(ref.toJson())));
    return `${kVenireBreezePictureScheme}://pic?d=${encoded}`;
  }

  static tryDecode(raw: string | null | undefined): BreezePictureRef | null {
    if (!VenireBreezePictureUrl.isBreezePictureUrl(raw)) return null;
    const trimmed = raw!.trim();
    const schemeSep = trimmed.indexOf('://');
    if (schemeSep <= 0) return null;
    if (trimmed.slice(0, schemeSep).toLowerCase() !== kVenireBreezePictureScheme) return null;
    const qIdx = trimmed.indexOf('?', schemeSep + 3);
    if (qIdx < 0) return null;
    const hashIdx = trimmed.indexOf('#', qIdx + 1);
    const queryStr = hashIdx < 0 ? trimmed.slice(qIdx + 1) : trimmed.slice(qIdx + 1, hashIdx);
    let payload: string | null = null;
    for (const pair of queryStr.split('&')) {
      const eqIdx = pair.indexOf('=');
      if (eqIdx < 0) continue;
      if (decodeURIComponent(pair.slice(0, eqIdx)) === 'd') {
        payload = decodeURIComponent(pair.slice(eqIdx + 1));
        break;
      }
    }
    if (!payload) return null;
    try {
      const bytes = base64UrlDecode(payload);
      if (!bytes) return null;
      const decoded: unknown = JSON.parse(bytesToUtf8(bytes));
      if (decoded == null || typeof decoded !== 'object' || Array.isArray(decoded)) return null;
      const ref = BreezePictureRef.fromJson(decoded as Record<string, unknown>);
      return ref.pluginId.trim().length === 0 ? null : ref;
    } catch {
      return null;
    }
  }
}

export class BreezePluginSummary {
  readonly pluginId: string;
  readonly name: string;
  readonly description: string;
  readonly version: string;
  readonly iconUrl: string;
  readonly isEnabled: boolean;

  constructor(params: {
    pluginId: string;
    name: string;
    description?: string;
    version?: string;
    iconUrl?: string;
    isEnabled?: boolean;
  }) {
    this.pluginId = params.pluginId;
    this.name = params.name;
    this.description = params.description ?? '';
    this.version = params.version ?? '';
    this.iconUrl = params.iconUrl ?? '';
    this.isEnabled = params.isEnabled ?? true;
  }

  get sourceId(): string {
    return venireBreezeSourceId(this.pluginId);
  }
}

export class BreezeHomeTabDescriptor {
  readonly id: string;
  readonly title: string;
  readonly isStandardList: boolean;

  constructor(params: { id: string; title: string; isStandardList?: boolean }) {
    this.id = params.id;
    this.title = params.title;
    this.isStandardList = params.isStandardList ?? true;
  }
}

export class BreezeComicListPage {
  readonly items: readonly MediaWork[];
  readonly page: number;
  readonly hasNextPage: boolean;
  readonly nextExtern: Readonly<Record<string, unknown>>;

  constructor(params: {
    items: readonly MediaWork[];
    page: number;
    hasNextPage?: boolean;
    nextExtern?: Record<string, unknown>;
  }) {
    this.items = [...params.items];
    this.page = params.page;
    this.hasNextPage = params.hasNextPage ?? false;
    this.nextExtern = params.nextExtern ? { ...params.nextExtern } : {};
  }
}

export class BreezeChapterPage {
  readonly pictureUrl: string;
  readonly name: string;
  readonly id: string;

  constructor(params: { pictureUrl: string; name?: string; id?: string }) {
    this.pictureUrl = params.pictureUrl;
    this.name = params.name ?? '';
    this.id = params.id ?? '';
  }
}

export class BreezeChapterPagesResult {
  readonly chapterId: string;
  readonly title: string;
  readonly pages: readonly BreezeChapterPage[];
  readonly extern: Readonly<Record<string, unknown>>;

  constructor(params: {
    chapterId: string;
    title: string;
    pages: readonly BreezeChapterPage[];
    extern?: Record<string, unknown>;
  }) {
    this.chapterId = params.chapterId;
    this.title = params.title;
    this.pages = [...params.pages];
    this.extern = params.extern ? { ...params.extern } : {};
  }
}

export class BreezePluginAuthRequiredException extends Error {
  readonly pluginId: string;

  constructor(params: { pluginId: string; message?: string }) {
    const msg = params.message ?? '该插件需要登录后访问，请在 Rossi 插件页完成登录';
    super(msg);
    this.name = 'BreezePluginAuthRequiredException';
    this.pluginId = params.pluginId;
    Object.setPrototypeOf(this, BreezePluginAuthRequiredException.prototype);
  }

  override toString(): string {
    return `BreezePluginAuthRequiredException(${this.pluginId}): ${this.message}`;
  }
}

export interface VenireBreezePluginBridge {
  readonly onPluginsChanged: BreezePluginChangeStream;
  listEnabledPlugins(options?: { refresh?: boolean }): Promise<BreezePluginSummary[]>;
  fetchHomeTabs(pluginId: string): Promise<BreezeHomeTabDescriptor[]>;
  fetchHomeTabPage(params: {
    pluginId: string;
    tabId: string;
    page: number;
    extern?: Record<string, unknown>;
  }): Promise<BreezeComicListPage>;
  searchComics(params: {
    pluginId: string;
    keyword: string;
    page: number;
    extern?: Record<string, unknown>;
  }): Promise<BreezeComicListPage>;
  fetchComicDetail(params: { pluginId: string; comicId: string }): Promise<MediaWork>;
  fetchChapterPages(params: {
    pluginId: string;
    comicId: string;
    chapter: MediaChapterSummary;
  }): Promise<BreezeChapterPagesResult>;
  resolvePictureFile(ref: BreezePictureRef): Promise<string | null>;
  openPluginInRossi(pluginId: string, options?: { comicId?: string }): Promise<boolean>;
}

export class VenireBreezePluginBridgeRegistry {
  private constructor() {}

  static readonly instance = new VenireBreezePluginBridgeRegistry();

  private _bridge: VenireBreezePluginBridge | null = null;
  private readonly _listeners: Array<() => void> = [];

  get bridge(): VenireBreezePluginBridge | null {
    return this._bridge;
  }

  get isAvailable(): boolean {
    return this._bridge !== null;
  }

  addListener(listener: () => void): void {
    if (!this._listeners.includes(listener)) this._listeners.push(listener);
  }

  removeListener(listener: () => void): void {
    const idx = this._listeners.indexOf(listener);
    if (idx >= 0) this._listeners.splice(idx, 1);
  }

  registerBridge(bridge: VenireBreezePluginBridge): void {
    if (this._bridge === bridge) return;
    this._bridge = bridge;
    this._notify();
  }

  unregisterBridge(bridge?: VenireBreezePluginBridge): void {
    if (bridge !== undefined && this._bridge !== bridge) return;
    if (this._bridge === null) return;
    this._bridge = null;
    this._notify();
  }

  private _notify(): void {
    for (const listener of [...this._listeners]) listener();
  }

  resetForTest(): void {
    this._bridge = null;
    this._listeners.length = 0;
  }
}
