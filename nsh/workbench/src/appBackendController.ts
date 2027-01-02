import { ROSSI_DEFAULT_TAB, isRossiWorkspaceId } from "./rossiContract";
import { X_DEFAULT_TAB, isXWorkspaceId } from "./xContract";
import { createImageDetail } from "./ptilo/imageDetail";
import { createVenireStateBridge } from "./venireStateBridge";
import { createVenireDomainAdapters } from "./venireStateDomainAdapters";
import { batch, cleanup, signal } from "nsh";
import { detailActions, type ActionPatch } from "./ptilo/detailActions";
import { sharedReactionsBridge } from "./reactionsCruxBridge";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail";
import { FALLBACK_COVERS } from "./appFallbackData";
import { fetchStartupCache, saveStartupCache } from "./appStartupCache";
import { normalizeNavId, toFeedTabKey } from "./appNavHelpers";
import type { FreyaSharedStore, PtiloNavTabId } from "./freyaSharedStore";
import {
  dispatchRpc,
  fetchAuthStatus,
  fetchAuxiliaryRecommendations,
  fetchFeed,
  fetchTrendingTags,
  mergeFollowingStreams,
  getAndroidBackendPathStatus,
  getBackendStatus,
  prefetchRemoteImages,
  resolveCachedImageUrl,
  searchWorks,
  type AuthStatusResult,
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
  const artworksByTab = new Map<FeedTabKey, readonly LivePtiloArtwork[]>();
  const loadedTabsInSession = new Set<FeedTabKey>();
  let activeFeedTab: FeedTabKey = "recommend";
  let followingIllustItems: LivePtiloArtwork[] = [];
  let followingNovelItems: LivePtiloArtwork[] = [];
  let followingNextCursor: string | null = null;
  let followingNovelNextCursor: string | null = null;

  const stateBridge = createVenireStateBridge();
  const stateDomains = createVenireDomainAdapters(stateBridge);
  const ensureStateAccount = (accountId: string, displayName: string, provider = "pixiv") => {
    const trimmed = accountId.trim() || "guest";
    if (stateDomains.accountSync.view().active_account_id === trimmed) return;
    const switched = stateDomains.accountSync.switchTo(trimmed);
    if (!switched.ok) {
      stateDomains.accountSync.register(
        { account_id: trimmed, display_name: displayName || trimmed, provider },
        true,
      );
    }
  };
  // Single-source-of-truth projections from core/venire_state_core (NSH-44, ADR-0028).
  const bookmarkedIds = () => stateDomains.libraryGuard.view().bookmarked_ids;
  const keptIds = () => stateDomains.libraryGuard.view().kept_keys;
  const mutedTags = () => stateDomains.libraryGuard.view().muted_tags;
  const favoriteTags = signal<readonly string[]>([]);
  const tagMeaningNotice = signal<{ tag: string; summary: string } | null>(null);
  const followedArtists = signal<readonly string[]>([]);
  const watchLaterIds = signal<readonly string[]>([]);
  const translatedIds = signal<readonly string[]>([]);
  const activeDetailId = () => inspector.art()?.id ?? null;

  let feedSeq = 0;
  let booted = false;
  let disposed = false;
  let authEpoch = 0;
  let actionBinding: ReturnType<typeof detailActions.bind>;
  cleanup(() => {
    disposed = true;
    authEpoch++;
    feedSeq++;
    if (actionBinding?.active()) {
      actionBinding.dispose();
      sharedReactionsBridge.bindAccount(0);
    }
  });

  const persistStartupCache = () => {
    if (!backendReady()) return;
    const currentArtworks = artworks();
    const currentTags = trendingTags();
    if (currentArtworks.length === 0 && artworksByTab.size === 0 && currentTags.length === 0) return;
    const byTabSnapshot: Partial<Record<FeedTabKey, readonly LivePtiloArtwork[]>> = {};
    for (const [k, v] of artworksByTab.entries()) {
      if (v.length > 0) byTabSnapshot[k] = v;
    }
    void saveStartupCache({
      artworks: currentArtworks,
      artworksByTab: byTabSnapshot,
      trendingTags: currentTags,
      // shell.v2 has no account column. Never use it as a personal library.
      bookmarkedIds: [],
      followedArtists: [],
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
      const sourceId = !sourceLabel || sourceLabel === "Pixiv" || sourceLabel === "Pixiv Novel" ? undefined : sourceLabel.toLowerCase();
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

  const resetFeedForSiteSwitch = () => {
    feedSeq++;
    artworks.set([]);
    searchArtworksCache.set([]);
    feedError.set(null);
    feedSourceBadge.set("");
    feedLoading.set(false);
    auxiliaryError.set(null);
  };

  const loadFeed = (
    tab: FeedTabKey,
    opts?: { refresh?: boolean; restore?: boolean; onEnter?: boolean },
  ) => {
    if (!backendReady()) return;
    const siteCtx = deps.sharedStore.activeSiteContext();
    if (!siteCtx.isPixiv && !siteCtx.isMultiSource) {
      // Prevent Pixiv-only feed RPCs from leaking stale Pixiv items into Booru/CreatorArchive/standalone sites.
      resetFeedForSiteSwitch();
      return;
    }
    activeFeedTab = tab;
    const isRecommend = tab === "recommend";
    const isFollowing = tab === "following";
    const refresh = Boolean(opts?.refresh);
    const restore = Boolean(opts?.restore);
    const onEnter = Boolean(opts?.onEnter) && deps.sharedStore.recommendRefreshOnEnter();
    const isFollowingLoadMore =
      isFollowing && opts?.refresh === false && (Boolean(followingNextCursor) || Boolean(followingNovelNextCursor));

    // Instantly restore cached per-tab list on tab switch so UI never flashes or reloads from scratch.
    if (!refresh && !isFollowingLoadMore) {
      const cachedTabItems = artworksByTab.get(tab);
      if (cachedTabItems && cachedTabItems.length > 0) {
        artworks.set(cachedTabItems);
        if (loadedTabsInSession.has(tab) && !onEnter) {
          feedError.set(null);
          feedLoading.set(false);
          return;
        }
      }
    }

    const seq = ++feedSeq;
    feedLoading.set(true);
    feedError.set(null);

    const appendUnique = (
      prev: readonly LivePtiloArtwork[],
      next: readonly LivePtiloArtwork[],
    ): LivePtiloArtwork[] => {
      const seen = new Set(prev.map((a) => a.id));
      const merged = [...prev];
      for (const item of next) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      return merged;
    };

    if (isFollowing && refresh) {
      followingNextCursor = null;
      followingNovelNextCursor = null;
    }

    void fetchFeed(tab, FALLBACK_COVERS, {
      accountId: activeAccountId(),
      refresh,
      restore,
      onEnter,
      batchId: isRecommend && !refresh ? (recommendBatchId() ?? undefined) : undefined,
      cursor: isFollowing && !refresh ? followingNextCursor : undefined,
      novelCursor: isFollowing && !refresh ? followingNovelNextCursor : undefined,
    })
      .then((res) => {
        if (seq !== feedSeq) return;
        if (isRecommend) {
          if (res?.batchId) recommendBatchId.set(res.batchId);
          recommendHasLoaded.set(true);
        }
        let items = Array.isArray(res?.items) ? res.items : [];
        if (isFollowing && res?.sourceMethod !== "feed.walkthrough") {
          const nextIllusts = Array.isArray(res?.illustItems) ? res.illustItems : [];
          const nextNovels = Array.isArray(res?.novelItems) ? res.novelItems : [];
          followingIllustItems = refresh
            ? nextIllusts
            : appendUnique(followingIllustItems, nextIllusts);
          followingNovelItems = refresh
            ? nextNovels
            : appendUnique(followingNovelItems, nextNovels);
          followingNextCursor = res?.nextCursor ?? null;
          followingNovelNextCursor = res?.nextNovelCursor ?? null;
          items = mergeFollowingStreams(followingIllustItems, followingNovelItems);
        }
        if (items.length > 0) {
          artworksByTab.set(tab, items);
          loadedTabsInSession.add(tab);
          artworks.set(items);
          feedSourceBadge.set(`${res.sourceMethod || "feed"} · ${items.length} 项`);
          detailActions.hints(items);
          persistStartupCache();
          hydrateArtworkCovers(items, artworks, () => seq === feedSeq, () => {
            if (seq === feedSeq) {
              artworksByTab.set(tab, artworks());
              persistStartupCache();
            }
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
    const siteCtx = deps.sharedStore.activeSiteContext();
    if (!siteCtx.isPixiv && !siteCtx.isMultiSource) {
      resetFeedForSiteSwitch();
      return;
    }
    const feedKey = toFeedTabKey(tabId);
    const alreadyLoaded = feedKey ? loadedTabsInSession.has(feedKey) : false;
    if (feedKey) loadFeed(feedKey, opts);
    if (tabId === "following" && backendReady() && activeAccountId() > 0 && (!alreadyLoaded || opts?.refresh)) {
      auxiliaryError.set(null);
      const epoch = authEpoch;
      void fetchAuxiliaryRecommendations("artist", {
        accountId: activeAccountId(),
        refresh: Boolean(opts?.refresh),
        onEnter: deps.sharedStore.recommendedArtistsRefreshOnEnter(),
      }).catch((err) => {
        if (epoch !== authEpoch) return;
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
    androidStorageMode.set(androidPaths.storageMode ?? "uninitialized");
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

    // Hydrate the last persisted per-tab cache immediately so startup never flashes placeholder data.
    const startupEpoch = authEpoch;
    void fetchStartupCache().then((cached) => {
      if (!cached || disposed || startupEpoch !== authEpoch) return;
      if (cached.artworksByTab) {
        for (const [tabKey, list] of Object.entries(cached.artworksByTab)) {
          if (Array.isArray(list) && list.length > 0 && !artworksByTab.has(tabKey as FeedTabKey)) {
            artworksByTab.set(tabKey as FeedTabKey, list);
          }
        }
      }
      const initialList = artworksByTab.get(activeFeedTab) ?? cached.artworks;
      if (artworks().length === 0 && initialList.length > 0) {
        artworks.set(initialList);
        if (cached.feedSourceBadge) feedSourceBadge.set(cached.feedSourceBadge);
        if (cached.recommendBatchId) recommendBatchId.set(cached.recommendBatchId);
        hydrateArtworkCovers(initialList, artworks, () => startupEpoch === authEpoch);
      }
      if (trendingTags().length === 0 && cached.trendingTags.length > 0) {
        trendingTags.set(cached.trendingTags);
        hydrateTrendingCovers(cached.trendingTags);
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
      if (disposed || startupEpoch !== authEpoch) return;
      bindAuth(auth);
      const workspace = deps.sharedStore.activeWorkspaceId();
      if (isRossiWorkspaceId(workspace) || workspace.toLowerCase() === "telegram" || isXWorkspaceId(workspace)) {
        if (!deps.hasUserSelectedTab()) {
          deps.selectedNav.set(
            isRossiWorkspaceId(workspace)
              ? ROSSI_DEFAULT_TAB
              : isXWorkspaceId(workspace)
                ? X_DEFAULT_TAB
                : "tg:chats",
          );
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

    void dispatchRpc<{ tags?: unknown }>("tags.favorites.list")
      .then((res) => {
        if (Array.isArray(res?.tags)) {
          favoriteTags.set(res.tags.filter((t): t is string => typeof t === "string" && t.trim().length > 0));
        }
      })
      .catch(() => {});

    void dispatchRpc<{ tags?: unknown }>("mute.list")
      .then((res) => {
        if (Array.isArray(res?.tags)) {
          for (const tag of res.tags) {
            if (typeof tag === "string" && tag.trim().length > 0) {
              stateDomains.libraryGuard.addMutedTag(tag.trim());
            }
          }
        }
      })
      .catch(() => {});
  };

  const openDetail = (id: string, item?: LivePtiloArtwork, page = 0) => {
    if (item && item.id === id) externalDetailArtwork.set(item);
    if (typeof id !== "string" || id.trim().length === 0) return;
    const art = findArtworkById(id);
    if (art) inspector.open(art, backendReady(), undefined, page);
  };

  const actionFailed = () => feedError.set(tr("detail.action_failed"));

  const applyAction = ({action, key, selected}: ActionPatch) => {
    if (action === "bookmark" && bookmarkedIds().includes(key) !== selected) {
      stateDomains.libraryGuard.setBookmarked(key, selected);
    } else if (action === "keep" && keptIds().includes(key) !== selected) {
      stateDomains.libraryGuard.setKept(key, selected);
    } else if (action === "follow" && stateDomains.artistWorkspace.view().followed_artist_keys.includes(key) !== selected) {
      stateDomains.artistWorkspace.setFollow("pixiv", key.slice("pixiv:".length), selected);
    }
  };

  function bindAuth(auth: AuthStatusResult) {
    const account = auth.authenticated ? auth.activeAccount : null;
    const id = account?.userId ?? 0;
    const expired = !account && (Boolean(auth.activeAccount) || auth.totalAccounts > 0);
    const switching = !!actionBinding && activeAccountId() !== id;
    batch(() => {
      activeAccount.set(auth.activeAccount);
      authAuthenticated.set(!!account);
      authSessionExpired.set(expired);
      authLabel.set(account ? `Rust 原版后端 · ${account.userName || "已登录"}`
        : expired ? "Rust 原版后端 · 登录态已失效" : "Rust 原版后端 · 游客模式");
      if (actionBinding && !switching) return;
      if (switching) {
        authEpoch++;
        feedSeq++;
        inspector.close();
        externalDetailArtwork.set(null);
        artworks.set([]);
        searchArtworksCache.set([]);
        loadedTabsInSession.clear();
        artworksByTab.clear();
        followingIllustItems = [];
        followingNovelItems = [];
        followingNextCursor = followingNovelNextCursor = null;
        recommendBatchId.set(null);
        recommendHasLoaded.set(false);
        feedLoading.set(false);
        feedError.set(null);
        translatedIds.set([]);
        auxiliaryError.set(null);
        tagMeaningNotice.set(null);
      }
      // DetailPanel invalidates old tickets and returns rollbacks while the
      // previous account still owns LibraryGuard. Translation jobs live on.
      actionBinding = detailActions.bind({
        accountId:id, rpc:dispatchRpc, apply:applyAction, verify:refreshAccount,
        follow: names => followedArtists.set(names),
        later: ids => watchLaterIds.set(ids),
        failed:actionFailed,
        bookmarked: key => bookmarkedIds().includes(key),
        bookmarkPrefs: () => ({
          privateStar: deps.sharedStore.boolValue("bookmark.privateStar",
            deps.sharedStore.boolValue("bookmark.privateByDefault", false)),
          allowUnbookmark: deps.sharedStore.boolValue("bookmark.allowUnbookmark", true),
        }),
        refreshKeep: subjectKey => sharedReactionsBridge.hydrateSubjectFromBackend("artwork", subjectKey),
      });
      // ArtistWorkspace is global, unlike LibraryGuard.
      for (const key of stateDomains.artistWorkspace.view().followed_artist_keys) {
        if (key.startsWith("pixiv:")) stateDomains.artistWorkspace.setFollow("pixiv", key.slice(6), false);
      }
      followedArtists.set([]);
      watchLaterIds.set([]);
      activeAccountId.set(id);
      ensureStateAccount(id ? String(id) : "guest", account?.userName || account?.userAccount || "Guest",
        id ? "pixiv" : "local");
      const session = actionBinding;
      sharedReactionsBridge.bindAccount(activeAccountId(),
        (subjectKey:string, kept:boolean) => session?.reaction(subjectKey, kept),
        (subjectKey:string) => session?.autoBookmark(subjectKey));
      deps.onAccountReady?.(id);
      if (switching) triggerTabFeed(deps.selectedNav(), {refresh:true});
    });
  }

  // Verify the backend's actual session before a side effect, including when
  // another window has changed the active Pixiv account since startup.
  let authCheck: Promise<AuthStatusResult> | undefined;
  async function refreshAccount() {
    const previous = actionBinding;
    const auth = await (authCheck ??= fetchAuthStatus().finally(() => { authCheck = undefined; }));
    if (disposed || previous !== actionBinding) return false;
    if (auth.activeAccount?.userId !== activeAccount()?.userId || auth.authenticated !== authAuthenticated()
      || !previous || (auth.authenticated ? auth.activeAccount?.userId : 0) !== activeAccountId()) bindAuth(auth);
    return previous === actionBinding && !!previous?.active();
  }

  const handleToggleBookmark = (id: string, item?: LivePtiloArtwork) => {
    const art = item?.id === id ? item : findArtworkById(id);
    if (!art || !actionBinding?.active()) return actionFailed();
    return detailActions.run("bookmark", art, bookmarkedIds().includes(id));
  };

  const isArtistFollowed = (art: Pick<LivePtiloArtwork,"authorId">) =>
    art.authorId > 0 && stateDomains.artistWorkspace.view().followed_artist_keys.includes(`pixiv:${art.authorId}`);
  const handleToggleFollow = (art: LivePtiloArtwork) =>
    detailActions.run("follow", art, isArtistFollowed(art));
  const handleToggleKeep = (art: LivePtiloArtwork) =>
    detailActions.run("keep", art, keptIds().includes(art.id));
  const handleToggleWatchLater = (art: LivePtiloArtwork) =>
    detailActions.run("later", art, watchLaterIds().includes(art.id));

  const handleToggleTranslate = (art: LivePtiloArtwork) => {
    if (!art || typeof art.id !== "string" || art.id.trim().length === 0) return;
    toggleIn(translatedIds, art.id);
  };

  const normalizeCleanTag = (raw: string): string => raw.trim().replace(/^#+/, "").trim();

  const handleToggleFavoriteTag = (tag: string) => {
    const clean = normalizeCleanTag(tag);
    if (!clean) return;
    const prevList = favoriteTags();
    const wasFav = prevList.includes(clean);
    favoriteTags.set(wasFav ? prevList.filter((t) => t !== clean) : [...prevList, clean]);
    if (backendReady()) {
      void dispatchRpc<{ tags?: unknown }>("tags.favorites.toggle", { tag: clean })
        .then((res) => {
          if (Array.isArray(res?.tags)) {
            favoriteTags.set(res.tags.filter((t): t is string => typeof t === "string" && t.trim().length > 0));
          }
        })
        .catch(() => {
          favoriteTags.set(prevList);
        });
    }
  };

  const handleToggleMuteTag = (tag: string) => {
    const clean = normalizeCleanTag(tag);
    if (!clean) return;
    ensureStateAccount(activeAccountId() > 0 ? String(activeAccountId()) : "guest", activeAccount()?.userName || "Guest");
    const wasMuted = mutedTags().includes(clean);
    if (wasMuted) stateDomains.libraryGuard.removeMutedTag(clean);
    else stateDomains.libraryGuard.addMutedTag(clean);
    if (backendReady()) {
      void dispatchRpc(wasMuted ? "mute.tag.remove" : "mute.tag.add", { tag: clean })
        .catch(() => {
          if (wasMuted) stateDomains.libraryGuard.addMutedTag(clean);
          else stateDomains.libraryGuard.removeMutedTag(clean);
        });
    }
  };

  const handleInspectTagMeaning = (tag: string) => {
    const clean = normalizeCleanTag(tag);
    if (!clean) return;
    if (!backendReady()) {
      tagMeaningNotice.set({ tag: clean, summary: "离线模式下暂无法查询标签释义" });
      return;
    }
    const art = inspector.art();
    const site = (art?.sourceLabel || "pixiv").toLowerCase();
    void dispatchRpc<Record<string, unknown>>("tags.lookup", {
      site,
      tag: clean,
      locale: "zh-CN",
    })
      .then((res) => {
        const text =
          (typeof res?.description === "string" && res.description.trim()) ||
          (typeof res?.meaning === "string" && res.meaning.trim()) ||
          (typeof res?.translation === "string" && res.translation.trim()) ||
          (typeof res?.translated === "string" && res.translated.trim()) ||
          (typeof res?.label === "string" && res.label.trim()) ||
          "暂无更多释义";
        tagMeaningNotice.set({ tag: clean, summary: text });
      })
      .catch((err) => {
        tagMeaningNotice.set({
          tag: clean,
          summary: formatErrorMessage(err, "查询标签释义失败"),
        });
      });
  };

  const planAndApplyBatchTags = (tags: readonly string[], mode: "favorite" | "mute") => {
    const cleaned = Array.from(new Set(tags.map(normalizeCleanTag).filter(Boolean)));
    if (cleaned.length === 0) return;
    const applyLocal = (targets: readonly string[]) => {
      for (const t of targets) {
        if (mode === "favorite") {
          if (!favoriteTags().includes(t)) handleToggleFavoriteTag(t);
        } else {
          if (!mutedTags().includes(t)) handleToggleMuteTag(t);
        }
      }
    };
    if (!backendReady()) {
      applyLocal(cleaned);
      return;
    }
    const accountAtRequest = activeAccountId();
    void dispatchRpc<{toFavorite:string[];toMute:string[]}>("tags.plan_batch_actions", {
      selectedTags: cleaned,
      favoriteTags: [...favoriteTags()],
      mutedTags: [...mutedTags()],
    })
      .then(plan => {
        if (accountAtRequest === activeAccountId()) applyLocal(mode === "favorite" ? plan.toFavorite : plan.toMute);
      })
      .catch(() => { if (accountAtRequest === activeAccountId()) inspector.actionError.set(tr("detail.action_failed")); });
  };

  const handleBatchFavoriteTags = (tags: readonly string[]) => {
    planAndApplyBatchTags(tags, "favorite");
  };

  const handleBatchMuteTags = (tags: readonly string[]) => {
    planAndApplyBatchTags(tags, "mute");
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
    const epoch = authEpoch;
    const rawItems = await searchWorks(opts, FALLBACK_COVERS);
    if (epoch !== authEpoch) return [];
    const items = Array.isArray(rawItems) ? rawItems : [];
    detailActions.hints(items);
    searchArtworksCache.set(items);
    hydrateArtworkCovers(items, searchArtworksCache, () => epoch === authEpoch);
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
    stateDomains,
    stateRevision: stateBridge.revision,
    bookmarkedIds,
    followedArtists,
    keptIds,
    mutedTags,
    favoriteTags,
    tagMeaningNotice,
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
    resetFeedForSiteSwitch,
    bootOriginalRustBackend,
    refreshAccount,
    openDetail,
    openExternalDetail,
    closeDetail: inspector.close,
    handleToggleBookmark,
    isArtistFollowed,
    handleToggleFollow,
    handleToggleKeep,
    handleToggleWatchLater,
    handleToggleTranslate,
    handleToggleFavoriteTag,
    handleToggleMuteTag,
    handleInspectTagMeaning,
    handleBatchFavoriteTags,
    handleBatchMuteTags,
    handleToggleDetailTag: inspector.toggleTag,
    handleSearchRemote,
  };
}
