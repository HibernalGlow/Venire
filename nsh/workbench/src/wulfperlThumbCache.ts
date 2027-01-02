/**
 * Typed client wrapping the optional `WulfperlBridge` thumbnail-cache pool
 * methods (`thumbCachePlan`, `thumbCacheFinish`, `thumbCacheSetSmall`,
 * `thumbCacheClear`) for direct consumption by the gallery grid.
 *
 * Uses optional bridge calls with safe fallbacks so older native bindings
 * without the thumbnail-cache exports remain compatible at both compile time
 * and runtime.
 */

import { WulfperlBridge } from "venire-wulfperl-native";

export interface ThumbCachePlanSnapshot {
  readonly tiles: readonly number[];
  readonly side: number;
  readonly epoch: number;
  readonly results: number;
  readonly capacity: number;
  readonly dropped: readonly string[];
}

export interface ThumbCacheFinishResult {
  readonly used: boolean;
  readonly evicted: readonly string[];
}

export interface ThumbCacheBudgetResult {
  readonly small: boolean;
  readonly capacity: number;
  readonly evicted: readonly string[];
}

export interface ThumbCacheClearResult {
  readonly epoch: number;
  readonly dropped: readonly string[];
}

export type ThumbScrollDir = "idle" | "down" | "up";

export interface ThumbViewportPlanSnapshot extends ThumbCachePlanSnapshot {
  readonly usedBytes: number;
  readonly budgetBytes: number;
  readonly staleCount: number;
  readonly dir: ThumbScrollDir;
  readonly lightCount?: number;
  readonly heavyCount?: number;
}

export interface ThumbCacheRemapResult {
  readonly epoch: number;
  readonly dropped: readonly string[];
  readonly len: number;
  readonly capacity: number;
}

export interface ThumbSchedulerStatsSnapshot {
  readonly len: number;
  readonly staleCount: number;
  readonly capacity: number;
  readonly usedBytes: number;
  readonly budgetBytes: number;
  readonly side: number;
  readonly epoch: number;
  readonly small: boolean;
  readonly lightQueued: number;
  readonly heavyQueued: number;
  readonly running: number;
  readonly wanted: number;
  readonly cancelledBeforeIo: number;
  readonly handedToHeavy: number;
  readonly lowMemory: boolean;
  readonly readBudgetHeldBytes?: number;
  readonly readBudgetLimitBytes?: number;
}

export type ThumbJobClass = "light" | "heavy";

export interface ThumbJobSnapshot {
  readonly index: number;
  readonly side: number;
  readonly epoch: number;
  readonly class: ThumbJobClass;
  readonly byteSize: number;
}

interface ThumbCacheBridgeLike {
  readonly thumbCachePlan?: (
    side: number,
    visible: number[],
    ahead: number[],
  ) => string;
  readonly thumbCachePlanViewport?: (
    side: number,
    first: number,
    last: number,
    total: number,
    cols: number,
    pageRows: number,
    dir: ThumbScrollDir,
  ) => string;
  readonly thumbCachePlanEntries?: (
    side: number,
    first: number,
    last: number,
    total: number,
    cols: number,
    pageRows: number,
    dir: ThumbScrollDir,
    paths: string[],
    byteSizes: number[],
  ) => string;
  readonly thumbCacheFinish?: (
    index: number,
    side: number,
    epoch: number,
    uri: string | null,
  ) => string;
  readonly thumbCacheSetSmall?: (small: boolean) => string;
  readonly thumbCacheClear?: () => string;
  readonly thumbCacheRemapShift?: (
    removedIndices: number[],
    insertedBefore: number,
    insertedCount: number,
  ) => string;
  readonly thumbSchedulerStats?: () => string;
  readonly thumbSchedulerNextLight?: (workerIdx: number) => string;
  readonly thumbSchedulerNextHeavy?: (workerIdx: number) => string;
  readonly thumbSchedulerHandoffHeavy?: (
    index: number,
    side: number,
    epoch: number,
    byteSize: number,
  ) => string;
  readonly thumbSchedulerConfirmIo?: (
    index: number,
    side: number,
    epoch: number,
  ) => string;
  readonly thumbSchedulerFinishJob?: (
    index: number,
    side: number,
    epoch: number,
  ) => string;
}

const bridge = WulfperlBridge as unknown as ThumbCacheBridgeLike;

function toNonNegInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

function toNumberArray(value: unknown): readonly number[] {
  if (!Array.isArray(value)) return [];
  const out: number[] = [];
  for (const item of value) {
    if (typeof item === "number" && Number.isFinite(item)) {
      out.push(item);
    }
  }
  return out;
}

function toStringArray(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === "string") {
      out.push(item);
    }
  }
  return out;
}

function safeParseRecord(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function isThumbCacheBridgeAvailable(): boolean {
  return (
    typeof bridge.thumbCachePlan === "function" &&
    typeof bridge.thumbCacheFinish === "function" &&
    typeof bridge.thumbCacheSetSmall === "function" &&
    typeof bridge.thumbCacheClear === "function"
  );
}

export function planThumbCacheFrame(
  side: number,
  visible: readonly number[],
  ahead: readonly number[] = [],
): ThumbCachePlanSnapshot {
  const safeSide = toNonNegInt(side);
  const fallback: ThumbCachePlanSnapshot = {
    tiles: [],
    side: safeSide,
    epoch: 0,
    results: 0,
    capacity: 0,
    dropped: [],
  };
  if (typeof bridge.thumbCachePlan !== "function") {
    return fallback;
  }
  try {
    const raw = bridge.thumbCachePlan(
      safeSide,
      visible.map(toNonNegInt),
      ahead.map(toNonNegInt),
    );
    const parsed = safeParseRecord(raw);
    if (!parsed) return fallback;
    return {
      tiles: toNumberArray(parsed.tiles),
      side:
        typeof parsed.side === "number" && Number.isFinite(parsed.side)
          ? parsed.side
          : safeSide,
      epoch:
        typeof parsed.epoch === "number" && Number.isFinite(parsed.epoch)
          ? parsed.epoch
          : 0,
      results:
        typeof parsed.results === "number" && Number.isFinite(parsed.results)
          ? parsed.results
          : 0,
      capacity:
        typeof parsed.capacity === "number" && Number.isFinite(parsed.capacity)
          ? parsed.capacity
          : 0,
      dropped: toStringArray(parsed.dropped),
    };
  } catch {
    return fallback;
  }
}

export function finishThumbCacheEntry(
  index: number,
  side: number,
  epoch: number,
  uri: string | null,
): ThumbCacheFinishResult {
  const fallback: ThumbCacheFinishResult = {
    used: false,
    evicted: [],
  };
  if (typeof bridge.thumbCacheFinish !== "function") {
    return fallback;
  }
  try {
    const raw = bridge.thumbCacheFinish(
      toNonNegInt(index),
      toNonNegInt(side),
      toNonNegInt(epoch),
      uri,
    );
    const parsed = safeParseRecord(raw);
    if (!parsed) return fallback;
    return {
      used: Boolean(parsed.used),
      evicted: toStringArray(parsed.evicted),
    };
  } catch {
    return fallback;
  }
}

export function setThumbCacheSmall(small: boolean): ThumbCacheBudgetResult {
  const fallback: ThumbCacheBudgetResult = {
    small,
    capacity: 0,
    evicted: [],
  };
  if (typeof bridge.thumbCacheSetSmall !== "function") {
    return fallback;
  }
  try {
    const raw = bridge.thumbCacheSetSmall(small);
    const parsed = safeParseRecord(raw);
    if (!parsed) return fallback;
    return {
      small: typeof parsed.small === "boolean" ? parsed.small : small,
      capacity:
        typeof parsed.capacity === "number" && Number.isFinite(parsed.capacity)
          ? parsed.capacity
          : 0,
      evicted: toStringArray(parsed.evicted),
    };
  } catch {
    return fallback;
  }
}

export function clearThumbCache(): ThumbCacheClearResult {
  const fallback: ThumbCacheClearResult = {
    epoch: 0,
    dropped: [],
  };
  if (typeof bridge.thumbCacheClear !== "function") {
    return fallback;
  }
  try {
    const raw = bridge.thumbCacheClear();
    const parsed = safeParseRecord(raw);
    if (!parsed) return fallback;
    return {
      epoch:
        typeof parsed.epoch === "number" && Number.isFinite(parsed.epoch)
          ? parsed.epoch
          : 0,
      dropped: toStringArray(parsed.dropped),
    };
  } catch {
    return fallback;
  }
}

export function planThumbViewportEntries(
  side: number,
  first: number,
  last: number,
  total: number,
  cols: number,
  pageRows: number,
  dir: ThumbScrollDir = "idle",
  paths: readonly string[] = [],
  byteSizes: readonly number[] = [],
): ThumbViewportPlanSnapshot {
  const safeSide = toNonNegInt(side);
  const fallback: ThumbViewportPlanSnapshot = {
    tiles: [],
    side: safeSide,
    epoch: 0,
    results: 0,
    capacity: 0,
    usedBytes: 0,
    budgetBytes: 0,
    staleCount: 0,
    dir,
    lightCount: 0,
    heavyCount: 0,
    dropped: [],
  };
  if (typeof bridge.thumbCachePlanEntries !== "function") {
    return fallback;
  }
  try {
    const raw = bridge.thumbCachePlanEntries(
      safeSide,
      toNonNegInt(first),
      toNonNegInt(last),
      toNonNegInt(total),
      Math.max(1, toNonNegInt(cols)),
      Math.max(1, toNonNegInt(pageRows)),
      dir,
      paths.map((p) => String(p ?? "")),
      byteSizes.map(toNonNegInt),
    );
    const parsed = safeParseRecord(raw);
    if (!parsed) return fallback;
    return {
      tiles: toNumberArray(parsed.tiles),
      side:
        typeof parsed.side === "number" && Number.isFinite(parsed.side)
          ? parsed.side
          : safeSide,
      epoch:
        typeof parsed.epoch === "number" && Number.isFinite(parsed.epoch)
          ? parsed.epoch
          : 0,
      results:
        typeof parsed.results === "number" && Number.isFinite(parsed.results)
          ? parsed.results
          : 0,
      capacity:
        typeof parsed.capacity === "number" && Number.isFinite(parsed.capacity)
          ? parsed.capacity
          : 0,
      usedBytes:
        typeof parsed.usedBytes === "number" && Number.isFinite(parsed.usedBytes)
          ? parsed.usedBytes
          : 0,
      budgetBytes:
        typeof parsed.budgetBytes === "number" && Number.isFinite(parsed.budgetBytes)
          ? parsed.budgetBytes
          : 0,
      staleCount:
        typeof parsed.staleCount === "number" && Number.isFinite(parsed.staleCount)
          ? parsed.staleCount
          : 0,
      dir:
        parsed.dir === "down" || parsed.dir === "up" || parsed.dir === "idle"
          ? parsed.dir
          : dir,
      lightCount:
        typeof parsed.lightCount === "number" && Number.isFinite(parsed.lightCount)
          ? parsed.lightCount
          : undefined,
      heavyCount:
        typeof parsed.heavyCount === "number" && Number.isFinite(parsed.heavyCount)
          ? parsed.heavyCount
          : undefined,
      dropped: toStringArray(parsed.dropped),
    };
  } catch {
    return fallback;
  }
}

export function planThumbViewportFrame(
  side: number,
  first: number,
  last: number,
  total: number,
  cols: number,
  pageRows: number,
  dir: ThumbScrollDir = "idle",
): ThumbViewportPlanSnapshot {
  const safeSide = toNonNegInt(side);
  const fallback: ThumbViewportPlanSnapshot = {
    tiles: [],
    side: safeSide,
    epoch: 0,
    results: 0,
    capacity: 0,
    usedBytes: 0,
    budgetBytes: 0,
    staleCount: 0,
    dir,
    dropped: [],
  };
  if (typeof bridge.thumbCachePlanViewport !== "function") {
    return fallback;
  }
  try {
    const raw = bridge.thumbCachePlanViewport(
      safeSide,
      toNonNegInt(first),
      toNonNegInt(last),
      toNonNegInt(total),
      Math.max(1, toNonNegInt(cols)),
      Math.max(1, toNonNegInt(pageRows)),
      dir,
    );
    const parsed = safeParseRecord(raw);
    if (!parsed) return fallback;
    return {
      tiles: toNumberArray(parsed.tiles),
      side:
        typeof parsed.side === "number" && Number.isFinite(parsed.side)
          ? parsed.side
          : safeSide,
      epoch:
        typeof parsed.epoch === "number" && Number.isFinite(parsed.epoch)
          ? parsed.epoch
          : 0,
      results:
        typeof parsed.results === "number" && Number.isFinite(parsed.results)
          ? parsed.results
          : 0,
      capacity:
        typeof parsed.capacity === "number" && Number.isFinite(parsed.capacity)
          ? parsed.capacity
          : 0,
      usedBytes:
        typeof parsed.usedBytes === "number" && Number.isFinite(parsed.usedBytes)
          ? parsed.usedBytes
          : 0,
      budgetBytes:
        typeof parsed.budgetBytes === "number" && Number.isFinite(parsed.budgetBytes)
          ? parsed.budgetBytes
          : 0,
      staleCount:
        typeof parsed.staleCount === "number" && Number.isFinite(parsed.staleCount)
          ? parsed.staleCount
          : 0,
      dir:
        parsed.dir === "down" || parsed.dir === "up" || parsed.dir === "idle"
          ? parsed.dir
          : dir,
      dropped: toStringArray(parsed.dropped),
    };
  } catch {
    return fallback;
  }
}

export function remapThumbCacheShift(
  removedIndices: readonly number[],
  insertedBefore = 0,
  insertedCount = 0,
): ThumbCacheRemapResult {
  const fallback: ThumbCacheRemapResult = {
    epoch: 0,
    dropped: [],
    len: 0,
    capacity: 0,
  };
  if (typeof bridge.thumbCacheRemapShift !== "function") {
    return fallback;
  }
  try {
    const raw = bridge.thumbCacheRemapShift(
      removedIndices.map(toNonNegInt),
      toNonNegInt(insertedBefore),
      toNonNegInt(insertedCount),
    );
    const parsed = safeParseRecord(raw);
    if (!parsed) return fallback;
    return {
      epoch:
        typeof parsed.epoch === "number" && Number.isFinite(parsed.epoch)
          ? parsed.epoch
          : 0,
      dropped: toStringArray(parsed.dropped),
      len:
        typeof parsed.len === "number" && Number.isFinite(parsed.len)
          ? parsed.len
          : 0,
      capacity:
        typeof parsed.capacity === "number" && Number.isFinite(parsed.capacity)
          ? parsed.capacity
          : 0,
    };
  } catch {
    return fallback;
  }
}

export function getThumbSchedulerStats(): ThumbSchedulerStatsSnapshot {
  const fallback: ThumbSchedulerStatsSnapshot = {
    len: 0,
    staleCount: 0,
    capacity: 0,
    usedBytes: 0,
    budgetBytes: 0,
    side: 0,
    epoch: 0,
    small: false,
    lightQueued: 0,
    heavyQueued: 0,
    running: 0,
    wanted: 0,
    cancelledBeforeIo: 0,
    handedToHeavy: 0,
    lowMemory: false,
  };
  if (typeof bridge.thumbSchedulerStats !== "function") {
    return fallback;
  }
  try {
    const raw = bridge.thumbSchedulerStats();
    const parsed = safeParseRecord(raw);
    if (!parsed) return fallback;
    const num = (key: string, def = 0): number =>
      typeof parsed[key] === "number" && Number.isFinite(parsed[key])
        ? (parsed[key] as number)
        : def;
    return {
      len: num("len"),
      staleCount: num("staleCount"),
      capacity: num("capacity"),
      usedBytes: num("usedBytes"),
      budgetBytes: num("budgetBytes"),
      side: num("side"),
      epoch: num("epoch"),
      small: Boolean(parsed.small),
      lightQueued: num("lightQueued"),
      heavyQueued: num("heavyQueued"),
      running: num("running"),
      wanted: num("wanted"),
      cancelledBeforeIo: num("cancelledBeforeIo"),
      handedToHeavy: num("handedToHeavy"),
      lowMemory: Boolean(parsed.lowMemory),
      readBudgetHeldBytes:
        typeof parsed.readBudgetHeldBytes === "number" &&
        Number.isFinite(parsed.readBudgetHeldBytes)
          ? parsed.readBudgetHeldBytes
          : undefined,
      readBudgetLimitBytes:
        typeof parsed.readBudgetLimitBytes === "number" &&
        Number.isFinite(parsed.readBudgetLimitBytes)
          ? parsed.readBudgetLimitBytes
          : undefined,
    };
  } catch {
    return fallback;
  }
}

function parseJobSnapshot(raw: string): ThumbJobSnapshot | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "null") return null;
  const parsed = safeParseRecord(trimmed);
  if (!parsed) return null;
  const index = typeof parsed.index === "number" && Number.isFinite(parsed.index) ? parsed.index : -1;
  const side = typeof parsed.side === "number" && Number.isFinite(parsed.side) ? parsed.side : 0;
  const epoch = typeof parsed.epoch === "number" && Number.isFinite(parsed.epoch) ? parsed.epoch : 0;
  const byteSize =
    typeof parsed.byteSize === "number" && Number.isFinite(parsed.byteSize) ? parsed.byteSize : 0;
  if (index < 0 || side <= 0) return null;
  return {
    index,
    side,
    epoch,
    class: parsed.class === "heavy" ? "heavy" : "light",
    byteSize,
  };
}

export function nextLightThumbJob(workerIdx = 0): ThumbJobSnapshot | null {
  if (typeof bridge.thumbSchedulerNextLight !== "function") return null;
  try {
    return parseJobSnapshot(bridge.thumbSchedulerNextLight(toNonNegInt(workerIdx)));
  } catch {
    return null;
  }
}

export function nextHeavyThumbJob(workerIdx = 0): ThumbJobSnapshot | null {
  if (typeof bridge.thumbSchedulerNextHeavy !== "function") return null;
  try {
    return parseJobSnapshot(bridge.thumbSchedulerNextHeavy(toNonNegInt(workerIdx)));
  } catch {
    return null;
  }
}

export function handoffThumbJobToHeavy(
  index: number,
  side: number,
  epoch: number,
  byteSize = 0,
): boolean {
  if (typeof bridge.thumbSchedulerHandoffHeavy !== "function") return false;
  try {
    const parsed = safeParseRecord(
      bridge.thumbSchedulerHandoffHeavy(
        toNonNegInt(index),
        toNonNegInt(side),
        toNonNegInt(epoch),
        toNonNegInt(byteSize),
      ),
    );
    return Boolean(parsed?.queued);
  } catch {
    return false;
  }
}

export function confirmThumbJobBeforeIo(
  index: number,
  side: number,
  epoch: number,
): boolean {
  if (typeof bridge.thumbSchedulerConfirmIo !== "function") return true;
  try {
    const parsed = safeParseRecord(
      bridge.thumbSchedulerConfirmIo(
        toNonNegInt(index),
        toNonNegInt(side),
        toNonNegInt(epoch),
      ),
    );
    return Boolean(parsed?.wanted);
  } catch {
    return false;
  }
}

export function finishThumbJob(
  index: number,
  side: number,
  epoch: number,
): void {
  if (typeof bridge.thumbSchedulerFinishJob !== "function") return;
  try {
    bridge.thumbSchedulerFinishJob(
      toNonNegInt(index),
      toNonNegInt(side),
      toNonNegInt(epoch),
    );
  } catch {
    // No-op when native bridge is unavailable.
  }
}
