/**
 * NSH-32 Headless Regression Tests:
 * Verifies single-source-of-truth `~/.freya/` shared config hydration,
 * live write-back to original Rust backend RPCs (`settings.*`, `workspace.*`),
 * dynamic desktop/mobile Tab & TopBar resolution, site-scoped workspace dock layouts,
 * and `recommendation_history.feed` + `browsing.*` auto-refresh behavior.
 */

import { expect, test } from "nsh/test";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "./src/freyaSharedStore";
import {
  fetchAuxiliaryRecommendations,
  fetchFeed,
  normalizeWorkspaceRecord,
  type WorkspaceRegistryPayload,
  type WorkspaceSessionSnapshot,
} from "./src/ptiloBackend";

function buildMockBackend(initial?: {
  settings?: Record<string, unknown>;
  workspaces?: WorkspaceRegistryPayload;
  sessions?: Record<string, WorkspaceSessionSnapshot>;
}) {
  let settingsSnapshot: Record<string, unknown> = initial?.settings ?? {
    appearance: {
      themeMode: "dark",
      themePackId: "material_3_expressive",
    },
    navigation: {
      sidebarExpanded: false,
      dockTabOrder: ["recommend", "discover", "following", "search", "me", "settings"],
      dockHiddenTabs: ["ranking", "library", "keep", "watchLater", "quickReview", "stats", "downloads"],
      mobileDockTabOrder: ["recommend", "discover", "following", "me"],
      mobileDockHiddenTabs: ["ranking", "search", "library", "settings"],
      topBarCustomization: {
        default: {
          showSearchBox: true,
          mergeHeaderRows: true,
          tabDisplayMode: "compact",
          topBarActions: [],
          pageActions: [],
        },
        pages: {
          recommend: {
            showSearchBox: false,
            mergeHeaderRows: true,
            tabDisplayMode: "expanded",
            topBarActions: [{ id: "search", placement: "hidden" }],
            pageActions: [],
          },
        },
      },
      siteDockLayouts: {
        danbooru: {
          dockTabOrder: ["discover", "search", "library"],
          dockHiddenTabs: ["recommend", "following", "ranking"],
          mobileDockTabOrder: ["discover", "search"],
          mobileDockHiddenTabs: ["recommend", "following", "me"],
        },
      },
    },
    browsing: {
      autoLoadMoreRecommendations: false,
      recommendedArtistsRefreshOnEnter: false,
      recommendRefreshOnEnter: false,
    },
  };

  const ptiloWs = normalizeWorkspaceRecord({
    id: "ptilo",
    name: "Ptilo",
    icon: "PT",
    subtitle: "Pixiv 独立空间",
    providers: [{ providerId: "pixiv", instanceId: "pixiv", enabled: true }],
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "PIXIV_FOLLOWING", "PIXIV_RANKING"],
    navigation: { visibleTabNames: [], homeTabName: "RECOMMEND" },
    preferences: { accentColorArgb: 0xff3186ff },
    builtIn: true,
    pinned: true,
  });

  const danbooruWs = normalizeWorkspaceRecord({
    id: "danbooru",
    name: "Danbooru",
    icon: "DB",
    subtitle: "Danbooru 单站",
    providers: [{ providerId: "booru", instanceId: "danbooru", enabled: true }],
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION"],
    navigation: { visibleTabNames: ["DISCOVER", "SEARCH", "LIBRARY"], homeTabName: "DISCOVER" },
    preferences: { accentColorArgb: 0xff00b853 },
    builtIn: true,
    pinned: true,
  });

  let workspaceState: WorkspaceRegistryPayload = initial?.workspaces ?? {
    activeWorkspaceId: "ptilo",
    workspaces: [ptiloWs, danbooruWs],
    orderedWorkspaces: [ptiloWs, danbooruWs],
    categoryOrder: ["pixiv", "booru"],
    hiddenSiteKeys: [],
  };

  const sessionMap: Record<string, WorkspaceSessionSnapshot> = {
    ptilo: { activeTab: "following" },
    danbooru: { activeTab: "search" },
    ...(initial?.sessions ?? {}),
  };

  const calls: { method: string; args: unknown }[] = [];

  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot(includeAccount = false) {
      calls.push({ method: "settings.export", args: { includeAccount } });
      return JSON.parse(JSON.stringify(settingsSnapshot));
    },
    async fetchSetting(key: string) {
      calls.push({ method: "settings.get", args: { key } });
      return null;
    },
    async saveSetting(key: string, value: unknown) {
      calls.push({ method: "settings.set", args: { key, value } });
    },
    async fetchWorkspaces() {
      calls.push({ method: "workspace.list", args: {} });
      return workspaceState;
    },
    async switchWorkspace(workspaceId: string) {
      calls.push({ method: "workspace.switch", args: { workspaceId } });
      workspaceState = { ...workspaceState, activeWorkspaceId: workspaceId };
      return workspaceState;
    },
    async fetchWorkspaceSession(workspaceId: string) {
      calls.push({ method: "workspace.session.get", args: { workspaceId } });
      return sessionMap[workspaceId] ?? {};
    },
    async saveWorkspaceSession(workspaceId: string, snapshot: WorkspaceSessionSnapshot) {
      calls.push({ method: "workspace.session.save", args: { workspaceId, snapshot } });
      sessionMap[workspaceId] = snapshot;
    },
  };

  return {
    adapter,
    calls,
    setSettingsSnapshot(next: Record<string, unknown>) {
      settingsSnapshot = next;
    },
    getSession(workspaceId: string) {
      return sessionMap[workspaceId];
    },
  };
}

test("NSH-32 AC#1 & AC#2: hydrates ~/.freya/ config, workspaces & session, and dynamically updates tabs/theme", async () => {
  const mock = buildMockBackend();
  const store = createFreyaSharedStore(mock.adapter);

  const hydrated = await store.hydrate();

  // Pixiv workspace normalizes legacy Ptilo/PT to Pixiv/PX
  expect(hydrated.workspace.id).toBe("ptilo");
  expect(hydrated.workspace.name).toBe("Pixiv");
  expect(hydrated.workspace.icon).toBe("PX");
  // Restores startup tab from workspace.session.get ("following") rather than hardcoded "discover"
  expect(hydrated.startupTab).toBe("following");
  expect(store.isDark()).toBe(true);
  expect(store.sidebarExpanded()).toBe(false);

  // Desktop tabs strictly reflect ~/.freya/ dockTabOrder + dockHiddenTabs
  const desktopIds = store.resolveDesktopDestinations().map((d) => d.id);
  expect(desktopIds).toEqual(["recommend", "discover", "following", "search", "me", "settings", "wulfperl"]);
  expect(desktopIds).not.toContain("ranking");
  expect(desktopIds).not.toContain("library");

  // Mobile tabs strictly reflect ~/.freya/ mobileDockTabOrder + mobileDockHiddenTabs
  const mobileIds = store.resolveMobileDockTabs().map((d) => d.id);
  expect(mobileIds).toEqual(["recommend", "discover", "following", "me", "wulfperl"]);
  expect(mobileIds).not.toContain("search");

  // TopBar customization reflects page override for recommend
  const recTopBar = store.resolveTopBarConfigForPage("recommend");
  expect(recTopBar.showSearchBox).toBe(false);
  expect(recTopBar.tabDisplayMode).toBe("expanded");

  // Dynamically mutate ~/.freya/ config (simulating Flutter or external edit) and re-hydrate
  mock.setSettingsSnapshot({
    appearance: { themeMode: "light", themePackId: "venire_energy" },
    navigation: {
      sidebarExpanded: true,
      dockTabOrder: ["ranking", "recommend", "search"],
      dockHiddenTabs: ["discover", "following", "me", "settings", "library", "keep", "watchLater", "quickReview", "stats", "downloads"],
      mobileDockTabOrder: ["ranking", "recommend", "search"],
      mobileDockHiddenTabs: ["discover", "following", "me", "wulfperl"],
    },
    browsing: {
      autoLoadMoreRecommendations: true,
      recommendedArtistsRefreshOnEnter: true,
      recommendRefreshOnEnter: true,
    },
  });

  await store.hydrate();

  expect(store.isDark()).toBe(false);
  expect(store.uiThemeStyle()).toBe("energy");
  expect(store.sidebarExpanded()).toBe(true);
  expect(store.resolveDesktopDestinations().map((d) => d.id)).toEqual(["ranking", "recommend", "search", "wulfperl"]);
  expect(store.resolveMobileDockTabs().map((d) => d.id)).toEqual(["ranking", "recommend", "search"]);
  expect(store.autoLoadMoreRecommendations()).toBe(true);
  expect(store.recommendedArtistsRefreshOnEnter()).toBe(true);
  expect(store.recommendRefreshOnEnter()).toBe(true);
});

test("NSH-32 AC#1 & AC#2: writes settings/session directly back to Rust backend and applies site-scoped dock layouts", async () => {
  const mock = buildMockBackend();
  const store = createFreyaSharedStore(mock.adapter);
  await store.hydrate();

  await store.setDarkMode(false);
  await store.setSidebarExpanded(true);
  await store.saveSession("ptilo", { activeTab: "recommend" });

  expect(store.isDark()).toBe(false);
  expect(store.sidebarExpanded()).toBe(true);
  expect(mock.calls.some((c) => c.method === "settings.set" && (c.args as { key: string; value: unknown }).key === "appearance.themeMode" && (c.args as { value: unknown }).value === "light")).toBe(true);
  expect(mock.calls.some((c) => c.method === "settings.set" && (c.args as { key: string; value: unknown }).key === "navigation.sidebarExpanded" && (c.args as { value: unknown }).value === true)).toBe(true);
  expect(mock.getSession("ptilo")?.activeTab).toBe("recommend");

  // Switch to non-ptilo workspace ("danbooru") and verify site-scoped dock layout + session restoration
  const switched = await store.switchActiveWorkspace("danbooru", { activeTab: "recommend" });
  expect(switched.workspace.id).toBe("danbooru");
  expect(switched.targetTab).toBe("search");
  expect(store.resolveDesktopDestinations().map((d) => d.id)).toEqual(["discover", "search", "library", "wulfperl"]);
  expect(store.resolveMobileDockTabs().map((d) => d.id)).toEqual(["discover", "search", "wulfperl"]);
});

test("NSH-32 AC#3: recommend feed dispatches recommendation_history.feed (never feed.home) and honors auto-refresh flags", async () => {
  const rpcCalls: { method: string; params?: Record<string, unknown> }[] = [];
  const mockRpc = async <T = unknown>(method: string, params?: Record<string, unknown>): Promise<T> => {
    rpcCalls.push({ method, params });
    if (method === "recommendation_history.feed") {
      return {
        batchId: "batch-2026-12-27",
        nextOffset: 30,
        hasCloudPlaceholders: true,
        items: [
          { __cloudPlaceholder: true, id: 999999, title: "Cloud Placeholder" },
          {
            id: 123456,
            title: "历史批次恢复作品",
            authorId: 42,
            authorName: "测试画师",
            totalBookmarks: 888,
            previewUrl: "",
            pageCount: 1,
          },
        ],
      } as T;
    }
    return { items: [] } as T;
  };

  // Restore history batch with recommendRefreshOnEnter = false (no forced refresh)
  const restored = await fetchFeed(
    "recommend",
    ["fallback-cover"],
    { accountId: 1001, restore: true, onEnter: false, refresh: false },
    mockRpc,
  );

  expect(restored.sourceMethod).toBe("recommendation_history.feed");
  expect(restored.batchId).toBe("batch-2026-12-27");
  expect(restored.nextCursor).toBe("ptilo:local-history:30");
  // Filters out cloud placeholders
  expect(restored.items.length).toBe(1);
  expect(restored.items[0].illustId).toBe(123456);
  expect(rpcCalls[0].method).toBe("recommendation_history.feed");
  expect(rpcCalls[0].params?.recommendationType).toBe("illust");
  expect(rpcCalls[0].params?.refresh).toBe(false);
  expect(rpcCalls[0].params?.onEnter).toBe(false);
  expect(rpcCalls.some((c) => c.method === "feed.home")).toBe(false);

  // Auxiliary artist recommendation honors recommendedArtistsRefreshOnEnter = true
  await fetchAuxiliaryRecommendations(
    "artist",
    { accountId: 1001, onEnter: true },
    mockRpc,
  );
  const artistCall = rpcCalls[rpcCalls.length - 1];
  expect(artistCall.method).toBe("recommendation_history.feed");
  expect(artistCall.params?.recommendationType).toBe("artist");
  expect(artistCall.params?.onEnter).toBe(true);
});
