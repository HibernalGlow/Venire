import { cleanup, signal } from "nsh";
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
  selectedNav: () => string;
  skwirEnabled: () => boolean;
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
  onSelectNav: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onToggleKeep: (art: LivePtiloArtwork) => void;
  onLoadFeed: (
    tab: FeedTabKey,
    opts?: { refresh?: boolean; restore?: boolean; onEnter?: boolean },
  ) => void;
  onSearchRemote?: (opts: RemoteSearchOptions) => Promise<readonly LivePtiloArtwork[]>;
  onOpenTopBarCustomizer: () => void;
  onToggleBubbles: () => void;
  onToggleSidebarExpanded?: () => void;
  onOpenMultiWindow?: () => void;
}

export function AppWorkspacePages(props: AppWorkspacePagesProps) {
  const reader = signal<ReaderLaunch | null>(null);
  let pending = 0;
  cleanup(() => { pending++; });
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
    else props.onOpenDetail(art.id);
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
  if (props.selectedNav() === "me" && props.backendReady() && !downloadQueueRequested) {
    downloadQueueRequested = true;
    refreshDownloadQueue();
  }

  return (
    <>
      {reader() ? <PtiloReaderHost launch={reader()!} onClose={() => reader.set(null)} /> : null}
      {props.selectedNav() === "search" ? (
        <PtiloSearchBoardView
          compact={compact}
          isDark={props.isDark}
          onToggleTheme={props.onToggleDarkMode}
          onPressBack={() => props.onSelectNav(props.sharedStore.resolveStartupTab())}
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
          hotWorks={() => props.artworks()}
          monthlyWorks={() =>
            [...props.artworks()].sort((a, b) => b.bookmarkCount - a.bookmarkCount)
          }
          latestWorks={() => props.artworks()}
          trendingTags={props.trendingTags}
          bookmarkedIds={props.bookmarkedIds}
          onOpenDetail={(art) => props.onOpenDetail(art.id)}
          onOpenTagSearch={() => props.onSelectNav("search")}
          onOpenSearch={() => props.onSelectNav("search")}
          onOpenSettings={() => props.onSelectNav("settings")}
          onRefresh={() => props.onLoadFeed("discover", { refresh: true })}
          onToggleBookmark={props.onToggleBookmark}
        />
      ) : props.selectedNav() === "following" ? (
        <PtiloFollowingPage
          sharedStore={props.sharedStore}
          isDark={props.isDark}
          viewportWidth={pageViewportWidth}
          items={props.artworks()}
          fallbackCovers={FALLBACK_COVERS}
          bookmarkedIds={props.bookmarkedIds}
          onOpenDetail={(art) => props.onOpenDetail(art.id)}
          onOpenArtist={() => props.onSelectNav("search")}
          onToggleBookmark={props.onToggleBookmark}
          onOpenQuickReview={() => props.onSelectNav("quickReview")}
          onRefresh={() => props.onLoadFeed("following", { refresh: true })}
          onLoadMore={() => props.onLoadFeed("following", { refresh: false })}
        />
      ) : props.selectedNav() === "library" ? (
        <PtiloLibraryPage
          sharedStore={props.sharedStore}
          isCompact={compact}
          isDark={props.isDark()}
          viewportWidth={pageViewportWidth()}
          onOpenDetail={(art) => props.onOpenDetail(art.id)}
          onToggleBookmark={(art) => props.onToggleBookmark(art.id)}
          onRefresh={() => props.onLoadFeed("library", { refresh: true })}
          onNavigateTab={(tab) => props.onSelectNav(tab)}
          onOpenSettings={() => props.onSelectNav("settings")}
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
        />
      ) : props.selectedNav() === "settings" ? (
        <PtiloSettingsPage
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
      ) : props.skwirEnabled() && props.selectedNav() === "wulfperl" ? (
        <WulfperlSkwirTabView
          compact={compact}
          isDark={props.isDark}
          onToggleTheme={props.onToggleDarkMode}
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
          onOpenDetail={(art) => props.onOpenDetail(art.id)}
          onOpenArtist={() => props.onSelectNav("search")}
          onOpenTagSearch={() => props.onSelectNav("search")}
          onOpenRanking={() => props.onSelectNav("ranking")}
          onOpenQuickReview={() => props.onSelectNav("quickReview")}
          onOpenSearch={() => props.onSelectNav("search")}
          onOpenSettings={() => props.onSelectNav("settings")}
          onRefresh={() => props.onLoadFeed("recommend", { refresh: true })}
          onLoadMore={() => props.onLoadFeed("recommend", { refresh: false })}
        />
      )}
    </>
  );
}
