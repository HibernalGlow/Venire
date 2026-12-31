import { ROSSI_DEFAULT_TAB, isRossiWorkspaceId } from "./rossiContract";
import { createImageDetail } from "./ptilo/imageDetail";
import { createVenireStateBridge } from "./venireStateBridge";
import { signal } from "nsh";
import type { PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail";
import { FALLBACK_COVERS } from "./appFallbackData";
import { fetchStartupCache, saveStartupCache } from "./appStartupCache";
import { normalizeNavId, toFeedTabKey } from "./appNavHelpers";
import type { FreyaSharedStore, PtiloNavTabId } from "./freyaSharedStore";
import {
  fetchAuthStatus,
  fetchAuxiliaryRecommendations,
  fetchFeed,
  fetchTrendingTags,
  getAndroidBackendPathStatus,
  getBackendStatus,
  prefetchRemoteImages,
  resolveCachedImageUrl,
  searchWorks,
  setBookmark,
  setFollow,
  toggleKeep,
  type AuthAccountSummary,
  type FeedTabKey,
  type LivePtiloArtwork,
  type LiveTrendingTag,
} from "./ptiloBackend";
import type { RemoteSearchOptions } from "./AppWorkspacePages";

export interface AppBackendControllerDeps {
  sharedStore: FreyaSharedStore;
  skwirEnabled: () => boolean;
  selectedNav: { (): string; set(v: string): void };
  selectedTab: { (): string; set(v: string): void };
  hasUserSelectedTab: () => boolean;
  onAccountReady?: (accountId: number) => void;
}

export function createAppBackendController(deps: AppBackendControllerDeps) {
  const artworks = signal<readonly LivePtiloArtwork[]>([]);
  const searchArtworksCache = signal<readonly LivePtiloArtwork[]>([]);
  const externalDetailArtwork = signal<LivePtiloArtwork | null>(null);
  const trendingTags = signal<readonly LiveTrendingTag[]>([]);
  const backendReady = signal(false);
  const androidStorageMode = signal<"shared_authorized" | "private_sandbox" | "uninitialized">("uninitialized");
  const activeAccountId = signal(0);
  const activeAccount = signal<AuthAccountSummary | null>(null);
  const authAuthenticated = signal(false);
  const authSessionExpired = signal(false);
  const authLabel = signal("连接 Rust 原版后端…");
  const feedLoading = signal(false);
  const feedError = signal<string | null>(null);
  const auxiliaryError = signal<string | null>(null);
  const trendingTagsError = signal<string | null>(null);
  const inspector = createImageDetail();
  const feedSourceBadge = signal("");
  const recommendBatchId = signal<string | null>(null);
  const recommendHasLoaded = signal(false);

  const stateBridge = createVenireStateBridge();
  const ensureStateAccount = (accountId: string, displayName: string, provider = "pixiv") => {
    const trimmed = accountId.trim() || "guest";
    if (stateBridge.activeAccountId() === trimmed) return;
    const switched = stateBridge.switchAccount(trimmed);
    if (!switched.ok) {
      stateBridge.registerAccount(
        { account_id: trimmed, display_name: displayName || trimmed, provider },
        true,
      );
    }
  };
  // Single-source-of-truth projections from core/venire_state_core (NSH-44, ADR-0028).
  const bookmarkedIds = () => stateBridge.bookmarkedIds();
  const keptIds = () => stateBridge.keptIds();
  const followedArtists = signal<readonly string[]>([]);
  const watchLaterIds = signal<readonly string[]>([]);
  const translatedIds = signal<readonly string[]>([]);
  const activeDetailId = () => inspector.art()?.id ?? null;

  let feedSeq = 0;
  let booted = false;

  const persistStartupCache = () => {
    if (!backendReady()) return;
    const currentArtworks = artworks();
    const currentTags = trendingTags();
    if (currentArtworks.length === 0 && currentTags.length === 0) return;
    void saveStartupCache({
      artworks: currentArtworks,
      trendingTags: currentTags,
      bookmarkedIds: bookmarkedIds(),
      followedArtists: followedArtists(),
      feedSourceBadge: feedSourceBadge(),
      recommendBatchId: recommendBatchId(),
    }).catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[appBackendController] saveStartupCache failed:", msg);
    });
  };

  const formatErrorMessage = (err: unknown, fallback: string): string => {
    if (err instanceof Error && err.message.trim().length > 0) {
      return err.message.trim();
    }
    if (typeof err === "string" && err.trim().length > 0) {
      return err.trim();
    }
    return fallback;
  };

  const toggleIn = (
    sig: { update(fn: (v: readonly string[]) => readonly string[]): void },
    id: string,
  ) => {
    if (typeof id !== "string" || id.trim().length === 0) return;
    sig.update((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const findArtworkById = (id: string | null): LivePtiloArtwork | null => {
    if (typeof id !== "string" || id.trim().length === 0) return null;
    const ext = externalDetailArtwork();
    if (ext && ext.id === id) return ext;
    return (
      artworks().find((a) => a.id === id) ??
      searchArtworksCache().find((a) => a.id === id) ??
      null
    );
  };

  const hydrateArtworkCovers = (
    items: readonly LivePtiloArtwork[],
    targetSignal: { update(fn: (v: readonly LivePtiloArtwork[]) => readonly LivePtiloArtwork[]): void },
    seqGuard?: () => boolean,
    onUpdated?: () => void,
  ) => {
    if (!Array.isArray(items) || items.length === 0) return;
    const urls = items
      .map((i) => i.previewUrl)
      .filter((u): u is string => typeof u === "string" && u.startsWith("http"));
    if (urls.length > 0) prefetchRemoteImages(urls, 16);
    for (const item of items) {
      if (typeof item.previewUrl !== "string" || !item.previewUrl.startsWith("http")) continue;
      const sourceLabel = typeof item.sourceLabel === "string" ? item.sourceLabel : "";
      const sourceId = !sourceLabel || sourceLabel === "Pixiv" ? undefined : sourceLabel.toLowerCase();
      void resolveCachedImageUrl(item.previewUrl, sourceId).then((localUri) => {
        if (!localUri || (seqGuard && !seqGuard())) return;
        targetSignal.update((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, cover: localUri } : entry,
          ),
        );
        onUpdated?.();
      });
    }
  };

  const hydrateTrendingCovers = (items: readonly LiveTrendingTag[]) => {
    if (!Array.isArray(items) || items.length === 0) return;
    const urls = items
      .map((t) => t.previewUrl)
      .filter((u): u is string => typeof u === "string" && u.startsWith("http"));
    if (urls.length > 0) prefetchRemoteImages(urls, 8);
    for (const tag of items) {
      if (typeof tag.previewUrl !== "string" || !tag.previewUrl.startsWith("http")) continue;
      void resolveCachedImageUrl(tag.previewUrl).then((localUri) => {
        if (!localUri) return;
        trendingTags.update((prev) =>
          prev.map((entry) =>
            entry.id === tag.id
              ? {
                  ...entry,
                  previews: [
                    localUri,
                    entry.previews?.[1] ?? localUri,
                    entry.previews?.[2] ?? localUri,
                  ],
                }
              : entry,
          ),
        );
      });
    }
  };

  const loadFeed = (
    tab: FeedTabKey,
    opts?: { refresh?: boolean; restore?: boolean; onEnter?: boolean },
  ) => {
    if (!backendReady()) return;
    const seq = ++feedSeq;
    feedLoading.set(true);
    feedError.set(null);

    const isRecommend = tab === "recommend";
    const refresh = Boolean(opts?.refresh);
    const restore = Boolean(opts?.restore);
    const onEnter = Boolean(opts?.onEnter) && deps.sharedStore.recommendRefreshOnEnter();

    void fetchFeed(tab, FALLBACK_COVERS, {
      accountId: activeAccountId(),
      refresh,
      restore,
      onEnter,
      batchId: isRecommend && !refresh ? (recommendBatchId() ?? undefined) : undefined,
    })
      .then((res) => {
        if (seq !== feedSeq) return;
        if (isRecommend) {
          if (res?.batchId) recommendBatchId.set(res.batchId);
          recommendHasLoaded.set(true);
        }
        const items = Array.isArray(res?.items) ? res.items : [];
        if (items.length > 0) {
          artworks.set(items);
          feedSourceBadge.set(`${res.sourceMethod || "feed"} · ${items.length} 项`);
          const bm = items.filter((i) => i.isBookmarked).map((i) => i.id);
          if (bm.length > 0) {
            ensureStateAccount(activeAccountId() > 0 ? String(activeAccountId()) : "guest", activeAccount()?.userName || "Guest");
            for (const id of bm) stateBridge.setBookmarked(id, true);
          }
          const fl = items.filter((i) => i.authorFollowed && i.artistName).map((i) => i.artistName);
          if (fl.length > 0) {
            followedArtists.update((prev) => Array.from(new Set([...prev, ...fl])));
          }
          persistStartupCache();
          hydrateArtworkCovers(items, artworks, () => seq === feedSeq, () => {
            if (seq === feedSeq) persistStartupCache();
          });
        }
      })
      .catch((err) => {
        if (seq !== feedSeq) return;
        feedError.set(formatErrorMessage(err, "加载内容失败，请稍后重试"));
      })
      .finally(() => {
        if (seq === feedSeq) feedLoading.set(false);
      });
  };

  const triggerTabFeed = (
    tabId: string,
    opts?: { refresh?: boolean; restore?: boolean; onEnter?: boolean },
  ) => {
    if (typeof tabId !== "string" || tabId.trim().length === 0) return;
    const feedKey = toFeedTabKey(tabId);
    if (feedKey) loadFeed(feedKey, opts);
    if (tabId === "following" && backendReady() && activeAccountId() > 0) {
      auxiliaryError.set(null);
      void fetchAuxiliaryRecommendations("artist", {
        accountId: activeAccountId(),
        onEnter: deps.sharedStore.recommendedArtistsRefreshOnEnter(),
      }).catch((err) => {
        const msg = formatErrorMessage(err, "获取推荐画师失败，请稍后重试");
        console.warn("[appBackendController] fetchAuxiliaryRecommendations(artist) failed:", msg);
        auxiliaryError.set(msg);
      });
    }
  };

  const bootOriginalRustBackend = () => {
    if (booted) return;
    booted = true;
    const androidPaths = getAndroidBackendPathStatus();
    androidStorageMode.set(androidPaths.storageMode);
    if (!getBackendStatus().available) {
      backendReady.set(false);
      activeAccount.set(null);
      activeAccountId.set(0);
      authAuthenticated.set(false);
      authSessionExpired.set(false);
      authLabel.set("离线演示模式");
      return;
    }

    backendReady.set(true);
    authLabel.set("Rust 原版后端 · 已连接");

    // Hydrate the last persisted cache immediately so startup never flashes placeholder data.
    void fetchStartupCache().then((cached) => {
      if (!cached) return;
      if (artworks().length === 0 && cached.artworks.length > 0) {
        artworks.set(cached.artworks);
        if (cached.feedSourceBadge) feedSourceBadge.set(cached.feedSourceBadge);
        if (cached.recommendBatchId) recommendBatchId.set(cached.recommendBatchId);
        hydrateArtworkCovers(cached.artworks, artworks, () => true);
      }
      if (trendingTags().length === 0 && cached.trendingTags.length > 0) {
        trendingTags.set(cached.trendingTags);
        hydrateTrendingCovers(cached.trendingTags);
      }
      if (bookmarkedIds().length === 0 && cached.bookmarkedIds.length > 0) {
        ensureStateAccount(activeAccountId() > 0 ? String(activeAccountId()) : "guest", activeAccount()?.userName || "Guest");
        for (const id of cached.bookmarkedIds) stateBridge.setBookmarked(id, true);
      }
      if (followedArtists().length === 0 && cached.followedArtists.length > 0) {
        followedArtists.set(cached.followedArtists);
      }
    });

    void Promise.all([
      fetchAuthStatus().catch(() => ({
        authenticated: false,
        activeAccount: null,
        totalAccounts: 0,
      })),
      deps.sharedStore.hydrate().catch(() => ({
        workspace: deps.sharedStore.activeWorkspace(),
        session: {},
        startupTab: deps.sharedStore.resolveStartupTab(),
      })),
    ]).then(([auth, hydratedState]) => {
      if (auth?.authenticated && auth.activeAccount) {
        activeAccount.set(auth.activeAccount);
        activeAccountId.set(auth.activeAccount.userId);
        authAuthenticated.set(true);
        authSessionExpired.set(false);
        authLabel.set(`Rust 原版后端 · ${auth.activeAccount.userName || "已登录"}`);
        ensureStateAccount(
          String(auth.activeAccount.userId),
          auth.activeAccount.userName || auth.activeAccount.userAccount || "Pixiv",
          "pixiv",
        );
      } else {
        const expired = Boolean(auth?.activeAccount) || (auth?.totalAccounts ?? 0) > 0;
        activeAccount.set(auth?.activeAccount ?? null);
        activeAccountId.set(0);
        authAuthenticated.set(false);
        authSessionExpired.set(expired);
        authLabel.set(expired ? "Rust 原版后端 · 登录态已失效" : "Rust 原版后端 · 游客模式");
        ensureStateAccount("guest", "Guest", "local");
      }
      deps.onAccountReady?.(activeAccountId());

      const workspace = deps.sharedStore.activeWorkspaceId();
      if (isRossiWorkspaceId(workspace) || workspace.toLowerCase() === "telegram") {
        if (!deps.hasUserSelectedTab()) {
          deps.selectedNav.set(isRossiWorkspaceId(workspace) ? ROSSI_DEFAULT_TAB : "tg:chats");
        }
        return;
      }
      const rawStartupTab = deps.hasUserSelectedTab()
        ? deps.selectedNav()
        : hydratedState?.startupTab ?? deps.sharedStore.resolveStartupTab();
      const startupTab = normalizeNavId(
        rawStartupTab,
        false,
      ) as PtiloNavTabId;

      if (!deps.hasUserSelectedTab()) {
        deps.selectedNav.set(startupTab);
        if (deps.sharedStore.resolveTopBarTabs().some((t) => t.value === startupTab)) {
          deps.selectedTab.set(startupTab);
        }
      }

      triggerTabFeed(startupTab, {
        restore: startupTab === "recommend",
        onEnter: true,
      });
    });

    trendingTagsError.set(null);
    void fetchTrendingTags(FALLBACK_COVERS)
      .then((tags) => {
        if (Array.isArray(tags) && tags.length > 0) {
          trendingTags.set(tags);
          persistStartupCache();
          hydrateTrendingCovers(tags);
        }
      })
      .catch((err) => {
        const msg = formatErrorMessage(err, "加载热门标签失败，已保留缓存标签");
        console.warn("[appBackendController] fetchTrendingTags failed; keeping cached tags:", msg);
        trendingTagsError.set(msg);
      });
  };

  const openDetail = (id: string, item?: LivePtiloArtwork, page = 0) => {
    if (item && item.id === id) externalDetailArtwork.set(item);
    if (typeof id !== "string" || id.trim().length === 0) return;
    const art = findArtworkById(id);
    if (art) inspector.open(art, backendReady(), undefined, page);
  };

  const handleToggleBookmark = (id: string, item?: LivePtiloArtwork) => {
    if (typeof id !== "string" || id.trim().length === 0) return;
    ensureStateAccount(activeAccountId() > 0 ? String(activeAccountId()) : "guest", activeAccount()?.userName || "Guest");
    const next = !bookmarkedIds().includes(id);
    stateBridge.setBookmarked(id, next);
    const art = item?.id === id ? item : findArtworkById(id);
    if (backendReady() && art && art.illustId > 0) {
      void setBookmark(art.illustId, next).catch(() => stateBridge.setBookmarked(id, !next));
    }
  };

  const handleToggleFollow = (art: LivePtiloArtwork) => {
    if (!art || typeof art.artistName !== "string" || art.artistName.trim().length === 0) return;
    const next = !followedArtists().includes(art.artistName);
    toggleIn(followedArtists, art.artistName);
    const sourceId = (art.sourceLabel || "pixiv").toLowerCase();
    if (art.authorId > 0) {
      stateBridge.setArtistFollow(sourceId, String(art.authorId), next);
    }
    if (backendReady() && art.authorId > 0) {
      void setFollow(art.authorId, next).catch(() => {
        toggleIn(followedArtists, art.artistName);
        stateBridge.setArtistFollow(sourceId, String(art.authorId), !next);
      });
    }
  };

  const handleToggleKeep = (art: LivePtiloArtwork) => {
    if (!art || typeof art.id !== "string" || art.id.trim().length === 0) return;
    ensureStateAccount(activeAccountId() > 0 ? String(activeAccountId()) : "guest", activeAccount()?.userName || "Guest");
    const next = !keptIds().includes(art.id);
    stateBridge.setKept(art.id, next);
    if (backendReady() && art.illustId > 0) {
      void toggleKeep(art.illustId).catch(() => stateBridge.setKept(art.id, !next));
    }
  };

  const handleToggleWatchLater = (art: LivePtiloArtwork) => {
    if (!art || typeof art.id !== "string" || art.id.trim().length === 0) return;
    toggleIn(watchLaterIds, art.id);
  };

  const handleToggleTranslate = (art: LivePtiloArtwork) => {
    if (!art || typeof art.id !== "string" || art.id.trim().length === 0) return;
    toggleIn(translatedIds, art.id);
  };

  const activeDetailList = () =>
    artworks().length > 0 ? artworks() : searchArtworksCache();

  const activeDetailIndex = () => {
    const id = activeDetailId();
    if (!id) return 0;
    const idx = activeDetailList().findIndex((a) => a.id === id);
    return idx >= 0 ? idx : 0;
  };

  const activeDetailCount = () => {
    const id = activeDetailId();
    if (!id) return 0;
    const list = activeDetailList();
    return list.some((a) => a.id === id) ? list.length : 1;
  };

  const stepDetailArtwork = (nextIndex: number) => {
    const list = activeDetailList();
    if (nextIndex < 0 || nextIndex >= list.length) return;
    openDetail(list[nextIndex].id, list[nextIndex]);
  };

  const handleSearchRemote = async (opts: RemoteSearchOptions) => {
    const rawItems = await searchWorks(opts, FALLBACK_COVERS);
    const items = Array.isArray(rawItems) ? rawItems : [];
    searchArtworksCache.set(items);
    hydrateArtworkCovers(items, searchArtworksCache);
    return items;
  };

  const openExternalDetail = (detail: PtiloArtworkDetailData, artwork: LivePtiloArtwork, page = 0) => {
    externalDetailArtwork.set(artwork);
    inspector.open(artwork, false, detail, page);
  };

  return {
    artworks,
    trendingTags,
    backendReady,
    androidStorageMode,
    activeAccountId,
    activeAccount,
    authAuthenticated,
    authSessionExpired,
    authLabel,
    feedLoading,
    feedError,
    auxiliaryError,
    trendingTagsError,
    inspector,
    detailError: inspector.sessionError,
    feedSourceBadge,
    recommendHasLoaded,
    stateBridge,
    stateRevision: stateBridge.revision,
    bookmarkedIds,
    followedArtists,
    keptIds,
    watchLaterIds,
    translatedIds,
    activeDetailId,
    activeDetailIndex,
    activeDetailCount,
    stepDetailArtwork,
    detailPage: inspector.page,
    selectedDetailTags: inspector.tags,
    activeDetailArtwork: inspector.art,
    currentDetailData: inspector.data,
    loadFeed,
    triggerTabFeed,
    bootOriginalRustBackend,
    openDetail,
    openExternalDetail,
    closeDetail: inspector.close,
    handleToggleBookmark,
    handleToggleFollow,
    handleToggleKeep,
    handleToggleWatchLater,
    handleToggleTranslate,
    handleToggleDetailTag: inspector.toggleTag,
    handleSearchRemote,
  };
}
