/**
 * Minimal outbound IPC contract from the external `HibernalGlow/quill` process
 * to Venire / NSH (`NSH-88` AC #7).
 *
 * Pure TypeScript: zero DOM, zero `node:*`, zero reactive signals.
 */

export interface QuillMediaItem {
  readonly id: string;
  readonly kind: "image" | "video" | "document";
  readonly localPath?: string;
  readonly width?: number;
  readonly height?: number;
  readonly mimeType?: string;
  readonly caption?: string;
}

export interface QuillOpenInReaderEvent {
  readonly type: "open_in_reader";
  readonly sourceKind: "telegram";
  readonly chatId: string;
  readonly messageId: string;
  readonly albumId?: string;
  readonly initialIndex: number;
  readonly mediaItems: readonly QuillMediaItem[];
}

export interface QuillOpenImageDetailEvent {
  readonly type: "open_image_detail";
  readonly sourceKind: "telegram";
  readonly chatId: string;
  readonly messageId: string;
  readonly albumId?: string;
  readonly senderName: string;
  readonly caption?: string;
  readonly timestamp?: number;
  readonly pageCount: number;
  readonly mediaItems: readonly QuillMediaItem[];
}

export type QuillOutboundEvent = QuillOpenInReaderEvent | QuillOpenImageDetailEvent;

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

function safeNonEmpty(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) return null;
  return trimmed;
}

function safeAbsolutePath(raw: unknown): string | undefined {
  const s = safeNonEmpty(raw);
  if (!s) return undefined;
  if (s.startsWith("/") || s.startsWith("file:///") || /^[A-Za-z]:[\\/]/.test(s)) {
    return s;
  }
  return undefined;
}

function normalizeMediaItem(raw: unknown): QuillMediaItem | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const id = safeNonEmpty(obj.id);
  if (!id) return null;
  const kind = obj.kind === "video" || obj.kind === "document" ? obj.kind : "image";
  const width =
    typeof obj.width === "number" && Number.isFinite(obj.width) && obj.width > 0
      ? Math.floor(obj.width)
      : undefined;
  const height =
    typeof obj.height === "number" && Number.isFinite(obj.height) && obj.height > 0
      ? Math.floor(obj.height)
      : undefined;
  return {
    id,
    kind,
    ...(safeAbsolutePath(obj.localPath) ? { localPath: safeAbsolutePath(obj.localPath) } : {}),
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    ...(safeNonEmpty(obj.mimeType) ? { mimeType: safeNonEmpty(obj.mimeType)! } : {}),
    ...(typeof obj.caption === "string" && !CONTROL_CHAR_RE.test(obj.caption)
      ? { caption: obj.caption }
      : {}),
  };
}

/** Validates and normalizes an untrusted JSON payload received over Quill IPC. */
export function normalizeQuillOutboundEvent(raw: unknown): QuillOutboundEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type;
  if (type !== "open_in_reader" && type !== "open_image_detail") return null;

  const chatId = safeNonEmpty(obj.chatId);
  const messageId = safeNonEmpty(obj.messageId);
  if (!chatId || !messageId) return null;

  const rawItems = Array.isArray(obj.mediaItems) ? obj.mediaItems : [];
  const mediaItems = rawItems
    .map(normalizeMediaItem)
    .filter((item): item is QuillMediaItem => item !== null);
  if (mediaItems.length === 0) return null;

  const albumId = safeNonEmpty(obj.albumId) ?? undefined;

  if (type === "open_in_reader") {
    const rawIndex =
      typeof obj.initialIndex === "number" && Number.isFinite(obj.initialIndex)
        ? Math.floor(obj.initialIndex)
        : 0;
    const initialIndex = Math.max(0, Math.min(rawIndex, mediaItems.length - 1));
    return {
      type: "open_in_reader",
      sourceKind: "telegram",
      chatId,
      messageId,
      ...(albumId ? { albumId } : {}),
      initialIndex,
      mediaItems,
    };
  }

  const senderName = safeNonEmpty(obj.senderName);
  if (!senderName) return null;
  const pageCount =
    typeof obj.pageCount === "number" && Number.isFinite(obj.pageCount) && obj.pageCount > 0
      ? Math.floor(obj.pageCount)
      : mediaItems.length;
  const timestamp =
    typeof obj.timestamp === "number" && Number.isFinite(obj.timestamp) && obj.timestamp > 0
      ? Math.floor(obj.timestamp)
      : undefined;

  return {
    type: "open_image_detail",
    sourceKind: "telegram",
    chatId,
    messageId,
    ...(albumId ? { albumId } : {}),
    senderName,
    ...(typeof obj.caption === "string" && !CONTROL_CHAR_RE.test(obj.caption)
      ? { caption: obj.caption }
      : {}),
    ...(timestamp !== undefined ? { timestamp } : {}),
    pageCount,
    mediaItems,
  };
}
