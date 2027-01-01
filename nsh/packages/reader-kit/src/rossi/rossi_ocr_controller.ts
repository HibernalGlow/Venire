/**
 * Pure TypeScript OCR & manga translation session controller for Rossi NSH Reader (`NSH-98`).
 *
 * Mirrors the epoch isolation, original-preview blocking, and page status semantics of:
 * - `core/venire_state_core/src/domain/rossi_reader_session.rs` (`session_epoch`, `PageProcessingStatus`)
 * - `nsh/workbench/ext/venire-reader/src/translate.rs` (`TranslateState`, `TranslatePhase`, `TranslatedBlock`)
 *
 * Zero DOM, zero `node:*`, zero reactive signals.
 */

import type {
  ChapterPreTranslatePhase,
  ReaderTranslateState,
  ReaderTranslatedBlock,
  TranslateDisplayMode,
  TranslatePhase,
} from "./rossi_native_session";
import type { TranslatePreprocessStage } from "./RossiTranslatePopover";

export type OcrPageStatus =
  | "idle"
  | "queued"
  | "running"
  | "ready"
  | "fallback_original"
  | "failed";

export type OcrFallbackReason = "offline" | "model_unavailable" | "error";

export interface OcrPageCacheEntry {
  readonly cacheKey: string;
  readonly bookKey: string;
  readonly chapterId: string;
  readonly pageIndex: number;
  readonly stage: TranslatePreprocessStage;
  readonly targetLang: string;
  readonly blocks: readonly ReaderTranslatedBlock[];
  readonly skippedInpaint: boolean;
  readonly updatedAtMs: number;
}

export interface OcrPageFetchResult {
  readonly ok: boolean;
  readonly blocks?: readonly ReaderTranslatedBlock[];
  readonly skippedInpaint?: boolean;
  readonly fallbackReason?: OcrFallbackReason;
  readonly error?: string;
}

export interface OcrRequestOutcome {
  readonly status: "cache_hit" | "fetched" | "stale_ignored" | "fallback_original";
  readonly epoch: number;
  readonly pageIndex: number;
  readonly cacheHit: boolean;
  readonly blocks: readonly ReaderTranslatedBlock[];
  readonly fallbackReason?: OcrFallbackReason;
  readonly error?: string;
}

export interface OcrControllerSnapshot {
  readonly sessionEpoch: number;
  readonly activeBookKey: string | null;
  readonly activeChapterId: string | null;
  readonly currentPageIndex: number;
  readonly pageEnabled: boolean;
  readonly displayMode: TranslateDisplayMode;
  readonly bilingualOpen: boolean;
  readonly originalPreview: boolean;
  readonly targetLang: string;
  readonly preprocessStage: TranslatePreprocessStage;
  readonly autoTranslatePage: boolean;
  readonly skipInpaint: boolean;
  readonly selectedBlockId: number | null;
  readonly chapterPhase: ChapterPreTranslatePhase;
  readonly chapterDone: number;
  readonly chapterTotal: number;
  readonly lastCacheHit: boolean;
  readonly fallbackReason: OcrFallbackReason | null;
  readonly pageStatus: OcrPageStatus;
  readonly error: string | null;
  readonly blocks: readonly ReaderTranslatedBlock[];
}

export interface RossiOcrControllerOptions {
  readonly targetLang?: string;
  readonly displayMode?: TranslateDisplayMode;
  readonly preprocessStage?: TranslatePreprocessStage;
  readonly skipInpaint?: boolean;
  readonly autoTranslatePage?: boolean;
  readonly now?: () => number;
  readonly maxCacheEntries?: number;
}

export function buildOcrCacheKey(
  bookKey: string,
  chapterId: string,
  pageIndex: number,
  targetLang: string,
  stage: TranslatePreprocessStage,
): string {
  return `${bookKey.trim()}::${chapterId.trim()}::${pageIndex}::${targetLang}::${stage}`;
}

export function createRossiOcrController(options: RossiOcrControllerOptions = {}) {
  const now = options.now ?? (() => Date.now());
  const maxCacheEntries = Math.max(8, options.maxCacheEntries ?? 128);

  let sessionEpoch = 0;
  let activeBookKey: string | null = null;
  let activeChapterId: string | null = null;
  let currentPageIndex = 0;
  let pageEnabled = false;
  let displayMode: TranslateDisplayMode = options.displayMode ?? "overlay";
  let bilingualOpen = false;
  let originalPreview = false;
  let targetLang = options.targetLang ?? "zh-CN";
  let preprocessStage: TranslatePreprocessStage = options.preprocessStage ?? "translate";
  let autoTranslatePage = options.autoTranslatePage ?? false;
  let skipInpaint = options.skipInpaint ?? false;
  let selectedBlockId: number | null = null;
  let chapterPhase: ChapterPreTranslatePhase = "idle";
  let chapterDone = 0;
  let chapterTotal = 0;

  // Cross-open LRU-bounded page cache keyed by (book, chapter, page, lang, stage).
  const cache = new Map<string, OcrPageCacheEntry>();
  const pageStatus = new Map<number, OcrPageStatus>();
  const pageFallback = new Map<number, OcrFallbackReason>();
  const pageError = new Map<number, string>();
  const pageCacheHit = new Map<number, boolean>();
  const inFlight = new Map<number, AbortController>();

  function abortAllInFlight() {
    for (const ctrl of inFlight.values()) {
      ctrl.abort();
    }
    inFlight.clear();
  }

  function touchCache(key: string, entry: OcrPageCacheEntry) {
    if (cache.has(key)) cache.delete(key);
    cache.set(key, entry);
    while (cache.size > maxCacheEntries) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      cache.delete(oldest);
    }
  }

  function activeCacheEntry(pageIndex: number): OcrPageCacheEntry | undefined {
    if (!activeBookKey || !activeChapterId) return undefined;
    const key = buildOcrCacheKey(activeBookKey, activeChapterId, pageIndex, targetLang, preprocessStage);
    return cache.get(key);
  }

  function resolvePhase(pageIndex: number): TranslatePhase {
    if (!pageEnabled) return "idle";
    if (originalPreview) return "blocked_by_original_preview";
    const status = pageStatus.get(pageIndex) ?? "idle";
    if (status === "running" || status === "queued") return "building";
    if (status === "failed") return "failed";
    if (status === "ready") return "showing";
    if (status === "fallback_original") return "failed";
    return activeCacheEntry(pageIndex) ? "showing" : "idle";
  }

  return {
    get epoch() {
      return sessionEpoch;
    },

    get cacheSize() {
      return cache.size;
    },

    openBook(bookKey: string, chapterId: string, pageIndex = 0): number {
      const normalizedBook = bookKey.trim();
      const normalizedChapter = chapterId.trim();
      if (!normalizedBook || !normalizedChapter) {
        throw new Error("bookKey and chapterId must be non-empty");
      }
      abortAllInFlight();
      sessionEpoch += 1;
      activeBookKey = normalizedBook;
      activeChapterId = normalizedChapter;
      currentPageIndex = Math.max(0, pageIndex);
      selectedBlockId = null;
      originalPreview = false;
      pageStatus.clear();
      pageFallback.clear();
      pageError.clear();
      pageCacheHit.clear();
      chapterPhase = "idle";
      chapterDone = 0;
      chapterTotal = 0;

      // Immediately restore status if the reopened page is already cached.
      if (activeCacheEntry(currentPageIndex)) {
        pageStatus.set(currentPageIndex, "ready");
        pageCacheHit.set(currentPageIndex, true);
      }
      return sessionEpoch;
    },

    closeBook(): number {
      abortAllInFlight();
      sessionEpoch += 1;
      activeBookKey = null;
      activeChapterId = null;
      selectedBlockId = null;
      pageStatus.clear();
      pageFallback.clear();
      pageError.clear();
      pageCacheHit.clear();
      chapterPhase = "idle";
      chapterDone = 0;
      return sessionEpoch;
    },

    turnPage(pageIndex: number): boolean {
      const next = Math.max(0, pageIndex);
      if (next === currentPageIndex) return false;
      currentPageIndex = next;
      selectedBlockId = null;
      if (activeCacheEntry(next)) {
        pageStatus.set(next, "ready");
        pageCacheHit.set(next, true);
        pageFallback.delete(next);
        pageError.delete(next);
      }
      return true;
    },

    setPageEnabled(enabled: boolean) {
      pageEnabled = enabled;
      if (!enabled) {
        selectedBlockId = null;
      }
    },

    setOriginalPreview(enabled: boolean) {
      originalPreview = enabled;
    },

    setDisplayMode(mode: TranslateDisplayMode) {
      displayMode = mode;
    },

    setPreprocessStage(stage: TranslatePreprocessStage) {
      preprocessStage = stage;
      const hit = activeCacheEntry(currentPageIndex);
      if (hit) {
        pageStatus.set(currentPageIndex, "ready");
        pageCacheHit.set(currentPageIndex, true);
      }
    },

    setSkipInpaint(enabled: boolean) {
      skipInpaint = enabled;
    },

    setAutoTranslatePage(enabled: boolean) {
      autoTranslatePage = enabled;
    },

    setBilingualOpen(open: boolean) {
      bilingualOpen = open;
    },

    setTargetLang(lang: string) {
      const trimmed = lang.trim();
      if (!trimmed || trimmed === targetLang) return;
      targetLang = trimmed;
      selectedBlockId = null;
    },

    selectBlock(blockId: number | null) {
      selectedBlockId = blockId;
    },

    seedCache(pageIndex: number, blocks: readonly ReaderTranslatedBlock[], skippedInpaint = skipInpaint) {
      if (!activeBookKey || !activeChapterId) return;
      const key = buildOcrCacheKey(activeBookKey, activeChapterId, pageIndex, targetLang, preprocessStage);
      touchCache(key, {
        cacheKey: key,
        bookKey: activeBookKey,
        chapterId: activeChapterId,
        pageIndex,
        stage: preprocessStage,
        targetLang,
        blocks,
        skippedInpaint,
        updatedAtMs: now(),
      });
      if (pageIndex === currentPageIndex) {
        pageStatus.set(pageIndex, "ready");
        pageCacheHit.set(pageIndex, true);
      }
    },

    async requestPageOcr(
      pageIndex: number,
      fetcher: (signal: AbortSignal) => Promise<OcrPageFetchResult>,
      reqOptions: { readonly forceRefresh?: boolean; readonly online?: boolean; readonly modelAvailable?: boolean } = {},
    ): Promise<OcrRequestOutcome> {
      const bookKey = activeBookKey;
      const chapterId = activeChapterId;
      if (!bookKey || !chapterId) {
        return {
          status: "stale_ignored",
          epoch: sessionEpoch,
          pageIndex,
          cacheHit: false,
          blocks: [],
        };
      }

      const key = buildOcrCacheKey(bookKey, chapterId, pageIndex, targetLang, preprocessStage);
      if (!reqOptions.forceRefresh) {
        const cached = cache.get(key);
        if (cached) {
          pageStatus.set(pageIndex, "ready");
          pageCacheHit.set(pageIndex, true);
          pageFallback.delete(pageIndex);
          pageError.delete(pageIndex);
          return {
            status: "cache_hit",
            epoch: sessionEpoch,
            pageIndex,
            cacheHit: true,
            blocks: cached.blocks,
          };
        }
      }

      // Offline or model unavailable: preserve original image reading without blocking.
      if (reqOptions.online === false) {
        pageStatus.set(pageIndex, "fallback_original");
        pageFallback.set(pageIndex, "offline");
        pageCacheHit.set(pageIndex, false);
        pageError.set(pageIndex, "offline");
        return {
          status: "fallback_original",
          epoch: sessionEpoch,
          pageIndex,
          cacheHit: false,
          blocks: [],
          fallbackReason: "offline",
          error: "offline",
        };
      }

      if (reqOptions.modelAvailable === false) {
        pageStatus.set(pageIndex, "fallback_original");
        pageFallback.set(pageIndex, "model_unavailable");
        pageCacheHit.set(pageIndex, false);
        pageError.set(pageIndex, "model_unavailable");
        return {
          status: "fallback_original",
          epoch: sessionEpoch,
          pageIndex,
          cacheHit: false,
          blocks: [],
          fallbackReason: "model_unavailable",
          error: "model_unavailable",
        };
      }

      // Cancel any earlier request for the same page before starting a new one.
      inFlight.get(pageIndex)?.abort();
      const abortCtrl = new AbortController();
      inFlight.set(pageIndex, abortCtrl);
      const requestEpoch = sessionEpoch;
      pageStatus.set(pageIndex, "running");
      pageFallback.delete(pageIndex);
      pageError.delete(pageIndex);
      pageCacheHit.set(pageIndex, false);

      let result: OcrPageFetchResult;
      try {
        result = await fetcher(abortCtrl.signal);
      } catch (err) {
        if (requestEpoch !== sessionEpoch || abortCtrl.signal.aborted) {
          return {
            status: "stale_ignored",
            epoch: requestEpoch,
            pageIndex,
            cacheHit: false,
            blocks: [],
          };
        }
        inFlight.delete(pageIndex);
        const msg = err instanceof Error ? err.message : String(err);
        pageStatus.set(pageIndex, "fallback_original");
        pageFallback.set(pageIndex, "error");
        pageError.set(pageIndex, msg);
        return {
          status: "fallback_original",
          epoch: requestEpoch,
          pageIndex,
          cacheHit: false,
          blocks: [],
          fallbackReason: "error",
          error: msg,
        };
      }

      // Discard stale responses from a previous book/chapter epoch.
      if (requestEpoch !== sessionEpoch || abortCtrl.signal.aborted) {
        return {
          status: "stale_ignored",
          epoch: requestEpoch,
          pageIndex,
          cacheHit: false,
          blocks: [],
        };
      }
      inFlight.delete(pageIndex);

      if (!result.ok) {
        const reason: OcrFallbackReason = result.fallbackReason ?? "error";
        pageStatus.set(pageIndex, "fallback_original");
        pageFallback.set(pageIndex, reason);
        pageError.set(pageIndex, result.error ?? reason);
        return {
          status: "fallback_original",
          epoch: requestEpoch,
          pageIndex,
          cacheHit: false,
          blocks: [],
          fallbackReason: reason,
          error: result.error ?? reason,
        };
      }

      const blocks = result.blocks ?? [];
      touchCache(key, {
        cacheKey: key,
        bookKey,
        chapterId,
        pageIndex,
        stage: preprocessStage,
        targetLang,
        blocks,
        skippedInpaint: result.skippedInpaint ?? skipInpaint,
        updatedAtMs: now(),
      });
      pageStatus.set(pageIndex, "ready");
      pageFallback.delete(pageIndex);
      pageError.delete(pageIndex);
      return {
        status: "fetched",
        epoch: requestEpoch,
        pageIndex,
        cacheHit: false,
        blocks,
      };
    },

    snapshot(pageIndex = currentPageIndex): OcrControllerSnapshot {
      const entry = activeCacheEntry(pageIndex);
      return {
        sessionEpoch,
        activeBookKey,
        activeChapterId,
        currentPageIndex: pageIndex,
        pageEnabled,
        displayMode,
        bilingualOpen,
        originalPreview,
        targetLang,
        preprocessStage,
        autoTranslatePage,
        skipInpaint,
        selectedBlockId,
        chapterPhase,
        chapterDone,
        chapterTotal,
        lastCacheHit: pageCacheHit.get(pageIndex) ?? Boolean(entry),
        fallbackReason: pageFallback.get(pageIndex) ?? null,
        pageStatus: pageStatus.get(pageIndex) ?? (entry ? "ready" : "idle"),
        error: pageError.get(pageIndex) ?? null,
        blocks: entry?.blocks ?? [],
      };
    },

    toTranslateState(pageIndex = currentPageIndex): ReaderTranslateState {
      const snap = this.snapshot(pageIndex);
      return {
        pageEnabled: snap.pageEnabled,
        phase: resolvePhase(pageIndex),
        displayMode: snap.displayMode,
        bilingualOpen: snap.bilingualOpen,
        targetLang: snap.targetLang,
        preprocessStage: snap.preprocessStage,
        autoTranslatePage: snap.autoTranslatePage,
        skipInpaint: snap.skipInpaint,
        chapterPhase: snap.chapterPhase,
        chapterDone: snap.chapterDone,
        chapterTotal: snap.chapterTotal,
        blocks: snap.blocks,
        notice: snap.lastCacheHit ? "cache_hit" : undefined,
        error: snap.error ?? undefined,
      };
    },
  };
}
