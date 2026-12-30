/**
 * Directory/archive-scoped controller for `wulfperlThumbCache`.
 *
 * Prevents cross-source thumbnail bleeding by automatically calling `clear`
 * whenever `sourceKey` changes, guards `finishTile` against stale source/epoch
 * completions, and deduplicates identical `(sourceKey, side, visible, ahead)`
 * frame planning requests.
 */

import {
  clearThumbCache,
  finishThumbCacheEntry,
  isThumbCacheBridgeAvailable,
  planThumbCacheFrame,
  setThumbCacheSmall,
  type ThumbCacheBudgetResult,
  type ThumbCacheClearResult,
  type ThumbCacheFinishResult,
  type ThumbCachePlanSnapshot,
} from "./wulfperlThumbCache";

export interface WulfperlThumbCacheAdapter {
  readonly isAvailable: () => boolean;
  readonly plan: (
    side: number,
    visible: readonly number[],
    ahead: readonly number[],
  ) => ThumbCachePlanSnapshot;
  readonly finish: (
    index: number,
    side: number,
    epoch: number,
    uri: string | null,
  ) => ThumbCacheFinishResult;
  readonly setSmall: (small: boolean) => ThumbCacheBudgetResult;
  readonly clear: () => ThumbCacheClearResult;
}

export interface WulfperlThumbCacheFrameInput {
  readonly sourceKey: string;
  readonly side: number;
  readonly visible: readonly number[];
  readonly ahead?: readonly number[];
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
  readonly finishTile: (
    input: WulfperlThumbCacheFinishInput,
  ) => ThumbCacheFinishResult;
  readonly setLowMemory: (lowMemory: boolean) => ThumbCacheBudgetResult | null;
  readonly reset: () => ThumbCacheClearResult;
  readonly getState: () => WulfperlThumbCacheControllerState;
  readonly isAvailable: () => boolean;
}

const DEFAULT_ADAPTER: WulfperlThumbCacheAdapter = {
  isAvailable: isThumbCacheBridgeAvailable,
  plan: planThumbCacheFrame,
  finish: finishThumbCacheEntry,
  setSmall: setThumbCacheSmall,
  clear: clearThumbCache,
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
  return `${sourceKey}\0${side}\0${visible.join(",")}\0${ahead.join(",")}`;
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

  function planFrame(
    input: WulfperlThumbCacheFrameInput,
  ): WulfperlThumbCachePlanOutcome {
    const safeSide = toNonNegInt(input.side);
    const safeVisible = input.visible.map(toNonNegInt);
    const safeAhead = (input.ahead ?? []).map(toNonNegInt);

    let cleared: ThumbCacheClearResult | null = null;
    if (activeSourceKey !== null && activeSourceKey !== input.sourceKey) {
      cleared = adapter.clear();
      activeEpoch = cleared.epoch;
      lastPlanSignature = null;
      lastPlan = null;
    }

    activeSourceKey = input.sourceKey;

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
        sourceKey: activeSourceKey,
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
      sourceKey: activeSourceKey,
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
    finishTile,
    setLowMemory,
    reset,
    getState,
    isAvailable: adapter.isAvailable,
  };
}
