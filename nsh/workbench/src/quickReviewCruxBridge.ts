/**
 * Thin TypeScript bridge over `venire-state-nshm` `StateFacade.quick_review` (`NSH-71`).
 *
 * Architectural boundary (zero per-frame RPC):
 * - Continuous drag offsets, dial rotation, spring settle, hover, and popover open state
 *   stay strictly on the UI thread.
 * - Only discrete committed actions (`startBatch`, `previousBatch`, `nextBatch`,
 *   `completeBatch`, `endBatch`, `markStatus`, `markSeen`, `recordBookmarked`, `undo`,
 *   `savePreferences`, `resetRead`, `saveViewport`) cross the thin `nshm` facade.
 * - Falls back cleanly to a local `QuickReviewController` when `venire-state-nshm` is not
 *   linked (e.g., pure JS shim screenshot harnesses).
 */

import { signal, type Signal } from "nsh";
import {
  QuickReviewController,
  QuickReviewLayout,
  QuickReviewMedia,
  QuickReviewPreferences,
  QuickReviewReadState,
  QuickReviewResetScope,
  QuickReviewSource,
} from "./flutter_parity/venire_quick_review/models_and_geometry";

export interface QuickReviewCruxSnapshot {
  readonly accountId: number;
  readonly revision: number;
  readonly sessionId: number | null;
  readonly hasActiveBatch: boolean;
  readonly currentBatch: {
    readonly id: string;
    readonly workIds: readonly string[];
    readonly source?: string | null;
    readonly media?: string;
    readonly currentIndex: number;
    readonly scrollIndex: number;
    readonly scrollOffset: number;
  } | null;
  readonly reviewedCount: number;
  readonly totalCount: number;
  readonly batchIndex: number;
  readonly batchHistoryCount: number;
  readonly canGoPreviousBatch: boolean;
  readonly canGoNextSavedBatch: boolean;
  readonly canUndo: boolean;
  readonly useStackMode: boolean;
  readonly autoAdvance: boolean;
  readonly preferences: {
    readonly layout: string;
    readonly source: string;
    readonly batchSize: number;
    readonly filterRead: boolean;
    readonly includePartialImages: boolean;
    readonly media: string;
    readonly openDetailOnImageTap: boolean;
  };
  readonly state: Record<string, unknown>;
}

export type QuickReviewNshmInvoker = (requestJson: string) => string;

export interface QuickReviewCruxBridgeOptions {
  readonly accountId?: number;
  readonly useStackMode?: boolean;
  readonly autoAdvance?: boolean;
  readonly seedState?: Record<string, unknown> | null;
  readonly invoker?: QuickReviewNshmInvoker;
}

export async function loadQuickReviewNshmInvoker(): Promise<QuickReviewNshmInvoker | null> {
  try {
    const mod = (await import("venire-state-nshm")) as {
      StateFacade?: { quick_review?: (requestJson: string) => string };
    };
    const fn = mod?.StateFacade?.quick_review;
    return typeof fn === "function" ? fn : null;
  } catch {
    return null;
  }
}

function defaultNshmInvoker(): QuickReviewNshmInvoker | null {
  return null;
}

export interface QuickReviewCruxBridge {
  readonly snapshot: Signal<QuickReviewCruxSnapshot>;
  readonly backingMode: "nshm" | "fallback";
  readonly sessionId: number | null;
  startBatch(candidates: readonly string[]): QuickReviewCruxSnapshot;
  previousBatch(): QuickReviewCruxSnapshot;
  nextBatch(candidates: readonly string[]): QuickReviewCruxSnapshot;
  completeBatch(candidates: readonly string[], autoAdvance?: boolean): QuickReviewCruxSnapshot;
  endBatch(): QuickReviewCruxSnapshot;
  saveViewport(params: {
    targetBatchId: string;
    scrollIndex: number;
    scrollOffset: number;
    currentIndex?: number;
  }): QuickReviewCruxSnapshot;
  markStatus(workId: string, status: QuickReviewReadState): QuickReviewCruxSnapshot;
  markSeen(params: {
    workId: string;
    pageIndex: number;
    pageCount: number;
    sourceId?: string;
    workType?: string;
  }): QuickReviewCruxSnapshot;
  recordBookmarked(workId: string, pageCount?: number): QuickReviewCruxSnapshot;
  undo(): QuickReviewCruxSnapshot;
  savePreferences(prefs: QuickReviewPreferences): QuickReviewCruxSnapshot;
  setUseStackMode(enabled: boolean): QuickReviewCruxSnapshot;
  setAutoAdvance(enabled: boolean): QuickReviewCruxSnapshot;
  resetRead(scope: QuickReviewResetScope, nowMs?: number): QuickReviewCruxSnapshot;
  readBadge(workId: string, pageCount?: number, isBookmarked?: boolean): string | null;
  hydrate(state: Record<string, unknown> | null, accountId?: number): QuickReviewCruxSnapshot;
  close(): void;
}

function projectFallback(
  ctrl: QuickReviewController,
  revision: number,
): QuickReviewCruxSnapshot {
  const batch = ctrl.currentBatch;
  const prefs = ctrl.preferences;
  return {
    accountId: ctrl.accountId,
    revision,
    sessionId: null,
    hasActiveBatch: batch !== null,
    currentBatch: batch
      ? {
          id: batch.id,
          workIds: [...batch.workIds],
          source: batch.source,
          media: batch.media,
          currentIndex: batch.currentIndex,
          scrollIndex: batch.scrollIndex,
          scrollOffset: batch.scrollOffset,
        }
      : null,
    reviewedCount: ctrl.reviewedCount,
    totalCount: batch?.totalItemCount ?? 0,
    batchIndex: ctrl.batchIndex,
    batchHistoryCount: ctrl.batchHistoryCount,
    canGoPreviousBatch: ctrl.canGoPreviousBatch,
    canGoNextSavedBatch: ctrl.canGoNextSavedBatch,
    canUndo: ctrl.canUndo,
    useStackMode: ctrl.useStackMode,
    autoAdvance: ctrl.autoAdvance,
    preferences: {
      layout: prefs.layout,
      source: prefs.source,
      batchSize: prefs.batchSize,
      filterRead: prefs.filterRead,
      includePartialImages: prefs.includePartialImages,
      media: prefs.media,
      openDetailOnImageTap: prefs.openDetailOnImageTap,
    },
    state: ctrl.toJson(),
  };
}

function parseNshmEnvelope(raw: string): Record<string, unknown> {
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  if (parsed.ok === false) {
    throw new Error(String(parsed.error ?? "quick_review nshm error"));
  }
  return parsed;
}

export function createQuickReviewCruxBridge(
  options: QuickReviewCruxBridgeOptions = {},
): QuickReviewCruxBridge {
  const accountId = options.accountId ?? 0;
  const invoker = options.invoker ?? defaultNshmInvoker();

  if (invoker) {
    const created = parseNshmEnvelope(
      invoker(
        JSON.stringify({
          op: "create_session",
          accountId,
          useStackMode: options.useStackMode ?? false,
          autoAdvance: options.autoAdvance ?? false,
          ...(options.seedState ? { state: options.seedState } : {}),
        }),
      ),
    );
    const sid = Number(created.sessionId);
    const snap = signal<QuickReviewCruxSnapshot>(created as unknown as QuickReviewCruxSnapshot);

    const call = (payload: Record<string, unknown>): QuickReviewCruxSnapshot => {
      const res = parseNshmEnvelope(
        invoker(JSON.stringify({ ...payload, sessionId: sid })),
      );
      const next = res as unknown as QuickReviewCruxSnapshot;
      snap.set(next);
      return next;
    };

    return {
      snapshot: snap,
      backingMode: "nshm",
      sessionId: sid,
      startBatch: (candidates) => call({ op: "start_batch", candidates }),
      previousBatch: () => call({ op: "previous_batch" }),
      nextBatch: (candidates) => call({ op: "next_batch", candidates }),
      completeBatch: (candidates, autoAdvance) =>
        call({
          op: "complete_batch",
          candidates,
          ...(autoAdvance !== undefined ? { autoAdvance } : {}),
        }),
      endBatch: () => call({ op: "end_batch" }),
      saveViewport: (params) => call({ op: "save_viewport", ...params }),
      markStatus: (workId, status) => call({ op: "mark_status", workId, status }),
      markSeen: (params) => call({ op: "mark_seen", ...params }),
      recordBookmarked: (workId, pageCount = 1) =>
        call({ op: "record_bookmarked", workId, pageCount }),
      undo: () => call({ op: "undo" }),
      savePreferences: (prefs) => call({ op: "save_preferences", preferences: prefs.toJson() }),
      setUseStackMode: (enabled) => call({ op: "set_use_stack_mode", enabled }),
      setAutoAdvance: (enabled) => call({ op: "set_auto_advance", enabled }),
      resetRead: (scope, nowMs = Date.now()) => call({ op: "reset_read", scope, nowMs }),
      readBadge: (workId, pageCount = 1, isBookmarked = false) => {
        const res = parseNshmEnvelope(
          invoker(
            JSON.stringify({
              op: "read_badge",
              sessionId: sid,
              workId,
              pageCount,
              isBookmarked,
            }),
          ),
        );
        return typeof res.label === "string" ? res.label : null;
      },
      hydrate: (state, targetAccountId = accountId) =>
        call({ op: "hydrate", accountId: targetAccountId, state }),
      close: () => {
        invoker(JSON.stringify({ op: "close", sessionId: sid }));
      },
    };
  }

  // Fallback path for pure JS/shim test environments without native `venire-state-nshm`.
  const ctrl = new QuickReviewController({
    accountId,
    useStackMode: options.useStackMode ?? false,
    autoAdvance: options.autoAdvance ?? false,
  });
  if (options.seedState) {
    ctrl.restoreFromJson(options.seedState, accountId);
  }
  let rev = 0;
  const snap = signal<QuickReviewCruxSnapshot>(projectFallback(ctrl, rev));
  const publish = (bump = true): QuickReviewCruxSnapshot => {
    if (bump) rev += 1;
    const next = projectFallback(ctrl, rev);
    snap.set(next);
    return next;
  };

  return {
    snapshot: snap,
    backingMode: "fallback",
    sessionId: null,
    startBatch: (candidates) => {
      ctrl.startBatch(candidates);
      return publish();
    },
    previousBatch: () => {
      ctrl.previousBatch();
      return publish();
    },
    nextBatch: (candidates) => {
      ctrl.nextBatch(candidates);
      return publish();
    },
    completeBatch: (candidates, autoAdvance) => {
      ctrl.completeBatch(candidates, autoAdvance);
      return publish();
    },
    endBatch: () => {
      ctrl.endBatch();
      return publish();
    },
    saveViewport: (params) => {
      ctrl.saveViewportForBatch(params);
      return publish();
    },
    markStatus: (workId, status) => {
      ctrl.markWorkStatus(workId, status);
      return publish();
    },
    markSeen: (params) => {
      ctrl.markPageSeen(
        params.workId,
        params.pageIndex,
        params.pageCount,
        params.sourceId ?? "pixiv",
        params.workType ?? "illust",
      );
      return publish();
    },
    recordBookmarked: (workId, pageCount = 1) => {
      ctrl.recordBookmarked(workId, pageCount);
      return publish();
    },
    undo: () => {
      ctrl.undoLast();
      return publish();
    },
    savePreferences: (prefs) => {
      ctrl.savePreferences(
        new QuickReviewPreferences({
          layout: prefs.layout as QuickReviewLayout,
          source: prefs.source as QuickReviewSource,
          batchSize: prefs.batchSize,
          filterRead: prefs.filterRead,
          includePartialImages: prefs.includePartialImages,
          media: prefs.media as QuickReviewMedia,
          openDetailOnImageTap: prefs.openDetailOnImageTap,
        }),
      );
      return publish();
    },
    setUseStackMode: (enabled) => {
      ctrl.setUseStackMode(enabled);
      return publish();
    },
    setAutoAdvance: (enabled) => {
      ctrl.setAutoAdvance(enabled);
      return publish();
    },
    resetRead: (scope) => {
      ctrl.resetRead(scope);
      return publish();
    },
    readBadge: (workId, pageCount = 1, isBookmarked = false) =>
      ctrl.readBadgeLabel(workId, pageCount, isBookmarked),
    hydrate: (state, targetAccountId = accountId) => {
      ctrl.restoreFromJson(state, targetAccountId);
      return publish();
    },
    close: () => {
      ctrl.dispose();
    },
  };
}
