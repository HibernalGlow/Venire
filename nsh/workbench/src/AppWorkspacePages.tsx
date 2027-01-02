import { CardTagPreferencesContext } from "./cardTranslation";
import { DownloadWorkspace } from "./DownloadWorkspace";
import { quillMedia } from "./quillMedia";
import { bindRossiDownloadAutomationStore, registerRossiDownloads } from "./rossiDownloads";
import { BoardSettings } from "./SettingWidgets";
import { WidgetStatsPage } from "./WidgetStatsPage";
import { cleanup, computed, effect, platform, signal, untracked, View } from "nsh";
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
import { createSkwirMount, WulfperlSkwirTabView } from "../WulfperlSkwirTabView";
import { QuillTelegramTabView } from "./QuillTelegramTabView";
import type { QuillNativeCommand } from "./quillContract";
import type { RossiSearchRequest } from "./rossiDetail";
import { RossiWorkspaceHost } from "../pages/rossi/RossiWorkspaceHost";
import { isRossiNavId } from "./rossiContract";
import { isXNavId, resolveXSection } from "./xContract";
import { XWorkspaceHost } from "./XWorkspaceHost";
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


export type RemoteSearchOptions = Parameters<typeof searchWorks>[0];

export interface AppWorkspacePagesProps {
  compact: boolean;
  switcherOpen?: () => boolean;
  selectedNav: () => string;
  skwirEnabled: () => boolean;
  isTelegramWorkspace?: () => boolean;
  isRossiWorkspace?: () => boolean;
  isXWorkspace?: () => boolean;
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
  favoriteTags?: () => readonly string[];
  mutedTags?: () => readonly string[];
  bubbleCount: () => number;
  backendReady: () => boolean;
  androidStorageMode?: () => "shared_authorized" | "private_sandbox" | "uninitialized";
  feedLoading?: () => boolean;
  feedError?: () => string | null;
  mobileCardWidth: () => number;
  mobileCardHeight: () => number;
  onToggleDarkMode: () => void;
  rossiDetailHost?: Omit<import("./DesktopDetailSidebarHost").PtiloDetailViewHostProps, "wideLayout">;
  rossiBubbleSlot?: () => import("nsh").JSX.Element;
  rossiDiscover?: import("../pages/rossi/rossiPages").RossiPages;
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
  onOpenTopBarCustomizer: (page?: "artist") => void;
  onOpenNavCustomizer?: () => void;
  onToggleBubbles: () => void;
  onBubbleArtist?: (id: string | number, name: string, avatarUrl?: string) => void;
  onBubbleNovel?: (workspaceId: string, title: string, coverUrl?: string) => void;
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
    const isNovel =
      Boolean(art.novelId && art.novelId > 0) ||
      art.id.startsWith("novel:") ||
      art.sourceLabel.toLowerCase().includes("novel");
    if (isNovel) {
      if (props.onBubbleNovel) {
        const novelWorkspaceId = art.id.startsWith("novel:") ? art.id : `novel:${art.novelId ?? 0}`;
        const coverUrl = typeof art.cover === "string" && art.cover.trim() ? art.cover : art.previewUrl;
        props.onBubbleNovel(novelWorkspaceId, art.title, coverUrl);
      } else {
        props.onOpenDetail(art.id, art, page);
      }
      return;
    }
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
  const skwir = createSkwirMount(props);
  const seed = computed(() => props.sharedStore.resolveThemeSeedConfig());
  const pageViewportWidth = () =>
    compact ? Math.min(props.viewportWidth(), 759) : props.viewportWidth();
  const downloadSnapshot = signal<LiveDownloadQueueSnapshot>(EMPTY_DOWNLOAD_QUEUE_SNAPSHOT);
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
  bindRossiDownloadAutomationStore(props.sharedStore);
  registerRossiDownloads();
  effect(() => {
    const nav = props.selectedNav();
    if ((nav === "me" || nav === "stats") && props.backendReady()) untracked(refreshDownloadQueue);
  });

  const cardTagPrefs = {
    favoriteTags: props.favoriteTags ?? (() => []),
    mutedTags: props.mutedTags ?? (() => []),
  };

  return (
    <CardTagPreferencesContext.Provider value={cardTagPrefs}>
    <BoardSettings.Provider value={props.sharedStore}>
      {reader() ? <PtiloReaderHost launch={reader()!} onClose={() => reader.set(null)} /> : null}
      {/* Only the first visit and explicit disable change the native view's lifetime. */}
      <If when={skwir.mounted()}>
        <WulfperlSkwirTabView
          active={skwir.active}
          compact={compact}
          viewportWidth={pageViewportWidth}
          switcherOpen={props.switcherOpen}
          isDark={props.isDark}
          locale={props.sharedStore.resolvedLocale() ?? undefined}
          themeSeedColor={seed().seed}
          amoledBlack={seed().amoledBlack}
          isEnergy={seed().isEnergy}
          onToggleTheme={props.onToggleDarkMode}
        />
      </If>
      {skwir.active() ? null : props.isTelegramWorkspace?.() && props.selectedNav() !== "downloads" ? (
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
      ) : props.isXWorkspace?.() && props.selectedNav() !== "downloads" && props.selectedNav() !== "x:settings" ? (
        <XWorkspaceHost
          activeSection={() => resolveXSection(props.selectedNav())}
          compact={compact}
          backendReady={props.backendReady}
          onSelectSection={(sec) => props.onSelectNav(`x:${sec}`)}
          onOpenSettings={() => props.onSelectNav("x:settings")}
        />
      ) : props.selectedNav() === "x:settings" ? (
        <PtiloSettingsPage
          account={props.activeAccount?.()}
          onOpenProfile={() => props.onSelectNav("x:account")}
          onOpenWorkspaces={props.onOpenMultiWindow}
          onBack={() => {
            if (props.onBubbleBack) return props.onBubbleBack();
            props.onSelectNav("x:home");
          }}
          previewArtwork={props.artworks()[0]}
          store={props.sharedStore}
          compact={compact}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          onOpenNavCustomizer={props.onOpenNavCustomizer}
        />
      ) : props.isRossiWorkspace?.() &&
        (isRossiNavId(props.selectedNav()) ||
          (props.selectedNav() !== "wulfperl" &&
            props.selectedNav() !== "downloads" &&
            props.selectedNav() !== "settings")) ? (
        <RossiWorkspaceHost
          onToggleDarkMode={props.onToggleDarkMode}
          bubbleSlot={props.rossiBubbleSlot} onBubbleList={props.onToggleBubbles}
          discover={props.rossiDiscover} detailHost={props.rossiDetailHost}
          search={props.rossiSearch}
          compact={compact}
          selectedNav={props.selectedNav}
          sharedStore={props.sharedStore}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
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
          onOpenReader={openImage}
          initialQuery={searchTerm} onInitialQueryUsed={() => { searchTerm = ""; }}
          compact={compact}
          isDark={props.isDark}
          sharedStore={props.sharedStore}
          onToggleTheme={props.onToggleDarkMode}
          onPressBack={props.onBubbleBack ?? (() => props.onSelectNav(props.sharedStore.resolveStartupTab()))}
          onOpenSettings={() => openPanel("settings")}
          topBarBubble={props.rossiBubbleSlot}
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
          topBarBubble={props.rossiBubbleSlot}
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
          onOpenSettings={() => openPanel("settings")}
          topBarBubble={props.rossiBubbleSlot}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          onRefresh={() => props.onLoadFeed("following", { refresh: true })}
          onLoadMore={() => props.onLoadFeed("following", { refresh: false })}
        />
      ) : props.selectedNav() === "library" ? (
        <PtiloLibraryPage
          sharedStore={props.sharedStore}
          liveBackend={true}
          accountId={props.activeAccountId}
          backendReady={props.backendReady}
          bookmarkedIds={props.bookmarkedIds}
          keptIds={props.keptIds}
          isCompact={compact}
          isDark={props.isDark()}
          viewportWidth={pageViewportWidth()}
          onBack={props.onBubbleBack}
          onOpenDetail={art => props.onOpenDetail(art.id, {
            ...art,
            artistRelation: art.authorFollowed ? "followed" : "neutral",
            tags: art.tags?.map(({name}) => ({name})),
          })}
          onOpenReader={(art, page) => void openImage({
            ...art,
            artistRelation: art.authorFollowed ? "followed" : "neutral",
            tags: art.tags?.map(({name}) => ({name})),
          }, page)}
          onOpenArtist={props.onBubbleArtist ?? ((_, name) => searchFor(name))}
          onOpenTagSearch={searchFor}
          onToggleBookmark={(art) => props.onToggleBookmark(art.id, {
            ...art,
            artistRelation: art.authorFollowed ? "followed" : "neutral",
            tags: art.tags?.map(({name}) => ({name})),
          })}
          onToggleKeep={(art) => props.onToggleKeep({
            ...art,
            artistRelation: art.authorFollowed ? "followed" : "neutral",
            tags: art.tags?.map(({name}) => ({name})),
          })}
          onRefresh={() => props.onLoadFeed("library", { refresh: true })}
          onNavigateTab={(tab) => props.onSelectNav(tab)}
          onOpenSettings={() => openPanel("settings")}
          topBarBubble={props.rossiBubbleSlot}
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
          freyaStorageMode={platform.os === "android" ? props.androidStorageMode : undefined}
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
          onOpenAuth={() => openPanel("settings")}
          onImportCredentials={platform.os === "android" ? () => openPanel("settings") : undefined}
          onOpenDetail={(item) => props.onOpenDetail(item.id)}
          onOpenLibrarySection={() => props.onSelectNav("library")}
          onOpenSettings={() => openPanel("settings")}
          topBarBubble={props.rossiBubbleSlot}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
        />
      ) : props.selectedNav() === "stats" ? (
        <WidgetStatsPage bookmarkedIds={props.bookmarkedIds}
          downloads={() => downloadSnapshot().connected ? downloadSnapshot().tasks.length : undefined}
          sharedStore={props.sharedStore}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          back={() => props.onSelectNav("me")} />
      ) : props.selectedNav() === "downloads" ? (
        <DownloadWorkspace host={props} openReader={launch => reader.set(launch)} />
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
          onOpenNavCustomizer={props.onOpenNavCustomizer}
        />
      ) : props.selectedNav() === "quickReview" ? (
        <PtiloQuickReviewShellPage
          store={props.sharedStore}
          isCompact={compact}
          artworks={props.artworks()}
          bookmarkedIds={props.bookmarkedIds()}
          keptIds={props.keptIds()}
          bubbleCount={props.bubbleCount()}
          accountId={props.activeAccountId}
          hasAccount={props.authAuthenticated}
          backendReady={props.backendReady}
          isDark={props.isDark}
          viewportWidth={pageViewportWidth}
          onBack={
            props.onBubbleBack ??
            (() => props.onSelectNav(props.sharedStore.resolveStartupTab()))
          }
          onOpenDetail={(id, art, page) => props.onOpenDetail(id, art, page)}
          onOpenReader={openImage}
          onOpenArtist={props.onBubbleArtist ?? ((_, name) => searchFor(name))}
          onToggleBookmark={(id, art) => props.onToggleBookmark(id, art)}
          onToggleKeep={props.onToggleKeep}
          onOpenBubbles={props.onToggleBubbles}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
        />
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
          topBarBubble={props.rossiBubbleSlot}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          onRefresh={() => props.onLoadFeed("recommend", { refresh: true })}
          onLoadMore={() => props.onLoadFeed("recommend", { refresh: false })}
        />
      )}
    </BoardSettings.Provider>
    </CardTagPreferencesContext.Provider>
  );
}
