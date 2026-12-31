// Immutable provider descriptors. Playback and lease state live in Rust.
export type VenireMediaKind = "image" | "video" | "ugoira";
export type MediaPlaybackOwner = "none" | "detail" | "reader";

export interface VenireMediaDescriptor {
  readonly postId?: string;
  readonly needsProbe?: boolean;
  /** Runtime only, provided by the original-file adapter after probing. */
  readonly retryOriginal?: () => Promise<VenireMediaDescriptor>;
  readonly headers?: Readonly<Record<string,string>>;
  readonly mediaKey: string;
  readonly kind: VenireMediaKind;
  readonly src: string;
  readonly posterUrl?: string;
  readonly mimeType?: string;
  readonly ugoiraIllustId?: number;
  readonly siteKey?: string;
  readonly durationSec?: number;
  readonly width?: number;
  readonly height?: number;
  readonly label?: string;
}

export interface MediaKindDetectionHints {
  readonly primaryFileType?: string | null;
  readonly mimeType?: string | null;
  readonly isAnimatedGif?: boolean;
  readonly isUgoira?: boolean;
  readonly ugoiraIllustId?: number | null;
  readonly siteKey?: string | null;
}

const VIDEO_EXTENSION_RE =
  /\.(mp4|webm|mov|m4v|mkv|m3u8|ogv|avi|flv|ts|mpeg|mpg|3gp)(?:$|[?#])/i;

const UGOIRA_HINT_RE = /ugoira\d*\.(?:zip|gif|webp)(?:$|[?#])/i;

export function isVideoMediaUrl(url: string | null | undefined): boolean {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return false;
  return VIDEO_EXTENSION_RE.test(trimmed.split(/[?#]/,1)[0]);
}

export function normalizeMediaSrc(raw: string | null | undefined): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("file://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return `file://${trimmed.split("/").map(encodeURIComponent).join("/")}`;
  }
  return trimmed;
}

export function detectMediaKindFromUrl(
  url: string | null | undefined,
  hints?: MediaKindDetectionHints,
): VenireMediaKind {
  const trimmedUrl = (url ?? "").trim();
  const primaryType = (hints?.primaryFileType ?? "").trim().toLowerCase();
  const mimeType = (hints?.mimeType ?? "").split(";")[0].trim().toLowerCase();
  const siteKey = (hints?.siteKey ?? "").trim().toLowerCase();

  if (
    hints?.isUgoira ||
    primaryType === "ugoira" ||
    primaryType === "pixiv_ugoira" ||
    (UGOIRA_HINT_RE.test(trimmedUrl) && !!hints?.ugoiraIllustId) ||
    (hints?.isAnimatedGif &&
      typeof hints.ugoiraIllustId === "number" &&
      hints.ugoiraIllustId > 0 &&
      (siteKey === "" || siteKey.includes("pixiv")))
  ) {
    return "ugoira";
  }

  if (
    primaryType.startsWith("video/") ||
    primaryType === "video" ||
    primaryType === "mp4" ||
    primaryType === "webm" ||
    primaryType === "mov" ||
    primaryType === "m4v" ||
    primaryType === "mkv" ||
    primaryType === "animation_video" ||
    primaryType === "gif" ||
    mimeType === "image/gif" ||
    mimeType.startsWith("video/") ||
    mimeType === "application/vnd.apple.mpegurl" ||
    mimeType === "application/x-mpegurl" ||
    (/\.gif$/i.test(trimmedUrl.split(/[?#]/,1)[0]) || isVideoMediaUrl(trimmedUrl))
  ) {
    return "video";
  }

  return "image";
}

export function buildCanonicalMediaKey(input: {
  readonly kind: VenireMediaKind;
  readonly src: string;
  readonly ugoiraIllustId?: number | null;
  readonly fallbackId?: string | number | null;
}): string {
  if (
    input.kind === "ugoira" &&
    typeof input.ugoiraIllustId === "number" &&
    Number.isFinite(input.ugoiraIllustId) &&
    input.ugoiraIllustId > 0
  ) {
    return `pixiv:ugoira:${Math.trunc(input.ugoiraIllustId)}`;
  }
  const normalized = normalizeMediaSrc(input.src);
  if (input.fallbackId !== undefined && input.fallbackId !== null) {
    return `${input.kind}:id:${String(input.fallbackId)}`;
  }
  return `${input.kind}:${normalized || "anonymous"}`;
}

export function createMediaDescriptor(input: {
  readonly src: string;
  readonly posterUrl?: string;
  readonly headers?: Readonly<Record<string,string>>;
  readonly hints?: MediaKindDetectionHints;
  readonly fallbackId?: string | number | null;
  readonly durationSec?: number;
  readonly width?: number;
  readonly height?: number;
  readonly label?: string;
}): VenireMediaDescriptor {
  const kind = detectMediaKindFromUrl(input.src, input.hints);
  const normalizedSrc = normalizeMediaSrc(input.src);
  const ugoiraIllustId =
    kind === "ugoira" &&
    typeof input.hints?.ugoiraIllustId === "number" &&
    Number.isFinite(input.hints.ugoiraIllustId) &&
    input.hints.ugoiraIllustId > 0
      ? Math.trunc(input.hints.ugoiraIllustId)
      : undefined;
  const mediaKey = buildCanonicalMediaKey({
    kind,
    src: normalizedSrc,
    ugoiraIllustId,
    fallbackId: input.fallbackId == null ? undefined : `${input.hints?.siteKey ?? ""}:${input.fallbackId}`,
  });
  return {
    mediaKey,
    headers: input.headers,
    needsProbe: kind !== "ugoira" && /^https?:\/\//i.test(normalizedSrc) && (
      /[?&](?:signature|sig|token|expires|x-amz-signature|x-goog-signature|policy)=/i.test(normalizedSrc) ||
      (kind === "image" &&
      !/^image\//i.test(input.hints?.mimeType ?? "") &&
      !/\.(?:avif|heif|heic|webp|png|jpe?g|bmp|jxl|tiff?)$/i.test(normalizedSrc.split(/[?#]/,1)[0]))),
    kind,
    src: normalizedSrc,
    posterUrl: input.posterUrl ? normalizeMediaSrc(input.posterUrl) : undefined,
    mimeType: input.hints?.mimeType ?? undefined,
    ugoiraIllustId,
    siteKey: input.hints?.siteKey ?? undefined,
    durationSec: input.durationSec,
    width: input.width,
    height: input.height,
    label: input.label,
  };
}
