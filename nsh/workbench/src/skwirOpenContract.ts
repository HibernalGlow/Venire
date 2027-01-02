/**
 * Pure Rossi-compatible Skwir native view event & command contract for NSH.
 *
 * Mirrors `flutter/modules/module_rossi/lib/src/skwir_file_view.dart` so the
 * macOS `dev.venire/skwir` `NSView` (`libvenire_skwir_view.dylib`) can open
 * images, comic archives (CBZ/ZIP/CBR/RAR), and folders directly inside the
 * NSH Reader with ordered pages, initial page index, and display tags.
 *
 * Framework-agnostic & zero native imports so Android/Ptilo builds remain
 * completely isolated from Skwir binaries.
 */

import type { WulfperlFileEntry, WulfperlPageItem } from "./wulfperlBackend";

export interface SkwirBookNavigation {
  readonly items: readonly string[];
  readonly currentIndex: number;
}

export function isSkwirVideoPath(path: string): boolean {
  return /\.(mp4|m4v|mov|webm|mkv|avi|mpeg|mpg|flv|ogv|m3u8|ts|3gp)$/i.test(path);
}

export function isSkwirArchivePath(path: string): boolean {
  return /\.(cbz|zip|cbr|rar)$/i.test(path);
}

export type SkwirOpenTargetKind = "video" | "archive" | "image" | "folder" | "unsupported";

export type SkwirNativeEvent =
  | {
      readonly type: "ready";
      readonly location?: string;
      readonly native?: string;
    }
  | {
      readonly type: "location";
      readonly location: string;
    }
  | {
      readonly type: "scroll";
      readonly offsetY: number;
      readonly contentHeight: number;
      readonly viewportHeight: number;
    }
  | {
      readonly type: "open";
      readonly source: string;
      readonly initialPageName?: string;
      readonly bookNavigationJson?: string;
      readonly mediaPaths?: readonly string[];
      readonly matchedOnly?: boolean;
      readonly matchedPages?: readonly string[];
    }
  | {
      readonly type: "toggleFavorite";
      readonly path: string;
      readonly name: string;
      readonly isDirectory: boolean;
    }
  | {
      readonly type: "optionChanged";
      readonly penetrationEnabled?: boolean;
      readonly openFolderInNewTab?: boolean;
      readonly archiveAction?: string;
      readonly matchedPagesOnly?: boolean;
    }
  | {
      readonly type: "close";
    }
  | {
      readonly type: "failed";
      readonly reason?: string;
    };

export interface SkwirEventHandlers {
  readonly onReady?: (event: Extract<SkwirNativeEvent, { type: "ready" }>) => void;
  readonly onLocation?: (location: string) => void;
  readonly onScroll?: (event: {
    readonly offsetY: number;
    readonly contentHeight: number;
    readonly viewportHeight: number;
  }) => void;
  readonly onOpen?: (
    source: string,
    initialPageName?: string,
    bookNavigationJson?: string,
    mediaPaths?: readonly string[],
    matchedOnly?: boolean,
    matchedPages?: readonly string[],
  ) => void;
  readonly onToggleFavorite?: (
    path: string,
    name: string,
    isDirectory: boolean,
  ) => void;
  readonly onOptionChanged?: (opts: {
    readonly penetrationEnabled?: boolean;
    readonly openFolderInNewTab?: boolean;
    readonly archiveAction?: string;
    readonly matchedPagesOnly?: boolean;
  }) => void;
  readonly onClose?: () => void;
  readonly onFailed?: (reason: string) => void;
}

export interface SkwirOptionsPayload {
  readonly locale?: string;
  readonly penetrationEnabled?: boolean;
  readonly openFolderInNewTab?: boolean;
  readonly matchedPagesOnly?: boolean;
  readonly theme?: Record<string, unknown> | string;
}

function asRecord(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  return raw as Record<string, unknown>;
}

function asNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function pathBasename(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  const idx = normalized.lastIndexOf("/");
  return idx >= 0 ? normalized.slice(idx + 1) : normalized;
}

/**
 * Classifies a directory entry for Skwir click-to-open routing.
 */
export function classifySkwirOpenTarget(
  entry: Pick<WulfperlFileEntry, "isDir" | "isArchive" | "isImage"> & {path?:string; isVideo?:boolean},
): SkwirOpenTargetKind {
  if (!entry.isDir && (entry.isVideo || isSkwirVideoPath(entry.path ?? ""))) return "video";
  if (!entry.isDir && (entry.isArchive || isSkwirArchivePath(entry.path ?? ""))) return "archive";
  if (entry.isImage) return "image";
  if (entry.isDir) return "folder";
  return "unsupported";
}

/**
 * Parses Rossi's `bookNavigationJson` payload:
 * `{"items":["/a.cbz","/book.cbz"],"current_index":1}`.
 */
export function parseBookNavigation(
  raw?: string | null,
): SkwirBookNavigation | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = asRecord(JSON.parse(raw));
    if (!parsed || !Array.isArray(parsed.items)) return null;
    const items = parsed.items.filter(
      (item): item is string => typeof item === "string" && item.length > 0,
    );
    if (items.length === 0) return null;
    const rawIdx =
      typeof parsed.current_index === "number"
        ? parsed.current_index
        : typeof parsed.currentIndex === "number"
          ? parsed.currentIndex
          : 0;
    const clamped = Math.max(0, Math.min(Math.trunc(rawIdx), items.length - 1));
    return { items, currentIndex: clamped };
  } catch {
    return null;
  }
}

/**
 * Resolves the initial reader page index matching `initialPageName` against
 * ordered pages (exact match → basename match → case-insensitive basename).
 */
export function resolveInitialPageIndex(
  pages: readonly Pick<WulfperlPageItem, "name">[],
  initialPageName?: string | null,
): number {
  if (!initialPageName || pages.length === 0) return 0;

  const exactIdx = pages.findIndex((p) => p.name === initialPageName);
  if (exactIdx >= 0) return exactIdx;

  const targetBase = pathBasename(initialPageName);
  const baseIdx = pages.findIndex((p) => pathBasename(p.name) === targetBase);
  if (baseIdx >= 0) return baseIdx;

  const lowerBase = targetBase.toLowerCase();
  const ciIdx = pages.findIndex(
    (p) => pathBasename(p.name).toLowerCase() === lowerBase,
  );
  return ciIdx >= 0 ? ciIdx : 0;
}

/**
 * Normalizes raw JSON events emitted by `dev.venire/skwir`.
 */
export function normalizeSkwirEvent(raw: unknown): SkwirNativeEvent | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const type = rec.type;
  if (typeof type !== "string") return null;

  switch (type) {
    case "ready":
      return {
        type: "ready",
        location: asNonEmptyString(rec.location),
        native: asNonEmptyString(rec.native),
      };
    case "location": {
      const location = asNonEmptyString(rec.location);
      return location ? { type: "location", location } : null;
    }
    case "scroll": {
      const offsetY = typeof rec.offsetY === "number" && Number.isFinite(rec.offsetY) ? rec.offsetY : null;
      if (offsetY === null) return null;
      const contentHeight =
        typeof rec.contentHeight === "number" && Number.isFinite(rec.contentHeight)
          ? rec.contentHeight
          : offsetY + 10000;
      const viewportHeight =
        typeof rec.viewportHeight === "number" && Number.isFinite(rec.viewportHeight)
          ? rec.viewportHeight
          : 800;
      return { type: "scroll", offsetY, contentHeight, viewportHeight };
    }
    case "open": {
      const source = asNonEmptyString(rec.source);
      if (!source) return null;
      const matchedPages = Array.isArray(rec.matchedPages)
        ? rec.matchedPages.filter(
            (v): v is string => typeof v === "string" && v.length > 0 && !v.includes("\0"),
          )
        : undefined;
      const matchedOnly = rec.matchedOnly === true || Boolean(matchedPages?.length);
      return {
        type: "open",
        source,
        initialPageName: asNonEmptyString(rec.initialPageName),
        bookNavigationJson: asNonEmptyString(rec.bookNavigationJson),
        ...(Array.isArray(rec.mediaPaths) ? {mediaPaths:rec.mediaPaths.filter((v):v is string=>
          typeof v==="string" && v.startsWith("/") && !v.includes("\0"))} : {}),
        ...(matchedOnly ? { matchedOnly: true } : {}),
        ...(matchedPages?.length ? { matchedPages } : {}),
      };
    }
    case "toggleFavorite": {
      const path = asNonEmptyString(rec.path);
      if (!path) return null;
      return {
        type: "toggleFavorite",
        path,
        name: typeof rec.name === "string" ? rec.name : pathBasename(path),
        isDirectory: rec.isDirectory === true,
      };
    }
    case "optionChanged": {
      const penetrationEnabled =
        typeof rec.penetrationEnabled === "boolean"
          ? rec.penetrationEnabled
          : undefined;
      const openFolderInNewTab =
        typeof rec.openFolderInNewTab === "boolean"
          ? rec.openFolderInNewTab
          : undefined;
      const archiveAction = asNonEmptyString(rec.archiveAction);
      const matchedPagesOnly =
        typeof rec.matchedPagesOnly === "boolean"
          ? rec.matchedPagesOnly
          : undefined;
      if (
        penetrationEnabled === undefined &&
        openFolderInNewTab === undefined &&
        archiveAction === undefined &&
        matchedPagesOnly === undefined
      ) {
        return null;
      }
      return {
        type: "optionChanged",
        penetrationEnabled,
        openFolderInNewTab,
        archiveAction,
        matchedPagesOnly,
      };
    }
    case "close":
      return { type: "close" };
    case "failed":
      return {
        type: "failed",
        reason: asNonEmptyString(rec.reason),
      };
    default:
      return null;
  }
}

/**
 * Dispatches a raw `dev.venire/skwir` event to host handlers using the same
 * contract as Rossi's `skwir_file_view.dart`.
 */
export function dispatchSkwirEvent(
  raw: unknown,
  handlers: SkwirEventHandlers,
): SkwirNativeEvent | null {
  const event = normalizeSkwirEvent(raw);
  if (!event) return null;

  switch (event.type) {
    case "ready":
      handlers.onReady?.(event);
      if (event.location) {
        handlers.onLocation?.(event.location);
      }
      break;
    case "location":
      handlers.onLocation?.(event.location);
      break;
    case "scroll":
      handlers.onScroll?.({
        offsetY: event.offsetY,
        contentHeight: event.contentHeight,
        viewportHeight: event.viewportHeight,
      });
      break;
    case "open":
      handlers.onOpen?.(
        event.source,
        event.initialPageName,
        event.bookNavigationJson,
        event.mediaPaths,
        event.matchedOnly,
        event.matchedPages,
      );
      break;
    case "toggleFavorite":
      handlers.onToggleFavorite?.(event.path, event.name, event.isDirectory);
      break;
    case "optionChanged":
      handlers.onOptionChanged?.({
        penetrationEnabled: event.penetrationEnabled,
        openFolderInNewTab: event.openFolderInNewTab,
        archiveAction: event.archiveAction,
        matchedPagesOnly: event.matchedPagesOnly,
      });
      break;
    case "close":
      handlers.onClose?.();
      break;
    case "failed":
      handlers.onFailed?.(event.reason ?? "native view failed");
      break;
  }
  return event;
}

/**
 * Builds a Rossi-compatible `setOptions` command payload for `dev.venire/skwir`.
 */
export function buildSkwirSetOptionsCommand(
  opts: SkwirOptionsPayload,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  if (opts.locale) payload.locale = opts.locale;
  if (typeof opts.penetrationEnabled === "boolean") {
    payload.penetrationEnabled = opts.penetrationEnabled;
  }
  if (typeof opts.openFolderInNewTab === "boolean") {
    payload.openFolderInNewTab = opts.openFolderInNewTab;
  }
  if (typeof opts.matchedPagesOnly === "boolean") {
    payload.matchedPagesOnly = opts.matchedPagesOnly;
  }
  if (opts.theme !== undefined) {
    payload.theme = opts.theme;
  }
  return payload;
}

/**
 * Returns true for real filesystem paths (filtering out virtual `query:...` URIs).
 */
export function isNavigableSkwirPath(location: string): boolean {
  return location.length > 0 && !location.startsWith("query:");
}

export interface SkwirThemePaletteOverrides {
  readonly accent?: string;
  readonly accentInk?: string;
  readonly bg?: string;
  readonly surface?: string;
  readonly sidebar?: string;
  readonly text?: string;
  readonly textMuted?: string;
  readonly border?: string;
  readonly outlineVariant?: string;
  readonly selection?: string;
  readonly selectionText?: string;
  readonly error?: string;
}

function normalizeHex6(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned.toUpperCase()}`;
  // M3.theme().cssVars uses CSS #RRGGBBAA. Skwir expects opaque #RRGGBB.
  if (/^[0-9a-fA-F]{8}$/.test(cleaned)) return `#${cleaned.slice(0, 6).toUpperCase()}`;
  return undefined;
}

function blendHex(baseHex: string, tintHex: string, weight: number): string {
  const b = parseInt(baseHex.slice(1), 16);
  const t = parseInt(tintHex.slice(1), 16);
  const mix = (shift: number) => {
    const bv = (b >> shift) & 0xff;
    const tv = (t >> shift) & 0xff;
    return Math.round(bv * (1 - weight) + tv * weight)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  };
  return `#${mix(16)}${mix(8)}${mix(0)}`;
}

function pickContrastInk(hex: string): string {
  const v = parseInt(hex.slice(1), 16);
  const r = (v >> 16) & 0xff;
  const g = (v >> 8) & 0xff;
  const b = v & 0xff;
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma > 160 ? "#111315" : "#FFFFFF";
}

/**
 * `venire_skwir_set_theme` parses `#RRGGBB` hex palettes, not `rgba()`.
 */
export function buildSkwirThemePalette(
  dark: boolean,
  overrides?: SkwirThemePaletteOverrides,
): Record<string, unknown> {
  const baseBg = normalizeHex6(overrides?.bg) ?? (dark ? "#0B0C0E" : "#F5F7FA");
  const baseSurface = normalizeHex6(overrides?.surface) ?? (dark ? "#15171B" : "#FFFFFF");
  const baseSidebar = normalizeHex6(overrides?.sidebar) ?? (dark ? "#101215" : "#EEF1F6");
  const text = normalizeHex6(overrides?.text) ?? (dark ? "#F2F4F8" : "#16181D");
  const textMuted = normalizeHex6(overrides?.textMuted) ?? (dark ? "#9097A3" : "#5D6472");
  const border = normalizeHex6(overrides?.border) ?? (dark ? "#2A2E36" : "#D5DAE3");
  const accent = normalizeHex6(overrides?.accent) ?? (dark ? "#3AD17A" : "#0B8A42");
  const accentInk = normalizeHex6(overrides?.accentInk) ?? pickContrastInk(accent);
  const outlineVariant = normalizeHex6(overrides?.outlineVariant) ?? accent;
  const selection =
    normalizeHex6(overrides?.selection) ?? blendHex(baseSurface, accent, dark ? 0.3 : 0.2);
  const selectionText =
    normalizeHex6(overrides?.selectionText) ?? text;
  const error = normalizeHex6(overrides?.error) ?? (dark ? "#FF5E7E" : "#D9304E");

  return {
    dark,
    bg: baseBg,
    surface: baseSurface,
    sidebar: baseSidebar,
    text,
    textMuted,
    border,
    outlineVariant,
    accent,
    accentInk,
    selection,
    selectionText,
    error,
  };
}
