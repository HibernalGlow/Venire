/**
 * Pure Rossi-compatible Skwir → NSH Reader launch, book-navigation, and
 * return-context bridge.
 *
 * Mirrors Rossi's `FileManagerSurface._open` and `openFileManagerReader`
 * (`vendor/rossi/lib/workspace/widgets/cards/file_manager_surface.dart` and
 * `parts/file_manager_card_open_part.dart`):
 * - Routes clicks on images, archives (CBZ/ZIP/CBR/RAR), and directories
 *   (browse vs direct comic open) into deterministic actions.
 * - Captures full `SkwirReaderReturnContext` before entering the NSH Reader
 *   (`origin: "native" | "browser"`, `location`, `selectedTag`, `searchQuery`,
 *   `viewMode`, `bookNavigation`, `lastPageIndex`) and computes the exact
 *   restoration plan on exit (returning to native Skwir NSView when opened
 *   from native Skwir, or back to the fallback browser with filters intact).
 * - Guards against re-entrant double-click launches and stale async `epoch`
 *   results during rapid book switches or neighbor page prefetching.
 *
 * Zero `nsh` / native / DOM imports so Android & Ptilo builds remain 100%
 * isolated from Skwir binaries and the entire call chain is directly
 * unit-testable under both `bun test` and `nsh test`.
 */

import type { RossiReaderPageMeta } from "../../packages/reader-kit/src/rossi/rossi_reader_contract";
import {
  classifySkwirOpenTarget,
  isNavigableSkwirPath,
  isSkwirArchivePath,
  parseBookNavigation,
  resolveInitialPageIndex,
  type SkwirBookNavigation,
} from "./skwirOpenContract";
import type {
  WulfperlFileEntry,
  WulfperlRenderedPage,
  WulfperlSourceInfo,
} from "./wulfperlBackend";

export type SkwirReaderOrigin = "native" | "browser";
export type SkwirViewMode = "grid" | "list";

export interface SkwirReaderReturnContext {
  readonly origin: SkwirReaderOrigin;
  readonly location: string;
  readonly selectedTag: string | null;
  readonly searchQuery: string;
  readonly viewMode: SkwirViewMode;
  readonly sourcePath: string;
  readonly initialPageName?: string;
  readonly lastPageIndex: number;
  readonly bookNavigation: SkwirBookNavigation | null;
}

export interface SkwirReaderLaunchRequest {
  readonly mediaPaths?: readonly string[];
  readonly matchedOnly?: boolean;
  readonly matchedPages?: readonly string[];
  readonly source: string;
  readonly initialPageName?: string;
  readonly bookNavigation: SkwirBookNavigation | null;
  readonly returnContext: SkwirReaderReturnContext;
  readonly epoch: number;
}

export type SkwirEntryClickAction =
  | {
      readonly action: "browse_directory";
      readonly path: string;
    }
  | {
      readonly action: "open_reader";
      readonly source: string;
      readonly initialPageName?: string;
      readonly bookNavigation: SkwirBookNavigation | null;
    }
  | {
      readonly action: "unsupported";
      readonly path: string;
    };

export interface SkwirEntryClickOptions {
  readonly penetrationEnabled?: boolean;
  readonly forceEnter?: boolean;
  readonly openFolderAsComic?: boolean;
}

export interface SkwirReturnRestorePlan {
  readonly nativeMode: boolean;
  readonly currentDir: string | null;
  readonly selectedTag: string | null;
  readonly searchQuery: string;
  readonly viewMode: SkwirViewMode;
  readonly syncNativeLocation: string | null;
  readonly returnContext: SkwirReaderReturnContext;
}

export interface SkwirReaderSnapshot {
  readonly phase: "idle" | "opening" | "reading";
  readonly epoch: number;
  readonly source: WulfperlSourceInfo | null;
  readonly currentPageIndex: number;
  readonly bookNavigation: SkwirBookNavigation | null;
  readonly returnContext: SkwirReaderReturnContext | null;
  readonly renderedPages: Readonly<Record<number, WulfperlRenderedPage>>;
}

/**
 * Builds sibling `SkwirBookNavigation` in current directory order so opening an
 * archive or folder from the fallback browser supports prev/next book switching.
 */
export function buildSiblingBookNavigation(
  entries: readonly Pick<WulfperlFileEntry, "path" | "isArchive" | "isDir">[],
  currentPath: string,
  kind: "archive" | "folder",
): SkwirBookNavigation | null {
  if (!currentPath) return null;
  const items = entries
    .filter((entry) => (kind === "archive" ? !entry.isDir && (entry.isArchive || isSkwirArchivePath(entry.path)) : entry.isDir))
    .map((entry) => entry.path)
    .filter((path) => path.length > 0);
  if (items.length <= 1) return null;
  const currentIndex = items.indexOf(currentPath);
  if (currentIndex < 0) return null;
  return { items, currentIndex };
}

/**
 * Routes a click on a Skwir/Wulfperl file, archive, or directory to either
 * directory navigation or NSH Reader launch with Rossi-compatible arguments.
 */
export function resolveSkwirEntryClickAction(
  entry: Pick<WulfperlFileEntry, "path" | "name" | "isDir" | "isArchive" | "isImage"> & {isVideo?:boolean},
  currentDir: string,
  siblingEntries: readonly Pick<WulfperlFileEntry, "path" | "isArchive" | "isDir">[] = [],
  options: SkwirEntryClickOptions = {},
): SkwirEntryClickAction {
  const kind = classifySkwirOpenTarget(entry);
  switch (kind) {
    case "video":
      return { action:"open_reader", source:entry.path, bookNavigation:null };
    case "archive":
      return {
        action: "open_reader",
        source: entry.path,
        bookNavigation: buildSiblingBookNavigation(siblingEntries, entry.path, "archive"),
      };
    case "image":
      return {
        action: "open_reader",
        source: currentDir || entry.path,
        initialPageName: entry.name,
        bookNavigation: null,
      };
    case "folder":
      if (options.openFolderAsComic || (options.penetrationEnabled && !options.forceEnter)) {
        return {
          action: "open_reader",
          source: entry.path,
          bookNavigation: buildSiblingBookNavigation(siblingEntries, entry.path, "folder"),
        };
      }
      return {
        action: "browse_directory",
        path: entry.path,
      };
    default:
      return {
        action: "unsupported",
        path: entry.path,
      };
  }
}

/**
 * Steps book navigation by `-1` (previous) or `+1` (next) without wrapping.
 */
export function stepBookNavigation(
  nav: SkwirBookNavigation | null | undefined,
  delta: -1 | 1,
): { readonly nextPath: string; readonly nextNavigation: SkwirBookNavigation } | null {
  if (!nav || nav.items.length <= 1) return null;
  const nextIndex = nav.currentIndex + delta;
  if (nextIndex < 0 || nextIndex >= nav.items.length) return null;
  const nextPath = nav.items[nextIndex];
  if (!nextPath) return null;
  return {
    nextPath,
    nextNavigation: {
      items: nav.items,
      currentIndex: nextIndex,
    },
  };
}

function normalizeReturnPageIndex(
  pageIndex: number | undefined,
  pageCount?: number,
): number {
  if (pageIndex === undefined || !Number.isFinite(pageIndex)) return 0;
  const floored = Math.floor(pageIndex);
  const nonNegative = floored > 0 ? floored : 0;
  if (pageCount === undefined) return nonNegative;
  if (!Number.isFinite(pageCount)) {
    return pageCount > 0 ? nonNegative : 0;
  }
  const safeCount = Math.floor(pageCount);
  if (safeCount <= 0) return 0;
  return Math.min(nonNegative, safeCount - 1);
}

function normalizeInitialPageName(
  initialPageName?: string,
): string | undefined {
  if (typeof initialPageName !== "string") return undefined;
  return initialPageName.trim().length > 0 ? initialPageName : undefined;
}

function normalizeBookNavigation(
  nav: SkwirBookNavigation | null | undefined,
): SkwirBookNavigation | null {
  if (!nav || !Array.isArray(nav.items)) return null;
  const items = nav.items.filter(
    (item): item is string => typeof item === "string" && item.length > 0,
  );
  if (items.length === 0) return null;
  return {
    items,
    currentIndex: normalizeReturnPageIndex(nav.currentIndex, items.length),
  };
}

/**
 * Captures the exact Skwir context before entering the NSH Reader.
 */
export function createSkwirReturnContext(params: {
  readonly origin: SkwirReaderOrigin;
  readonly location: string;
  readonly selectedTag: string | null;
  readonly searchQuery: string;
  readonly viewMode: SkwirViewMode;
  readonly sourcePath: string;
  readonly initialPageName?: string;
  readonly bookNavigation?: SkwirBookNavigation | null;
  readonly lastPageIndex?: number;
  readonly pageCount?: number;
}): SkwirReaderReturnContext {
  return {
    origin: params.origin,
    location: params.location,
    selectedTag: params.selectedTag,
    searchQuery: params.searchQuery,
    viewMode: params.viewMode,
    sourcePath: params.sourcePath,
    initialPageName: normalizeInitialPageName(params.initialPageName),
    lastPageIndex: normalizeReturnPageIndex(params.lastPageIndex, params.pageCount),
    bookNavigation: normalizeBookNavigation(params.bookNavigation),
  };
}

export function updateReturnContextPage(
  ctx: SkwirReaderReturnContext | null,
  pageIndex: number,
  sourcePath?: string,
  bookNavigation?: SkwirBookNavigation | null,
  pageCount?: number,
): SkwirReaderReturnContext | null {
  if (!ctx) return null;
  const nextSourcePath =
    sourcePath !== undefined && sourcePath.length > 0 ? sourcePath : ctx.sourcePath;
  return {
    ...ctx,
    sourcePath: nextSourcePath,
    lastPageIndex: normalizeReturnPageIndex(pageIndex, pageCount),
    bookNavigation:
      bookNavigation !== undefined
        ? normalizeBookNavigation(bookNavigation)
        : normalizeBookNavigation(ctx.bookNavigation),
  };
}

/**
 * Computes how `WulfperlSkwirTabView` restores its UI when closing NSH Reader:
 * - If opened from native Skwir (`origin === "native"`) and the native dylib is
 *   available, restores `nativeMode = true` and preserves the navigable location.
 * - Otherwise restores the fallback browser pane with directory, tag filter,
 *   search query, and view mode intact.
 */
export function resolveReturnRestorePlan(
  ctx: SkwirReaderReturnContext,
  nativeAvailable: boolean,
  pageCount?: number,
): SkwirReturnRestorePlan {
  const restoreNative = ctx.origin === "native" && nativeAvailable;
  const trimmedLocation = ctx.location.trim();
  const navigableLocation = isNavigableSkwirPath(trimmedLocation) ? trimmedLocation : null;
  const normalizedContext: SkwirReaderReturnContext = {
    ...ctx,
    initialPageName: normalizeInitialPageName(ctx.initialPageName),
    lastPageIndex: normalizeReturnPageIndex(ctx.lastPageIndex, pageCount),
    bookNavigation: normalizeBookNavigation(ctx.bookNavigation),
  };
  return {
    nativeMode: restoreNative,
    currentDir: navigableLocation,
    selectedTag: normalizedContext.selectedTag,
    searchQuery: normalizedContext.searchQuery,
    viewMode: normalizedContext.viewMode,
    syncNativeLocation: restoreNative ? navigableLocation : null,
    returnContext: normalizedContext,
  };
}

function inferImageFormat(fileName: string): string | undefined {
  const dot = fileName.lastIndexOf(".");
  if (dot < 0 || dot === fileName.length - 1) return undefined;
  return fileName.slice(dot + 1).toUpperCase();
}

/**
 * Maps `WulfperlSourceInfo` (ordered pages + Skwir display tags) and any
 * already-decoded `WulfperlRenderedPage` URIs into `RossiReaderPageMeta[]`
 * consumed directly by `RossiReaderView`.
 */
export function buildRossiReaderPages(
  source: WulfperlSourceInfo,
  renderedPagesByIndex: Readonly<Record<number, WulfperlRenderedPage>> = {},
): readonly RossiReaderPageMeta[] {
  const displayTags = source.tags
    .map((t) => t.short || t.text || t.raw)
    .filter((t) => t.length > 0);

  return source.pages.map((page) => {
    const rendered = renderedPagesByIndex[page.index];
    return {
      id: `${source.path}#${page.index}`,
      index: page.index,
      title: page.name,
      fileName: page.name,
      caption: page.name,
      src: rendered?.uri,
      thumbnailUrl: rendered?.uri,
      width: rendered && rendered.width > 0 ? rendered.width : undefined,
      height: rendered && rendered.height > 0 ? rendered.height : undefined,
      fileSizeBytes: page.size > 0 ? page.size : undefined,
      format: inferImageFormat(page.name),
      tags: displayTags,
      sourceUrl: source.path,
    };
  });
}

/**
 * Formats the NSH Reader subtitle showing engine kind, 1-based page progress,
 * optional multi-book position (`第 X/Y 本`), and decoded pixel dimensions.
 */
export function formatSkwirReaderSubtitle(
  source: Pick<WulfperlSourceInfo, "kind" | "pageCount">,
  currentPageIndex: number,
  bookNavigation: SkwirBookNavigation | null,
  renderedPage?: Pick<WulfperlRenderedPage, "width" | "height"> | null,
): string {
  const safeTotal = Math.max(1, source.pageCount);
  const safePage = Math.max(0, Math.min(currentPageIndex, safeTotal - 1)) + 1;
  const parts = [`Wulfperl ${source.kind.toUpperCase()}`, `第 ${safePage} / ${safeTotal} 页`];
  if (bookNavigation && bookNavigation.items.length > 1) {
    parts.push(`第 ${bookNavigation.currentIndex + 1}/${bookNavigation.items.length} 本`);
  }
  if (renderedPage && renderedPage.width > 0 && renderedPage.height > 0) {
    parts.push(`${renderedPage.width}×${renderedPage.height}`);
  }
  return parts.join(" · ");
}

/**
 * Deterministic state controller for Skwir → NSH Reader sessions.
 * Prevents double-click re-entrancy while opening and discards stale async
 * results from superseded epochs.
 */
export class SkwirReaderSessionController {
  private _phase: "idle" | "opening" | "reading" = "idle";
  private _epoch = 0;
  private _source: WulfperlSourceInfo | null = null;
  private _currentPageIndex = 0;
  private _bookNavigation: SkwirBookNavigation | null = null;
  private _returnContext: SkwirReaderReturnContext | null = null;
  private _renderedPages: Record<number, WulfperlRenderedPage> = {};

  get snapshot(): SkwirReaderSnapshot {
    return {
      phase: this._phase,
      epoch: this._epoch,
      source: this._source,
      currentPageIndex: this._currentPageIndex,
      bookNavigation: this._bookNavigation,
      returnContext: this._returnContext,
      renderedPages: { ...this._renderedPages },
    };
  }

  /**
   * Starts a reader launch. Rejects duplicate launches while already opening
   * the exact same source (matching Rossi's `_reading` double-click guard).
   */
  beginOpen(params: {
    readonly source: string;
    readonly initialPageName?: string;
    readonly bookNavigation?: SkwirBookNavigation | null;
    readonly bookNavigationJson?: string;
    readonly origin: SkwirReaderOrigin;
    readonly location: string;
    readonly selectedTag: string | null;
    readonly searchQuery: string;
    readonly viewMode: SkwirViewMode;
    readonly preserveReturnContext?: boolean;
  }): SkwirReaderLaunchRequest | null {
    if (!params.source) return null;
    if (
      this._phase === "opening" &&
      this._returnContext?.sourcePath === params.source &&
      !params.preserveReturnContext
    ) {
      return null;
    }

    const parsedNav =
      params.bookNavigation !== undefined
        ? params.bookNavigation
        : parseBookNavigation(params.bookNavigationJson);
    const nextEpoch = ++this._epoch;

    const returnContext =
      params.preserveReturnContext && this._returnContext
        ? updateReturnContextPage(
            this._returnContext,
            0,
            params.source,
            parsedNav,
          )!
        : createSkwirReturnContext({
            origin: params.origin,
            location: params.location,
            selectedTag: params.selectedTag,
            searchQuery: params.searchQuery,
            viewMode: params.viewMode,
            sourcePath: params.source,
            initialPageName: params.initialPageName,
            bookNavigation: parsedNav,
            lastPageIndex: 0,
          });

    this._phase = "opening";
    this._bookNavigation = parsedNav;
    this._returnContext = returnContext;
    this._renderedPages = {};

    return {
      source: params.source,
      initialPageName: params.initialPageName,
      bookNavigation: parsedNav,
      returnContext,
      epoch: nextEpoch,
    };
  }

  acceptNativePage(epoch: number, page: number): boolean {
    if (epoch !== this._epoch || !this._returnContext || !Number.isInteger(page) || page < 0) return false;
    this._phase = "reading";
    this._currentPageIndex = page;
    this._returnContext = updateReturnContextPage(this._returnContext, page);
    return true;
  }

  completeOpen(
    epoch: number,
    source: WulfperlSourceInfo,
    initialPageName?: string,
  ): { readonly initialPageIndex: number } | null {
    if (epoch !== this._epoch) return null;
    const initialPageIndex = normalizeReturnPageIndex(
      resolveInitialPageIndex(source.pages, initialPageName),
      source.pageCount,
    );
    this._phase = "reading";
    this._source = source;
    this._currentPageIndex = initialPageIndex;
    this._returnContext = updateReturnContextPage(
      this._returnContext,
      initialPageIndex,
      source.path,
      this._bookNavigation,
      source.pageCount,
    );
    return { initialPageIndex };
  }

  failOpen(epoch: number): boolean {
    if (epoch !== this._epoch) return false;
    this._phase = this._source ? "reading" : "idle";
    return true;
  }

  setPageIndex(pageIndex: number): number {
    const total = this._source?.pageCount ?? 0;
    const clamped = normalizeReturnPageIndex(pageIndex, total);
    this._currentPageIndex = clamped;
    this._returnContext = updateReturnContextPage(
      this._returnContext,
      clamped,
      undefined,
      undefined,
      total,
    );
    return clamped;
  }

  recordRenderedPage(epoch: number, page: WulfperlRenderedPage): boolean {
    if (epoch !== this._epoch) return false;
    this._renderedPages = {
      ...this._renderedPages,
      [page.pageIndex]: page,
    };
    return true;
  }

  prepareBookStep(delta: -1 | 1): SkwirReaderLaunchRequest | null {
    const step = stepBookNavigation(this._bookNavigation, delta);
    const ctx = this._returnContext;
    if (!step || !ctx) return null;
    return this.beginOpen({
      source: step.nextPath,
      bookNavigation: step.nextNavigation,
      origin: ctx.origin,
      location: ctx.location,
      selectedTag: ctx.selectedTag,
      searchQuery: ctx.searchQuery,
      viewMode: ctx.viewMode,
      preserveReturnContext: true,
    });
  }

  closeAndBuildRestorePlan(nativeAvailable: boolean): SkwirReturnRestorePlan | null {
    const ctx = this._returnContext;
    const pageCount = this._source?.pageCount;
    this._epoch += 1;
    this._phase = "idle";
    this._source = null;
    this._currentPageIndex = 0;
    this._bookNavigation = null;
    this._returnContext = null;
    this._renderedPages = {};
    if (!ctx) return null;
    return resolveReturnRestorePlan(ctx, nativeAvailable, pageCount);
  }
}
