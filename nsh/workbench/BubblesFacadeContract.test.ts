/**
 * Standalone read-only contract test mapping `BubblesFacade` (`venire-bubbles-nshm` /
 * `core/venire_bubbles_core`) to `appBubblesController` (`nsh/workbench/src/appBubblesController.ts`).
 *
 * Predecessor: `nsh/migration/handoffs/20261229-r75_hel-nsh45-bubbles.md` §3
 * Constraints:
 * - Read-only against existing source files (zero production edits).
 * - Covers the 7 core contract operations:
 *   1. `openArtist`
 *   2. `selectWorkspace`
 *   3. `dismissWorkspace`
 *   4. `openLocalDetail`
 *   5. `navigateBackInWorkspace`
 *   6. `setBarState("stashed")`
 *   7. `trimUnderMemoryPressure`
 * - Also pins current `appBubblesController` compatibility & documented schema drift
 *   so future P0 wiring can flip drift assertions without rewriting the spec.
 */

import { expect, test } from "nsh/test";
import {
  createAppBubblesController,
  type PersistedWindowMode,
} from "./src/appBubblesController";
import type {
  BubbleBarVisualState,
  WorkspaceBubbleKind,
} from "../packages/venire-ui/src/components/bubbles";

// ---------------------------------------------------------------------------
// Mirror of Rust `core/venire_bubbles_core/src/model.rs` & `retention.rs`
// ---------------------------------------------------------------------------

type RustBubbleBarVisualState = "stashed" | "collapsed" | "expanded";

interface RustWorkspaceBubbleItem {
  workspaceId: string;
  displayTitle: string;
  kind: WorkspaceBubbleKind;
  customKind: string | null;
  artistId: string;
  avatarUrl: string | null;
  itemCount: number;
  progress: number;
  chapterCount: number;
  specialPanelKind: string | null;
  lastUsedAt: number;
  dormant: boolean;
  backgroundLoading: boolean;
  pinnedAsBubble: boolean;
  preferredWindowMode: PersistedWindowMode;
  localDetailStack: string[];
  metadata: Record<string, string>;
}

interface RustBubbleEngineSnapshot {
  workspaces: RustWorkspaceBubbleItem[];
  selectedWorkspaceId: string | null;
  focusStack: string[];
  windowMode: PersistedWindowMode;
  barState: RustBubbleBarVisualState;
  overflowOpen: boolean;
  lastWakeupMessage: string | null;
  lastTick: number;
  liveWorkspaceCount: number;
  estimatedRetainedCacheBytes: number;
}

interface RustMemorySnapshot {
  usedBytes: number;
  maxBytes: number;
}

interface RustDispatchResponse {
  ok: boolean;
  error?: string;
  result?: unknown;
  snapshot?: RustBubbleEngineSnapshot;
}

const DEFAULT_WORKSPACE_BASE_BYTES = 2 * 1024 * 1024;
const DEFAULT_HIGH_MEMORY_RATIO = 0.8;
const DEFAULT_HIGH_MEMORY_LIVE_COUNT = 3;
const DEFAULT_CRITICAL_MEMORY_RATIO = 0.9;
const DEFAULT_CRITICAL_MEMORY_LIVE_COUNT = 1;
const LRU_ACTIVE_LIMIT = 6;
const MAX_VISIBLE_EXPANDED = 5;

/**
 * Pure TypeScript contract model of `BubblesFacade` (`nsh/workbench/ext/venire-bubbles-nshm/src/lib.rs`)
 * delegating to `core/venire_bubbles_core/src/{ffi,engine,engine_persistence,retention}.rs`.
 */
function createBubblesFacadeContractDouble() {
  let nextHandle = 1;
  const engines = new Map<number, ReturnType<typeof createEngineState>>();

  function createEngineState() {
    const state = {
      workspaces: [] as RustWorkspaceBubbleItem[],
      focusStack: [] as string[],
      seq: 1,
      tick: 1,
      selectedWorkspaceId: null as string | null,
      windowMode: "collapsed" as PersistedWindowMode,
      barState: "collapsed" as RustBubbleBarVisualState,
      overflowOpen: false,
      lastWakeupMessage: null as string | null,
    };

    const isWorkspaceFocused = () =>
      state.windowMode !== "collapsed" && effectiveSelectedId() !== null;

    const effectiveSelectedId = (): string | null => {
      if (state.windowMode === "collapsed") {
        return state.focusStack.length > 0
          ? state.focusStack[state.focusStack.length - 1]
          : null;
      }
      if (state.selectedWorkspaceId !== null) return state.selectedWorkspaceId;
      return state.focusStack.length > 0
        ? state.focusStack[state.focusStack.length - 1]
        : null;
    };

    const snapshot = (): RustBubbleEngineSnapshot => {
      const liveCount = state.workspaces.filter((w) => !w.dormant).length;
      return {
        workspaces: state.workspaces.map((w) => ({
          ...w,
          localDetailStack: [...w.localDetailStack],
          metadata: { ...w.metadata },
        })),
        selectedWorkspaceId: effectiveSelectedId(),
        focusStack: [...state.focusStack],
        windowMode: state.windowMode,
        barState: state.barState,
        overflowOpen: state.overflowOpen,
        lastWakeupMessage: state.lastWakeupMessage,
        lastTick: state.tick,
        liveWorkspaceCount: liveCount,
        estimatedRetainedCacheBytes: liveCount * DEFAULT_WORKSPACE_BASE_BYTES,
      };
    };

    const recomputeDormancy = (
      protectedId: string | null,
      memorySnapshot?: RustMemorySnapshot,
    ): number => {
      const live = state.workspaces.filter((w) => !w.dormant);
      if (live.length <= 1) return 0;

      const ratio =
        memorySnapshot && memorySnapshot.maxBytes > 0
          ? Math.max(0, Math.min(1, memorySnapshot.usedBytes / memorySnapshot.maxBytes))
          : 0;
      const isCritical = memorySnapshot != null && ratio >= DEFAULT_CRITICAL_MEMORY_RATIO;
      const isHigh = memorySnapshot != null && ratio >= DEFAULT_HIGH_MEMORY_RATIO;
      const targetLive = isCritical
        ? DEFAULT_CRITICAL_MEMORY_LIVE_COUNT
        : isHigh
          ? DEFAULT_HIGH_MEMORY_LIVE_COUNT
          : LRU_ACTIVE_LIMIT;

      if (live.length <= targetLive) return 0;

      const candidates = live
        .filter((w) => w.workspaceId !== protectedId)
        .sort((a, b) => {
          if (!isCritical) {
            if (a.backgroundLoading !== b.backgroundLoading) {
              return Number(a.backgroundLoading) - Number(b.backgroundLoading);
            }
            const aSpecial = a.kind === "specialPanel";
            const bSpecial = b.kind === "specialPanel";
            if (aSpecial !== bSpecial) return Number(aSpecial) - Number(bSpecial);
          }
          return a.lastUsedAt - b.lastUsedAt;
        });

      let remainingLive = live.length;
      let recycled = 0;
      for (const candidate of candidates) {
        if (remainingLive <= targetLive) break;
        candidate.dormant = true;
        candidate.backgroundLoading = false;
        remainingLive -= 1;
        recycled += 1;
      }
      return recycled;
    };

    const activeFocusWindowMode = (preferred?: PersistedWindowMode): PersistedWindowMode => {
      if (preferred && preferred !== "collapsed") return preferred;
      return state.windowMode === "floating" ? "floating" : "fullscreen";
    };

    const recordWorkspaceSelection = (workspaceId: string) => {
      if (!isWorkspaceFocused()) {
        state.focusStack = [];
      } else if (state.selectedWorkspaceId !== null) {
        state.focusStack = [
          ...state.focusStack.filter((id) => id !== state.selectedWorkspaceId),
          state.selectedWorkspaceId,
        ];
      }
      state.focusStack = [...state.focusStack.filter((id) => id !== workspaceId), workspaceId];
    };

    const collapseToFeed = () => {
      state.focusStack = [];
      state.windowMode = "collapsed";
      state.overflowOpen = false;
      if (state.barState === "expanded") {
        state.barState = "collapsed";
      }
    };

    const selectWorkspace = (
      workspaceId: string,
      collapseBar = false,
      recordCurrentInBackStack = true,
      memorySnapshot?: RustMemorySnapshot,
      forcedMode?: PersistedWindowMode,
    ): boolean => {
      const target = state.workspaces.find((w) => w.workspaceId === workspaceId);
      if (!target) return false;
      const wasDormant = target.dormant;
      const mode = forcedMode ?? activeFocusWindowMode();

      state.tick += 1;
      target.lastUsedAt = state.tick;
      target.dormant = false;
      if (recordCurrentInBackStack) {
        recordWorkspaceSelection(workspaceId);
      } else {
        state.focusStack = [...state.focusStack.filter((id) => id !== workspaceId), workspaceId];
      }
      state.selectedWorkspaceId = workspaceId;
      state.windowMode = mode;
      target.preferredWindowMode = mode;
      state.overflowOpen = false;
      if (collapseBar) {
        state.barState = "collapsed";
      }
      recomputeDormancy(workspaceId, memorySnapshot);
      state.lastWakeupMessage = wasDormant ? `已从后台休眠恢复 ${target.displayTitle}` : null;
      return true;
    };

    const dismissWorkspace = (
      workspaceId: string,
      memorySnapshot?: RustMemorySnapshot,
    ): boolean => {
      const idx = state.workspaces.findIndex((w) => w.workspaceId === workspaceId);
      if (idx === -1) return false;
      const wasFocused = isWorkspaceFocused();
      state.workspaces.splice(idx, 1);
      const liveIds = new Set(state.workspaces.map((w) => w.workspaceId));
      state.focusStack = state.focusStack.filter((id) => liveIds.has(id));

      if (state.selectedWorkspaceId === workspaceId) {
        const returnId =
          wasFocused && state.focusStack.length > 0
            ? state.focusStack[state.focusStack.length - 1]
            : null;
        if (returnId) {
          selectWorkspace(returnId, true, false, memorySnapshot);
          return true;
        }
        state.selectedWorkspaceId = null;
        state.lastWakeupMessage = null;
        state.focusStack = [];
        state.windowMode = "collapsed";
        state.barState = "collapsed";
      }
      if (state.workspaces.length <= MAX_VISIBLE_EXPANDED) {
        state.overflowOpen = false;
      }
      recomputeDormancy(state.selectedWorkspaceId, memorySnapshot);
      return true;
    };

    const dispatch = (cmd: Record<string, unknown>): RustDispatchResponse => {
      const op = cmd.op;
      switch (op) {
        case "openArtist": {
          const artistId = String(cmd.artistId ?? "");
          const artistName = String(cmd.artistName ?? "");
          const avatarUrl = typeof cmd.avatarUrl === "string" ? cmd.avatarUrl : "";
          const forceNew = cmd.forceNew === true;
          const focus = cmd.focus !== false;
          const initialWindowMode = cmd.initialWindowMode as PersistedWindowMode | undefined;
          const memorySnapshot = cmd.memorySnapshot as RustMemorySnapshot | undefined;
          const targetMode = activeFocusWindowMode(initialWindowMode);

          if (!forceNew) {
            const existing = state.workspaces.find(
              (w) => w.kind === "artist" && w.artistId === artistId,
            );
            if (existing) {
              if (initialWindowMode && initialWindowMode !== "collapsed") {
                existing.preferredWindowMode = initialWindowMode;
              }
              if (focus) {
                selectWorkspace(existing.workspaceId, true, true, memorySnapshot, targetMode);
              } else {
                state.tick += 1;
                existing.lastUsedAt = state.tick;
                existing.dormant = false;
                recomputeDormancy(
                  state.selectedWorkspaceId ?? existing.workspaceId,
                  memorySnapshot,
                );
              }
              return { ok: true, result: { ...existing }, snapshot: snapshot() };
            }
          }

          const id = `ws-${state.seq}`;
          state.seq += 1;
          state.tick += 1;
          const item: RustWorkspaceBubbleItem = {
            workspaceId: id,
            displayTitle: artistName || `画师 #${artistId}`,
            kind: "artist",
            customKind: null,
            artistId,
            avatarUrl: avatarUrl || null,
            itemCount: 0,
            progress: 0,
            chapterCount: 0,
            specialPanelKind: null,
            lastUsedAt: state.tick,
            dormant: false,
            backgroundLoading: false,
            pinnedAsBubble: true,
            preferredWindowMode: targetMode,
            localDetailStack: [],
            metadata: {},
          };
          state.workspaces.unshift(item);
          if (focus) {
            recordWorkspaceSelection(id);
            state.selectedWorkspaceId = id;
            state.windowMode = targetMode;
            state.barState = "collapsed";
            state.overflowOpen = false;
          }
          recomputeDormancy(focus ? id : state.selectedWorkspaceId, memorySnapshot);
          return { ok: true, result: { ...item }, snapshot: snapshot() };
        }
        case "selectWorkspace": {
          const ok = selectWorkspace(
            String(cmd.workspaceId ?? ""),
            cmd.collapseBar === true,
            cmd.recordCurrentInBackStack !== false,
            cmd.memorySnapshot as RustMemorySnapshot | undefined,
          );
          return { ok: true, result: ok, snapshot: snapshot() };
        }
        case "dismissWorkspace": {
          const ok = dismissWorkspace(
            String(cmd.workspaceId ?? ""),
            cmd.memorySnapshot as RustMemorySnapshot | undefined,
          );
          return { ok: true, result: ok, snapshot: snapshot() };
        }
        case "openLocalDetail": {
          const workspaceId = String(cmd.workspaceId ?? "");
          const workId = String(cmd.workId ?? "");
          const target = state.workspaces.find((w) => w.workspaceId === workspaceId);
          if (!target) return { ok: true, result: false, snapshot: snapshot() };
          state.tick += 1;
          target.localDetailStack = [
            ...target.localDetailStack.filter((id) => id !== workId),
            workId,
          ];
          target.lastUsedAt = state.tick;
          target.dormant = false;
          recomputeDormancy(
            state.selectedWorkspaceId,
            cmd.memorySnapshot as RustMemorySnapshot | undefined,
          );
          return { ok: true, result: true, snapshot: snapshot() };
        }
        case "navigateBackInWorkspace": {
          const memorySnapshot = cmd.memorySnapshot as RustMemorySnapshot | undefined;
          if (!isWorkspaceFocused()) {
            return { ok: true, result: false, snapshot: snapshot() };
          }
          const activeId = effectiveSelectedId();
          if (activeId) {
            const active = state.workspaces.find((w) => w.workspaceId === activeId);
            if (active && active.localDetailStack.length > 0) {
              active.localDetailStack.pop();
              return { ok: true, result: true, snapshot: snapshot() };
            }
            if (active && !active.pinnedAsBubble) {
              dismissWorkspace(activeId, memorySnapshot);
              return { ok: true, result: true, snapshot: snapshot() };
            }
          }
          const liveIds = new Set(state.workspaces.map((w) => w.workspaceId));
          state.focusStack = state.focusStack.filter(
            (id) => liveIds.has(id) && id !== activeId,
          );
          const prevId =
            state.focusStack.length > 0
              ? state.focusStack[state.focusStack.length - 1]
              : null;
          if (prevId) {
            selectWorkspace(prevId, true, false, memorySnapshot);
            return { ok: true, result: true, snapshot: snapshot() };
          }
          collapseToFeed();
          return { ok: true, result: true, snapshot: snapshot() };
        }
        case "setBarState": {
          const next = cmd.state as RustBubbleBarVisualState;
          if (state.barState !== next) {
            state.barState = next;
            if (next !== "expanded") state.overflowOpen = false;
          }
          return { ok: true, snapshot: snapshot() };
        }
        case "trimUnderMemoryPressure": {
          const recycled = recomputeDormancy(
            state.selectedWorkspaceId,
            cmd.memorySnapshot as RustMemorySnapshot | undefined,
          );
          return { ok: true, result: recycled, snapshot: snapshot() };
        }
        case "collapseToFeed": {
          collapseToFeed();
          return { ok: true, snapshot: snapshot() };
        }
        case "pinWorkspaceAsBubble": {
          const ws = state.workspaces.find((w) => w.workspaceId === cmd.workspaceId);
          if (ws) ws.pinnedAsBubble = true;
          return { ok: true, snapshot: snapshot() };
        }
        case "openOrFocus": {
          const rawItem = cmd.item as Partial<RustWorkspaceBubbleItem>;
          const id = String(rawItem.workspaceId ?? "");
          state.tick += 1;
          const targetMode = activeFocusWindowMode(rawItem.preferredWindowMode);
          const existing = state.workspaces.find((w) => w.workspaceId === id);
          const merged: RustWorkspaceBubbleItem = {
            workspaceId: id,
            displayTitle: rawItem.displayTitle ?? id,
            kind: rawItem.kind ?? "custom",
            customKind: rawItem.customKind ?? null,
            artistId: rawItem.artistId ?? "",
            avatarUrl: rawItem.avatarUrl ?? null,
            itemCount: rawItem.itemCount ?? 0,
            progress: rawItem.progress ?? 0,
            chapterCount: rawItem.chapterCount ?? 0,
            specialPanelKind: rawItem.specialPanelKind ?? null,
            lastUsedAt: state.tick,
            dormant: false,
            backgroundLoading: rawItem.backgroundLoading ?? false,
            pinnedAsBubble: existing ? existing.pinnedAsBubble || rawItem.pinnedAsBubble !== false : rawItem.pinnedAsBubble !== false,
            preferredWindowMode: targetMode,
            localDetailStack:
              rawItem.localDetailStack && rawItem.localDetailStack.length > 0
                ? [...rawItem.localDetailStack]
                : existing?.localDetailStack ?? [],
            metadata: rawItem.metadata ?? existing?.metadata ?? {},
          };
          if (existing) {
            const idx = state.workspaces.indexOf(existing);
            state.workspaces[idx] = merged;
          } else {
            state.workspaces.unshift(merged);
          }
          if (cmd.focus !== false) {
            recordWorkspaceSelection(id);
            state.selectedWorkspaceId = id;
            state.windowMode = targetMode;
            state.barState = "collapsed";
            state.overflowOpen = false;
          }
          return { ok: true, result: { ...merged }, snapshot: snapshot() };
        }
        default:
          return { ok: false, error: `unsupported op: ${String(op)}`, snapshot: snapshot() };
      }
    };

    return { dispatch, snapshot };
  }

  return {
    engine_create: (_initJson: string): number => {
      const handle = nextHandle++;
      engines.set(handle, createEngineState());
      return handle;
    },
    engine_dispose: (handle: number): void => {
      engines.delete(handle);
    },
    engine_dispatch: (handle: number, commandJson: string): string => {
      const engine = engines.get(handle);
      if (!engine) {
        return JSON.stringify({ ok: false, error: "invalid engine handle" });
      }
      const cmd = JSON.parse(commandJson) as Record<string, unknown>;
      return JSON.stringify(engine.dispatch(cmd));
    },
    engine_snapshot: (handle: number): string => {
      const engine = engines.get(handle);
      if (!engine) return "{}";
      return JSON.stringify(engine.snapshot());
    },
  };
}

// ---------------------------------------------------------------------------
// 1. BubblesFacade 7-op contract matrix (aligned with ffi.rs / engine.rs)
// ---------------------------------------------------------------------------

test("BubblesFacade contract: handle lifecycle, openArtist dedup, forceNew, and fallback title", () => {
  const facade = createBubblesFacadeContractDouble();
  const handle = facade.engine_create("{}");
  expect(handle).toBeGreaterThan(0);

  const first = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({
        op: "openArtist",
        artistId: "101",
        artistName: "NSHM画师",
        avatarUrl: "https://example.invalid/101.png",
      }),
    ),
  ) as RustDispatchResponse;
  expect(first.ok).toBe(true);
  expect(first.snapshot?.workspaces.length).toBe(1);
  expect(first.snapshot?.workspaces[0].workspaceId).toBe("ws-1");
  expect(first.snapshot?.workspaces[0].displayTitle).toBe("NSHM画师");
  expect(first.snapshot?.workspaces[0].avatarUrl).toBe("https://example.invalid/101.png");
  expect(first.snapshot?.selectedWorkspaceId).toBe("ws-1");
  expect(first.snapshot?.windowMode).toBe("fullscreen");
  expect(first.snapshot?.barState).toBe("collapsed");

  // Re-opening same artistId without forceNew deduplicates instead of appending.
  const dedup = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "openArtist", artistId: "101", artistName: "Ignored" }),
    ),
  ) as RustDispatchResponse;
  expect(dedup.snapshot?.workspaces.length).toBe(1);
  expect(dedup.snapshot?.selectedWorkspaceId).toBe("ws-1");

  // forceNew creates a distinct workspace instance; empty name falls back to `画师 #<artistId>`.
  const second = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "openArtist", artistId: "101", artistName: "", forceNew: true }),
    ),
  ) as RustDispatchResponse;
  expect(second.snapshot?.workspaces.length).toBe(2);
  expect(second.snapshot?.workspaces[0].workspaceId).toBe("ws-2");
  expect(second.snapshot?.workspaces[0].displayTitle).toBe("画师 #101");
  expect(second.snapshot?.focusStack).toEqual(["ws-1", "ws-2"]);

  facade.engine_dispose(handle);
  expect(facade.engine_snapshot(handle)).toBe("{}");
  const afterDispose = JSON.parse(
    facade.engine_dispatch(handle, JSON.stringify({ op: "collapseToFeed" })),
  ) as RustDispatchResponse;
  expect(afterDispose.ok).toBe(false);
  expect(afterDispose.error).toBe("invalid engine handle");
});

test("BubblesFacade contract: selectWorkspace, openLocalDetail, and navigateBackInWorkspace ordering", () => {
  const facade = createBubblesFacadeContractDouble();
  const handle = facade.engine_create("{}");

  facade.engine_dispatch(
    handle,
    JSON.stringify({ op: "openArtist", artistId: "1", artistName: "A1" }),
  );
  facade.engine_dispatch(
    handle,
    JSON.stringify({ op: "openArtist", artistId: "2", artistName: "A2" }),
  );

  // Unknown workspaceId returns false without mutating selection.
  const missing = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "selectWorkspace", workspaceId: "ws-missing" }),
    ),
  ) as RustDispatchResponse;
  expect(missing.result).toBe(false);
  expect(missing.snapshot?.selectedWorkspaceId).toBe("ws-2");

  // openLocalDetail deduplicates by moving workId to the top of localDetailStack.
  const detailMissing = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "openLocalDetail", workspaceId: "ws-missing", workId: "w1" }),
    ),
  ) as RustDispatchResponse;
  expect(detailMissing.result).toBe(false);

  facade.engine_dispatch(
    handle,
    JSON.stringify({ op: "openLocalDetail", workspaceId: "ws-2", workId: "w1" }),
  );
  facade.engine_dispatch(
    handle,
    JSON.stringify({ op: "openLocalDetail", workspaceId: "ws-2", workId: "w2" }),
  );
  const rePush = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "openLocalDetail", workspaceId: "ws-2", workId: "w1" }),
    ),
  ) as RustDispatchResponse;
  const ws2 = rePush.snapshot?.workspaces.find((w) => w.workspaceId === "ws-2");
  expect(ws2?.localDetailStack).toEqual(["w2", "w1"]);

  // navigateBackInWorkspace pops localDetailStack first (w1, then w2).
  const back1 = JSON.parse(
    facade.engine_dispatch(handle, JSON.stringify({ op: "navigateBackInWorkspace" })),
  ) as RustDispatchResponse;
  expect(back1.result).toBe(true);
  expect(
    back1.snapshot?.workspaces.find((w) => w.workspaceId === "ws-2")?.localDetailStack,
  ).toEqual(["w2"]);

  facade.engine_dispatch(handle, JSON.stringify({ op: "navigateBackInWorkspace" }));
  // Next back pops from ws-2 to previous focusStack workspace ws-1.
  const backToWs1 = JSON.parse(
    facade.engine_dispatch(handle, JSON.stringify({ op: "navigateBackInWorkspace" })),
  ) as RustDispatchResponse;
  expect(backToWs1.result).toBe(true);
  expect(backToWs1.snapshot?.selectedWorkspaceId).toBe("ws-1");
  expect(backToWs1.snapshot?.windowMode).toBe("fullscreen");

  // Unpinned direct workspace auto-dismisses on navigateBackInWorkspace.
  facade.engine_dispatch(
    handle,
    JSON.stringify({
      op: "openOrFocus",
      item: {
        workspaceId: "novel:temp",
        displayTitle: "Temp Novel",
        kind: "novel",
        pinnedAsBubble: false,
      },
    }),
  );
  const backUnpinned = JSON.parse(
    facade.engine_dispatch(handle, JSON.stringify({ op: "navigateBackInWorkspace" })),
  ) as RustDispatchResponse;
  expect(backUnpinned.snapshot?.workspaces.some((w) => w.workspaceId === "novel:temp")).toBe(false);
  expect(backUnpinned.snapshot?.selectedWorkspaceId).toBe("ws-1");

  // Final back collapses to feed; subsequent back returns false.
  const backToFeed = JSON.parse(
    facade.engine_dispatch(handle, JSON.stringify({ op: "navigateBackInWorkspace" })),
  ) as RustDispatchResponse;
  expect(backToFeed.result).toBe(true);
  expect(backToFeed.snapshot?.windowMode).toBe("collapsed");
  expect(backToFeed.snapshot?.focusStack).toEqual([]);

  const backWhileCollapsed = JSON.parse(
    facade.engine_dispatch(handle, JSON.stringify({ op: "navigateBackInWorkspace" })),
  ) as RustDispatchResponse;
  expect(backWhileCollapsed.result).toBe(false);

  facade.engine_dispose(handle);
});

test("BubblesFacade contract: dismissWorkspace, setBarState('stashed'), and trimUnderMemoryPressure", () => {
  const facade = createBubblesFacadeContractDouble();
  const handle = facade.engine_create("{}");

  for (let i = 1; i <= 5; i += 1) {
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "openArtist", artistId: String(i), artistName: `A${i}` }),
    );
  }

  // setBarState("stashed") preserves stashed state and clears overflowOpen.
  const expanded = JSON.parse(
    facade.engine_dispatch(handle, JSON.stringify({ op: "setBarState", state: "expanded" })),
  ) as RustDispatchResponse;
  expect(expanded.snapshot?.barState).toBe("expanded");

  const stashed = JSON.parse(
    facade.engine_dispatch(handle, JSON.stringify({ op: "setBarState", state: "stashed" })),
  ) as RustDispatchResponse;
  expect(stashed.snapshot?.barState).toBe("stashed");
  expect(stashed.snapshot?.overflowOpen).toBe(false);

  // High memory pressure (0.85 >= 0.80) keeps 3 live workspaces including protected ws-5.
  const highTrim = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({
        op: "trimUnderMemoryPressure",
        memorySnapshot: { usedBytes: 850, maxBytes: 1000 },
      }),
    ),
  ) as RustDispatchResponse;
  expect(highTrim.result).toBe(2);
  expect(highTrim.snapshot?.liveWorkspaceCount).toBe(3);
  expect(
    highTrim.snapshot?.workspaces.find((w) => w.workspaceId === "ws-5")?.dormant,
  ).toBe(false);
  expect(
    highTrim.snapshot?.workspaces.find((w) => w.workspaceId === "ws-1")?.dormant,
  ).toBe(true);

  // Selecting a dormant workspace wakes it up with lastWakeupMessage.
  const wake = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "selectWorkspace", workspaceId: "ws-1", collapseBar: true }),
    ),
  ) as RustDispatchResponse;
  expect(wake.result).toBe(true);
  expect(wake.snapshot?.lastWakeupMessage).toBe("已从后台休眠恢复 A1");
  expect(wake.snapshot?.barState).toBe("collapsed");
  expect(
    wake.snapshot?.workspaces.find((w) => w.workspaceId === "ws-1")?.dormant,
  ).toBe(false);

  // Critical memory pressure (0.95 >= 0.90) keeps only 1 live workspace (protected ws-1).
  const criticalTrim = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({
        op: "trimUnderMemoryPressure",
        memorySnapshot: { usedBytes: 950, maxBytes: 1000 },
      }),
    ),
  ) as RustDispatchResponse;
  expect(criticalTrim.snapshot?.liveWorkspaceCount).toBe(1);
  expect(
    criticalTrim.snapshot?.workspaces.find((w) => w.workspaceId === "ws-1")?.dormant,
  ).toBe(false);

  // dismissWorkspace removes focused item and falls back along focusStack.
  const dismissedMissing = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "dismissWorkspace", workspaceId: "ws-nope" }),
    ),
  ) as RustDispatchResponse;
  expect(dismissedMissing.result).toBe(false);

  const dismissed = JSON.parse(
    facade.engine_dispatch(
      handle,
      JSON.stringify({ op: "dismissWorkspace", workspaceId: "ws-1" }),
    ),
  ) as RustDispatchResponse;
  expect(dismissed.result).toBe(true);
  expect(dismissed.snapshot?.workspaces.some((w) => w.workspaceId === "ws-1")).toBe(false);
  expect(dismissed.snapshot?.selectedWorkspaceId).toBe("ws-5");

  facade.engine_dispose(handle);
});

// ---------------------------------------------------------------------------
// 2. Read-only mapping audit against current `appBubblesController.ts`
// ---------------------------------------------------------------------------

test("appBubblesController vs BubblesFacade current mapping and known contract gaps", async () => {
  const ctrl = createAppBubblesController({
    accountId: () => 7,
    rpc: (async (method: string) => {
      if (method === "bubbles.load") {
        return {
          workspaces: [
            {
              workspaceId: "ws-1",
              displayTitle: "Artist One",
              kind: "artist",
              artistId: "101",
              avatarUrl: "https://example.invalid/a.jpg",
              localDetailStack: ["w-10"],
            },
            {
              workspaceId: "ws-2",
              displayTitle: "Artist Two",
              kind: "artist",
              artistId: "202",
            },
          ],
          selectedWorkspaceId: "ws-2",
          focusStack: ["ws-1", "ws-2"],
          windowMode: "fullscreen",
          // Rust `BubbleBarVisualState::Stashed` is currently coerced to "collapsed" by TSX.
          barState: "stashed",
        };
      }
      return { ok: true };
    }) as never,
  });

  await ctrl.load(7);

  // Known gap #1 (r75 §2 P1): `appBubblesController` narrows `BubbleBarVisualState` to
  // "collapsed" | "expanded" and drops `"stashed"` on load.
  const barState: BubbleBarVisualState = ctrl.barState();
  expect(barState).toBe("collapsed");

  // Aligned behavior: `dismiss` falls back to previous item in `focusStack`.
  ctrl.dismiss("ws-2");
  expect(ctrl.activeBubbleId()).toBe("ws-1");

  // Known gap #2 (r75 §2 P0): `appBubblesController` does not yet expose the 5
  // Rust-driven facade methods directly on its returned handle.
  const keys = Object.keys(ctrl);
  expect(keys.includes("select")).toBe(true);
  expect(keys.includes("dismiss")).toBe(true);
  expect(keys.includes("openOrFocus")).toBe(true);
  expect(keys.includes("toggleBarExpanded")).toBe(true);
  expect(keys.includes("openArtist")).toBe(false);
  expect(keys.includes("openLocalDetail")).toBe(false);
  expect(keys.includes("navigateBackInWorkspace")).toBe(false);
  expect(keys.includes("setBarState")).toBe(false);
  expect(keys.includes("trimUnderMemoryPressure")).toBe(false);
});
