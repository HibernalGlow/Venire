/**
 * Unified all-site media classification & single-owner playback coordinator
 * shared by Detail (`PtiloDetailMedia`) and Reader (`PtiloReaderHost` / `RossiNativeReader`).
 *
 * Eliminates the classic Flutter bugs by construction:
 * 1. Exclusive Surface Ownership: only one surface (`"detail"` or `"reader"`)
 *    may mount/tick the active player for a given `mediaKey` at any instant.
 * 2. Bidirectional Handoff: Detail -> Reader -> Detail preserves exact
 *    `currentTimeSec`, `frameIndex`, `playing`, `rate`, `muted`, `volume`,
 *    and resolved Ugoira metadata.
 * 3. Generation Fencing: stale `onProgress` / timer callbacks from a surface
 *    that already yielded ownership are silently dropped.
 */

import { signal, type Signal } from "nsh";

export type VenireMediaKind = "image" | "video" | "ugoira";
export type MediaPlaybackOwner = "none" | "detail" | "reader";

export interface VenireMediaDescriptor {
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

export interface MediaPlaybackPatch {
  readonly playing?: boolean;
  readonly currentTimeSec?: number;
  readonly durationSec?: number;
  readonly frameIndex?: number;
  readonly frameCount?: number;
  readonly rate?: number;
  readonly muted?: boolean;
  readonly volume?: number;
  readonly repeat?: boolean;
  readonly resolvedGifPath?: string;
  readonly src?: string;
  readonly posterUrl?: string;
  readonly error?: string | null;
}

export interface MediaPlaybackSnapshot {
  readonly mediaKey: string;
  readonly kind: VenireMediaKind;
  readonly src: string;
  readonly posterUrl?: string;
  readonly ugoiraIllustId?: number;
  readonly owner: MediaPlaybackOwner;
  readonly generation: number;
  readonly playing: boolean;
  readonly currentTimeSec: number;
  readonly durationSec: number;
  readonly frameIndex: number;
  readonly frameCount: number;
  readonly rate: number;
  readonly muted: boolean;
  readonly volume: number;
  readonly repeat: boolean;
  readonly resolvedGifPath?: string;
  readonly error: string | null;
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

const UGOIRA_HINT_RE = /\bugoira\b|ugoira\d+\.(?:zip|gif|webp)/i;

export function isVideoMediaUrl(url: string | null | undefined): boolean {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return false;
  return VIDEO_EXTENSION_RE.test(trimmed);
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
    return `file://${encodeURI(trimmed)}`;
  }
  return trimmed;
}

export function detectMediaKindFromUrl(
  url: string | null | undefined,
  hints?: MediaKindDetectionHints,
): VenireMediaKind {
  const trimmedUrl = (url ?? "").trim();
  const primaryType = (hints?.primaryFileType ?? "").trim().toLowerCase();
  const mimeType = (hints?.mimeType ?? "").trim().toLowerCase();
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
    primaryType === "video" ||
    primaryType === "mp4" ||
    primaryType === "webm" ||
    primaryType === "mov" ||
    primaryType === "m4v" ||
    primaryType === "mkv" ||
    primaryType === "animation_video" ||
    mimeType.startsWith("video/") ||
    mimeType === "application/vnd.apple.mpegurl" ||
    mimeType === "application/x-mpegurl" ||
    isVideoMediaUrl(trimmedUrl)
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
  if (normalized) {
    return `${input.kind}:${normalized}`;
  }
  if (input.fallbackId !== undefined && input.fallbackId !== null) {
    return `${input.kind}:id:${String(input.fallbackId)}`;
  }
  return `${input.kind}:anonymous`;
}

export function createMediaDescriptor(input: {
  readonly src: string;
  readonly posterUrl?: string;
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
    fallbackId: input.fallbackId,
  });
  return {
    mediaKey,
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

function clampNonNegative(val: number | undefined, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(0, val);
}

function clampRate(val: number | undefined, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) return fallback;
  return Math.max(0.25, Math.min(4, val));
}

function clampVolume(val: number | undefined, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function applyPatch(
  prev: MediaPlaybackSnapshot,
  patch?: MediaPlaybackPatch,
): MediaPlaybackSnapshot {
  if (!patch) return prev;
  const durationSec = clampNonNegative(patch.durationSec, prev.durationSec);
  let currentTimeSec = clampNonNegative(patch.currentTimeSec, prev.currentTimeSec);
  if (durationSec > 0 && currentTimeSec > durationSec) {
    currentTimeSec = durationSec;
  }
  const frameCount = Math.max(
    0,
    Math.floor(
      typeof patch.frameCount === "number" && Number.isFinite(patch.frameCount)
        ? patch.frameCount
        : prev.frameCount,
    ),
  );
  let frameIndex = Math.max(
    0,
    Math.floor(
      typeof patch.frameIndex === "number" && Number.isFinite(patch.frameIndex)
        ? patch.frameIndex
        : prev.frameIndex,
    ),
  );
  if (frameCount > 0 && frameIndex >= frameCount) {
    frameIndex = frameCount - 1;
  }
  return {
    ...prev,
    src: patch.src !== undefined ? normalizeMediaSrc(patch.src) : prev.src,
    posterUrl:
      patch.posterUrl !== undefined
        ? normalizeMediaSrc(patch.posterUrl)
        : prev.posterUrl,
    playing: patch.playing ?? prev.playing,
    currentTimeSec,
    durationSec,
    frameIndex,
    frameCount,
    rate: clampRate(patch.rate, prev.rate),
    muted: patch.muted ?? prev.muted,
    volume: clampVolume(patch.volume, prev.volume),
    repeat: patch.repeat ?? prev.repeat,
    resolvedGifPath:
      patch.resolvedGifPath !== undefined
        ? patch.resolvedGifPath
        : prev.resolvedGifPath,
    error: patch.error !== undefined ? patch.error : prev.error,
  };
}

export class MediaPlaybackCoordinator {
  private readonly sessions = new Map<string, Signal<MediaPlaybackSnapshot>>();

  ensureSession(
    descriptor: VenireMediaDescriptor,
    defaults?: MediaPlaybackPatch,
  ): MediaPlaybackSnapshot {
    const existing = this.sessions.get(descriptor.mediaKey);
    if (existing) {
      const current = existing();
      const nextSrc = descriptor.src ? normalizeMediaSrc(descriptor.src) : current.src;
      const nextPoster = descriptor.posterUrl
        ? normalizeMediaSrc(descriptor.posterUrl)
        : current.posterUrl;
      const nextUgoiraId = descriptor.ugoiraIllustId ?? current.ugoiraIllustId;
      if (
        nextSrc !== current.src ||
        nextPoster !== current.posterUrl ||
        nextUgoiraId !== current.ugoiraIllustId ||
        descriptor.kind !== current.kind
      ) {
        const updated: MediaPlaybackSnapshot = {
          ...current,
          kind: descriptor.kind,
          src: nextSrc,
          posterUrl: nextPoster,
          ugoiraIllustId: nextUgoiraId,
        };
        existing.set(updated);
        return updated;
      }
      return current;
    }

    const base: MediaPlaybackSnapshot = applyPatch(
      {
        mediaKey: descriptor.mediaKey,
        kind: descriptor.kind,
        src: normalizeMediaSrc(descriptor.src),
        posterUrl: descriptor.posterUrl
          ? normalizeMediaSrc(descriptor.posterUrl)
          : undefined,
        ugoiraIllustId: descriptor.ugoiraIllustId,
        owner: "none",
        generation: 0,
        playing: true,
        currentTimeSec: 0,
        durationSec: clampNonNegative(descriptor.durationSec, 0),
        frameIndex: 0,
        frameCount: 0,
        rate: 1,
        muted: false,
        volume: 1,
        repeat: true,
        resolvedGifPath: undefined,
        error: null,
      },
      defaults,
    );
    const sig = signal<MediaPlaybackSnapshot>(base);
    this.sessions.set(descriptor.mediaKey, sig);
    return base;
  }

  getSignal(mediaKey: string): Signal<MediaPlaybackSnapshot> | null {
    return this.sessions.get(mediaKey) ?? null;
  }

  snapshot(mediaKey: string): MediaPlaybackSnapshot | null {
    const sig = this.sessions.get(mediaKey);
    return sig ? sig() : null;
  }

  claimOwnership(
    mediaKey: string,
    owner: Exclude<MediaPlaybackOwner, "none">,
    patch?: MediaPlaybackPatch,
  ): MediaPlaybackSnapshot | null {
    const sig = this.sessions.get(mediaKey);
    if (!sig) return null;
    const prev = sig();
    const next: MediaPlaybackSnapshot = {
      ...applyPatch(prev, patch),
      owner,
      generation: prev.generation + 1,
    };
    sig.set(next);
    return next;
  }

  transferOwnership(
    mediaKey: string,
    fromOwner: MediaPlaybackOwner,
    toOwner: MediaPlaybackOwner,
    patch?: MediaPlaybackPatch,
  ): MediaPlaybackSnapshot | null {
    const sig = this.sessions.get(mediaKey);
    if (!sig) return null;
    const prev = sig();
    // Apply progress patch if caller is the current owner or no owner is currently set.
    const shouldApplyPatch =
      patch !== undefined &&
      (prev.owner === fromOwner || prev.owner === "none" || fromOwner === "none");
    const patched = shouldApplyPatch ? applyPatch(prev, patch) : prev;
    const next: MediaPlaybackSnapshot = {
      ...patched,
      owner: toOwner,
      generation: prev.generation + 1,
    };
    sig.set(next);
    return next;
  }

  updateProgress(
    mediaKey: string,
    owner: Exclude<MediaPlaybackOwner, "none">,
    generation: number,
    patch: MediaPlaybackPatch,
  ): boolean {
    const sig = this.sessions.get(mediaKey);
    if (!sig) return false;
    const prev = sig();
    if (prev.owner !== owner || prev.generation !== generation) {
      return false;
    }
    sig.set(applyPatch(prev, patch));
    return true;
  }

  releaseOwnership(
    mediaKey: string,
    owner: Exclude<MediaPlaybackOwner, "none">,
    patch?: MediaPlaybackPatch,
    returnToOwner: MediaPlaybackOwner = "none",
  ): MediaPlaybackSnapshot | null {
    const sig = this.sessions.get(mediaKey);
    if (!sig) return null;
    const prev = sig();
    if (prev.owner !== owner) {
      return prev;
    }
    const next: MediaPlaybackSnapshot = {
      ...applyPatch(prev, patch),
      owner: returnToOwner,
      generation: prev.generation + 1,
    };
    sig.set(next);
    return next;
  }

  reset(): void {
    this.sessions.clear();
  }
}

export const sharedMediaPlaybackCoordinator = new MediaPlaybackCoordinator();
