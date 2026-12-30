/**
 * Real workspace bubbles controller backed by Rust `bubbles.load` / `bubbles.save` / `bubbles.clear`.
 *
 * Schema matches `PersistedBubbleState` in `core/venire_bubbles_core/src/model.rs`:
 * `{ workspaces, selectedWorkspaceId, focusStack, windowMode, barState }`
 *
 * Reuses 1:1 Flutter parity policies from `flutter_parity/venire_workspace_bubbles/models_and_policy.ts`:
 * - `WorkspaceWindowMode`
 * - `MobileBubblePlacementDecision` / `resolveMobileBubblePlacement`
 * - `WorkspaceRetentionConfig` / `computeDormantWorkspaceIds`
 */

import { signal } from "nsh";
import type {
  BubbleBarVisualState,
  SpecialPanelKind,
  WorkspaceBubbleItem,
  WorkspaceBubbleKind,
} from "../../packages/venire-ui/src/components/bubbles";
import {
  BubbleBarVisualState as ParityBubbleBarVisualState,
  MobileBubblePlacement,
  SpecialPanelKind as ParitySpecialPanelKind,
  WorkspaceBubbleItem as ParityWorkspaceBubbleItem,
  WorkspaceBubbleKind as ParityWorkspaceBubbleKind,
  WorkspaceRetentionConfig,
  WorkspaceWindowMode,
  bubbleEnumByName,
  computeDormantWorkspaceIds,
  mobileBubblePlacementFromSetting,
  resolveMobileBubblePlacement,
  type MobileBubblePlacementDecision,
  type WorkspaceMemorySnapshot,
  type WorkspaceResourceUsage,
} from "./flutter_parity/venire_workspace_bubbles/models_and_policy";
import { dispatchRpc, getBackendStatus, type RpcDispatcher } from "./ptiloBackend";

export {
  MobileBubblePlacement,
  WorkspaceRetentionConfig,
  WorkspaceWindowMode,
  type MobileBubblePlacementDecision,
};

export type PersistedWindowMode = `${WorkspaceWindowMode}`;

const WORKSPACE_WINDOW_MODE_VALUES = Object.values(WorkspaceWindowMode);
const PARITY_KIND_VALUES = Object.values(ParityWorkspaceBubbleKind);
const PARITY_SPECIAL_PANEL_VALUES = Object.values(ParitySpecialPanelKind);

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

function toParityWindowMode(raw: unknown): WorkspaceWindowMode {
  return bubbleEnumByName(WORKSPACE_WINDOW_MODE_VALUES, raw) ?? WorkspaceWindowMode.collapsed;
}

function toParityBubbleItem(
  item: WorkspaceBubbleItem,
  rawMeta: Record<string, unknown> | undefined,
  lastUsedAt: number,
): ParityWorkspaceBubbleItem {
  const kind = bubbleEnumByName(PARITY_KIND_VALUES, item.kind) ?? ParityWorkspaceBubbleKind.custom;
  const specialPanelKind = bubbleEnumByName(PARITY_SPECIAL_PANEL_VALUES, item.specialPanelKind);
  const rawStack = Array.isArray(rawMeta?.localDetailStack)
    ? (rawMeta.localDetailStack as unknown[]).filter((v): v is string => typeof v === "string")
    : [];
  return new ParityWorkspaceBubbleItem({
    workspaceId: item.workspaceId,
    displayTitle: item.displayTitle,
    kind,
    customKind: item.customKind ?? null,
    artistId: item.artistId ?? "",
    avatarUrl: typeof rawMeta?.avatarUrl === "string" ? rawMeta.avatarUrl : null,
    itemCount: item.itemCount ?? 0,
    progress: item.progress ?? 0,
    chapterCount: item.chapterCount ?? 0,
    specialPanelKind,
    lastUsedAt,
    dormant: item.dormant === true,
    backgroundLoading: item.backgroundLoading === true,
    preferredWindowMode: toParityWindowMode(
      rawMeta?.preferredWindowMode ?? WorkspaceWindowMode.fullscreen,
    ),
    localDetailStack: rawStack,
  });
}

export interface AppBubblesControllerDeps {
  readonly accountId: () => number;
  readonly rpc?: RpcDispatcher;
  readonly retentionConfig?: WorkspaceRetentionConfig;
  readonly memorySnapshotProvider?: () => WorkspaceMemorySnapshot | null;
  readonly isPhone?: () => boolean;
  readonly mobilePlacementSetting?: () => string | null | undefined;
  readonly topBarCollapsed?: () => boolean;
  readonly workspaceBubblesInBottomDock?: () => boolean;
}

export function createAppBubblesController(deps: AppBubblesControllerDeps) {
  const rpc: RpcDispatcher = deps.rpc ?? dispatchRpc;
  const retentionConfig = deps.retentionConfig ?? new WorkspaceRetentionConfig();
  const items = signal<readonly WorkspaceBubbleItem[]>([]);
  const activeBubbleId = signal<string | null>(null);
  const barState = signal<BubbleBarVisualState>("collapsed");
  const focusStack = signal<readonly string[]>([]);
  const windowMode = signal<PersistedWindowMode>(WorkspaceWindowMode.collapsed);
  const loaded = signal(false);
  const lastError = signal<string | null>(null);

  // Keep raw persisted entries so we don't drop backend fields like `avatarUrl`, `localDetailStack`, `metadata`.
  const rawById = new Map<string, Record<string, unknown>>();
  const lastUsedAtById = new Map<string, number>();
  const usageById = new Map<string, WorkspaceResourceUsage>();
  let tick = 1;
  let loadSeq = 0;

  const isAvailable = () => deps.rpc !== undefined || getBackendStatus().available;

  const recomputeDormancy = (
    protectedWorkspaceId: string | null = activeBubbleId(),
    snapshotOverride?: WorkspaceMemorySnapshot | null,
  ): number => {
    const current = items();
    if (current.length === 0) return 0;
    const parityItems = current.map((item) =>
      toParityBubbleItem(
        item,
        rawById.get(item.workspaceId),
        lastUsedAtById.get(item.workspaceId) ?? 0,
      ),
    );
    const dormantIds = computeDormantWorkspaceIds({
      workspaces: parityItems,
      protectedWorkspaceId,
      usageById,
      memorySnapshot: snapshotOverride ?? deps.memorySnapshotProvider?.() ?? null,
      config: retentionConfig,
    });
    let recycled = 0;
    let changed = false;
    const next = current.map((item) => {
      const shouldDormant = dormantIds.has(item.workspaceId);
      if (item.dormant !== shouldDormant) {
        changed = true;
        if (shouldDormant) {
          usageById.delete(item.workspaceId);
          recycled++;
        }
        return {
          ...item,
          dormant: shouldDormant,
          backgroundLoading: shouldDormant ? false : item.backgroundLoading,
        };
      }
      return item;
    });
    if (changed) items.set(next);
    return recycled;
  };

  const resolvePlacement = (): MobileBubblePlacementDecision => {
    const parityBarState =
      barState() === "expanded"
        ? ParityBubbleBarVisualState.expanded
        : ParityBubbleBarVisualState.collapsed;
    const parityWindowMode = toParityWindowMode(windowMode());
    return resolveMobileBubblePlacement({
      isPhone: deps.isPhone?.() ?? false,
      hasWorkspaces: items().length > 0,
      placement: mobileBubblePlacementFromSetting(deps.mobilePlacementSetting?.()),
      barState: parityBarState,
      topBarCollapsed: deps.topBarCollapsed?.() ?? false,
      workspaceBubblesInBottomDock: deps.workspaceBubblesInBottomDock?.() ?? false,
      isWorkspaceFocused:
        parityWindowMode !== WorkspaceWindowMode.collapsed && activeBubbleId() !== null,
    });
  };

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
      lastUsedAtById.clear();
      usageById.clear();

      if (!state) {
        items.set([]);
        activeBubbleId.set(null);
        focusStack.set([]);
        windowMode.set(WorkspaceWindowMode.collapsed);
        barState.set("collapsed");
        return;
      }

      const rawList = Array.isArray(state.workspaces) ? state.workspaces : [];
      const nextItems: WorkspaceBubbleItem[] = [];
      const seen = new Set<string>();
      let maxUsed = 0;
      for (const entry of rawList) {
        const parsed = normalizeWorkspaceItem(entry);
        if (!parsed || seen.has(parsed.workspaceId)) continue;
        seen.add(parsed.workspaceId);
        if (entry && typeof entry === "object") {
          const rec = entry as Record<string, unknown>;
          rawById.set(parsed.workspaceId, rec);
          const usedAt = typeof rec.lastUsedAt === "number" ? Math.trunc(rec.lastUsedAt) : 0;
          lastUsedAtById.set(parsed.workspaceId, usedAt);
          if (usedAt > maxUsed) maxUsed = usedAt;
        }
        nextItems.push(parsed);
      }
      tick = maxUsed + 1;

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
      const nextMode: PersistedWindowMode = toParityWindowMode(state.windowMode);

      items.set(nextItems);
      activeBubbleId.set(nextSelected);
      focusStack.set(nextFocus);
      barState.set(nextBar);
      windowMode.set(nextMode);
      recomputeDormancy(nextSelected);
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
    lastUsedAtById.set(workspaceId, ++tick);
    activeBubbleId.set(workspaceId);
    focusStack.update((prev) => [...prev.filter((id) => id !== workspaceId), workspaceId]);
    if (target.dormant) {
      items.update((prev) =>
        prev.map((b) => (b.workspaceId === workspaceId ? { ...b, dormant: false } : b)),
      );
    }
    recomputeDormancy(workspaceId);
    persist();
    return items().find((b) => b.workspaceId === workspaceId) ?? target;
  };

  const dismiss = (workspaceId: string): void => {
    rawById.delete(workspaceId);
    lastUsedAtById.delete(workspaceId);
    usageById.delete(workspaceId);
    const next = items().filter((b) => b.workspaceId !== workspaceId);
    items.set(next);
    const nextFocus = focusStack().filter((id) => id !== workspaceId);
    focusStack.set(nextFocus);
    if (activeBubbleId() === workspaceId) {
      activeBubbleId.set(nextFocus.length > 0 ? nextFocus[nextFocus.length - 1] : null);
    }
    recomputeDormancy(activeBubbleId());
    persist();
  };

  const openOrFocus = (item: WorkspaceBubbleItem): void => {
    lastUsedAtById.set(item.workspaceId, ++tick);
    const existing = items().find((b) => b.workspaceId === item.workspaceId);
    if (existing) {
      items.update((prev) =>
        prev.map((b) =>
          b.workspaceId === item.workspaceId ? { ...b, ...item, dormant: false } : b,
        ),
      );
    } else {
      items.update((prev) => [{ ...item, dormant: false }, ...prev]);
    }
    activeBubbleId.set(item.workspaceId);
    focusStack.update((prev) => [
      ...prev.filter((id) => id !== item.workspaceId),
      item.workspaceId,
    ]);
    recomputeDormancy(item.workspaceId);
    persist();
  };

  const setWindowMode = (mode: PersistedWindowMode): void => {
    windowMode.set(toParityWindowMode(mode));
    persist();
  };

  const toggleBarExpanded = (): void => {
    barState.update((s) => (s === "expanded" ? "collapsed" : "expanded"));
    persist();
  };

  const clear = (): void => {
    rawById.clear();
    lastUsedAtById.clear();
    usageById.clear();
    items.set([]);
    activeBubbleId.set(null);
    focusStack.set([]);
    windowMode.set(WorkspaceWindowMode.collapsed);
    barState.set("collapsed");
    if (isAvailable()) {
      void rpc("bubbles.clear", { accountId: deps.accountId() }).catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn("[appBubblesController] bubbles.clear failed:", msg);
        lastError.set(`bubbles.clear: ${msg}`);
      });
    }
  };

  const trimUnderMemoryPressure = (snapshot?: WorkspaceMemorySnapshot | null): number =>
    recomputeDormancy(activeBubbleId(), snapshot ?? null);

  return {
    items,
    activeBubbleId,
    barState,
    focusStack,
    windowMode,
    loaded,
    lastError,
    retentionConfig,
    load,
    select,
    dismiss,
    openOrFocus,
    setWindowMode,
    toggleBarExpanded,
    clear,
    resolvePlacement,
    trimUnderMemoryPressure,
  };
}

export type AppBubblesController = ReturnType<typeof createAppBubblesController>;
