// NSH projection only. Crux owns the engine, restoration, account-scoped writes,
// resource policy, navigation history and gesture outcomes.
import { batch, signal } from "nsh";
import { BubblesFacade } from "venire-bubbles-nshm";
import type { BubbleBarVisualState, SpecialPanelKind, WorkspaceBubbleItem } from "../../packages/venire-ui/src/components/bubbles";
import type { MobileBubblePlacementDecision, WorkspaceRetentionConfig, WorkspaceMemorySnapshot } from "./flutter_parity/venire_workspace_bubbles/models_and_policy";

export type PersistedWindowMode = "collapsed" | "floating" | "fullscreen";

interface Projection {
  readonly workspaces: readonly WorkspaceBubbleItem[];
  readonly mountedIds: readonly string[];
  readonly selectedWorkspaceId: string | null;
  readonly focusStack: readonly string[];
  readonly windowMode: PersistedWindowMode;
  readonly barState: BubbleBarVisualState;
  readonly detailId: string | null;
  readonly overflowOpen: boolean;
  readonly liveWorkspaceCount: number;
  readonly estimatedRetainedCacheBytes: number;
}

interface Reply {
  ok: boolean;
  error?: string | null;
  changed?: boolean;
  revision: number;
  snapshot: Projection;
}

export interface AppBubblesControllerDeps {
  readonly accountId: () => number;
  readonly retentionConfig?: WorkspaceRetentionConfig;
  readonly isPhone?: () => boolean;
  readonly mobilePlacementSetting?: () => string | undefined;
  readonly workspaceBubblesInBottomDock?: () => boolean;
  readonly singleInstance?: () => boolean;
  /** An unattached session for standalone previews and contract tests. */
  readonly local?: { state?: unknown };
}

export function createAppBubblesController(deps: AppBubblesControllerDeps) {
  const create = () => {
    const id = BubblesFacade.engineCreate(JSON.stringify({
      pendingLoad: !deps.local, state: deps.local?.state, retentionConfig: deps.retentionConfig,
    }));
    if (!id) throw new Error("Invalid workspace bubble session");
    return id;
  };
  let handle = create();
  let started = false;
  const read = () => JSON.parse(BubblesFacade.engineSnapshot(handle)) as Projection;
  const view = signal(read());
  const loaded = signal(!!deps.local);
  const lastError = signal<string | null>(null);
  const items = () => view().workspaces;
  const activeBubbleId = () => view().selectedWorkspaceId;
  const barState = () => view().barState;
  const windowMode = () => view().windowMode;
  const activeItem = () => items().find(item => item.workspaceId === activeBubbleId());
  const dispose = () => {
    if (handle) BubblesFacade.engineDispose(handle);
    handle = 0;
  };
  const fail = (err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    lastError.set(message);
    console.warn("[ptilo bubbles]", message);
  };
  async function storageStatus(id: number) {
    try {
      const result = JSON.parse(await BubblesFacade.storageStatus(id));
      if (id === handle) lastError.set(result.error ?? null);
    } catch (err) { if (id === handle) fail(err); }
  }
  async function load(accountId = deps.accountId()) {
    if (!handle) return;
    if (started) {
      dispose();
      handle = create();
      batch(() => { view.set(read()); loaded.set(false); lastError.set(null); });
    }
    started = true;
    const id = handle;
    try {
      const result: Reply = JSON.parse(await BubblesFacade.engineLoad(id, accountId));
      if (id !== handle) return;
      if (!result.ok) throw new Error(result.error ?? "bubbles.load");
      // A synchronous press may have landed after the load completed on the worker.
      batch(() => { view.set(read()); loaded.set(true); });
      void storageStatus(id);
    } catch (err) {
      if (id === handle) fail(err);
    }
  }
  function dispatch(event: object): boolean {
    if (!handle) return false;
    try {
      const result: Reply = JSON.parse(BubblesFacade.engineDispatch(handle, JSON.stringify(event)));
      if (!result.ok) throw new Error(result.error ?? "bubbles.dispatch");
      if (!result.changed) return false;
      view.set(result.snapshot);
      if (!deps.local) void storageStatus(handle);
      return true;
    } catch (err) { fail(err); return false; }
  }
  function resolvePlacement(topBarCollapsed = false): MobileBubblePlacementDecision {
    return JSON.parse(BubblesFacade.resolvePlacement(JSON.stringify({
      isPhone: deps.isPhone?.() ?? false, hasWorkspaces: items().length > 0,
      placement: deps.mobilePlacementSetting?.(), barState: barState(), topBarCollapsed,
      workspaceBubblesInBottomDock: deps.workspaceBubblesInBottomDock?.() ?? false,
      isWorkspaceFocused: activeBubbleId() !== null,
    })));
  }
  return {
    view, items, activeBubbleId, activeItem, barState, windowMode, loaded, lastError, load, dispose,
    focusStack: () => view().focusStack, resolvePlacement,
    inspector: (raw: string) => BubblesFacade.imageDetail(handle, raw),
    classify: (sample: object) => BubblesFacade.dragFeedback(JSON.stringify(sample)),
    select: (workspaceId: string) => dispatch({ op: "selectWorkspace", workspaceId }) ? activeItem() ?? null : null,
    dismiss: (workspaceId: string) => dispatch({ op: "dismissWorkspace", workspaceId }),
    openOrFocus: (item: WorkspaceBubbleItem) => dispatch({ op: "openOrFocus", item }),
    openArtist: (artistId: string | number, artistName: string, avatarUrl = "", forceNew = false) =>
      dispatch({ op: "openArtist", artistId: String(artistId), artistName, avatarUrl, forceNew }),
    openSpecialPanel: (panelKind: SpecialPanelKind, initialWindowMode?: PersistedWindowMode) =>
      dispatch({ op: "openSpecialPanel", panelKind, singleInstance: deps.singleInstance?.() ?? true, initialWindowMode }),
    openNovel: (workspaceId: string, novelTitle: string, coverUrl = "", progress = 0) =>
      dispatch({ op: "openNovel", workspaceId, novelTitle, coverUrl, progress }),
    openNovelSeries: (seriesId: string, seriesTitle: string, coverUrl = "", chapterCount = 0) =>
      dispatch({ op: "openNovelSeries", seriesId, seriesTitle, coverUrl, chapterCount }),
    openLocalDetail: (workspaceId: string, workId: string) => dispatch({ op: "openLocalDetail", workspaceId, workId }),
    navigateBackInWorkspace: () => dispatch({ op: "navigateBackInWorkspace" }),
    cycle: (step: number) => dispatch({ op: "swipeCycleWorkspace", step }),
    pin: (workspaceId: string) => dispatch({ op: "pinWorkspaceAsBubble", workspaceId }),
    setWindowMode: (mode: PersistedWindowMode) => dispatch({ op: "setWindowMode", mode }),
    toggleFloating: () => dispatch({ op: "toggleFloatingMode" }),
    setBarState: (state: BubbleBarVisualState) => dispatch({ op: "setBarState", state }),
    toggleBarExpanded: () => dispatch({ op: "toggleBarExpanded" }),
    toggleOverflow: () => dispatch({ op: "toggleOverflow" }),
    clear: () => dispatch({ op: "clear" }),
    trimUnderMemoryPressure: (memorySnapshot?: WorkspaceMemorySnapshot) => {
      const before = view().liveWorkspaceCount;
      dispatch({ op: "trimUnderMemoryPressure", memorySnapshot });
      return Math.max(0, before - view().liveWorkspaceCount);
    },
    reportUsage: (workspaceId: string, worksCount: number, isLoading: boolean) =>
      dispatch({ op: "reportWorkspaceUsage", workspaceId, itemCount: worksCount, isLoading,
        estimatedBytes: BubblesFacade.estimateBytes(JSON.stringify({ kind: "artist", worksCount })) }),
  };
}
export type AppBubblesController = ReturnType<typeof createAppBubblesController>;
