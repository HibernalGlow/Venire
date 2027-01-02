/**
 * Directory/archive-scoped controller for `wulfperlThumbCache`.
 *
 * Prevents cross-source thumbnail bleeding by automatically calling `clear`
 * whenever `sourceKey` changes, guards `finishTile` against stale source/epoch
 * completions, deduplicates identical frame planning requests, and exposes
 * direction-aware viewport planning (`planViewport`), remap (`remapShift`),
 * and live scheduler/budget telemetry (`getStats`).
 */

import {
  clearThumbCache,
  confirmThumbJobBeforeIo,
  finishThumbCacheEntry,
  finishThumbJob,
  getThumbSchedulerStats,
  handoffThumbJobToHeavy,
  isThumbCacheBridgeAvailable,
  nextHeavyThumbJob,
  nextLightThumbJob,
  planThumbCacheFrame,
  planThumbViewportEntries,
  planThumbViewportFrame,
  remapThumbCacheShift,
  setThumbCacheSmall,
  type ThumbCacheBudgetResult,
  type ThumbCacheClearResult,
  type ThumbCacheFinishResult,
  type ThumbCachePlanSnapshot,
  type ThumbCacheRemapResult,
  type ThumbJobSnapshot,
  type ThumbSchedulerStatsSnapshot,
  type ThumbScrollDir,
  type ThumbViewportPlanSnapshot,
} from "./wulfperlThumbCache";

export interface WulfperlThumbCacheAdapter {
  readonly isAvailable: () => boolean;
  readonly plan: (
    side: number,
    visible: readonly number[],
    ahead: readonly number[],
  ) => ThumbCachePlanSnapshot;
  readonly planViewport?: (
    side: number,
    first: number,
    last: number,
    total: number,
    cols: number,
    pageRows: number,
    dir: ThumbScrollDir,
  ) => ThumbViewportPlanSnapshot;
  readonly planViewportEntries?: (
    side: number,
    first: number,
    last: number,
    total: number,
    cols: number,
    pageRows: number,
    dir: ThumbScrollDir,
    paths: readonly string[],
    byteSizes: readonly number[],
  ) => ThumbViewportPlanSnapshot;
  readonly finish: (
    index: number,
    side: number,
    epoch: number,
    uri: string | null,
  ) => ThumbCacheFinishResult;
  readonly setSmall: (small: boolean) => ThumbCacheBudgetResult;
  readonly clear: () => ThumbCacheClearResult;
  readonly remapShift?: (
    removedIndices: readonly number[],
    insertedBefore: number,
    insertedCount: number,
  ) => ThumbCacheRemapResult;
  readonly getStats?: () => ThumbSchedulerStatsSnapshot;
  readonly nextLightJob?: (workerIdx: number) => ThumbJobSnapshot | null;
  readonly nextHeavyJob?: (workerIdx: number) => ThumbJobSnapshot | null;
  readonly handoffToHeavy?: (
    index: number,
    side: number,
    epoch: number,
    byteSize: number,
  ) => boolean;
  readonly confirmBeforeIo?: (
    index: number,
    side: number,
    epoch: number,
  ) => boolean;
  readonly finishJob?: (index: number, side: number, epoch: number) => void;
}

export interface WulfperlThumbCacheFrameInput {
  readonly sourceKey: string;
  readonly side: number;
  readonly visible: readonly number[];
  readonly ahead?: readonly number[];
}

export interface WulfperlThumbViewportInput {
  readonly sourceKey: string;
  readonly side: number;
  readonly first: number;
  readonly last: number;
  readonly total: number;
  readonly cols: number;
  readonly pageRows: number;
  readonly dir?: ThumbScrollDir;
  readonly paths?: readonly string[];
  readonly byteSizes?: readonly number[];
}

export interface WulfperlThumbCachePlanOutcome {
  readonly snapshot: ThumbCachePlanSnapshot;
  readonly cleared: ThumbCacheClearResult | null;
  readonly deduped: boolean;
  readonly sourceKey: string;
}

export interface WulfperlThumbCacheFinishInput {
  readonly sourceKey: string;
  readonly index: number;
  readonly side: number;
  readonly epoch: number;
  readonly uri: string | null;
}

export interface WulfperlThumbCacheControllerState {
  readonly sourceKey: string | null;
  readonly epoch: number;
  readonly lowMemory: boolean;
  readonly lastPlan: ThumbCachePlanSnapshot | null;
}

export interface WulfperlThumbCacheController {
  readonly planFrame: (
    input: WulfperlThumbCacheFrameInput,
  ) => WulfperlThumbCachePlanOutcome;
  readonly planViewport: (
    input: WulfperlThumbViewportInput,
  ) => WulfperlThumbCachePlanOutcome;
  readonly finishTile: (
    input: WulfperlThumbCacheFinishInput,
  ) => ThumbCacheFinishResult;
  readonly setLowMemory: (lowMemory: boolean) => ThumbCacheBudgetResult | null;
  readonly remapShift: (
    removedIndices: readonly number[],
    insertedBefore?: number,
    insertedCount?: number,
  ) => ThumbCacheRemapResult | null;
  readonly getStats: () => ThumbSchedulerStatsSnapshot | null;
  readonly nextLightJob: (workerIdx?: number) => ThumbJobSnapshot | null;
  readonly nextHeavyJob: (workerIdx?: number) => ThumbJobSnapshot | null;
  readonly handoffToHeavy: (
    index: number,
    side: number,
    epoch: number,
    byteSize?: number,
  ) => boolean;
  readonly confirmBeforeIo: (
    index: number,
    side: number,
    epoch: number,
  ) => boolean;
  readonly finishJob: (index: number, side: number, epoch: number) => void;
  readonly reset: () => ThumbCacheClearResult;
  readonly getState: () => WulfperlThumbCacheControllerState;
  readonly isAvailable: () => boolean;
}

const DEFAULT_ADAPTER: WulfperlThumbCacheAdapter = {
  isAvailable: isThumbCacheBridgeAvailable,
  plan: planThumbCacheFrame,
  planViewport: planThumbViewportFrame,
  planViewportEntries: planThumbViewportEntries,
  finish: finishThumbCacheEntry,
  setSmall: setThumbCacheSmall,
  clear: clearThumbCache,
  remapShift: remapThumbCacheShift,
  getStats: getThumbSchedulerStats,
  nextLightJob: nextLightThumbJob,
  nextHeavyJob: nextHeavyThumbJob,
  handoffToHeavy: handoffThumbJobToHeavy,
  confirmBeforeIo: confirmThumbJobBeforeIo,
  finishJob: finishThumbJob,
};

function toNonNegInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

function buildPlanSignature(
  sourceKey: string,
  side: number,
  visible: readonly number[],
  ahead: readonly number[],
): string {
  return `frame\0${sourceKey}\0${side}\0${visible.join(",")}\0${ahead.join(",")}`;
}

function buildViewportSignature(
  sourceKey: string,
  side: number,
  first: number,
  last: number,
  total: number,
  cols: number,
  pageRows: number,
  dir: ThumbScrollDir,
): string {
  return `vp\0${sourceKey}\0${side}\0${first}\0${last}\0${total}\0${cols}\0${pageRows}\0${dir}`;
}

export function createWulfperlThumbCacheController(
  adapter: WulfperlThumbCacheAdapter = DEFAULT_ADAPTER,
): WulfperlThumbCacheController {
  let activeSourceKey: string | null = null;
  let activeEpoch = 0;
  let lowMemory = false;
  let hasSetLowMemory = false;
  let lastPlanSignature: string | null = null;
  let lastPlan: ThumbCachePlanSnapshot | null = null;

  function ensureSource(sourceKey: string): ThumbCacheClearResult | null {
    let cleared: ThumbCacheClearResult | null = null;
    if (activeSourceKey !== null && activeSourceKey !== sourceKey) {
      cleared = adapter.clear();
      activeEpoch = cleared.epoch;
      lastPlanSignature = null;
      lastPlan = null;
    }
    activeSourceKey = sourceKey;
    return cleared;
  }

  function planFrame(
    input: WulfperlThumbCacheFrameInput,
  ): WulfperlThumbCachePlanOutcome {
    const safeSide = toNonNegInt(input.side);
    const safeVisible = input.visible.map(toNonNegInt);
    const safeAhead = (input.ahead ?? []).map(toNonNegInt);
    const cleared = ensureSource(input.sourceKey);

    const signature = buildPlanSignature(
      input.sourceKey,
      safeSide,
      safeVisible,
      safeAhead,
    );
    if (lastPlanSignature === signature && lastPlan !== null) {
      return {
        snapshot: lastPlan,
        cleared,
        deduped: true,
        sourceKey: activeSourceKey!,
      };
    }

    const snapshot = adapter.plan(safeSide, safeVisible, safeAhead);
    lastPlanSignature = signature;
    lastPlan = snapshot;
    activeEpoch = snapshot.epoch;

    return {
      snapshot,
      cleared,
      deduped: false,
      sourceKey: activeSourceKey!,
    };
  }

  function planViewport(
    input: WulfperlThumbViewportInput,
  ): WulfperlThumbCachePlanOutcome {
    const safeSide = toNonNegInt(input.side);
    const safeTotal = toNonNegInt(input.total);
    const safeFirst = Math.min(toNonNegInt(input.first), Math.max(0, safeTotal - 1));
    const safeLast = Math.max(
      safeFirst,
      Math.min(toNonNegInt(input.last), Math.max(0, safeTotal - 1)),
    );
    const safeCols = Math.max(1, toNonNegInt(input.cols));
    const safePageRows = Math.max(1, toNonNegInt(input.pageRows));
    const safeDir: ThumbScrollDir =
      input.dir === "down" || input.dir === "up" ? input.dir : "idle";

    const cleared = ensureSource(input.sourceKey);
    const signature = buildViewportSignature(
      input.sourceKey,
      safeSide,
      safeFirst,
      safeLast,
      safeTotal,
      safeCols,
      safePageRows,
      safeDir,
    );
    if (lastPlanSignature === signature && lastPlan !== null) {
      return {
        snapshot: lastPlan,
        cleared,
        deduped: true,
        sourceKey: activeSourceKey!,
      };
    }

    let snapshot: ThumbCachePlanSnapshot;
    if (
      input.paths &&
      input.paths.length > 0 &&
      typeof adapter.planViewportEntries === "function"
    ) {
      snapshot = adapter.planViewportEntries(
        safeSide,
        safeFirst,
        safeLast,
        safeTotal,
        safeCols,
        safePageRows,
        safeDir,
        input.paths,
        input.byteSizes ?? [],
      );
    } else if (typeof adapter.planViewport === "function") {
      snapshot = adapter.planViewport(
        safeSide,
        safeFirst,
        safeLast,
        safeTotal,
        safeCols,
        safePageRows,
        safeDir,
      );
    } else {
      // Fallback for adapters implementing only the 4-method legacy contract.
      const visible: number[] = [];
      if (safeTotal > 0) {
        for (let i = safeFirst; i <= safeLast; i += 1) visible.push(i);
      }
      const pageItems = safeCols * safePageRows;
      const ahead: number[] = [];
      if (safeDir === "down" || safeDir === "idle") {
        const downEnd = Math.min(safeTotal, safeLast + 1 + pageItems * 2);
        for (let i = safeLast + 1; i < downEnd; i += 1) ahead.push(i);
      }
      if (safeDir === "up" || safeDir === "idle") {
        const upCount = safeDir === "up" ? pageItems * 2 : pageItems;
        const upStart = Math.max(0, safeFirst - upCount);
        for (let i = safeFirst - 1; i >= upStart; i -= 1) ahead.push(i);
      }
      snapshot = adapter.plan(safeSide, visible, ahead);
    }

    lastPlanSignature = signature;
    lastPlan = snapshot;
    activeEpoch = snapshot.epoch;

    return {
      snapshot,
      cleared,
      deduped: false,
      sourceKey: activeSourceKey!,
    };
  }

  function finishTile(
    input: WulfperlThumbCacheFinishInput,
  ): ThumbCacheFinishResult {
    const safeEpoch = toNonNegInt(input.epoch);
    if (
      activeSourceKey === null ||
      input.sourceKey !== activeSourceKey ||
      (activeEpoch > 0 && safeEpoch !== activeEpoch)
    ) {
      return {
        used: false,
        evicted: [],
      };
    }
    return adapter.finish(
      toNonNegInt(input.index),
      toNonNegInt(input.side),
      safeEpoch,
      input.uri,
    );
  }

  function setLowMemory(nextLowMemory: boolean): ThumbCacheBudgetResult | null {
    if (hasSetLowMemory && lowMemory === nextLowMemory) {
      return null;
    }
    hasSetLowMemory = true;
    lowMemory = nextLowMemory;
    lastPlanSignature = null;
    return adapter.setSmall(nextLowMemory);
  }

  function remapShift(
    removedIndices: readonly number[],
    insertedBefore = 0,
    insertedCount = 0,
  ): ThumbCacheRemapResult | null {
    if (typeof adapter.remapShift !== "function") {
      return null;
    }
    const result = adapter.remapShift(
      removedIndices.map(toNonNegInt),
      toNonNegInt(insertedBefore),
      toNonNegInt(insertedCount),
    );
    activeEpoch = result.epoch;
    lastPlanSignature = null;
    lastPlan = null;
    return result;
  }

  function getStats(): ThumbSchedulerStatsSnapshot | null {
    if (typeof adapter.getStats !== "function") {
      return null;
    }
    return adapter.getStats();
  }

  function nextLightJob(workerIdx = 0): ThumbJobSnapshot | null {
    if (typeof adapter.nextLightJob !== "function") {
      return null;
    }
    return adapter.nextLightJob(toNonNegInt(workerIdx));
  }

  function nextHeavyJob(workerIdx = 0): ThumbJobSnapshot | null {
    if (typeof adapter.nextHeavyJob !== "function") {
      return null;
    }
    return adapter.nextHeavyJob(toNonNegInt(workerIdx));
  }

  function handoffToHeavy(
    index: number,
    side: number,
    epoch: number,
    byteSize = 0,
  ): boolean {
    if (typeof adapter.handoffToHeavy !== "function") {
      return false;
    }
    const safeEpoch = toNonNegInt(epoch);
    if (activeEpoch > 0 && safeEpoch !== activeEpoch) {
      return false;
    }
    return adapter.handoffToHeavy(
      toNonNegInt(index),
      toNonNegInt(side),
      safeEpoch,
      toNonNegInt(byteSize),
    );
  }

  function confirmBeforeIo(
    index: number,
    side: number,
    epoch: number,
  ): boolean {
    const safeEpoch = toNonNegInt(epoch);
    if (activeEpoch > 0 && safeEpoch !== activeEpoch) {
      return false;
    }
    if (typeof adapter.confirmBeforeIo !== "function") {
      return true;
    }
    return adapter.confirmBeforeIo(
      toNonNegInt(index),
      toNonNegInt(side),
      safeEpoch,
    );
  }

  function finishJob(index: number, side: number, epoch: number): void {
    if (typeof adapter.finishJob !== "function") {
      return;
    }
    adapter.finishJob(
      toNonNegInt(index),
      toNonNegInt(side),
      toNonNegInt(epoch),
    );
  }

  function reset(): ThumbCacheClearResult {
    const cleared = adapter.clear();
    activeSourceKey = null;
    activeEpoch = cleared.epoch;
    lastPlanSignature = null;
    lastPlan = null;
    return cleared;
  }

  function getState(): WulfperlThumbCacheControllerState {
    return {
      sourceKey: activeSourceKey,
      epoch: activeEpoch,
      lowMemory,
      lastPlan,
    };
  }

  return {
    planFrame,
    planViewport,
    finishTile,
    setLowMemory,
    remapShift,
    getStats,
    nextLightJob,
    nextHeavyJob,
    handoffToHeavy,
    confirmBeforeIo,
    finishJob,
    reset,
    getState,
    isAvailable: adapter.isAvailable,
  };
}
