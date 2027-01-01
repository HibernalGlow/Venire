// NSH workbench host for the standalone X workspace (Flutter PtiloXPage parity).
import { effect, signal, View } from "nsh";
import {
  Tree__PtiloXFeedViews__buildTimelineTab,
  type XFeedLayoutMode,
  type XFeedPostItem,
} from "../../packages/venire-ui/src/components/x/ptilo_x_feed";
import {
  Tree__PtiloXPageState_build,
  type PtiloXSectionId,
} from "../../packages/venire-ui/src/components/x/ptilo_x_page";
import {
  Tree__PtiloXSections__buildOverviewTab,
  Tree__PtiloXSections__buildSearchTab,
  type XCapabilityItem,
  type XSearchMode,
  type XSearchProduct,
  type XUserResultItem,
} from "../../packages/venire-ui/src/components/x/ptilo_x_sections";
import { Tree__XDmViewState_build } from "../../packages/venire-ui/src/components/x/ui/x_dm_view";
import { Tree_XListsView_build } from "../../packages/venire-ui/src/components/x/ui/x_lists_view";
import { Tree_XNotificationsView_build } from "../../packages/venire-ui/src/components/x/ui/x_notifications_view";
import { Tree__XUserProfileViewState_build } from "../../packages/venire-ui/src/components/x/ui/x_user_profile_view";
import {
  fetchXCapabilities,
  fetchXTimeline,
  fetchXUserProfile,
  fetchXUserTimeline,
  importXSessionBrowserJson,
  importXSessionFromBrowser,
  openXBrowserLogin,
  readLocalXSessionRef,
  revokeXSession,
  searchXPosts,
  type XUserProfileResult,
} from "./xClient";

export interface XWorkspaceHostProps {
  readonly activeSection: () => PtiloXSectionId;
  readonly compact: boolean;
  readonly backendReady: () => boolean;
  readonly onSelectSection: (section: PtiloXSectionId) => void;
  readonly onOpenSettings: () => void;
}

export function XWorkspaceHost(props: XWorkspaceHostProps) {
  const sessionRef = signal<string | null>(null);
  const available = signal(false);
  const authenticated = signal(false);
  const hasSession = signal(false);
  const transport = signal<string | undefined>(undefined);
  const accountId = signal<string | undefined>(undefined);
  const accountName = signal<string | undefined>(undefined);
  const accountHandle = signal<string | undefined>(undefined);
  const accountDescription = signal<string | undefined>(undefined);
  const capabilities = signal<readonly XCapabilityItem[]>([]);
  const cookieInput = signal("");

  const busy = signal(false);
  const errorCode = signal<string | null>(null);
  const notice = signal<string | null>(null);
  const layoutMode = signal<XFeedLayoutMode>("stream");

  // Timelines
  const homeItems = signal<readonly XFeedPostItem[]>([]);
  const homeCursor = signal<string | null>(null);
  const homeLoaded = signal(false);
  const followingItems = signal<readonly XFeedPostItem[]>([]);
  const followingCursor = signal<string | null>(null);
  const followingLoaded = signal(false);

  // Search
  const searchMode = signal<XSearchMode>("posts");
  const searchProduct = signal<XSearchProduct>("Top");
  const searchQuery = signal("");
  const searchCompleted = signal(false);
  const searchHistory = signal<readonly string[]>([]);
  const searchPosts = signal<readonly XFeedPostItem[]>([]);
  const searchUsers = signal<readonly XUserResultItem[]>([]);
  const searchCursor = signal<string | null>(null);

  // Account timeline preview
  const profileItems = signal<readonly XFeedPostItem[]>([]);
  const profileLoaded = signal(false);
  const profileHasMore = signal(false);

  // Inline user profile overlay
  const viewingUser = signal<XUserProfileResult | null>(null);
  const viewingUserTab = signal("posts");
  const viewingUserPosts = signal<readonly XFeedPostItem[]>([]);
  const viewingUserCursor = signal<string | null>(null);
  const viewingUserLoading = signal(false);

  // Secondary views state
  const notifTab = signal<"all" | "mentions">("all");

  const loadCapabilities = async () => {
    const ref = sessionRef() ?? (await readLocalXSessionRef());
    if (ref) sessionRef.set(ref);
    const caps = await fetchXCapabilities(ref);
    available.set(caps.available);
    authenticated.set(caps.authenticated);
    hasSession.set(caps.hasSession);
    transport.set(caps.transport);
    accountId.set(caps.accountId);
    accountName.set(caps.accountName);
    accountHandle.set(caps.accountHandle);
    accountDescription.set(caps.accountDescription);
    capabilities.set(caps.capabilities);
    if (caps.errorCode && !caps.authenticated) {
      errorCode.set(caps.errorCode);
    }
    return caps;
  };

  const loadTimeline = async (feed: "home" | "following", append = false, preferCache = false) => {
    const cursor = append
      ? feed === "home"
        ? homeCursor()
        : followingCursor()
      : null;
    busy.set(true);
    if (!append) errorCode.set(null);
    const result = await fetchXTimeline(feed, {
      sessionRef: sessionRef(),
      cursor,
      limit: 40,
      preferCache: !append && preferCache,
    });
    busy.set(false);
    if (feed === "home") {
      homeItems.set(append ? [...homeItems(), ...result.items] : result.items);
      homeCursor.set(result.nextCursor ?? null);
      homeLoaded.set(true);
    } else {
      followingItems.set(
        append ? [...followingItems(), ...result.items] : result.items,
      );
      followingCursor.set(result.nextCursor ?? null);
      followingLoaded.set(true);
    }
    if (result.fromCache) {
      notice.set("当前展示本地缓存数据");
    } else if (!append) {
      notice.set(null);
    }
    if (result.errorCode && !result.fromCache) {
      errorCode.set(result.errorCode);
    } else if (!result.errorCode) {
      errorCode.set(null);
    }
  };

  const runSearch = async (append = false) => {
    const q = searchQuery().trim();
    if (!q) return;
    if (searchMode() === "users") {
      notice.set("用户搜索暂未接入远端接口，可切换到“帖子”或“用户时间线”");
      searchCompleted.set(true);
      return;
    }
    busy.set(true);
    errorCode.set(null);
    const cursor = append ? searchCursor() : null;
    if (searchMode() === "timeline") {
      const result = await fetchXUserTimeline(q.replace(/^@/, ""), {
        sessionRef: sessionRef(),
        cursor,
        limit: 40,
      });
      busy.set(false);
      searchPosts.set(append ? [...searchPosts(), ...result.items] : result.items);
      searchCursor.set(result.nextCursor ?? null);
      searchCompleted.set(true);
      if (result.errorCode) errorCode.set(result.errorCode);
      if (result.fromCache) notice.set("当前展示本地缓存数据");
      return;
    }
    const result = await searchXPosts(q, {
      sessionRef: sessionRef(),
      product: searchProduct(),
      cursor,
      limit: 40,
    });
    busy.set(false);
    searchPosts.set(append ? [...searchPosts(), ...result.items] : result.items);
    searchCursor.set(result.nextCursor ?? null);
    searchCompleted.set(true);
    const prevHist = searchHistory().filter((item) => item !== q);
    searchHistory.set([q, ...prevHist].slice(0, 12));
    if (result.errorCode) errorCode.set(result.errorCode);
    if (result.fromCache) notice.set("当前展示本地缓存数据");
  };

  const openAuthorProfile = async (post: XFeedPostItem) => {
    const handle = post.authorHandle;
    const uid = post.authorId;
    if (!uid && !handle) return;
    viewingUserLoading.set(true);
    viewingUserTab.set("posts");
    viewingUser.set({
      userId: uid,
      displayName: post.authorName ?? handle ?? uid ?? "",
      handle: handle?.replace(/^@/, "") ?? "",
      fromCache: false,
    });
    const prof = await fetchXUserProfile({
      userId: uid,
      handle,
      sessionRef: sessionRef(),
    });
    if (prof) viewingUser.set(prof);
    const targetId = prof?.userId ?? uid;
    if (targetId) {
      const tl = await fetchXUserTimeline(targetId, {
        sessionRef: sessionRef(),
        tab: "posts",
        limit: 40,
      });
      viewingUserPosts.set(tl.items);
      viewingUserCursor.set(tl.nextCursor ?? null);
    }
    viewingUserLoading.set(false);
  };

  const loadAccountTimeline = async () => {
    const uid = accountId();
    if (!uid) return;
    busy.set(true);
    const tl = await fetchXUserTimeline(uid, {
      sessionRef: sessionRef(),
      tab: "posts",
      limit: 30,
    });
    busy.set(false);
    profileItems.set(tl.items);
    profileLoaded.set(true);
    profileHasMore.set(Boolean(tl.nextCursor));
  };

  const handleRefresh = () => {
    const sec = props.activeSection();
    if (sec === "home") void loadTimeline("home", false);
    else if (sec === "following") void loadTimeline("following", false);
    else if (sec === "search") void runSearch(false);
    else if (sec === "account") {
      void loadCapabilities().then(() => loadAccountTimeline());
    } else {
      void loadCapabilities();
    }
  };

  // Bootstrap capabilities + current section cache/feed whenever backend is ready.
  let bootstrapped = false;
  effect(() => {
    if (!props.backendReady()) return;
    const sec = props.activeSection();
    if (!bootstrapped) {
      bootstrapped = true;
      void loadCapabilities().then(() => {
        if (sec === "home" && !homeLoaded()) void loadTimeline("home", false, true);
        else if (sec === "following" && !followingLoaded()) void loadTimeline("following", false, true);
        else if (sec === "account") void loadAccountTimeline();
      });
      return;
    }
    if (sec === "home" && !homeLoaded()) void loadTimeline("home", false, true);
    else if (sec === "following" && !followingLoaded()) void loadTimeline("following", false, true);
  });

  const renderSectionBody = () => {
    const profile = viewingUser();
    if (profile) {
      return (
        <Tree__XUserProfileViewState_build
          userId={profile.userId}
          displayName={profile.displayName}
          handle={profile.handle}
          bio={profile.bio}
          avatarUrl={profile.avatarUrl}
          bannerUrl={profile.bannerUrl}
          verified={profile.verified}
          followed={profile.followed}
          followersCount={profile.followersCount}
          followingCount={profile.followingCount}
          postsCount={profile.postsCount}
          embedded={false}
          loading={viewingUserLoading()}
          activeTab={viewingUserTab()}
          posts={viewingUserPosts()}
          hasMore={Boolean(viewingUserCursor())}
          onBack={() => viewingUser.set(null)}
          onRefresh={() => {
            if (!profile.userId) return;
            viewingUserLoading.set(true);
            void fetchXUserTimeline(profile.userId, {
              sessionRef: sessionRef(),
              tab: viewingUserTab(),
              limit: 40,
            }).then((tl) => {
              viewingUserPosts.set(tl.items);
              viewingUserCursor.set(tl.nextCursor ?? null);
              viewingUserLoading.set(false);
            });
          }}
          onSelectTab={(tab) => {
            viewingUserTab.set(tab);
            if (!profile.userId) return;
            viewingUserLoading.set(true);
            void fetchXUserTimeline(profile.userId, {
              sessionRef: sessionRef(),
              tab,
              limit: 40,
            }).then((tl) => {
              viewingUserPosts.set(tl.items);
              viewingUserCursor.set(tl.nextCursor ?? null);
              viewingUserLoading.set(false);
            });
          }}
          onLoadMore={() => {
            if (!profile.userId || !viewingUserCursor()) return;
            void fetchXUserTimeline(profile.userId, {
              sessionRef: sessionRef(),
              tab: viewingUserTab(),
              cursor: viewingUserCursor(),
              limit: 40,
            }).then((tl) => {
              viewingUserPosts.set([...viewingUserPosts(), ...tl.items]);
              viewingUserCursor.set(tl.nextCursor ?? null);
            });
          }}
        />
      );
    }

    const sec = props.activeSection();
    if (sec === "home" || sec === "following") {
      const isHome = sec === "home";
      return (
        <Tree__PtiloXFeedViews__buildTimelineTab
          feedName={isHome ? "home" : "following"}
          items={isHome ? homeItems() : followingItems()}
          accountHandle={accountHandle() ?? null}
          hasSession={hasSession()}
          canLoad={true}
          available={available()}
          busy={busy()}
          hasMore={Boolean(isHome ? homeCursor() : followingCursor())}
          layoutMode={layoutMode()}
          errorCode={errorCode()}
          notice={notice()}
          onChangeMode={(mode) => layoutMode.set(mode)}
          onRefresh={() => void loadTimeline(isHome ? "home" : "following", false)}
          onLoadMore={() => void loadTimeline(isHome ? "home" : "following", true)}
          onOpenAuthor={(post) => void openAuthorProfile(post)}
        />
      );
    }
    if (sec === "search") {
      return (
        <Tree__PtiloXSections__buildSearchTab
          available={available()}
          authenticated={authenticated()}
          hasSession={hasSession()}
          busy={busy()}
          errorCode={errorCode()}
          notice={notice()}
          mode={searchMode()}
          product={searchProduct()}
          query={searchQuery()}
          queryCompleted={searchCompleted()}
          history={searchHistory()}
          postResults={searchPosts()}
          userResults={searchUsers()}
          hasMore={Boolean(searchCursor())}
          layoutMode={layoutMode()}
          onModeChange={(m) => searchMode.set(m)}
          onProductChange={(p) => searchProduct.set(p)}
          onQueryChange={(q) => searchQuery.set(q)}
          onSubmit={() => void runSearch(false)}
          onLoadMore={() => void runSearch(true)}
          onSelectHistory={(term) => {
            searchQuery.set(term);
            void runSearch(false);
          }}
          onRemoveHistory={(term) =>
            searchHistory.set(searchHistory().filter((item) => item !== term))
          }
          onClearHistory={() => searchHistory.set([])}
          onChangeLayoutMode={(mode) => layoutMode.set(mode)}
        />
      );
    }
    if (sec === "notifications") {
      return (
        <Tree_XNotificationsView_build
          items={[]}
          activeTab={notifTab()}
          errorCode={errorCode() ?? undefined}
          onTabChange={(tab) => notifTab.set(tab)}
          onRefresh={handleRefresh}
        />
      );
    }
    if (sec === "lists") {
      return (
        <Tree_XListsView_build
          lists={[]}
          errorCode={errorCode() ?? undefined}
          onRefresh={handleRefresh}
        />
      );
    }
    if (sec === "dm") {
      return (
        <Tree__XDmViewState_build
          rooms={[]}
          loading={busy()}
          onRefreshRooms={handleRefresh}
        />
      );
    }
    return (
      <Tree__PtiloXSections__buildOverviewTab
        available={available()}
        authenticated={authenticated()}
        hasSession={hasSession()}
        transport={transport()}
        busy={busy()}
        errorCode={errorCode()}
        notice={notice()}
        accountName={accountName()}
        accountHandle={accountHandle()}
        accountDescription={accountDescription()}
        capabilities={capabilities()}
        profileItems={profileItems()}
        profileLoaded={profileLoaded()}
        profileHasMore={profileHasMore()}
        layoutMode={layoutMode()}
        cookieInput={cookieInput()}
        onCookieInputChange={(next) => cookieInput.set(next)}
        onOpenBrowser={() => {
          void openXBrowserLogin().then((res) => {
            if (!res.ok) errorCode.set(res.errorCode ?? "X_BROWSER_OPEN_FAILED");
            else notice.set("已在系统浏览器打开 X 登录页");
          });
        }}
        onImportFromBrowser={() => {
          busy.set(true);
          void importXSessionFromBrowser().then((res) => {
            busy.set(false);
            if (!res.ok) {
              errorCode.set(res.errorCode ?? "X_SESSION_IMPORT_FAILED");
              return;
            }
            if (res.sessionRef) sessionRef.set(res.sessionRef);
            notice.set(res.browser ? `已从 ${res.browser} 导入会话` : "已导入浏览器会话");
            void loadCapabilities().then(() => loadTimeline("home", false));
          });
        }}
        onImportSession={() => {
          const json = cookieInput().trim();
          if (!json) return;
          busy.set(true);
          void importXSessionBrowserJson(json).then((res) => {
            busy.set(false);
            if (!res.ok) {
              errorCode.set(res.errorCode ?? "X_SESSION_IMPORT_FAILED");
              return;
            }
            cookieInput.set("");
            if (res.sessionRef) sessionRef.set(res.sessionRef);
            notice.set("已导入 Cookie 会话");
            void loadCapabilities().then(() => loadTimeline("home", false));
          });
        }}
        onRevokeSession={() => {
          busy.set(true);
          void revokeXSession(sessionRef()).then((res) => {
            busy.set(false);
            if (!res.ok) {
              errorCode.set(res.errorCode ?? "X_REVOKE_FAILED");
              return;
            }
            sessionRef.set(null);
            authenticated.set(false);
            hasSession.set(false);
            homeItems.set([]);
            followingItems.set([]);
            profileItems.set([]);
            notice.set("已退出并清除本地 X 会话缓存");
          });
        }}
        onRefreshProfile={() => void loadAccountTimeline()}
        onChangeMode={(mode) => layoutMode.set(mode)}
      />
    );
  };

  return (
    <View
      class="flex-1 min-w-0 min-h-0"
      style={{ flex: 1, width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
    >
      <Tree__PtiloXPageState_build
        activeSection={props.activeSection()}
        compact={props.compact}
        embedded={false}
        showSidebar={false}
        showMobileSectionSwitch={false}
        showTopBar={!viewingUser()}
        dataSourceReady={true}
        busy={busy()}
        available={available()}
        authenticated={authenticated()}
        accountHandle={accountHandle() ?? null}
        errorCode={errorCode()}
        notice={notice()}
        onSelectSection={(sec) => {
          viewingUser.set(null);
          props.onSelectSection(sec);
        }}
        onRefresh={handleRefresh}
        onRetry={handleRefresh}
        onOpenSettings={props.onOpenSettings}
        onDismissFeedback={() => {
          errorCode.set(null);
          notice.set(null);
        }}
        bodySlot={
          <View style={{ flex: 1, width: "100%", minHeight: 0 }}>
            {renderSectionBody()}
          </View>
        }
      />
    </View>
  );
}
