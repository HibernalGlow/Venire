import { SiteScroll } from "./MobileSiteChrome";
import { quillMedia } from "./quillMedia";
import { registerRossiDownloads, rossiDownloadSummaries } from "./rossiDownloads";
import { BoardSettings } from "./SettingWidgets";
import { WidgetStatsPage } from "./WidgetStatsPage";
import { cleanup, effect, signal, untracked, View } from "nsh";
import { K_PTILO_DEFAULT_PATH_TEMPLATE } from "../../packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter";
import type { PtiloDownloadTaskSummary as DownloadCenterTaskSummary } from "../../packages/venire-ui/src/components/downloads/ptilo_download_models";
import { PtiloDownloadStoragePanel } from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
import { PtiloDownloadsViewAdapter } from "../../packages/venire-ui/src/components/downloads/PtiloDownloadsViewAdapter";
import { SharedDownloadSiteRegistry } from "../../packages/venire-ui/src/components/downloads/shared_download_parity";
import {
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloReaderHost } from "./PtiloReaderHost";
import { artworkReaderLaunch, type ReaderLaunch } from "./ptilo/readerLaunch";
import { fetchArtworkDetail } from "./ptiloBackend";
import { PtiloSearchBoardView } from "../PtiloSearchBoardView";
import { PtiloDiscoverPage } from "../pages/PtiloDiscoverPage";
import { PtiloFollowingPage } from "../pages/PtiloFollowingPage";
import { PtiloLibraryPage } from "../pages/PtiloLibraryPage";
import { PtiloMePage } from "../pages/PtiloMePage";
import { PtiloRecommendPage } from "../pages/PtiloRecommendPage";
import { PtiloQuickReviewShellPage } from "../pages/PtiloQuickReviewShellPage";
import { PtiloSettingsPage } from "../pages/PtiloSettingsPage";
import { WulfperlSkwirTabView } from "../WulfperlSkwirTabView";
import { QuillTelegramTabView } from "./QuillTelegramTabView";
import type { QuillNativeCommand } from "./quillContract";
import type { RossiSearchRequest } from "./rossiDetail";
import { RossiWorkspaceHost } from "../pages/rossi/RossiWorkspaceHost";
import { isRossiNavId } from "./rossiContract";
import { asArtwork } from "./rossiArtwork";
import type { PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import { FALLBACK_COVERS } from "./appFallbackData";
import type { FreyaSharedStore } from "./freyaSharedStore";
import type {
  AuthAccountSummary,
  FeedTabKey,
  LivePtiloArtwork,
  LiveTrendingTag,
  searchWorks,
} from "./ptiloBackend";
import {
  EMPTY_DOWNLOAD_QUEUE_SNAPSHOT,
  fetchLiveDownloadQueue,
  retryFailedDownloadTasks,
  type LiveDownloadQueueSnapshot,
} from "./ptiloDownloadQueue";
import {
  createInitialStoragePanelState,
  mapStorageStateToPanelProps,
  reduceStoragePanelState,
  resolveStorageAction,
  type StoragePanelAction,
  type StoragePanelState,
} from "./downloadStorageAdapter";
import {
  executeStorageRpcBatchAndRefresh,
  fetchLiveDownloadStorage,
  isDownloadStorageFacadeReady,
} from "./ptiloDownloadStorage";

export type RemoteSearchOptions = Parameters<typeof searchWorks>[0];

export interface AppWorkspacePagesProps {
  compact: boolean;
  switcherOpen?: () => boolean;
  selectedNav: () => string;
  skwirEnabled: () => boolean;
  isTelegramWorkspace?: () => boolean;
  isRossiWorkspace?: () => boolean;
  onCloseTelegramDetail?: (id:string)=>void;
  onOpenExternalDetail?: (detail: PtiloArtworkDetailData, artwork: LivePtiloArtwork, page?: number) => void;
  quillPendingCommand?: () => { readonly seq: number; readonly command: QuillNativeCommand } | null;
  sharedStore: FreyaSharedStore;
  isDark: () => boolean;
  viewportWidth: () => number;
  activeAccountId: () => number;
  activeAccount?: () => AuthAccountSummary | null;
  authAuthenticated?: () => boolean;
  authSessionExpired?: () => boolean;
  artworks: () => readonly LivePtiloArtwork[];
  trendingTags: () => readonly LiveTrendingTag[];
  bookmarkedIds: () => readonly string[];
  keptIds: () => readonly string[];
  followedArtists: () => readonly string[];
  bubbleCount: () => number;
  backendReady: () => boolean;
  feedLoading?: () => boolean;
  feedError?: () => string | null;
  mobileCardWidth: () => number;
  mobileCardHeight: () => number;
  onToggleDarkMode: () => void;
  rossiSearch?: () => RossiSearchRequest;
  onSelectNav: (id: string, request?: RossiSearchRequest) => void;
  onOpenDetail: (id: string, item?: LivePtiloArtwork, page?: number) => void;
  onToggleBookmark: (id: string, item?: LivePtiloArtwork) => void;
  onToggleKeep: (art: LivePtiloArtwork) => void;
  onLoadFeed: (
    tab: FeedTabKey,
    opts?: { refresh?: boolean; restore?: boolean; onEnter?: boolean },
  ) => void;
  onSearchRemote?: (opts: RemoteSearchOptions) => Promise<readonly LivePtiloArtwork[]>;
  onOpenTopBarCustomizer: () => void;
  onToggleBubbles: () => void;
  onBubbleArtist?: (id: string | number, name: string, avatarUrl?: string) => void;
  onBubbleNovel?: (workspaceId: string, title: string) => void;
  onBubbleTag?: (query: string) => void;
  initialSearchQuery?: string;
  onSpecialPanel?: (panel: "quickReview" | "settings" | "search") => void;
  onBubbleBack?: () => void;
  onOpenRecommendedArtists?: () => void;
  onToggleSidebarExpanded?: () => void;
  onOpenMultiWindow?: () => void;
}

export function AppWorkspacePages(props: AppWorkspacePagesProps) {
  const openPanel = props.onSpecialPanel ?? props.onSelectNav;
  let searchTerm = props.initialSearchQuery ?? "";
  const searchFor = (tag: string) => {
    if (props.onBubbleTag && props.sharedStore.boolValue("navigation.tagSearchInBubble", true)) {
      props.onBubbleTag(tag);
      return;
    }
    searchTerm = tag;
    props.onSelectNav("search");
  };
  const reader = signal<ReaderLaunch | null>(null);
  let pending = 0;
  cleanup(() => { pending++; });
  effect(() => {
    const telegram = !!props.isTelegramWorkspace?.();
    const current = untracked(reader)?.source;
    if (props.isRossiWorkspace?.() || telegram || current?.kind === "ptilo" && current.sourceId === "telegram") {
      pending++;
      if (untracked(reader)) reader.set(null);
    }
  });
  const openImage = async (art: LivePtiloArtwork, page?: number) => {
    if (reader()) return;
    const id = ++pending;
    const nav = props.selectedNav();
    let next = artworkReaderLaunch(art, undefined, page);
    if (!next && props.backendReady() && art.illustId > 0 && art.sourceLabel === "Pixiv") {
      try {
        const full = await fetchArtworkDetail(art);
        next = artworkReaderLaunch(art, full.data, page);
      } catch {
        // The existing detail surface exposes retry when metadata is unavailable.
      }
    }
    if (id !== pending || nav !== props.selectedNav()) return;
    if (next) reader.set(next);
    else props.onOpenDetail(art.id, art, page);
  };
  const compact = props.compact;
  const pageViewportWidth = () =>
    compact ? Math.min(props.viewportWidth(), 759) : props.viewportWidth();
  const downloadSnapshot = signal<LiveDownloadQueueSnapshot>(EMPTY_DOWNLOAD_QUEUE_SNAPSHOT);
  let downloadQueueRequested = false;
  const refreshDownloadQueue = () => {
    if (!props.backendReady()) return;
    void fetchLiveDownloadQueue()
      .then((next) => {
        downloadSnapshot.set(next);
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        downloadSnapshot.set({
          ...EMPTY_DOWNLOAD_QUEUE_SNAPSHOT,
          error: msg ? `下载队列同步失败：${msg}，请稍后重试` : "下载队列同步失败，请稍后重试",
        });
      });
  };
  const retryFailedDownloads = () => {
    if (!props.backendReady()) return;
    const failedIds = downloadSnapshot()
      .tasks.filter((t) => t.status === "failed")
      .map((t) => t.taskId);
    if (failedIds.length === 0) {
      refreshDownloadQueue();
      return;
    }
    void retryFailedDownloadTasks(failedIds)
      .then(() => refreshDownloadQueue())
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        downloadSnapshot.set({
          ...downloadSnapshot(),
          error: msg ? `重试失败任务异常：${msg}，请稍后重试` : "重试失败任务异常，请稍后重试",
        });
      });
  };
  const previousPathTemplate = signal<string | null>(null);
  registerRossiDownloads();
  const registry = SharedDownloadSiteRegistry.instance;
  const downloadRegistryTick = signal(0);
  effect(() => {
    if (props.selectedNav() !== "downloads") return;
    const timer = setInterval(() => registry.notifySiteUpdated("rossi"), 1500);
    cleanup(() => clearInterval(timer));
  });
  cleanup(
    SharedDownloadSiteRegistry.instance.onChanged(() => {
      downloadRegistryTick.update((n) => n + 1);
    }),
  );
  const currentDownloadPathTemplate = () =>
    props.sharedStore.stringValue("download.pathTemplate", K_PTILO_DEFAULT_PATH_TEMPLATE);
  const applyDownloadPathTemplate = (next: string) => {
    const trimmed = next.trim();
    if (!trimmed) return;
    previousPathTemplate.set(currentDownloadPathTemplate());
    void props.sharedStore.setSettingValue("download.pathTemplate", trimmed);
  };
  const rollbackDownloadPathTemplate = () => {
    const prev = previousPathTemplate();
    if (!prev) return;
    previousPathTemplate.set(null);
    void props.sharedStore.setSettingValue("download.pathTemplate", prev);
  };
  const liveDownloadsTasks = (): readonly DownloadCenterTaskSummary[] => {
    downloadRegistryTick();
    return [...rossiDownloadSummaries(), ...downloadSnapshot().tasks.map((t) => ({
      taskId: t.taskId,
      title: t.title,
      workId: Number(t.taskId.replace(/\D+/g, "")) || 0,
      status: t.status,
      outputPath: t.targetPath ?? "",
      progress: t.progress,
      totalBytes: t.totalBytes,
      downloadedBytes: t.downloadedBytes,
      sourceId: "pixiv",
      sourceDisplayName: "Pixiv",
      nativeId: t.taskId,
      mediaUrl: "",
      errorMessage: t.errorMessage ?? null,
      updatedAt: t.updatedAt,
    }))];
  };
  const liveDownloadStorageBytes = () =>
    liveDownloadsTasks().reduce((sum, t) => sum + (t.totalBytes > 0 ? t.totalBytes : t.downloadedBytes), 0);
  const downloadStorageState = signal<StoragePanelState>(
    createInitialStoragePanelState({ isAndroid: false, isNarrow: compact }),
  );
  let downloadStorageRequested = false;
  const refreshDownloadStorage = () => {
    if (!props.backendReady() || !isDownloadStorageFacadeReady()) return;
    const nextStart = reduceStoragePanelState(downloadStorageState(), { type: "refresh_start" });
    if (nextStart === downloadStorageState()) return;
    downloadStorageState.set(nextStart);
    void fetchLiveDownloadStorage()
      .then((bundle) => {
        downloadStorageState.set(
          reduceStoragePanelState(downloadStorageState(), {
            type: "refresh_success",
            snapshot: bundle.snapshot,
            nomediaEntries: bundle.nomediaEntries,
          }),
        );
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        downloadStorageState.set(
          reduceStoragePanelState(downloadStorageState(), {
            type: "refresh_error",
            error: msg || "读取下载存储配置失败",
          }),
        );
      });
  };
  const dispatchDownloadStorageAction = (action: StoragePanelAction) => {
    if (!props.backendReady() || !isDownloadStorageFacadeReady()) return;
    const resolved = resolveStorageAction(downloadStorageState(), action);
    if (resolved.kind !== "rpc") return;
    if (action.type === "refresh") {
      refreshDownloadStorage();
      return;
    }
    const nextStart = reduceStoragePanelState(downloadStorageState(), { type: "mutation_start" });
    if (nextStart === downloadStorageState()) return;
    downloadStorageState.set(nextStart);
    void executeStorageRpcBatchAndRefresh(resolved.requests)
      .then((bundle) => {
        downloadStorageState.set(
          reduceStoragePanelState(downloadStorageState(), {
            type: "mutation_success",
            notice: resolved.notice ?? null,
            snapshot: bundle.snapshot,
            nomediaEntries: bundle.nomediaEntries,
          }),
        );
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        downloadStorageState.set(
          reduceStoragePanelState(downloadStorageState(), {
            type: "mutation_error",
            error: msg || "更新下载存储配置失败",
          }),
        );
      });
  };
  const downloadThemeCfg = () => props.sharedStore.resolveThemeSeedConfig?.() ?? null;
  const downloadThemePreset = (): VenirePalettePreset =>
    (downloadThemeCfg()?.preset as VenirePalettePreset | undefined) ?? "system";
  if ((props.selectedNav() === "me" || props.selectedNav() === "stats" || props.selectedNav() === "downloads") && props.backendReady() && !downloadQueueRequested) {
    downloadQueueRequested = true;
    refreshDownloadQueue();
  }
  if (props.selectedNav() === "downloads" && props.backendReady() && isDownloadStorageFacadeReady() && !downloadStorageRequested) {
    downloadStorageRequested = true;
    refreshDownloadStorage();
  }

  return (
    <BoardSettings.Provider value={props.sharedStore}>
      {reader() ? <PtiloReaderHost launch={reader()!} onClose={() => reader.set(null)} /> : null}
      {props.isTelegramWorkspace?.() ? (
        <QuillTelegramTabView
          compact={compact}
          switcherOpen={props.switcherOpen}
          hideSidebar={true}
          isDark={props.isDark}
          locale={props.sharedStore.resolvedLocale() ?? undefined}
          amoledBlack={props.sharedStore.resolveThemeSeedConfig().amoledBlack}
          onToggleTheme={props.onToggleDarkMode}
          pendingCommand={props.quillPendingCommand}
          onChatClosed={id => {
            const current = reader()?.source;
            if (current?.kind === "ptilo" && current.artworkId.startsWith(`telegram:${id}:`)) reader.set(null);
            props.onCloseTelegramDetail?.(id);
          }}
          onOutboundEvent={event => {
            if (!props.isTelegramWorkspace?.()) return;
            const target = quillMedia(event);
            if (!target) return;
            if (event.type === "open_in_reader") void openImage(target.artwork,target.page);
            else props.onOpenExternalDetail?.(target.detail,target.artwork,target.page);
          }}
        />
      ) : props.isRossiWorkspace?.() &&
        (isRossiNavId(props.selectedNav()) ||
          (props.selectedNav() !== "wulfperl" &&
            props.selectedNav() !== "downloads" &&
            props.selectedNav() !== "settings")) ? (
        <RossiWorkspaceHost
          search={props.rossiSearch}
          compact={compact}
          selectedNav={props.selectedNav}
          onSelectNav={props.onSelectNav}
          onOpenComicDetail={(detail, comic) => {
            props.onOpenExternalDetail?.(detail, {
              ...asArtwork(comic, comic.coverUrl),
              id: detail.id,
              sourceLabel: detail.sourceLabel ?? "Rossi",
              pageCount: detail.pageCount,
            });
          }}
        />
      ) : props.selectedNav() === "search" ? (
        <PtiloSearchBoardView
          onOpenArtist={props.onBubbleArtist} onOpenNovel={props.onBubbleNovel}
          initialQuery={searchTerm} onInitialQueryUsed={() => { searchTerm = ""; }}
          compact={compact}
          isDark={props.isDark}
          sharedStore={props.sharedStore}
          onToggleTheme={props.onToggleDarkMode}
          onPressBack={props.onBubbleBack ?? (() => props.onSelectNav(props.sharedStore.resolveStartupTab()))}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          artworks={props.artworks}
          bookmarkedIds={props.bookmarkedIds}
          onToggleBookmark={props.onToggleBookmark}
          onOpenDetail={props.onOpenDetail}
          onSearchRemote={props.backendReady() ? props.onSearchRemote : undefined}
          mobileCardWidth={props.mobileCardWidth}
          mobileCardHeight={props.mobileCardHeight}
        />
      ) : props.selectedNav() === "discover" ? (
        <PtiloDiscoverPage
          onOpenReader={openImage}
          sharedStore={props.sharedStore}
          isDark={props.isDark}
          viewportWidth={pageViewportWidth}
          liveAccount={() => props.backendReady() ? props.activeAccountId() : null}
          isLoading={props.feedLoading}
          errorMessage={props.feedError}
          latestWorks={() => props.artworks()}
          trendingTags={props.trendingTags}
          bookmarkedIds={props.bookmarkedIds}
          onOpenDetail={(art) => props.onOpenDetail(art.id, art)}
          onOpenArtist={props.onBubbleArtist ?? ((_, name) => searchFor(name))}
          onOpenTagSearch={searchFor}
          onOpenSearch={() => openPanel("search")}
          onOpenSettings={() => openPanel("settings")}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          onRefresh={() => props.onLoadFeed("discover", { refresh: true })}
          onToggleBookmark={props.onToggleBookmark}
        />
      ) : props.selectedNav() === "following" ? (
        <PtiloFollowingPage
          onOpenRecommendedArtists={props.onOpenRecommendedArtists}
          onOpenReader={openImage}
          accountId={props.activeAccountId}
          sharedStore={props.sharedStore}
          isDark={props.isDark}
          viewportWidth={pageViewportWidth}
          items={props.artworks()}
          fallbackCovers={FALLBACK_COVERS}
          bookmarkedIds={props.bookmarkedIds}
          onOpenDetail={(art, page) => props.onOpenDetail(art.id, art, page)}
          onOpenArtist={props.onBubbleArtist ?? ((_, name) => searchFor(name))}
          onToggleBookmark={props.onToggleBookmark}
          onOpenQuickReview={() => openPanel("quickReview")}
          onOpenSearch={() => openPanel("search")}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          onRefresh={() => props.onLoadFeed("following", { refresh: true })}
          onLoadMore={() => props.onLoadFeed("following", { refresh: false })}
        />
      ) : props.selectedNav() === "library" ? (
        <PtiloLibraryPage
          sharedStore={props.sharedStore}
          isCompact={compact}
          isDark={props.isDark()}
          viewportWidth={pageViewportWidth()}
          onOpenDetail={art => props.onOpenDetail(art.id, {
            ...art,
            artistRelation: art.authorFollowed ? "followed" : "neutral",
            tags: art.tags?.map(({name}) => ({name})),
          })}
          onToggleBookmark={(art) => props.onToggleBookmark(art.id)}
          onRefresh={() => props.onLoadFeed("library", { refresh: true })}
          onNavigateTab={(tab) => props.onSelectNav(tab)}
          onOpenSettings={() => openPanel("settings")}
          onOpenQuickSettings={props.onOpenTopBarCustomizer}
          onToggleSidebarExpanded={props.onToggleSidebarExpanded ?? (() => {
            void props.sharedStore.setSidebarExpanded(!props.sharedStore.sidebarExpanded()).catch((err) => {
              const msg = err instanceof Error ? err.message : String(err);
              console.warn("[AppWorkspacePages] setSidebarExpanded failed:", msg);
            });
          })}
          onOpenMultiWindow={props.onOpenMultiWindow}
        />
      ) : props.selectedNav() === "me" ? (
        <PtiloMePage
          store={props.sharedStore}
          isDark={props.isDark}
          isPhone={() => compact}
          activeAccount={props.activeAccount ? props.activeAccount() : undefined}
          authAuthenticated={props.authAuthenticated ? props.authAuthenticated() : undefined}
          authSessionExpired={props.authSessionExpired ? props.authSessionExpired() : undefined}
          backendReady={props.backendReady()}
          bookmarkItems={props.artworks().filter((a) => props.bookmarkedIds().includes(a.id))}
          historyItems={props.artworks().slice(0, 8)}
          bookmarkCount={props.bookmarkedIds().length}
          keepCount={props.keptIds().length}
          followingArtistCount={props.followedArtists().length}
          downloadTasks={downloadSnapshot().connected ? downloadSnapshot().tasks : undefined}
          downloadQueueError={downloadSnapshot().error}
          activeDownloadCount={downloadSnapshot().connected ? downloadSnapshot().activeCount : undefined}
          completedDownloadCount={downloadSnapshot().connected ? downloadSnapshot().completedCount : undefined}
          failedDownloadCount={downloadSnapshot().connected ? downloadSnapshot().failedCount : undefined}
          downloadProgressPct={downloadSnapshot().connected ? downloadSnapshot().progressPct : undefined}
          onRefreshDownloads={refreshDownloadQueue}
          onRetryAllFailedDownloads={retryFailedDownloads}
          onNavigateTab={(tab) => props.onSelectNav(tab)}
          onOpenDetail={(item) => props.onOpenDetail(item.id)}
          onOpenLibrarySection={() => props.onSelectNav("library")}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
        />
      ) : props.selectedNav() === "stats" ? (
        <WidgetStatsPage bookmarkedIds={props.bookmarkedIds}
          downloads={() => downloadSnapshot().connected ? downloadSnapshot().tasks.length : undefined}
          back={() => props.onSelectNav("me")} />
      ) : props.selectedNav() === "downloads" ? (
        <VenireExpressiveThemeProvider
          preset={downloadThemePreset()}
          customSeedColor={downloadThemeCfg()?.customSeedColor ?? null}
          amoledBlack={downloadThemeCfg()?.amoledBlack ?? false}
          scheme="tonalSpot"
          containerColor="surface"
          appearanceOverride={props.isDark() ? "dark" : "light"}
        >
          <SiteScroll style={{ flex: 1, width: "100%", height: "100%" }}>
            <View style={{ flex: 1, width: "100%", paddingHorizontal: compact ? 12 : 24, paddingVertical: compact ? 10 : 16, rowGap: 16 }}>
              <PtiloDownloadsViewAdapter
                tasks={liveDownloadsTasks}
                history={() => []}
                pathTemplate={currentDownloadPathTemplate}
                previousPathTemplate={previousPathTemplate}
                storageBytes={liveDownloadStorageBytes}
                isDark={props.isDark}
                compact={() => compact}
                onApplyPathTemplate={applyDownloadPathTemplate}
                onRollbackPathTemplate={rollbackDownloadPathTemplate}
                hasRossiSite={true}
                activeSiteName={props.isRossiWorkspace?.() ? "Rossi" : "Pixiv"}
                onRetryAllFailed={() => {
                  for (const task of registry.tasksForSite("rossi")) if (task.status === "failed") void registry.retryTask(task.taskId);
                  retryFailedDownloads();
                }}
                onTogglePause={id => { void registry.togglePauseTask(id); }}
                onCancel={id => { void registry.cancelTask(id); }}
                onRetry={id => id.startsWith("rossi:") ? void registry.retryTask(id) : retryFailedDownloads()}
              />
              {props.backendReady() && isDownloadStorageFacadeReady() ? (
                <PtiloDownloadStoragePanel
                  {...mapStorageStateToPanelProps(
                    downloadStorageState(),
                    dispatchDownloadStorageAction,
                    { isNarrow: compact },
                  )}
                />
              ) : null}
            </View>
          </SiteScroll>
        </VenireExpressiveThemeProvider>
      ) : props.selectedNav() === "settings" ? (
        <PtiloSettingsPage
          account={props.activeAccount?.()}
          onOpenProfile={() => props.onSelectNav("me")}
          onOpenWorkspaces={props.onOpenMultiWindow}
          onBack={() => {
            if (props.onBubbleBack) return props.onBubbleBack();
            const home = props.sharedStore.resolveStartupTab();
            props.onSelectNav(home === "settings" ? "me" : home);
          }}
          previewArtwork={props.artworks()[0]}
          store={props.sharedStore}
          compact={compact}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
        />
      ) : props.selectedNav() === "quickReview" ? (
        <PtiloQuickReviewShellPage
          store={props.sharedStore}
          isCompact={compact}
          artworks={props.artworks()}
          bookmarkedIds={props.bookmarkedIds()}
          keptIds={props.keptIds()}
          bubbleCount={props.bubbleCount()}
          onOpenDetail={props.onOpenDetail}
          onToggleBookmark={props.onToggleBookmark}
          onToggleKeep={props.onToggleKeep}
          onOpenBubbles={props.onToggleBubbles}
        />
      ) : props.isRossiWorkspace?.() && props.skwirEnabled() && props.selectedNav() === "wulfperl" ? (
        (() => {
          const seedCfg = props.sharedStore.resolveThemeSeedConfig();
          return (
            <WulfperlSkwirTabView
              compact={compact}
              viewportWidth={pageViewportWidth}
              switcherOpen={props.switcherOpen}
              isDark={props.isDark}
              locale={props.sharedStore.resolvedLocale() ?? undefined}
              themeSeedColor={seedCfg.seed}
              amoledBlack={seedCfg.amoledBlack}
              isEnergy={seedCfg.isEnergy}
              onToggleTheme={props.onToggleDarkMode}
            />
          );
        })()
      ) : (
        <PtiloRecommendPage
          onOpenReader={openImage}
          store={props.sharedStore}
          isDark={props.isDark}
          viewportWidth={pageViewportWidth}
          accountId={props.activeAccountId()}
          fallbackCovers={FALLBACK_COVERS}
          liveWorks={() => props.artworks()}
          liveLoading={props.feedLoading}
          liveError={props.feedError}
          liveRankingItems={() =>
            [...props.artworks()].sort((a, b) => b.bookmarkCount - a.bookmarkCount).slice(0, 12)
          }
          liveTrendingTags={props.trendingTags}
          liveBookmarkedIds={props.bookmarkedIds}
          onToggleBookmark={props.onToggleBookmark}
          onOpenDetail={(art, page) => props.onOpenDetail(art.id, art, page)}
          onOpenArtist={props.onBubbleArtist ?? (() => props.onSelectNav("search"))}
          onOpenTagSearch={searchFor}
          onOpenRanking={() => props.onSelectNav("ranking")}
          onOpenQuickReview={() => openPanel("quickReview")}
          onOpenSearch={() => openPanel("search")}
          onOpenSettings={() => openPanel("settings")}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          onRefresh={() => props.onLoadFeed("recommend", { refresh: true })}
          onLoadMore={() => props.onLoadFeed("recommend", { refresh: false })}
        />
      )}
    </BoardSettings.Provider>
  );
}
