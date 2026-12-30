/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_media_player/lib/src/model/web_media_source.dart`.
 * Zero DOM / Node dependencies; pure runtime-agnostic TS.
 */

import {
  MediaKindOverrides,
  animatedImageExtensions,
  disguisedExtensions,
  extensionLower,
  imageExtensions,
  mimeTypeForExtension,
  streamingVideoExtensions,
  videoExtensions,
} from "./media_player_kind_parity";

function tryParseUrl(raw: string): URL | null {
  try { return new URL(raw); } catch { return null; }
}

// ===========================================================================
// 2. model/web_media_source.dart
// ===========================================================================

export enum WebMediaKind {
  image = "image",
  animatedImage = "animatedImage",
  video = "video",
  unknown = "unknown",
}

export enum WebMediaTransferRejection {
  empty = "empty",
  blobUrl = "blobUrl",
  mediaStreamUrl = "mediaStreamUrl",
  dataUrl = "dataUrl",
  drmProtected = "drmProtected",
  mseOnly = "mseOnly",
  unsupportedScheme = "unsupportedScheme",
}

export class WebMediaSourceAssessment {
  readonly normalizedUrl: string;
  readonly kind: WebMediaKind;
  readonly transferable: boolean;
  readonly isHls: boolean;
  readonly supportsWebViewFallback: boolean;
  readonly rejection?: WebMediaTransferRejection;
  readonly resolvedExtension?: string | null;
  readonly resolvedMimeType?: string | null;
  readonly sanitizedHeaders: Readonly<Record<string, string>>;

  constructor(init: {
    normalizedUrl: string;
    kind: WebMediaKind;
    transferable: boolean;
    isHls: boolean;
    supportsWebViewFallback: boolean;
    rejection?: WebMediaTransferRejection;
    resolvedExtension?: string | null;
    resolvedMimeType?: string | null;
    sanitizedHeaders?: Readonly<Record<string, string>>;
  }) {
    this.normalizedUrl = init.normalizedUrl;
    this.kind = init.kind;
    this.transferable = init.transferable;
    this.isHls = init.isHls;
    this.supportsWebViewFallback = init.supportsWebViewFallback;
    this.rejection = init.rejection;
    this.resolvedExtension = init.resolvedExtension ?? null;
    this.resolvedMimeType = init.resolvedMimeType ?? null;
    this.sanitizedHeaders = init.sanitizedHeaders ?? Object.freeze({});
  }

  get isPlayableVideo(): boolean { return this.transferable && this.kind === WebMediaKind.video; }
  get isReusableImage(): boolean {
    return this.transferable && (this.kind === WebMediaKind.image || this.kind === WebMediaKind.animatedImage);
  }
}

const _nativeStreamSchemes = new Set(["http", "https", "rtsp", "rtmp", "rtmps", "mms", "udp", "rtp"]);
const _hlsMimeTypes = new Set([
  "application/vnd.apple.mpegurl", "application/x-mpegurl", "audio/mpegurl", "audio/x-mpegurl",
]);
const _drmMimeTypes = new Set([
  "application/vnd.apple.fps", "application/vnd.ms-playready.initiator+xml", "application/x-widevine",
]);
const _hlsDrmKeyTagPattern = /^#EXT-X-(?:SESSION-)?KEY:.*$/i;
const _ipv4Pattern = /^(?:\d{1,3}\.){3}\d{1,3}$/;

function isIpLiteral(host: string): boolean {
  if (host.startsWith("[") && host.endsWith("]")) return true;
  if (_ipv4Pattern.test(host)) {
    return host.split(".").every((p) => Number(p) >= 0 && Number(p) <= 255);
  }
  return host.includes(":");
}

function containsControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c < 0x20 || c === 0x7f) return true;
  }
  return false;
}

export function normalizeMimeType(raw?: string | null): string | null {
  if (raw == null) return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  const semi = trimmed.indexOf(";");
  const base = (semi < 0 ? trimmed : trimmed.slice(0, semi)).trim();
  return base || null;
}

export function isHlsMimeType(mimeType?: string | null): boolean {
  const normalized = normalizeMimeType(mimeType);
  return normalized !== null && _hlsMimeTypes.has(normalized);
}

export function isDrmHlsPlaylist(playlist: string): boolean {
  for (const line of playlist.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!_hlsDrmKeyTagPattern.test(trimmed)) continue;
    const u = trimmed.toUpperCase();
    if (
      u.includes("METHOD=SAMPLE-AES") || u.includes("SKD://") ||
      u.includes("COM.APPLE.STREAMINGKEYDELIVERY") ||
      u.includes("EDEF8BA9-79D6-4ACE-A3C8-27DCD51D21ED") ||
      u.includes("9A04F079-9840-4286-AB92-E65BE0885F95") ||
      u.includes("E2719D58-A985-B3C9-781A-B030AF78D30E") ||
      u.includes("COM.MICROSOFT.PLAYREADY")
    ) return true;
  }
  return false;
}

export const readerSessionAllowedHeaders: ReadonlySet<string> = new Set([
  "user-agent", "referer", "cookie",
]);

export function cookieDomainMatchesHost(
  cookieDomain: string,
  host: string,
  options: { hostOnly?: boolean } = {},
): boolean {
  const rawDomain = cookieDomain.trim().toLowerCase();
  const normHost = host.trim().toLowerCase();
  if (!rawDomain || !normHost || containsControlChars(rawDomain) || containsControlChars(normHost)) {
    return false;
  }
  const effectiveHostOnly = (options.hostOnly ?? false) && !rawDomain.startsWith(".");
  const normDomain = rawDomain.startsWith(".") ? rawDomain.slice(1) : rawDomain;
  if (!normDomain || normDomain.includes("/") || normDomain.includes(":")) return false;
  if (normHost === normDomain) return true;
  if (effectiveHostOnly) return false;
  if (isIpLiteral(normHost) || isIpLiteral(normDomain)) return false;
  if (!normDomain.includes(".")) return false;
  return normHost.endsWith(`.${normDomain}`);
}

export function sanitizeRefererUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || containsControlChars(trimmed)) return null;
  const uri = tryParseUrl(trimmed);
  if (!uri || (uri.protocol !== "http:" && uri.protocol !== "https:") || !uri.hostname) return null;
  const port = uri.port ? `:${uri.port}` : "";
  const path = uri.pathname || "/";
  return `${uri.protocol}//${uri.hostname}${port}${path}${uri.search}`;
}

export function sanitizeMediaRequestHeaders(
  headers: Readonly<Record<string, string>>,
  options: {
    fallbackReferer?: string | null;
    readerSessionOnly?: boolean;
    mediaUri?: URL | null;
    cookieOriginHost?: string | null;
  } = {},
): Readonly<Record<string, string>> {
  const result: Record<string, string> = {};
  const lowerKeyMap = new Map<string, string>();
  const putHeader = (key: string, value: string): void => {
    const cleanKey = key.trim();
    const cleanValue = value.trim();
    if (!cleanKey || !cleanValue || containsControlChars(cleanKey) || containsControlChars(cleanValue)) return;
    const lower = cleanKey.toLowerCase();
    if (options.readerSessionOnly && !readerSessionAllowedHeaders.has(lower)) return;
    if (lower === "cookie" && options.mediaUri && options.cookieOriginHost) {
      if (!cookieDomainMatchesHost(options.cookieOriginHost, options.mediaUri.hostname)) return;
    }
    const existing = lowerKeyMap.get(lower);
    if (existing && existing !== cleanKey) delete result[existing];
    lowerKeyMap.set(lower, cleanKey);
    result[cleanKey] = cleanValue;
  };
  for (const [k, v] of Object.entries(headers)) putHeader(k, v);
  if (!lowerKeyMap.has("referer") && options.fallbackReferer != null) {
    const ref = sanitizeRefererUrl(options.fallbackReferer);
    if (ref) putHeader("Referer", ref);
  }
  return Object.freeze(result);
}

export function buildScopedReaderSessionHeaders(args: {
  mediaUri: URL;
  userAgent?: string | null;
  referer?: string | null;
  readInMemoryCookieForUri?: (mediaUri: URL) => string | null;
  sourceHeaders?: Readonly<Record<string, string>>;
  cookieDomain?: string | null;
}): Readonly<Record<string, string>> {
  const u = args.mediaUri;
  if ((u.protocol !== "http:" && u.protocol !== "https:") || !u.hostname || u.username || u.password) {
    return Object.freeze({});
  }
  const merged: Record<string, string> = { ...(args.sourceHeaders ?? {}) };
  if (args.userAgent && args.userAgent.trim()) merged["User-Agent"] = args.userAgent;
  if (args.readInMemoryCookieForUri) {
    const scoped = args.readInMemoryCookieForUri(u);
    if (scoped && scoped.trim()) merged["Cookie"] = scoped;
    else for (const k of Object.keys(merged)) if (k.toLowerCase() === "cookie") delete merged[k];
  }
  return sanitizeMediaRequestHeaders(merged, {
    fallbackReferer: args.referer,
    readerSessionOnly: true,
    mediaUri: u,
    cookieOriginHost: args.cookieDomain,
  });
}

export function resolveResourceMediaHeaders(args: {
  mediaUrl: string;
  collectionHeaders?: Readonly<Record<string, string>>;
  resourceHeaders?: Readonly<Record<string, string>> | null;
  cookieDomain?: string | null;
  allowCollectionCookies?: boolean;
}): Readonly<Record<string, string>> {
  const uri = tryParseUrl(args.mediaUrl.trim());
  if (!uri || (uri.protocol !== "http:" && uri.protocol !== "https:") || !uri.hostname || uri.username || uri.password) {
    return Object.freeze({});
  }
  const merged: Record<string, string> = {};
  const allowCookie = (args.allowCollectionCookies ?? true) && args.resourceHeaders == null;
  for (const [k, v] of Object.entries(args.collectionHeaders ?? {})) {
    if (!allowCookie && k.trim().toLowerCase() === "cookie") continue;
    merged[k] = v;
  }
  if (args.resourceHeaders) {
    Object.assign(merged, sanitizeMediaRequestHeaders(args.resourceHeaders, {
      mediaUri: uri,
      cookieOriginHost: args.cookieDomain,
    }));
  }
  return sanitizeMediaRequestHeaders(merged, { mediaUri: uri, cookieOriginHost: args.cookieDomain });
}

export class WebMediaSessionCredentials {
  private readonly _entries = new Map<string, Readonly<Record<string, string>>>();

  get isEmpty(): boolean { return this._entries.size === 0; }
  get length(): number { return this._entries.size; }

  setForUrl(url: string, opts: {
    userAgent?: string | null;
    referer?: string | null;
    cookie?: string | null;
    cookieDomain?: string | null;
    headers?: Readonly<Record<string, string>>;
  } = {}): void {
    const uri = WebMediaSessionCredentials._parseUri(url);
    if (!uri) return;
    const combined: Record<string, string> = { ...(opts.headers ?? {}) };
    if (opts.cookie && opts.cookie.trim()) combined["Cookie"] = opts.cookie;
    const scoped = buildScopedReaderSessionHeaders({
      mediaUri: uri, userAgent: opts.userAgent, referer: opts.referer,
      sourceHeaders: combined, cookieDomain: opts.cookieDomain,
    });
    const key = WebMediaSessionCredentials._key(uri);
    if (Object.keys(scoped).length === 0) this._entries.delete(key);
    else this._entries.set(key, scoped);
  }

  resolveForUrl(url: string): Readonly<Record<string, string>> {
    const uri = WebMediaSessionCredentials._parseUri(url);
    return uri ? (this._entries.get(WebMediaSessionCredentials._key(uri)) ?? Object.freeze({})) : Object.freeze({});
  }

  clear(): void { this._entries.clear(); }

  bindToReaderClose(downstream?: () => Promise<void> | void): () => Promise<void> {
    return async () => { this.clear(); await downstream?.(); };
  }

  private static _parseUri(rawUrl: string): URL | null {
    const trimmed = rawUrl.trim();
    if (!trimmed || detectUntransferableSource(trimmed) !== null) return null;
    const uri = tryParseUrl(trimmed);
    if (!uri || (uri.protocol !== "http:" && uri.protocol !== "https:") || !uri.hostname || uri.username || uri.password) return null;
    return uri;
  }

  private static _key(uri: URL): string {
    const idx = uri.href.indexOf("#");
    return idx >= 0 ? uri.href.slice(0, idx) : uri.href;
  }
}

export function detectUntransferableSource(
  source: string,
  options: { mimeType?: string | null; drmProtected?: boolean; mseOnly?: boolean } = {},
): WebMediaTransferRejection | null {
  if (options.drmProtected) return WebMediaTransferRejection.drmProtected;
  if (options.mseOnly) return WebMediaTransferRejection.mseOnly;
  const cleanMime = normalizeMimeType(options.mimeType);
  if (cleanMime && _drmMimeTypes.has(cleanMime)) return WebMediaTransferRejection.drmProtected;
  const lower = source.trim().toLowerCase();
  if (lower.startsWith("blob:")) return WebMediaTransferRejection.blobUrl;
  if (lower.startsWith("mediastream:")) return WebMediaTransferRejection.mediaStreamUrl;
  if (lower.startsWith("data:")) return WebMediaTransferRejection.dataUrl;
  if (lower.startsWith("skd:")) return WebMediaTransferRejection.drmProtected;
  return null;
}

export function untransferableReasonMessage(rejection: WebMediaTransferRejection): string {
  switch (rejection) {
    case WebMediaTransferRejection.empty: return "No playable media URL provided";
    case WebMediaTransferRejection.blobUrl: return "Blob URLs cannot be handed off outside the source browser tab";
    case WebMediaTransferRejection.mediaStreamUrl: return "MediaStream URLs cannot be handed off";
    case WebMediaTransferRejection.dataUrl: return "Data URLs are not supported for video streaming";
    case WebMediaTransferRejection.drmProtected: return "DRM-protected streams cannot be played or handed off";
    case WebMediaTransferRejection.mseOnly: return "MSE-only streams require a direct playable URL";
    case WebMediaTransferRejection.unsupportedScheme: return "Unsupported media URL scheme";
  }
}

export function isUntransferableFailureMessage(failure?: string | null): boolean {
  if (!failure) return false;
  const trimmed = failure.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return lower.includes("drm-protected") || lower.includes("blob urls") ||
    lower.includes("mediastream urls") || lower.includes("data urls") ||
    lower.includes("mse-only") || lower.includes("cannot be handed off") ||
    trimmed.includes("受 DRM 保护") || trimmed.includes("无法移交");
}

function _looksLikeExplicitScheme(value: string): boolean {
  const colon = value.indexOf(":");
  if (colon <= 1) return false;
  return /^[a-zA-Z][a-zA-Z0-9+.-]+$/.test(value.slice(0, colon));
}

function _resolveWebMediaKind(
  uri: URL | null, ext: string | null, mimeType: string | null, overrides: MediaKindOverrides,
): WebMediaKind {
  if (ext !== null) {
    const resolved = disguisedExtensions[ext] ?? ext;
    if (animatedImageExtensions.has(resolved)) return WebMediaKind.animatedImage;
    if (imageExtensions.has(resolved)) return WebMediaKind.image;
    if (videoExtensions.has(resolved) || streamingVideoExtensions.has(resolved) || overrides.effective().has(resolved)) {
      return WebMediaKind.video;
    }
  }
  if (uri && uri.searchParams.get("venire_media") === "video") return WebMediaKind.video;
  if (mimeType) {
    if (isHlsMimeType(mimeType) || mimeType.startsWith("video/")) return WebMediaKind.video;
    if (mimeType === "image/gif" || mimeType === "image/apng") return WebMediaKind.animatedImage;
    if (mimeType.startsWith("image/")) return WebMediaKind.image;
  }
  return WebMediaKind.unknown;
}

export function assessWebMediaSource(
  url: string,
  options: {
    mimeType?: string | null; drmProtected?: boolean; mseOnly?: boolean;
    headers?: Readonly<Record<string, string>>; pageReferer?: string | null;
    overrides?: MediaKindOverrides; allowBareLocalPath?: boolean; localFileExists?: (p: string) => boolean;
  } = {},
): WebMediaSourceAssessment {
  const trimmed = url.trim();
  const cleanMime = normalizeMimeType(options.mimeType);
  const cleanHeaders = sanitizeMediaRequestHeaders(options.headers ?? {}, { fallbackReferer: options.pageReferer });
  if (!trimmed) {
    return new WebMediaSourceAssessment({
      normalizedUrl: trimmed, kind: WebMediaKind.unknown, transferable: false, isHls: false,
      supportsWebViewFallback: false, rejection: WebMediaTransferRejection.empty,
      resolvedMimeType: cleanMime, sanitizedHeaders: cleanHeaders,
    });
  }
  const lower = trimmed.toLowerCase();
  const uri = tryParseUrl(trimmed);
  const ext = extensionLower(trimmed);
  const kind = _resolveWebMediaKind(uri, ext, cleanMime, options.overrides ?? MediaKindOverrides.none);
  const isHls = ext === "m3u8" || isHlsMimeType(cleanMime);
  const fallbackMime = ext !== null ? mimeTypeForExtension(ext) : null;
  const resolvedMime = cleanMime ?? (fallbackMime === "application/octet-stream" ? null : fallbackMime);
  const scheme = uri ? uri.protocol.replace(/:$/, "").toLowerCase() : "";

  let rejection: WebMediaTransferRejection | undefined;
  if (lower.startsWith("blob:")) rejection = WebMediaTransferRejection.blobUrl;
  else if (lower.startsWith("mediastream:")) rejection = WebMediaTransferRejection.mediaStreamUrl;
  else if (lower.startsWith("data:")) rejection = WebMediaTransferRejection.dataUrl;
  else if (lower.startsWith("skd:") || options.drmProtected || (cleanMime && _drmMimeTypes.has(cleanMime))) {
    rejection = WebMediaTransferRejection.drmProtected;
  } else if (options.mseOnly) rejection = WebMediaTransferRejection.mseOnly;
  else {
    const hasHttp = !!uri && (scheme === "http" || scheme === "https") && !!uri.hostname && !uri.username && !uri.password;
    const hasStream = !!uri && _nativeStreamSchemes.has(scheme) && scheme !== "http" && scheme !== "https" && !!uri.hostname;
    const hasLocal = (!!uri && scheme === "file") ||
      (!!options.allowBareLocalPath && !_looksLikeExplicitScheme(trimmed) && (options.localFileExists?.(trimmed) ?? false));
    if (!hasHttp && !hasStream && !hasLocal) rejection = WebMediaTransferRejection.unsupportedScheme;
  }

  const supportsWebViewFallback = rejection === undefined && ext !== "mpd" && cleanMime !== "application/dash+xml" && (
    (!!uri && (scheme === "http" || scheme === "https") && !!uri.hostname && !uri.username && !uri.password) ||
    (!!uri && scheme === "file") ||
    (!!options.allowBareLocalPath && !_looksLikeExplicitScheme(trimmed))
  );
  return new WebMediaSourceAssessment({
    normalizedUrl: trimmed, kind, transferable: rejection === undefined, isHls,
    supportsWebViewFallback, rejection, resolvedExtension: ext,
    resolvedMimeType: resolvedMime, sanitizedHeaders: cleanHeaders,
  });
}
