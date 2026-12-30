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

export type SkwirOpenTargetKind = "archive" | "image" | "folder" | "unsupported";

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
      readonly type: "open";
      readonly source: string;
      readonly initialPageName?: string;
      readonly bookNavigationJson?: string;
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
  readonly onOpen?: (
    source: string,
    initialPageName?: string,
    bookNavigationJson?: string,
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
  }) => void;
  readonly onClose?: () => void;
  readonly onFailed?: (reason: string) => void;
}

export interface SkwirOptionsPayload {
  readonly locale?: string;
  readonly penetrationEnabled?: boolean;
  readonly openFolderInNewTab?: boolean;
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
  entry: Pick<WulfperlFileEntry, "isDir" | "isArchive" | "isImage">,
): SkwirOpenTargetKind {
  if (entry.isArchive) return "archive";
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
    case "open": {
      const source = asNonEmptyString(rec.source);
      if (!source) return null;
      return {
        type: "open",
        source,
        initialPageName: asNonEmptyString(rec.initialPageName),
        bookNavigationJson: asNonEmptyString(rec.bookNavigationJson),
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
      if (
        penetrationEnabled === undefined &&
        openFolderInNewTab === undefined &&
        archiveAction === undefined
      ) {
        return null;
      }
      return {
        type: "optionChanged",
        penetrationEnabled,
        openFolderInNewTab,
        archiveAction,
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
    case "open":
      handlers.onOpen?.(
        event.source,
        event.initialPageName,
        event.bookNavigationJson,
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

/**
 * `venire_skwir_set_theme` parses `#RRGGBB` hex palettes, not `rgba()`.
 */
export function buildSkwirThemePalette(dark: boolean): Record<string, unknown> {
  return dark
    ? {
        dark: true,
        bg: "#0B0C0E",
        surface: "#15171B",
        sidebar: "#101215",
        text: "#F2F4F8",
        textMuted: "#9097A3",
        border: "#2A2E36",
        outlineVariant: "#3AD17A",
        accent: "#3AD17A",
        accentInk: "#0B0C0E",
        selection: "#1F4A34",
        selectionText: "#F2F4F8",
        error: "#FF5E7E",
      }
    : {
        dark: false,
        bg: "#F5F7FA",
        surface: "#FFFFFF",
        sidebar: "#EEF1F6",
        text: "#16181D",
        textMuted: "#5D6472",
        border: "#D5DAE3",
        outlineVariant: "#0B8A42",
        accent: "#0B8A42",
        accentInk: "#FFFFFF",
        selection: "#D5F0E0",
        selectionText: "#16181D",
        error: "#D9304E",
      };
}
