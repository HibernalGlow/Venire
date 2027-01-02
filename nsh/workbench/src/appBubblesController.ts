// NSH projection only. Crux owns the engine, restoration, account-scoped writes,
// resource policy, navigation history and gesture outcomes.
import { batch, computed, signal } from "nsh";
import { BubblesFacade } from "venire-bubbles-nshm";
import type { BubbleBarVisualState, SpecialPanelKind, WorkspaceBubbleItem } from "../../packages/venire-ui/src/components/bubbles/types";
interface MobileBubblePlacementDecision {
  showInTopBar: boolean;
  showInBottomDock: boolean;
  showFloatingCapsule: boolean;
  hideBottomDock: boolean;
  topBarHandlesExpandedBubble: boolean;
  showQuickReviewBottomBarBubble: boolean;
}

interface WorkspaceRetentionConfig {
  maxLiveWorkspaces?: number;
  maxRetainedCacheBytes?: number;
  highMemoryUsageRatio?: number;
  highMemoryTargetLiveCount?: number;
  criticalMemoryUsageRatio?: number;
  criticalMemoryTargetLiveCount?: number;
}

export type PersistedWindowMode = "collapsed" | "floating" | "fullscreen";

interface Projection extends Pick<import("./stateContracts/outputs").BubbleView, "detailTabIds"> {
  readonly workspaces: readonly WorkspaceBubbleItem[];
  readonly mountedIds: readonly string[];
  readonly selectedWorkspaceId: string | null;
  readonly focusStack: readonly string[];
  readonly windowMode: PersistedWindowMode;
  readonly barState: BubbleBarVisualState;
  readonly detailId: string | null;
  readonly detailPage:number;
  readonly overflowOpen: boolean;
  readonly lastWakeupMessage?: string | null;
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
  readonly restoreOnStartup?: () => boolean;
  readonly singleMode?: () => string;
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
  // One-shot hand-off avoids fetching the same Pixiv detail just to paint
  // its first frame. Cold bubbles resolve from their persisted root ID.
  let pendingImage:import("./ptiloBackend").LivePtiloArtwork | undefined;
  let account: number | undefined;
  let loading = false;
  let statusEpoch = 0;
  const read = () => JSON.parse(BubblesFacade.engineSnapshot(handle)) as Projection;
  const view = signal(read());
  const loaded = signal(!!deps.local);
  const lastError = signal<string | null>(null);
  const items = () => view().workspaces;
  const activeBubbleId = computed(() => view().selectedWorkspaceId);
  const barState = computed(() => view().barState);
  const windowMode = computed(() => view().windowMode);
  const activeItem = () => items().find(item => item.workspaceId === activeBubbleId());
  const dispose = () => {
    pendingImage=undefined;
    if (handle) BubblesFacade.engineDispose(handle);
    handle = 0;
  };
  const fail = (err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    lastError.set(message);
    console.warn("[ptilo bubbles]", message);
  };
  async function storageStatus(id: number, retry = false) {
    const epoch = ++statusEpoch;
    try {
      const result = JSON.parse(await (retry ? BubblesFacade.retryStorage(id) : BubblesFacade.storageStatus(id)));
      if (id === handle && epoch === statusEpoch) lastError.set(result.error ?? null);
    } catch (err) { if (id === handle && epoch === statusEpoch) fail(err); }
  }
  async function load(accountId = deps.accountId()) {
    if (!handle || deps.local || (account === accountId && (loading || loaded()))) return;
    if (account !== undefined && account !== accountId) {
      dispose();
      handle = create();
      batch(() => { view.set(read()); loaded.set(false); lastError.set(null); });
    }
    account = accountId;
    loading = true;
    const id = handle;
    try {
      const result: Reply = JSON.parse(await BubblesFacade.engineLoad(id, accountId, deps.restoreOnStartup?.() ?? true, deps.singleMode?.() ?? "FULLSCREEN"));
      if (id !== handle) return;
      if (!result.ok) throw new Error(result.error ?? "bubbles.load");
      // A synchronous press may have landed after the load completed on the worker.
      batch(() => { view.set(read()); loaded.set(true); });
      void storageStatus(id);
    } catch (err) {
      if (id === handle) fail(err);
    } finally {
      if (id === handle) loading = false;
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
  function resolvePlacement(topBarCollapsed = false, placement = deps.mobilePlacementSetting?.()): MobileBubblePlacementDecision {
    return JSON.parse(BubblesFacade.resolvePlacement(JSON.stringify({
      isPhone: deps.isPhone?.() ?? false, hasWorkspaces: items().length > 0,
      placement, barState: barState(), topBarCollapsed,
      workspaceBubblesInBottomDock: deps.workspaceBubblesInBottomDock?.() ?? false,
      isWorkspaceFocused: activeBubbleId() !== null,
    })));
  }
  return {
    retry: async () => {
      if (!loaded()) return load();
      if (handle) await storageStatus(handle, true);
    },
    view, items, activeBubbleId, activeItem, barState, windowMode, loaded, lastError, load, dispose,
    focusStack: () => view().focusStack, resolvePlacement,
    configure: (restoreOnStartup: boolean, singleBubbleWindowMode: string) =>
      dispatch({op:"configure", restoreOnStartup, singleBubbleWindowMode}),
    content: async <T>(workspaceId: string, detail = false): Promise<T> => {
      const id = handle;
      const result = JSON.parse(await BubblesFacade.content(id, workspaceId, detail));
      if (!id || id !== handle || result.error) throw new Error(result.error ?? "Expired workspace");
      return result as T;
    },
    selectTab: (workspaceId: string, tab: "illusts" | "manga" | "novels") =>
      dispatch({op:"selectArtistTab", workspaceId, tab}),
    page: (workspaceId: string, next?: number) => dispatch({op:"contentPage", workspaceId, next}),
    inspector: (raw: string) => BubblesFacade.imageDetail(handle, raw),
    island: (owner: string, sample?: object) => {
      const result = JSON.parse(BubblesFacade.islandInput(handle, owner, sample ? JSON.stringify(sample) : ""));
      if (result.snapshot) {
        view.set(result.snapshot);
        if (!deps.local) void storageStatus(handle);
      }
      return result as { claimed: boolean; progress: number; hint?: string; haptic?: "medium" | "light" | "selection" };
    },
    classify: (sample: object) => BubblesFacade.dragFeedback(JSON.stringify(sample)),
    select: (workspaceId: string) => dispatch({ op: "selectWorkspace", workspaceId }) ? activeItem() ?? null : null,
    dismiss: (workspaceId: string) => dispatch({ op: "dismissWorkspace", workspaceId }),
    dismissWorkspaces: (workspaceIds: string[]) => dispatch({ op: "dismissWorkspaces", workspaceIds }),
    dismissOther: (keepWorkspaceId: string) => dispatch({ op: "dismissOtherWorkspaces", keepWorkspaceId }),
    dismissBefore: (workspaceId: string) => dispatch({ op: "dismissWorkspacesBefore", workspaceId }),
    dismissAfter: (workspaceId: string) => dispatch({ op: "dismissWorkspacesAfter", workspaceId }),
    dismissDormant: (keepWorkspaceId?: string) => dispatch({ op: "dismissDormantWorkspaces", keepWorkspaceId }),
    lastWakeupMessage: () => view().lastWakeupMessage ?? null,
    consumeWakeupMessage: () => dispatch({ op: "consumeWakeupMessage" }),
    openOrFocus: (item: WorkspaceBubbleItem) => dispatch({ op: "openOrFocus", item }),
    openImage: (art:import("./ptiloBackend").LivePtiloArtwork,page:number) => {
      pendingImage=art;
      const opened=dispatch({op:"openOrFocus",item:{workspaceId:"image:"+art.illustId,kind:"custom",customKind:"imageDetail",
        displayTitle:art.title,avatarUrl:art.previewUrl || undefined,preferredWindowMode:"floating",
        metadata:{artworkId:"illust:"+art.illustId,page:String(page)}}});
      if (!opened) pendingImage=undefined;
      return opened;
    },
    takeImage: (id:string) => {
      if (!pendingImage || id!=="illust:"+pendingImage.illustId) return;
      const art=pendingImage;
      pendingImage=undefined;
      return art;
    },
    openTag: (tag: string) => dispatch({op:"openTagSearch", tag}),
    openArtist: (artistId: string | number, artistName: string, avatarUrl = "", forceNew = false) =>
      dispatch({ op: "openArtist", artistId: String(artistId), artistName, avatarUrl, forceNew }),
    openSpecialPanel: (panelKind: SpecialPanelKind, initialWindowMode?: PersistedWindowMode) =>
      dispatch({ op: "openSpecialPanel", panelKind, singleInstance: deps.singleInstance?.() ?? true, initialWindowMode }),
    openNovel: (workspaceId: string, novelTitle: string, coverUrl = "", progress = 0) =>
      dispatch({ op: "openNovel", workspaceId, novelTitle, coverUrl, progress }),
    openNovelSeries: (seriesId: string, seriesTitle: string, coverUrl = "", chapterCount = 0) =>
      dispatch({ op: "openNovelSeries", seriesId, seriesTitle, coverUrl, chapterCount }),
    openLocalDetail: (workspaceId: string, workId: string) => dispatch({ op: "openLocalDetail", workspaceId, workId }),
    closeAllLocalDetails: (workspaceId: string) => dispatch({ op: "closeAllLocalDetails", workspaceId }),
    navigateBackInWorkspace: () => dispatch({ op: "navigateBackInWorkspace" }),
    cycle: (step: number) => dispatch({ op: "swipeCycleWorkspace", step }),
    pin: (workspaceId: string) => dispatch({ op: "pinWorkspaceAsBubble", workspaceId }),
    setWindowMode: (mode: PersistedWindowMode) => dispatch({ op: "setWindowMode", mode }),
    toggleFloating: () => dispatch({ op: "toggleFloatingMode" }),
    setBarState: (state: BubbleBarVisualState) => dispatch({ op: "setBarState", state }),
    toggleBarExpanded: () => dispatch({ op: "toggleBarExpanded" }),
    toggleOverflow: () => dispatch({ op: "toggleOverflow" }),
    clear: () => dispatch({ op: "clear" }),
    trimUnderMemoryPressure: (memorySnapshot?: { usedBytes: number; maxBytes: number }) => {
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
