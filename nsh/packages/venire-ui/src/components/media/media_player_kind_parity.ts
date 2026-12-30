/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_media_player/lib/src/model/video_media_kind.dart`.
 * Zero DOM / Node dependencies; pure runtime-agnostic TS.
 */

// ===========================================================================
// 1. model/video_media_kind.dart
// ===========================================================================

export enum RossiMediaKind {
  image = "image",
  animatedImage = "animatedImage",
  video = "video",
  documentPage = "documentPage",
}

export const imageExtensions: ReadonlySet<string> = new Set([
  "jpg", "jpeg", "png", "webp", "bmp", "tif", "tiff", "avif", "jxl", "heic", "heif",
]);

export const animatedImageExtensions: ReadonlySet<string> = new Set(["gif", "apng"]);

export const videoExtensions: ReadonlySet<string> = new Set([
  "3g2", "3gp", "avi", "flv", "m4v", "mkv", "mov", "mp4",
  "mpeg", "mpg", "nov", "ogg", "ogv", "webm", "wmv",
]);

export const streamingVideoExtensions: ReadonlySet<string> = new Set(["m3u8"]);

export function mimeTypeForExtension(ext: string): string {
  switch (ext) {
    case "mp4": case "m4v": case "nov": return "video/mp4";
    case "mkv": return "video/x-matroska";
    case "webm": return "video/webm";
    case "mov": return "video/quicktime";
    case "avi": return "video/x-msvideo";
    case "wmv": return "video/x-ms-wmv";
    case "flv": return "video/x-flv";
    case "ogv": case "ogg": return "video/ogg";
    case "mpg": case "mpeg": return "video/mpeg";
    case "3gp": case "3g2": return "video/3gpp";
    case "m3u8": return "application/vnd.apple.mpegurl";
    case "ts": return "video/mp2t";
    case "m4s": return "video/iso.segment";
    case "gif": return "image/gif";
    case "apng": return "image/apng";
    case "webp": case "wbp": return "image/webp";
    case "png": return "image/png";
    case "jpg": case "jpeg": return "image/jpeg";
    default: return "application/octet-stream";
  }
}

export const disguisedExtensions: Readonly<Record<string, string>> = Object.freeze({
  nov: "mp4",
  wbp: "webp",
});

export const maxMediaFormatEntries = 128;
export const maxMediaFormatSuffixLength = 16;

export class VideoAliasRegistry {
  static readonly instance = new VideoAliasRegistry();
  private _extra: string[] = [];
  private constructor() {}

  get extraVideoExtensions(): readonly string[] { return this._extra; }

  update(extra: readonly string[]): void {
    this._extra = extra
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.length > 0 && e.length <= maxMediaFormatSuffixLength);
  }
}

export class MediaKindOverrides {
  static readonly none = new MediaKindOverrides();
  readonly extraVideoExtensions: readonly string[];

  constructor(init: { extraVideoExtensions?: readonly string[] } = {}) {
    this.extraVideoExtensions = init.extraVideoExtensions ?? [];
  }

  effective(): Set<string> {
    const out = new Set<string>();
    for (const e of this.extraVideoExtensions) {
      const n = e.trim().toLowerCase();
      if (n.length > 0) out.add(n);
    }
    for (const e of VideoAliasRegistry.instance.extraVideoExtensions) {
      if (e.length > 0) out.add(e);
    }
    return out;
  }

  get invalidEntries(): string[] {
    const problems: string[] = [];
    if (this.extraVideoExtensions.length > maxMediaFormatEntries) {
      problems.push(`Extra video extensions cannot exceed ${maxMediaFormatEntries} entries`);
    }
    for (const raw of new Set(this.extraVideoExtensions)) {
      const ext = raw.trim().toLowerCase();
      if (ext.length === 0) { problems.push("Contains empty extension"); continue; }
      if (ext.length > maxMediaFormatSuffixLength) {
        problems.push(`${ext} exceeds ${maxMediaFormatSuffixLength} characters`);
      }
      if (imageExtensions.has(ext) || animatedImageExtensions.has(ext)) {
        problems.push(`${ext} is already an image extension`);
      }
    }
    return problems;
  }
}

const _opaqueMediaUriPattern = /^(?:blob|data|mediastream|skd):/i;
const _schemeAuthorityUriPattern = /^[a-zA-Z][a-zA-Z0-9+.-]{1,15}:\/\//;
const _mediaFormatPattern = /^[a-z0-9][a-z0-9+_-]{0,15}$/;

function tryParseUrl(raw: string): URL | null {
  try { return new URL(raw); } catch { return null; }
}

export function extensionLower(name: string): string | null {
  const trimmed = name.trim();
  if (_opaqueMediaUriPattern.test(trimmed)) return null;
  let target = trimmed;
  if (_schemeAuthorityUriPattern.test(trimmed)) {
    const uri = tryParseUrl(trimmed);
    target = uri ? uri.pathname : trimmed.split("?")[0].split("#")[0];
  }
  const dot = target.lastIndexOf(".");
  if (dot < 0) return null;
  const lastSep = Math.max(target.lastIndexOf("/"), target.lastIndexOf("\\"));
  if (dot < lastSep) return null;
  const ext = target.slice(dot + 1).toLowerCase();
  return ext.length === 0 ? null : ext;
}

export function mediaKindOf(
  name: string,
  overrides: MediaKindOverrides = MediaKindOverrides.none,
): RossiMediaKind | null {
  const ext = extensionLower(name);
  if (ext === null) return null;
  const resolved = disguisedExtensions[ext] ?? ext;
  if (animatedImageExtensions.has(resolved) || resolved === "webp") {
    return resolved === "gif" || resolved === "apng"
      ? RossiMediaKind.animatedImage
      : RossiMediaKind.image;
  }
  if (imageExtensions.has(resolved)) return RossiMediaKind.image;
  if (videoExtensions.has(resolved) || streamingVideoExtensions.has(resolved)) {
    return RossiMediaKind.video;
  }
  if (overrides.effective().has(resolved)) return RossiMediaKind.video;
  return null;
}

export function isVideoName(
  name: string,
  overrides: MediaKindOverrides = MediaKindOverrides.none,
): boolean {
  return mediaKindOf(name, overrides) === RossiMediaKind.video;
}

export function isImageName(
  name: string,
  overrides: MediaKindOverrides = MediaKindOverrides.none,
): boolean {
  const ext = extensionLower(name);
  if (ext === null) return false;
  const resolved = disguisedExtensions[ext] ?? ext;
  if (overrides.effective().has(resolved)) return false;
  if (streamingVideoExtensions.has(resolved)) return false;
  return imageExtensions.has(resolved);
}

export function normalizeMediaFormat(raw: string): string {
  return raw.trim().replace(/^\.+/, "").toLowerCase();
}

export function mediaFormatTableProblems(args: {
  image: readonly string[];
  video: readonly string[];
  imageLabel?: string;
  videoLabel?: string;
}): string[] {
  const imageLabel = args.imageLabel ?? "图片档";
  const videoLabel = args.videoLabel ?? "视频档";
  const problems: string[] = [];
  const check = (label: string, entries: readonly string[]): void => {
    if (entries.length > maxMediaFormatEntries) {
      problems.push(`${label}最多 ${maxMediaFormatEntries} 条`);
    }
    for (const raw of new Set(entries)) {
      const ext = normalizeMediaFormat(raw);
      if (ext.length === 0) { problems.push(`${label}存在空后缀`); continue; }
      if (ext.length > maxMediaFormatSuffixLength || !_mediaFormatPattern.test(ext)) {
        problems.push(`${label}的 ${ext} 不合规：只能是 a-z0-9 开头，可含 + _ -，最长 ${maxMediaFormatSuffixLength} 个字符`);
      }
    }
  };
  check(imageLabel, args.image);
  check(videoLabel, args.video);
  const videoSet = new Set(args.video.map(normalizeMediaFormat));
  const overlap = [...new Set(args.image.map(normalizeMediaFormat))].filter((e) => videoSet.has(e));
  if (overlap.length > 0) {
    problems.push(`同一个后缀不能既是图片又是视频：${overlap.join("、")}`);
  }
  return problems;
}
