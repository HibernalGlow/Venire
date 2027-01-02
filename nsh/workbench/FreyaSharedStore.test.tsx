import { expect, test } from "nsh/test";
import {
  createFreyaSharedStore,
  type FreyaBackendAdapter,
} from "./src/freyaSharedStore";
import {
  normalizeWorkspaceRecord,
  type WorkspaceDefRecord,
  type WorkspaceSessionSnapshot,
} from "./src/ptiloBackend";

function buildDefaultWorkspaces(): {
  ptiloWs: WorkspaceDefRecord;
  wallhavenWs: WorkspaceDefRecord;
  minimalWs: WorkspaceDefRecord;
} {
  const ptiloWs = normalizeWorkspaceRecord({
    id: "ptilo",
    name: "Pixiv",
    icon: "PX",
    subtitle: "Pixiv 独立空间",
    badgeText: "主站",
    providers: [{ providerId: "pixiv", instanceId: "pixiv", enabled: true }],
    features: [
      "GALLERY",
      "DETAIL",
      "SEARCH",
      "COLLECTION",
      "DOWNLOAD",
      "PIXIV_FOLLOWING",
      "PIXIV_RANKING",
    ],
    navigation: { visibleTabNames: [], homeTabName: "FOLLOWING" },
    preferences: { accentColorArgb: 0xff3186ff },
    builtIn: true,
    pinned: true,
  });

  const wallhavenWs = normalizeWorkspaceRecord({
    id: "wallhaven",
    name: "Wallhaven",
    icon: "WH",
    subtitle: "壁纸空间",
    badgeText: "4K",
    providers: [{ providerId: "wallhaven", instanceId: "wallhaven", enabled: true }],
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "DOWNLOAD"],
    navigation: { visibleTabNames: [], homeTabName: "RECOMMEND" },
    preferences: { accentColorArgb: 0xff2e6f5e },
    builtIn: false,
    pinned: true,
  });

  const minimalWs = normalizeWorkspaceRecord({
    id: "minimal",
    name: "Minimal",
    icon: "MN",
    subtitle: "受限空间",
    providers: [{ providerId: "danbooru", instanceId: "danbooru", enabled: true }],
    features: [],
    navigation: { visibleTabNames: ["SEARCH", "DISCOVER"], homeTabName: "RANKING" },
    preferences: { accentColorArgb: 0xff9c4146 },
    builtIn: false,
    pinned: false,
  });

  return { ptiloWs, wallhavenWs, minimalWs };
}

function createMockAdapter(
  initialSnapshot: Record<string, unknown> = {},
  initialSession: WorkspaceSessionSnapshot = {},
  options?: {
    workspaces?: WorkspaceDefRecord[];
    orderedWorkspaces?: WorkspaceDefRecord[];
    activeWorkspaceId?: string;
    sessionsByWorkspace?: Record<string, WorkspaceSessionSnapshot>;
    failExport?: boolean;
    failFetchWorkspaces?: boolean;
    failSwitchWorkspace?: boolean;
    failFetchSession?: boolean;
    failSaveSession?: boolean;
  },
) {
  const { ptiloWs, wallhavenWs, minimalWs } = buildDefaultWorkspaces();
  const wsList = options?.workspaces ?? [ptiloWs];
  const orderedList = options?.orderedWorkspaces ?? wsList;
  const savedSettings: Array<{ key: string; value: unknown }> = [];
  const savedSessions: Array<{ workspaceId: string; snapshot: WorkspaceSessionSnapshot }> = [];
  const sessionStore: Record<string, WorkspaceSessionSnapshot> = {
    ...(options?.sessionsByWorkspace ?? {}),
  };
  let currentActiveId = options?.activeWorkspaceId ?? wsList[0]?.id ?? "ptilo";
  if (!(currentActiveId in sessionStore)) {
    sessionStore[currentActiveId] = { ...initialSession };
  }

  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() {
      if (options?.failExport) throw new Error("settings export offline");
      return { ...initialSnapshot };
    },
    async fetchSetting() {
      return null;
    },
    async saveSetting(key, value) {
      savedSettings.push({ key, value });
    },
    async fetchWorkspaces() {
      if (options?.failFetchWorkspaces) throw new Error("workspace list offline");
      return {
        workspaces: wsList,
        orderedWorkspaces: orderedList,
        activeWorkspaceId: currentActiveId,
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async switchWorkspace(workspaceId) {
      if (options?.failSwitchWorkspace) throw new Error("switch failed");
      currentActiveId = workspaceId;
      return {
        workspaces: wsList,
        orderedWorkspaces: orderedList,
        activeWorkspaceId: workspaceId,
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async fetchWorkspaceSession(workspaceId) {
      if (options?.failFetchSession) throw new Error("session fetch failed");
      return { ...(sessionStore[workspaceId] ?? {}) };
    },
    async saveWorkspaceSession(workspaceId, snapshot) {
      if (options?.failSaveSession) throw new Error("session save failed");
      sessionStore[workspaceId] = { ...snapshot };
      savedSessions.push({ workspaceId, snapshot: { ...snapshot } });
    },
  };

  return { adapter, savedSettings, savedSessions, sessionStore, ptiloWs, wallhavenWs, minimalWs };
}

test("dynamic color config persistence (useDynamicColor/themePreset/customSeedColor/amoledBlack)", async () => {
  const { adapter, savedSettings } = createMockAdapter({
    appearance: {
      themeMode: "light",
      themePackId: "material_3_expressive",
      useDynamicColor: false,
      activeThemePresetId: "emeraldMist",
      customSeedColor: "#2e6f5e",
      blackTheme: true,
    },
  });
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  expect(store.hydrated()).toBe(true);
  expect(store.isDark()).toBe(false);
  expect(store.uiThemeStyle()).toBe("calm_m3e");
  expect(store.useDynamicColor()).toBe(false);
  expect(store.themePreset()).toBe("emeraldMist");
  expect(store.customSeedColor()).toBe("#2E6F5E");
  expect(store.amoledBlack()).toBe(true);

  await store.setDarkMode(true);
  await store.setSettingValue("appearance.useDynamicColor", true);
  await store.setSettingValue("appearance.activeThemePresetId", "indigoNight");
  await store.setSettingValue("appearance.customSeedColor", "#1a73e8");
  await store.setSettingValue("appearance.blackTheme", false);

  expect(store.isDark()).toBe(true);
  expect(store.useDynamicColor()).toBe(true);
  expect(store.themePreset()).toBe("indigoNight");
  expect(store.customSeedColor()).toBe("#1A73E8");
  expect(store.amoledBlack()).toBe(false);

  expect(savedSettings).toEqual([
    { key: "appearance.themeMode", value: "dark" },
    { key: "appearance.useDynamicColor", value: true },
    { key: "appearance.activeThemePresetId", value: "indigoNight" },
    { key: "appearance.customSeedColor", value: "#1a73e8" },
    { key: "appearance.blackTheme", value: false },
  ]);
});

test("resolveThemeSeedConfig all presets, priority, AMOLED & invalid hex boundaries", async () => {
  // 1. All explicit named presets map to their exact seed hex
  const expectedPresetSeeds: Array<[string, string]> = [
    ["ptiloSage", "#5D7A44"],
    ["fuyunjian", "#4F6D7A"],
    ["rossiCrimson", "#B3261E"],
    ["emeraldMist", "#2E6F5E"],
    ["sakuraClay", "#9C4146"],
    ["indigoNight", "#3E5BA9"],
    ["energy", "#3186FF"],
  ];

  for (const [presetId, expectedHex] of expectedPresetSeeds) {
    const { adapter } = createMockAdapter({
      appearance: {
        themePackId: presetId === "energy" ? "venire_energy" : "material_3_expressive",
        useDynamicColor: false,
        activeThemePresetId: presetId,
        customSeedColor: "",
        blackTheme: true,
      },
    });
    const store = createFreyaSharedStore(adapter);
    await store.hydrate();
    const cfg = store.resolveThemeSeedConfig("#112233");
    expect(cfg.preset).toBe(presetId);
    expect(cfg.seed).toBe(expectedHex);
    expect(cfg.source).toBe("preset");
    expect(cfg.amoledBlack).toBe(true);
    expect(cfg.isEnergy).toBe(presetId === "energy");
  }

  // 2. customSeedColor takes highest priority over preset & systemAccent
  const { adapter: a1 } = createMockAdapter({
    appearance: {
      themePackId: "material_3_expressive",
      useDynamicColor: true,
      activeThemePresetId: "rossiCrimson",
      customSeedColor: "#ab12cd",
    },
  });
  const s1 = createFreyaSharedStore(a1);
  await s1.hydrate();
  const c1 = s1.resolveThemeSeedConfig("#112233");
  expect(c1.source).toBe("customSeedColor");
  expect(c1.seed).toBe("#AB12CD");

  // 3. Invalid customSeedColor (#123, 8-digit hex, non-hex) returns null & falls back
  const { adapter: a2 } = createMockAdapter({
    appearance: {
      themePackId: "material_3_expressive",
      useDynamicColor: false,
      activeThemePresetId: "unknownPreset",
      customSeedColor: "#12345678",
    },
  });
  const s2 = createFreyaSharedStore(a2);
  await s2.hydrate();
  expect(s2.customSeedColor()).toBeNull();
  const c2 = s2.resolveThemeSeedConfig("#invalid");
  expect(c2.preset).toBe("ptiloSage");
  expect(c2.seed).toBe("#5D7A44");
  expect(c2.source).toBe("preset");

  // 4. useDynamicColor=true with valid systemAccent uses systemAccent
  const { adapter: a3 } = createMockAdapter({
    appearance: {
      themePackId: "material_3_expressive",
      useDynamicColor: true,
      activeThemePresetId: "system",
      customSeedColor: "",
    },
  });
  const s3 = createFreyaSharedStore(a3);
  await s3.hydrate();
  const c3 = s3.resolveThemeSeedConfig("#3366ff");
  expect(c3.preset).toBe("system");
  expect(c3.seed).toBe("#3366FF");
  expect(c3.source).toBe("systemAccent");

  // 5. useDynamicColor=true with null/invalid systemAccent falls back to ptiloSage (#5D7A44)
  const c3Fallback = s3.resolveThemeSeedConfig(null);
  expect(c3Fallback.preset).toBe("system");
  expect(c3Fallback.seed).toBe("#5D7A44");
  expect(c3Fallback.source).toBe("ptiloSage");
  const c3ShortHex = s3.resolveThemeSeedConfig("#abc");
  expect(c3ShortHex.seed).toBe("#5D7A44");
  expect(c3ShortHex.source).toBe("ptiloSage");

  // 6. Energy theme pack overrides dynamic color & pairs with AMOLED black + light mode
  const { adapter: a4 } = createMockAdapter({
    appearance: {
      themeMode: "light",
      themePackId: "venire_energy",
      useDynamicColor: true,
      customSeedColor: "not-hex",
      blackTheme: "true",
    },
  });
  const s4 = createFreyaSharedStore(a4);
  await s4.hydrate();
  const c4 = s4.resolveThemeSeedConfig("#00ff00");
  expect(c4.isEnergy).toBe(true);
  expect(c4.isDark).toBe(false);
  expect(c4.amoledBlack).toBe(true);
  expect(c4.preset).toBe("energy");
  expect(c4.seed).toBe("#3186FF");
});

test("multi-workspace switching, session round-trip & sidebar/popover metadata", async () => {
  const { ptiloWs, wallhavenWs, minimalWs } = buildDefaultWorkspaces();
  const { adapter, savedSessions } = createMockAdapter(
    {},
    {},
    {
      workspaces: [ptiloWs, wallhavenWs, minimalWs],
      orderedWorkspaces: [wallhavenWs, ptiloWs, minimalWs],
      activeWorkspaceId: "ptilo",
      sessionsByWorkspace: {
        ptilo: { activeTab: "following" },
        wallhaven: { activeTab: "search" },
        minimal: { activeTab: "ranking" }, // disallowed by visibleTabNames -> falls back to "discover" or "search"
      },
    },
  );
  const store = createFreyaSharedStore(adapter);
  const initial = await store.hydrate();
  expect(initial.workspace.id).toBe("ptilo");
  expect(initial.startupTab).toBe("following");

  // Keep the registry order before appending the desktop built-ins.
  expect(store.sidebarWorkspaces().map((w) => w.id)).toEqual(["wallhaven", "ptilo", "minimal", "rossi", "telegram"]);
  const popovers = store.popoverWorkspaces();
  expect(popovers[0].badgeText).toBe("单站");
  expect(popovers[0].pinned).toBe(true);
  expect(popovers[2].pinned).toBe(false);

  // Switch ptilo -> wallhaven while saving ptilo session patch
  const toWallhaven = await store.switchActiveWorkspace("wallhaven", { activeTab: "library" });
  expect(toWallhaven.workspace.id).toBe("wallhaven");
  expect(toWallhaven.targetTab).toBe("search");
  expect(store.activeWorkspaceId()).toBe("wallhaven");
  expect(savedSessions[0]).toEqual({ workspaceId: "ptilo", snapshot: { activeTab: "library" } });

  // Switch wallhaven -> minimal where both session ("ranking") & homeTabName ("RANKING") are disallowed
  // Under NSH-76 booru archetype gating, fallback resolves to booru default home ("search").
  const toMinimal = await store.switchActiveWorkspace("minimal", { activeTab: "discover" });
  expect(toMinimal.workspace.id).toBe("minimal");
  expect(toMinimal.targetTab).toBe("search");

  // Switch back to ptilo -> restores previously saved "library" session
  const backToPtilo = await store.switchActiveWorkspace("ptilo");
  expect(backToPtilo.workspace.id).toBe("ptilo");
  expect(backToPtilo.targetTab).toBe("library");
});

test("a legacy registry returning Telegram cannot restore it over Rossi or mix sessions", async () => {
  const telegram = normalizeWorkspaceRecord({ id: "telegram", name: "Telegram", icon: "TG" });
  const { adapter, savedSessions } = createMockAdapter({}, {}, {
    workspaces: [telegram, buildDefaultWorkspaces().ptiloWs],
    activeWorkspaceId: "telegram",
    sessionsByWorkspace: { rossi: { activeTab: "rossi:bookshelf" } },
  });
  // An old engine acknowledges an unknown ID with the unchanged registry.
  adapter.switchWorkspace = () => adapter.fetchWorkspaces();
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();
  const switched = store.switchActiveWorkspace("rossi", { activeTab: "tg:chats" });
  expect(store.activeWorkspaceId()).toBe("rossi");
  const result = await switched;
  expect(result.workspace.id).toBe("rossi");
  expect(result.session.activeTab).toBe("rossi:bookshelf");
  expect(store.activeWorkspace().id).toBe("rossi");
  expect(store.sidebarWorkspaces().filter(w => w.id === "telegram").length).toBe(1);
  await store.switchActiveWorkspace("telegram", { activeTab: "rossi:discover" });
  expect(store.activeWorkspace().id).toBe("telegram");
  expect(savedSessions).toEqual([
    { workspaceId: "telegram", snapshot: { activeTab: "tg:chats" } },
    { workspaceId: "rossi", snapshot: { activeTab: "rossi:discover" } },
  ]);
});

test("a late Telegram switch cannot override a second click on Rossi", async () => {
  const { adapter } = createMockAdapter();
  const persist = adapter.switchWorkspace;
  let started!: () => void;
  let release!: () => void;
  const inFlight = new Promise<void>(resolve => { started = resolve; });
  const delay = new Promise<void>(resolve => { release = resolve; });
  adapter.switchWorkspace = async id => {
    if (id === "telegram") {
      started();
      await delay;
    }
    return persist(id);
  };
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();
  const first = store.switchActiveWorkspace("telegram");
  await inFlight;
  const second = store.switchActiveWorkspace("rossi", { activeTab: "tg:contacts" });
  expect(store.activeWorkspaceId()).toBe("rossi");
  release();
  await Promise.all([first, second]);
  expect(store.activeWorkspace().id).toBe("rossi");
  expect((await adapter.fetchWorkspaces()).activeWorkspaceId).toBe("rossi");
  expect((await adapter.fetchWorkspaceSession("telegram")).activeTab).toBe("tg:contacts");
});

test("hydrate & switchActiveWorkspace resilience on backend failures and ptiloAccount stripping", async () => {
  const { ptiloWs, wallhavenWs } = buildDefaultWorkspaces();

  // 1. Export fails, workspaces succeed -> still hydrated with defaults
  const { adapter: failExportAdapter } = createMockAdapter(
    {},
    {},
    { workspaces: [ptiloWs, wallhavenWs], failExport: true },
  );
  const s1 = createFreyaSharedStore(failExportAdapter);
  const h1 = await s1.hydrate();
  expect(s1.hydrated()).toBe(true);
  expect(h1.workspace.id).toBe("ptilo");

  // 2. Switch workspace resilience when save/switch/fetch all reject
  const { adapter: failSwitchAdapter } = createMockAdapter(
    {},
    { activeTab: "search" },
    {
      workspaces: [ptiloWs, wallhavenWs],
      activeWorkspaceId: "ptilo",
      failSaveSession: true,
      failSwitchWorkspace: true,
      failFetchSession: true,
    },
  );
  const s2 = createFreyaSharedStore(failSwitchAdapter);
  await s2.hydrate();
  const res = await s2.switchActiveWorkspace("wallhaven", { activeTab: "discover" });
  expect(s2.activeWorkspaceId()).toBe("wallhaven");
  expect(res.workspace.id).toBe("wallhaven");
  // Under NSH-76 booru archetype gating, wallhaven falls back to "search" instead of "recommend".
  expect(res.targetTab).toBe("search");

  // 3. ptiloAccount is strictly stripped from snapshot & kvCache
  const { adapter: accountAdapter } = createMockAdapter({
    ptiloAccount: { token: "secret-should-be-stripped" },
    appearance: { themeMode: "dark" },
  });
  const s3 = createFreyaSharedStore(accountAdapter);
  await s3.hydrate();
  expect("ptiloAccount" in s3.snapshot()).toBe(false);
  expect("ptiloAccount.token" in s3.kvCache()).toBe(false);
});

test("Tab, mobile Dock, TopBar & site-scoped Dock layout normalization rules", async () => {
  const { ptiloWs, wallhavenWs } = buildDefaultWorkspaces();
  const { adapter } = createMockAdapter(
    {
      navigation: {
        dockTabOrder: ["following", "discover", "following", "search", "nonexistent"],
        dockHiddenTabs: ["ranking", "library"],
        mobileDockTabOrder: ["following", "discover", "following", "search", "recommend", "me"],
        mobileDockHiddenTabs: [],
        siteDockLayouts: {
          wallhaven: {
            dockTabOrder: ["search", "discover", "ranking"],
            dockHiddenTabs: ["library"],
            mobileDockTabOrder: ["search", "wulfperl", "discover", "me"],
            mobileDockHiddenTabs: [],
          },
        },
        topBarCustomization: {
          default: {
            showSearchBox: true,
            mergeHeaderRows: false,
            tabDisplayMode: "invalidMode",
            topBarActions: [
              { id: "refresh", placement: "visible" },
              { id: "refresh", placement: "overflow" },
              { id: "more", placement: "bogus" },
            ],
            pageActions: [{ id: "filter", placement: "hidden", shaped: true }],
          },
          pages: {
            following: {
              showSearchBox: false,
              mergeHeaderRows: true,
              tabDisplayMode: "selectedOnly",
              topBarActions: [],
              pageActions: [],
            },
          },
        },
      },
    },
    { activeTab: "search" },
    { workspaces: [ptiloWs, wallhavenWs], activeWorkspaceId: "ptilo" },
  );
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  // Desktop destinations: deduped, hidden excluded, browser hidden by default, wulfperl appended
  const desktop = store.resolveDesktopDestinations(ptiloWs, true);
  const desktopIds = desktop.map((d) => d.id);
  expect(desktopIds.slice(0, 3)).toEqual(["following", "discover", "search"]);
  expect(desktopIds.includes("ranking")).toBe(false);
  expect(desktopIds.includes("library")).toBe(false);
  expect(desktopIds.includes("browser")).toBe(false);
  expect(desktopIds[desktopIds.length - 1]).toBe("wulfperl");

  // Non-ptilo workspace reads siteDockLayouts & filters disallowed feature ("ranking", "following")
  const whDesktop = store.resolveDesktopDestinations(wallhavenWs, false);
  const whIds = whDesktop.map((d) => d.id);
  expect(whIds.slice(0, 2)).toEqual(["search", "discover"]);
  expect(whIds.includes("ranking")).toBe(false);
  expect(whIds.includes("following")).toBe(false);
  expect(whIds.includes("library")).toBe(false);

  // Non-ptilo mobile Dock reads siteDockLayouts and still hides wulfperl when includeWulfperl=false
  const whMobileHidden = store.resolveMobileDockTabs(wallhavenWs, false);
  expect(whMobileHidden.map((d) => d.id)).toEqual(["search", "discover", "me"]);
  const whMobileShown = store.resolveMobileDockTabs(wallhavenWs, true);
  expect(whMobileShown.some((d) => d.id === "wulfperl")).toBe(true);

  // Mobile Dock: deduped, capped at 5, cyan family mapped to blue
  const mobile = store.resolveMobileDockTabs(ptiloWs, true);
  expect(mobile.length).toBeLessThanOrEqual(5);
  expect(mobile[0].id).toBe("following");
  expect(mobile[0].family).toBe("blue");

  // TopBar config normalization & per-page override
  const defTop = store.resolveTopBarConfigForPage("recommend");
  expect(defTop.tabDisplayMode).toBe("compact");
  expect(defTop.topBarActions).toEqual([
    { id: "refresh", placement: "visible", shaped: false },
    { id: "more", placement: "visible", shaped: false },
  ]);
  expect(defTop.pageActions).toEqual([
    { id: "filter", placement: "hidden", shaped: true },
  ]);
  const followingTop = store.resolveTopBarConfigForPage("following");
  expect(followingTop.showSearchBox).toBe(false);
  expect(followingTop.mergeHeaderRows).toBe(true);
  expect(followingTop.tabDisplayMode).toBe("selectedOnly");

  // Startup tab prefers valid session.activeTab over homeTabName
  expect(store.resolveStartupTab(ptiloWs)).toBe("search");
  // When session is empty, falls back to homeTabName ("FOLLOWING")
  expect(store.resolveStartupTab(ptiloWs, {})).toBe("following");
});

test("all-hidden tabs fallback to recommend & resolveTopBarTabs fallback", async () => {
  const { ptiloWs } = buildDefaultWorkspaces();
  const allTabs = [
    "recommend",
    "discover",
    "ranking",
    "following",
    "search",
    "library",
    "keep",
    "watchLater",
    "quickReview",
    "stats",
    "me",
    "downloads",
    "settings",
    "browser",
    "wulfperl",
  ];
  const { adapter } = createMockAdapter({
    navigation: {
      dockTabOrder: [],
      dockHiddenTabs: allTabs,
      mobileDockTabOrder: [],
      mobileDockHiddenTabs: allTabs,
    },
  });
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  // Desktop destinations never return empty -> guaranteed fallback to ["recommend"]
  const desktop = store.resolveDesktopDestinations(ptiloWs, false);
  expect(desktop.map((d) => d.id)).toEqual(["recommend"]);

  // TopBar browse tabs include "recommend" fallback
  const topTabs = store.resolveTopBarTabs(ptiloWs);
  expect(topTabs.map((t) => t.value)).toEqual(["recommend"]);

  // Disallowed / nonexistent session & home tab fallback to "recommend"
  const noHomeWs = normalizeWorkspaceRecord({
    id: "ptilo",
    name: "Pixiv",
    icon: "PX",
    providers: [{ providerId: "pixiv", instanceId: "pixiv", enabled: true }],
    features: [],
    navigation: { visibleTabNames: [], homeTabName: "NONEXISTENT" },
    builtIn: true,
    pinned: true,
  });
  expect(store.resolveStartupTab(noHomeWs, { activeTab: "bogus" })).toBe("recommend");
});

test("resolveMobileDockTabs hides wulfperl by default and overrides historical config when includeWulfperl=false", async () => {
  const { adapter, ptiloWs } = createMockAdapter({
    navigation: {
      mobileDockTabOrder: ["recommend", "wulfperl", "discover", "me"],
      mobileDockHiddenTabs: [],
    },
  });
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  // 1. Default call (includeWulfperl defaults to false) hides wulfperl even when in mobileDockTabOrder
  const defaultMobile = store.resolveMobileDockTabs();
  expect(defaultMobile.map((d) => d.id)).toEqual(["recommend", "discover", "me"]);
  expect(defaultMobile.some((d) => d.id === "wulfperl")).toBe(false);

  // 2. Explicit includeWulfperl=false strictly filters historical "wulfperl" entry
  const hiddenMobile = store.resolveMobileDockTabs(ptiloWs, false);
  expect(hiddenMobile.some((d) => d.id === "wulfperl")).toBe(false);

  // 3. Explicit includeWulfperl=true retains "wulfperl" when platform supports Skwir
  const desktopLikeMobile = store.resolveMobileDockTabs(ptiloWs, true);
  expect(desktopLikeMobile.some((d) => d.id === "wulfperl")).toBe(true);
});

test("resolveStartupTab strictly rejects stale wulfperl session when includeWulfperl=false", async () => {
  const { adapter, ptiloWs } = createMockAdapter(
    {},
    { activeTab: "wulfperl" },
  );
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  // Default (includeWulfperl=false) falls back from stale "wulfperl" session to homeTabName ("following")
  expect(store.resolveStartupTab(ptiloWs)).toBe("following");
  expect(store.resolveStartupTab(ptiloWs, { activeTab: "wulfperl" }, false)).toBe("following");

  // Explicit includeWulfperl=true allows restoring "wulfperl" on Skwir-enabled desktop builds
  expect(store.resolveStartupTab(ptiloWs, { activeTab: "wulfperl" }, true)).toBe("wulfperl");
});
