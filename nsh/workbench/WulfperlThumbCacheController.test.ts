import { describe, expect, test } from "nsh/test";
import {
  createWulfperlThumbCacheController,
  type WulfperlThumbCacheAdapter,
} from "./src/wulfperlThumbCacheController";
import type {
  ThumbCacheBudgetResult,
  ThumbCacheClearResult,
  ThumbCacheFinishResult,
  ThumbCachePlanSnapshot,
} from "./src/wulfperlThumbCache";

interface PlanCall {
  readonly side: number;
  readonly visible: readonly number[];
  readonly ahead: readonly number[];
}

interface FinishCall {
  readonly index: number;
  readonly side: number;
  readonly epoch: number;
  readonly uri: string | null;
}

function createMockAdapter(available = true) {
  let epoch = 1;
  let small = false;
  let planCalls: PlanCall[] = [];
  let finishCalls: FinishCall[] = [];
  let setSmallCalls: boolean[] = [];
  let clearCalls = 0;

  const adapter: WulfperlThumbCacheAdapter = {
    isAvailable: () => available,
    plan: (side, visible, ahead): ThumbCachePlanSnapshot => {
      planCalls.push({ side, visible: [...visible], ahead: [...ahead] });
      return {
        tiles: [...visible, ...ahead],
        side,
        epoch,
        results: visible.length + ahead.length,
        capacity: small ? 16 : 64,
        dropped: [],
      };
    },
    finish: (index, side, callEpoch, uri): ThumbCacheFinishResult => {
      finishCalls.push({ index, side, epoch: callEpoch, uri });
      return {
        used: uri !== null,
        evicted: [],
      };
    },
    setSmall: (nextSmall): ThumbCacheBudgetResult => {
      small = nextSmall;
      setSmallCalls.push(nextSmall);
      return {
        small: nextSmall,
        capacity: nextSmall ? 16 : 64,
        evicted: nextSmall ? ["tile://old-1"] : [],
      };
    },
    clear: (): ThumbCacheClearResult => {
      clearCalls += 1;
      epoch += 1;
      return {
        epoch,
        dropped: [`dropped-at-epoch-${epoch}`],
      };
    },
  };

  return {
    adapter,
    getPlanCalls: () => planCalls,
    getFinishCalls: () => finishCalls,
    getSetSmallCalls: () => setSmallCalls,
    getClearCalls: () => clearCalls,
    getEpoch: () => epoch,
  };
}

describe("createWulfperlThumbCacheController", () => {
  test("delegates isAvailable and starts with clean state", () => {
    const mock = createMockAdapter(false);
    const controller = createWulfperlThumbCacheController(mock.adapter);

    expect(controller.isAvailable()).toBe(false);
    expect(controller.getState()).toEqual({
      sourceKey: null,
      epoch: 0,
      lowMemory: false,
      lastPlan: null,
    });
  });

  test("switches sourceKey by clearing cache automatically to prevent cross-source bleed", () => {
    const mock = createMockAdapter();
    const controller = createWulfperlThumbCacheController(mock.adapter);

    const first = controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 256,
      visible: [0, 1, 2],
      ahead: [3],
    });
    expect(first.cleared).toBe(null);
    expect(first.deduped).toBe(false);
    expect(first.sourceKey).toBe("dir:/albums/a");
    expect(first.snapshot.epoch).toBe(1);
    expect(mock.getClearCalls()).toBe(0);

    const second = controller.planFrame({
      sourceKey: "zip:/archives/b.cbz",
      side: 256,
      visible: [0, 1, 2],
      ahead: [3],
    });
    expect(mock.getClearCalls()).toBe(1);
    expect(second.cleared).toEqual({
      epoch: 2,
      dropped: ["dropped-at-epoch-2"],
    });
    expect(second.deduped).toBe(false);
    expect(second.sourceKey).toBe("zip:/archives/b.cbz");
    expect(second.snapshot.epoch).toBe(2);
    expect(controller.getState().sourceKey).toBe("zip:/archives/b.cbz");
    expect(controller.getState().epoch).toBe(2);
  });

  test("deduplicates identical frames and sanitizes non-negative integer inputs", () => {
    const mock = createMockAdapter();
    const controller = createWulfperlThumbCacheController(mock.adapter);

    const first = controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 199.9,
      visible: [-3, 1.8, 2.2],
      ahead: [3.9],
    });
    expect(first.deduped).toBe(false);
    expect(mock.getPlanCalls()).toEqual([
      { side: 199, visible: [0, 1, 2], ahead: [3] },
    ]);

    const duplicate = controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 199,
      visible: [0, 1, 2],
      ahead: [3],
    });
    expect(duplicate.deduped).toBe(true);
    expect(duplicate.cleared).toBe(null);
    expect(duplicate.snapshot).toEqual(first.snapshot);
    expect(mock.getPlanCalls().length).toBe(1);

    const changed = controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 199,
      visible: [0, 1, 2],
      ahead: [3, 4],
    });
    expect(changed.deduped).toBe(false);
    expect(mock.getPlanCalls().length).toBe(2);
  });

  test("discards stale source and stale epoch finishTile completions", () => {
    const mock = createMockAdapter();
    const controller = createWulfperlThumbCacheController(mock.adapter);

    // Before any planFrame, activeSourceKey is null
    const beforePlan = controller.finishTile({
      sourceKey: "dir:/albums/a",
      index: 0,
      side: 256,
      epoch: 1,
      uri: "thumb://0",
    });
    expect(beforePlan).toEqual({ used: false, evicted: [] });
    expect(mock.getFinishCalls().length).toBe(0);

    controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 256,
      visible: [0, 1],
    });
    // Switch to source B -> epoch advances to 2
    controller.planFrame({
      sourceKey: "dir:/albums/b",
      side: 256,
      visible: [0, 1],
    });

    // Old source with current epoch -> discarded
    const staleSource = controller.finishTile({
      sourceKey: "dir:/albums/a",
      index: 0,
      side: 256,
      epoch: 2,
      uri: "thumb://a-0",
    });
    expect(staleSource).toEqual({ used: false, evicted: [] });

    // Current source with old epoch -> discarded
    const staleEpoch = controller.finishTile({
      sourceKey: "dir:/albums/b",
      index: 0,
      side: 256,
      epoch: 1,
      uri: "thumb://b-0-old",
    });
    expect(staleEpoch).toEqual({ used: false, evicted: [] });
    expect(mock.getFinishCalls().length).toBe(0);

    // Current source with current epoch -> forwarded with sanitized ints
    const valid = controller.finishTile({
      sourceKey: "dir:/albums/b",
      index: 2.7,
      side: 256.4,
      epoch: 2.1,
      uri: "thumb://b-2",
    });
    expect(valid).toEqual({ used: true, evicted: [] });
    expect(mock.getFinishCalls()).toEqual([
      { index: 2, side: 256, epoch: 2, uri: "thumb://b-2" },
    ]);
  });

  test("setLowMemory deduplicates unchanged mode and invalidates plan dedup cache", () => {
    const mock = createMockAdapter();
    const controller = createWulfperlThumbCacheController(mock.adapter);

    controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 256,
      visible: [0, 1],
    });
    expect(mock.getPlanCalls().length).toBe(1);

    const enabled = controller.setLowMemory(true);
    expect(enabled).toEqual({
      small: true,
      capacity: 16,
      evicted: ["tile://old-1"],
    });
    expect(controller.getState().lowMemory).toBe(true);
    expect(mock.getSetSmallCalls()).toEqual([true]);

    // Same flag again is ignored
    expect(controller.setLowMemory(true)).toBe(null);
    expect(mock.getSetSmallCalls()).toEqual([true]);

    // Identical frame is re-planned after budget mode change
    const replanned = controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 256,
      visible: [0, 1],
    });
    expect(replanned.deduped).toBe(false);
    expect(replanned.snapshot.capacity).toBe(16);
    expect(mock.getPlanCalls().length).toBe(2);

    // Toggle back to normal memory
    const disabled = controller.setLowMemory(false);
    expect(disabled).toEqual({
      small: false,
      capacity: 64,
      evicted: [],
    });
    expect(controller.getState().lowMemory).toBe(false);
    expect(mock.getSetSmallCalls()).toEqual([true, false]);
  });

  test("reset clears adapter state, drops lastPlan/sourceKey, and advances epoch", () => {
    const mock = createMockAdapter();
    const controller = createWulfperlThumbCacheController(mock.adapter);

    controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 256,
      visible: [0, 1],
    });

    const resetResult = controller.reset();
    expect(resetResult).toEqual({
      epoch: 2,
      dropped: ["dropped-at-epoch-2"],
    });
    expect(mock.getClearCalls()).toBe(1);
    expect(controller.getState()).toEqual({
      sourceKey: null,
      epoch: 2,
      lowMemory: false,
      lastPlan: null,
    });

    // Previous source completion is rejected after reset
    expect(
      controller.finishTile({
        sourceKey: "dir:/albums/a",
        index: 0,
        side: 256,
        epoch: 2,
        uri: "thumb://after-reset",
      }),
    ).toEqual({ used: false, evicted: [] });

    // Re-planning the same frame does not dedupe and does not trigger an extra clear
    const replan = controller.planFrame({
      sourceKey: "dir:/albums/a",
      side: 256,
      visible: [0, 1],
    });
    expect(replan.deduped).toBe(false);
    expect(replan.cleared).toBe(null);
    expect(mock.getClearCalls()).toBe(1);
    expect(mock.getPlanCalls().length).toBe(2);
  });

  test("planViewport falls back cleanly with directional prefetch and deduplicates frames", () => {
    const mock = createMockAdapter();
    const controller = createWulfperlThumbCacheController(mock.adapter);

    const idle = controller.planViewport({
      sourceKey: "dir:/gallery-20k",
      side: 512,
      first: 40,
      last: 43,
      total: 20_000,
      cols: 4,
      pageRows: 1,
      dir: "idle",
    });
    expect(idle.deduped).toBe(false);
    expect(mock.getPlanCalls()[0]).toEqual({
      side: 512,
      visible: [40, 41, 42, 43],
      ahead: [44, 45, 46, 47, 48, 49, 50, 51, 39, 38, 37, 36],
    });

    const dup = controller.planViewport({
      sourceKey: "dir:/gallery-20k",
      side: 512,
      first: 40,
      last: 43,
      total: 20_000,
      cols: 4,
      pageRows: 1,
      dir: "idle",
    });
    expect(dup.deduped).toBe(true);
    expect(mock.getPlanCalls().length).toBe(1);

    const down = controller.planViewport({
      sourceKey: "dir:/gallery-20k",
      side: 512,
      first: 40,
      last: 43,
      total: 20_000,
      cols: 4,
      pageRows: 1,
      dir: "down",
    });
    expect(down.deduped).toBe(false);
    expect(mock.getPlanCalls()[1]).toEqual({
      side: 512,
      visible: [40, 41, 42, 43],
      ahead: [44, 45, 46, 47, 48, 49, 50, 51],
    });
  });

  test("remapShift and getStats delegate cleanly and invalidate frame dedup", () => {
    const mock = createMockAdapter();
    let remapCalls = 0;
    const statsSnapshot = {
      len: 12,
      staleCount: 2,
      capacity: 96,
      usedBytes: 12 * 1024 * 1024,
      budgetBytes: 96 * 1024 * 1024,
      side: 512,
      epoch: 5,
      small: false,
      lightQueued: 4,
      heavyQueued: 2,
      running: 1,
      wanted: 7,
      cancelledBeforeIo: 19,
      handedToHeavy: 6,
      lowMemory: false,
    };
    const controller = createWulfperlThumbCacheController({
      ...mock.adapter,
      remapShift: () => {
        remapCalls += 1;
        return { epoch: 5, dropped: ["tile://1"], len: 11, capacity: 96 };
      },
      getStats: () => statsSnapshot,
    });

    controller.planFrame({
      sourceKey: "dir:/a",
      side: 512,
      visible: [0, 1],
    });
    const remapped = controller.remapShift([1], 0, 2);
    expect(remapCalls).toBe(1);
    expect(remapped?.epoch).toBe(5);
    expect(controller.getState().epoch).toBe(5);
    expect(controller.getStats()).toEqual(statsSnapshot);

    const replanned = controller.planFrame({
      sourceKey: "dir:/a",
      side: 512,
      visible: [0, 1],
    });
    expect(replanned.deduped).toBe(false);
  });

  test("planViewport routes through planViewportEntries when paths are provided", () => {
    const mock = createMockAdapter();
    let entriesCalls = 0;
    const controller = createWulfperlThumbCacheController({
      ...mock.adapter,
      planViewportEntries: (side, first, last, _total, _cols, _pageRows, dir, paths, byteSizes) => {
        entriesCalls += 1;
        return {
          tiles: paths.map((_, idx) => idx).slice(first, last + 1),
          side,
          epoch: 3,
          results: last - first + 1,
          capacity: 96,
          usedBytes: 2 * 1024 * 1024,
          budgetBytes: 96 * 1024 * 1024,
          staleCount: 0,
          dir,
          lightCount: byteSizes.filter((b) => b < 8 * 1024 * 1024).length,
          heavyCount: byteSizes.filter((b) => b >= 8 * 1024 * 1024).length,
          dropped: [],
        };
      },
    });

    const outcome = controller.planViewport({
      sourceKey: "dir:/mixed",
      side: 320,
      first: 0,
      last: 2,
      total: 3,
      cols: 3,
      pageRows: 1,
      dir: "idle",
      paths: ["a.jpg", "b.png", "c.cbz"],
      byteSizes: [120_000, 512_000, 16 * 1024 * 1024],
    });

    expect(entriesCalls).toBe(1);
    expect(outcome.deduped).toBe(false);
    expect(outcome.snapshot.epoch).toBe(3);
    expect(mock.getPlanCalls().length).toBe(0);
  });

  test("delegates dual-queue scheduler steps and guards stale confirmBeforeIo", () => {
    const mock = createMockAdapter();
    const calls: string[] = [];
    const controller = createWulfperlThumbCacheController({
      ...mock.adapter,
      nextLightJob: (workerIdx) => {
        calls.push(`nextLight:${workerIdx}`);
        return { index: 2, side: 320, epoch: 1, class: "heavy", byteSize: 4096 };
      },
      nextHeavyJob: (workerIdx) => {
        calls.push(`nextHeavy:${workerIdx}`);
        return { index: 2, side: 320, epoch: 1, class: "heavy", byteSize: 4096 };
      },
      handoffToHeavy: (index, side, epoch, byteSize) => {
        calls.push(`handoff:${index}:${side}:${epoch}:${byteSize}`);
        return true;
      },
      confirmBeforeIo: (index, side, epoch) => {
        calls.push(`confirm:${index}:${side}:${epoch}`);
        return true;
      },
      finishJob: (index, side, epoch) => {
        calls.push(`finish:${index}:${side}:${epoch}`);
      },
    });

    controller.planFrame({ sourceKey: "dir:/dual", side: 320, visible: [0, 1, 2] });
    const light = controller.nextLightJob(0);
    expect(light?.class).toBe("heavy");
    expect(controller.handoffToHeavy(2, 320, 1, 4096)).toBe(true);
    const heavy = controller.nextHeavyJob(0);
    expect(heavy?.index).toBe(2);
    expect(controller.confirmBeforeIo(2, 320, 1)).toBe(true);
    expect(controller.confirmBeforeIo(2, 320, 999)).toBe(false);
    controller.finishJob(2, 320, 1);

    expect(calls).toEqual([
      "nextLight:0",
      "handoff:2:320:1:4096",
      "nextHeavy:0",
      "confirm:2:320:1",
      "finish:2:320:1",
    ]);
  });
});
