/**
 * Real workspace bubbles controller backed by Rust `bubbles.load` / `bubbles.save` / `bubbles.clear`.
 *
 * Schema matches `PersistedBubbleState` in `core/venire_bubbles_core/src/model.rs`:
 * `{ workspaces, selectedWorkspaceId, focusStack, windowMode, barState }`
 */

import { signal } from "nsh";
import type {
  BubbleBarVisualState,
  SpecialPanelKind,
  WorkspaceBubbleItem,
  WorkspaceBubbleKind,
} from "../../packages/venire-ui/src/components/bubbles";
import { dispatchRpc, getBackendStatus, type RpcDispatcher } from "./ptiloBackend";

export type PersistedWindowMode = "collapsed" | "floating" | "fullscreen";

export interface PersistedBubbleState {
  readonly workspaces: readonly Record<string, unknown>[];
  readonly selectedWorkspaceId: string | null;
  readonly focusStack: readonly string[];
  readonly windowMode: PersistedWindowMode;
  readonly barState: BubbleBarVisualState;
}

const VALID_KINDS = new Set<WorkspaceBubbleKind>([
  "artist",
  "novel",
  "novelSeries",
  "manga",
  "specialPanel",
  "custom",
]);

const VALID_SPECIAL_PANELS = new Set<SpecialPanelKind>([
  "recommendedArtists",
  "quickReview",
  "search",
  "localRanking",
  "settings",
]);

function normalizeWorkspaceItem(raw: unknown): WorkspaceBubbleItem | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const workspaceId =
    typeof rec.workspaceId === "string"
      ? rec.workspaceId.trim()
      : typeof rec.id === "string"
        ? rec.id.trim()
        : "";
  if (!workspaceId) return null;

  const rawKind = typeof rec.kind === "string" ? rec.kind : "custom";
  const kind: WorkspaceBubbleKind = VALID_KINDS.has(rawKind as WorkspaceBubbleKind)
    ? (rawKind as WorkspaceBubbleKind)
    : "custom";

  const rawSpecial =
    typeof rec.specialPanelKind === "string" ? rec.specialPanelKind : undefined;
  const specialPanelKind =
    rawSpecial && VALID_SPECIAL_PANELS.has(rawSpecial as SpecialPanelKind)
      ? (rawSpecial as SpecialPanelKind)
      : undefined;

  const displayTitle =
    typeof rec.displayTitle === "string" && rec.displayTitle.trim()
      ? rec.displayTitle.trim()
      : workspaceId;

  return {
    workspaceId,
    displayTitle,
    kind,
    artistId: typeof rec.artistId === "string" ? rec.artistId : undefined,
    specialPanelKind,
    itemCount: typeof rec.itemCount === "number" ? rec.itemCount : undefined,
    progress: typeof rec.progress === "number" ? rec.progress : undefined,
    chapterCount: typeof rec.chapterCount === "number" ? rec.chapterCount : undefined,
    dormant: rec.dormant === true,
    backgroundLoading: rec.backgroundLoading === true,
    customKind: typeof rec.customKind === "string" ? rec.customKind : undefined,
  };
}

function serializeWorkspaceItem(
  item: WorkspaceBubbleItem,
  rawMeta?: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...(rawMeta ?? {}),
    workspaceId: item.workspaceId,
    displayTitle: item.displayTitle,
    kind: item.kind,
    artistId: item.artistId ?? "",
    itemCount: item.itemCount ?? 0,
    progress: item.progress ?? 0,
    chapterCount: item.chapterCount ?? 0,
    ...(item.specialPanelKind ? { specialPanelKind: item.specialPanelKind } : {}),
    ...(item.customKind ? { customKind: item.customKind } : {}),
  };
}

function extractBubbleState(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (rec.state && typeof rec.state === "object" && !Array.isArray(rec.state)) {
    return rec.state as Record<string, unknown>;
  }
  return rec;
}

export interface AppBubblesControllerDeps {
  readonly accountId: () => number;
  readonly rpc?: RpcDispatcher;
}

export function createAppBubblesController(deps: AppBubblesControllerDeps) {
  const rpc: RpcDispatcher = deps.rpc ?? dispatchRpc;
  const items = signal<readonly WorkspaceBubbleItem[]>([]);
  const activeBubbleId = signal<string | null>(null);
  const barState = signal<BubbleBarVisualState>("collapsed");
  const focusStack = signal<readonly string[]>([]);
  const windowMode = signal<PersistedWindowMode>("collapsed");
  const loaded = signal(false);
  const lastError = signal<string | null>(null);

  // Keep raw persisted entries so we don't drop backend fields like `avatarUrl`, `localDetailStack`, `metadata`.
  const rawById = new Map<string, Record<string, unknown>>();
  let loadSeq = 0;

  const isAvailable = () => deps.rpc !== undefined || getBackendStatus().available;

  const persist = () => {
    if (!isAvailable()) return;
    const state: PersistedBubbleState = {
      workspaces: items().map((item) => serializeWorkspaceItem(item, rawById.get(item.workspaceId))),
      selectedWorkspaceId: activeBubbleId(),
      focusStack: focusStack(),
      windowMode: windowMode(),
      barState: barState(),
    };
    void rpc("bubbles.save", {
      accountId: deps.accountId(),
      state,
    }).catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[appBubblesController] bubbles.save failed:", msg);
      lastError.set(`bubbles.save: ${msg}`);
    });
  };

  const load = async (accountId = deps.accountId()): Promise<void> => {
    if (!isAvailable()) {
      loaded.set(true);
      return;
    }
    const seq = ++loadSeq;
    try {
      const raw = await rpc<unknown>("bubbles.load", { accountId });
      if (seq !== loadSeq) return;
      const state = extractBubbleState(raw);
      rawById.clear();

      if (!state) {
        items.set([]);
        activeBubbleId.set(null);
        focusStack.set([]);
        windowMode.set("collapsed");
        barState.set("collapsed");
        return;
      }

      const rawList = Array.isArray(state.workspaces) ? state.workspaces : [];
      const nextItems: WorkspaceBubbleItem[] = [];
      const seen = new Set<string>();
      for (const entry of rawList) {
        const parsed = normalizeWorkspaceItem(entry);
        if (!parsed || seen.has(parsed.workspaceId)) continue;
        seen.add(parsed.workspaceId);
        if (entry && typeof entry === "object") {
          rawById.set(parsed.workspaceId, entry as Record<string, unknown>);
        }
        nextItems.push(parsed);
      }

      const nextFocus = Array.isArray(state.focusStack)
        ? state.focusStack.filter((id): id is string => typeof id === "string" && seen.has(id))
        : [];
      const nextSelected =
        typeof state.selectedWorkspaceId === "string" && seen.has(state.selectedWorkspaceId)
          ? state.selectedWorkspaceId
          : null;
      const rawBar = state.barState;
      const nextBar: BubbleBarVisualState =
        rawBar === "expanded" ? "expanded" : "collapsed";
      const rawMode = state.windowMode;
      const nextMode: PersistedWindowMode =
        rawMode === "floating" || rawMode === "fullscreen" ? rawMode : "collapsed";

      items.set(nextItems);
      activeBubbleId.set(nextSelected);
      focusStack.set(nextFocus);
      barState.set(nextBar);
      windowMode.set(nextMode);
    } catch {
      if (seq !== loadSeq) return;
      // Keep current list on transient RPC errors (never inject fake bubbles).
    } finally {
      if (seq === loadSeq) loaded.set(true);
    }
  };

  const select = (workspaceId: string): WorkspaceBubbleItem | null => {
    const target = items().find((b) => b.workspaceId === workspaceId) ?? null;
    if (!target) return null;
    activeBubbleId.set(workspaceId);
    focusStack.update((prev) => [...prev.filter((id) => id !== workspaceId), workspaceId]);
    persist();
    return target;
  };

  const dismiss = (workspaceId: string): void => {
    rawById.delete(workspaceId);
    const next = items().filter((b) => b.workspaceId !== workspaceId);
    items.set(next);
    const nextFocus = focusStack().filter((id) => id !== workspaceId);
    focusStack.set(nextFocus);
    if (activeBubbleId() === workspaceId) {
      activeBubbleId.set(nextFocus.length > 0 ? nextFocus[nextFocus.length - 1] : null);
    }
    persist();
  };

  const openOrFocus = (item: WorkspaceBubbleItem): void => {
    const existing = items().find((b) => b.workspaceId === item.workspaceId);
    if (existing) {
      items.update((prev) =>
        prev.map((b) => (b.workspaceId === item.workspaceId ? { ...b, ...item } : b)),
      );
    } else {
      items.update((prev) => [item, ...prev]);
    }
    activeBubbleId.set(item.workspaceId);
    focusStack.update((prev) => [
      ...prev.filter((id) => id !== item.workspaceId),
      item.workspaceId,
    ]);
    persist();
  };

  const toggleBarExpanded = (): void => {
    barState.update((s) => (s === "expanded" ? "collapsed" : "expanded"));
    persist();
  };

  const clear = (): void => {
    rawById.clear();
    items.set([]);
    activeBubbleId.set(null);
    focusStack.set([]);
    windowMode.set("collapsed");
    barState.set("collapsed");
    if (isAvailable()) {
      void rpc("bubbles.clear", { accountId: deps.accountId() }).catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn("[appBubblesController] bubbles.clear failed:", msg);
        lastError.set(`bubbles.clear: ${msg}`);
      });
    }
  };

  return {
    items,
    activeBubbleId,
    barState,
    focusStack,
    windowMode,
    loaded,
    lastError,
    load,
    select,
    dismiss,
    openOrFocus,
    toggleBarExpanded,
    clear,
  };
}

export type AppBubblesController = ReturnType<typeof createAppBubblesController>;
