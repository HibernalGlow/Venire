import { expect, test } from "nsh/test";
import {
  clampInt,
  decodeStringList,
  flattenKv,
  normalizeHexSeed,
  parseCustomizersImportPayload,
  readNested,
  writeNested,
} from "./src/freyaSharedStoreHelpers";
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

  // Sidebar & popover preserve orderedWorkspaces order and metadata
  expect(store.sidebarWorkspaces().map((w) => w.id)).toEqual(["wallhaven", "ptilo", "minimal"]);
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
  const toMinimal = await store.switchActiveWorkspace("minimal", { activeTab: "discover" });
  expect(toMinimal.workspace.id).toBe("minimal");
  expect(toMinimal.targetTab).toBe("discover");

  // Switch back to ptilo -> restores previously saved "library" session
  const backToPtilo = await store.switchActiveWorkspace("ptilo");
  expect(backToPtilo.workspace.id).toBe("ptilo");
  expect(backToPtilo.targetTab).toBe("library");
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
  expect(res.targetTab).toBe("recommend");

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

test("layout, detail & browsing getters handle JSON strings and malformed values safely", async () => {
  const { adapter } = createMockAdapter({
    navigation: {
      sidebarExpanded: "false",
      topBarCustomization: "{malformed json",
    },
    cards: {
      cardCornerRadiusDp: "not-a-number",
      cardGridSpacingDp: 14,
    },
    detail: {
      sidebarWidthDp: 360,
      moduleOrder: '["tags", "info", "actions"]',
    },
    browsing: {
      autoLoadMoreRecommendations: true,
      recommendedArtistsRefreshOnEnter: "true",
      recommendRefreshOnEnter: false,
    },
  });
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  expect(store.sidebarExpanded()).toBe(false);
  expect(store.cardCornerRadiusDp()).toBeGreaterThan(0); // falls back from NaN to default
  expect(store.cardGridSpacingDp()).toBe(14);
  expect(store.detailSidebarWidthDp()).toBe(360);
  expect(store.detailModuleOrder()).toEqual(["tags", "info", "actions"]);
  expect(store.autoLoadMoreRecommendations()).toBe(true);
  expect(store.recommendedArtistsRefreshOnEnter()).toBe(true);
  expect(store.recommendRefreshOnEnter()).toBe(false);
  expect(store.resolveTopBarCustomization().pageOverrides).toEqual({});

  // Runtime toggle persistence
  await store.setSidebarExpanded(true);
  expect(store.sidebarExpanded()).toBe(true);
});

test("appearance.shape* getters/setters round-trip, clamping & reset", async () => {
  const { adapter, savedSettings } = createMockAdapter({
    appearance: {
      shapeMorphEnabled: "not-a-bool",
      shapeRandomTrigger: "INVALID",
      shapeRandomIntervalSeconds: -12,
      shapeFixedHeroPreset: "unknownPreset",
      shapeApplyAvatars: false,
      shapeApplyBadges: "false",
    },
  });
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  // Invalid values fall back / clamp safely
  expect(store.shapeMorphEnabled()).toBe(true);
  expect(store.shapeRandomTrigger()).toBe("ON_LAUNCH");
  expect(store.shapeRandomIntervalSeconds()).toBe(5);
  expect(store.shapeConfig().applyAvatars).toBe(false);
  expect(store.shapeConfig().applyBadges).toBe(false);

  // Round-trip write & clamp upper bound 300s
  await store.setShapeConfig({
    morphEnabled: false,
    randomTrigger: "FIXED",
    randomIntervalSeconds: 9999,
    applyEmptyStates: false,
  });
  expect(store.shapeMorphEnabled()).toBe(false);
  expect(store.shapeRandomTrigger()).toBe("FIXED");
  expect(store.shapeRandomIntervalSeconds()).toBe(300);
  expect(store.shapeConfig().applyEmptyStates).toBe(false);
  expect(savedSettings.some((s) => s.key === "appearance.shapeRandomIntervalSeconds" && s.value === 300)).toBe(true);

  // Reset restores defaults
  await store.resetShapeConfig();
  expect(store.shapeMorphEnabled()).toBe(true);
  expect(store.shapeRandomTrigger()).toBe("ON_LAUNCH");
  expect(store.shapeRandomIntervalSeconds()).toBe(30);
});

test("cards.* density & layout getters/setters round-trip, legacy grid compat & clamping", async () => {
  const { adapter, savedSettings } = createMockAdapter({
    cards: {
      feedLayoutMode: "grid",
      aspectMode: "panorama",
      infoStyle: "floating",
      densityOffset: 99,
      cardCornerRadiusDp: 120,
      cardGridSpacingDp: 999,
      cardMinWidthDp: 12,
    },
  });
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  expect(store.cardLayoutMode()).toBe("masonry");
  expect(store.cardAspectMode()).toBe("masonry");
  expect(store.cardInfoStyle()).toBe("overlay");
  expect(store.cardDensityOffset()).toBe(2);
  expect(store.cardCornerRadiusDp()).toBe(32);
  expect(store.cardGridSpacingDp()).toBeLessThanOrEqual(24);
  expect(store.cardMinWidthDp()).toBe(140);

  await store.setCardDensityConfig({
    layoutMode: "stream",
    aspectMode: "portrait",
    infoStyle: "below",
    densityOffset: -9,
    cornerRadiusDp: -5,
    gridSpacingDp: 8,
    cardMinWidthDp: 999,
  });

  const cfg = store.cardDensityConfig();
  expect(cfg.layoutMode).toBe("stream");
  expect(cfg.aspectMode).toBe("portrait");
  expect(cfg.infoStyle).toBe("below");
  expect(cfg.densityOffset).toBe(-1);
  expect(cfg.cornerRadiusDp).toBe(0);
  expect(cfg.gridSpacingDp).toBe(8);
  expect(cfg.cardMinWidthDp).toBe(320);
  expect(savedSettings.some((s) => s.key === "cards.feedLayoutMode" && s.value === "stream")).toBe(true);
  expect(savedSettings.some((s) => s.key === "cards.cardMinWidthDp" && s.value === 320)).toBe(true);
});

test("cross-workspace persistence keeps global shape/cards while hiding mobile wulfperl and isolating siteDockLayouts", async () => {
  const { ptiloWs, wallhavenWs } = buildDefaultWorkspaces();
  const persisted: Record<string, unknown> = {
    navigation: {
      mobileDockTabOrder: ["recommend", "wulfperl", "discover", "me"],
      siteDockLayouts: {
        wallhaven: {
          mobileDockTabOrder: ["search", "wulfperl", "discover", "me"],
          mobileDockHiddenTabs: [],
        },
      },
    },
  };
  const { adapter } = createMockAdapter(
    persisted,
    { activeTab: "recommend" },
    {
      workspaces: [ptiloWs, wallhavenWs],
      activeWorkspaceId: "ptilo",
      sessionsByWorkspace: {
        ptilo: { activeTab: "recommend" },
        wallhaven: { activeTab: "search" },
      },
    },
  );
  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  // Mutate shape & partial cards config before switching workspaces.
  await store.setShapeConfig({
    morphEnabled: false,
    randomTrigger: "PERIODIC",
    randomIntervalSeconds: 45,
    applyHero: false,
  });
  await store.setCardDensityConfig({ layoutMode: "masonry", densityOffset: 1 });

  // Switch ptilo -> wallhaven and verify global settings persist + mobile wulfperl stays hidden.
  await store.switchActiveWorkspace("wallhaven", { activeTab: "discover" });
  expect(store.shapeMorphEnabled()).toBe(false);
  expect(store.shapeRandomTrigger()).toBe("PERIODIC");
  expect(store.shapeRandomIntervalSeconds()).toBe(45);
  expect(store.shapeConfig().applyHero).toBe(false);
  expect(store.cardDensityOffset()).toBe(1);
  expect(store.resolveMobileDockTabs(wallhavenWs).map((t) => t.id)).toEqual([
    "search",
    "discover",
    "me",
  ]);
  expect(store.resolveMobileDockTabs(wallhavenWs, false).some((t) => t.id === "wulfperl")).toBe(false);

  // Switch back to ptilo -> session restored, global shape/cards preserved, mobile wulfperl still hidden.
  const back = await store.switchActiveWorkspace("ptilo");
  expect(back.targetTab).toBe("discover");
  expect(store.shapeRandomIntervalSeconds()).toBe(45);
  expect(store.cardDensityOffset()).toBe(1);
  expect(store.resolveMobileDockTabs(ptiloWs).map((t) => t.id)).toEqual([
    "recommend",
    "discover",
    "me",
  ]);
});

test("R36 edge cases: offline workspace fallback, nested JSON/CSV decoding, customizer import sanitization & account stripping", async () => {
  // 1. When fetchWorkspaces rejects, store keeps OFFLINE_FALLBACK_WORKSPACES ("ptilo")
  const { adapter: offlineAdapter } = createMockAdapter(
    {
      navigation: {
        dockTabOrder: "recommend, following, , search",
        mobileDockTabOrder: '["recommend", "wulfperl", "me"]',
        topBarCustomization: {
          default: {
            showSearchBox: true,
            mergeHeaderRows: false,
            tabDisplayMode: "expanded",
            topBarActions: [
              { id: "   ", placement: "visible" },
              { id: "sync", placement: "overflow", shaped: 1 },
            ],
            pageActions: [],
          },
          pages: {},
        },
      },
      ptiloAccount: { accessToken: "must-never-leak" },
    },
    {},
    { failFetchWorkspaces: true },
  );
  const store = createFreyaSharedStore(offlineAdapter);
  const hydrated = await store.hydrate();
  expect(hydrated.workspace.id).toBe("ptilo");
  expect(store.workspaces().map((w) => w.id)).toEqual(["ptilo"]);
  expect("ptiloAccount" in store.snapshot()).toBe(false);

  // Comma-separated string order & blank rule id filtering
  expect(store.resolveDesktopDestinations(hydrated.workspace, false).slice(0, 3).map((d) => d.id)).toEqual([
    "recommend",
    "following",
    "search",
  ]);
  const fallbackPageTop = store.resolveTopBarConfigForPage("nonexistentPage");
  expect(fallbackPageTop.tabDisplayMode).toBe("expanded");
  expect(fallbackPageTop.topBarActions).toEqual([
    { id: "sync", placement: "overflow", shaped: true },
  ]);

  // 2. importCustomizersSnapshot edge cases: negative/float schemaVersion, empty dock order no-op,
  //    invalid enums fallback, NaN/Infinity ignored, legacy aliases & ptiloAccount stripping
  const resNeg = await store.importCustomizersSnapshot({
    schemaVersion: -3,
    ptiloAccount: { refreshToken: "drop-me" },
    bubblePlacement: "invalidPlacement",
    dock: {
      mobileDockTabOrder: [],
      mobileDockLabelMode: undefined,
      labelMode: "invalidLabelMode",
    },
    shape: {
      randomIntervalSeconds: Number.NaN,
      randomTrigger: "INVALID_TRIGGER",
      morphEnabled: false,
    },
    cards: {
      feedLayoutMode: "grid",
      cardCornerRadiusDp: 99,
      cardGridSpacingDp: 2,
      cardMinWidthDp: 500,
    },
  });
  expect(resNeg.migratedFromVersion).toBe(0);
  expect("ptiloAccount" in store.snapshot()).toBe(false);
  expect(store.stringValue("navigation.mobileBubblePlacement", "")).toBe("floatingAboveDock");
  expect(store.stringValue("navigation.mobileDockLabelMode", "")).toBe("selectedOnly");
  // Empty mobileDockTabOrder must not clobber existing order; mobile wulfperl remains hidden by default
  expect(store.resolveMobileDockTabs().map((t) => t.id)).toEqual(["recommend", "me"]);
  expect(store.shapeMorphEnabled()).toBe(false);
  expect(store.shapeRandomTrigger()).toBe("ON_LAUNCH");
  expect(store.cardLayoutMode()).toBe("masonry");
  expect(store.cardCornerRadiusDp()).toBe(32);
  expect(store.cardGridSpacingDp()).toBeGreaterThanOrEqual(4);
  expect(store.cardMinWidthDp()).toBe(320);

  // 3. Float schemaVersion floors cleanly & Infinity interval is ignored
  const prevInterval = store.shapeRandomIntervalSeconds();
  const resFloat = await store.importCustomizersSnapshot(
    JSON.stringify({
      schemaVersion: 1.9,
      shape: { randomIntervalSeconds: 60 },
      dock: { mobileDockTabOrder: ["recommend", "wulfperl", "discover"] },
    }),
  );
  expect(resFloat.migratedFromVersion).toBe(1);
  expect(store.shapeRandomIntervalSeconds()).toBe(60);
  await store.importCustomizersSnapshot({
    schemaVersion: 1,
    shape: { randomIntervalSeconds: Number.POSITIVE_INFINITY },
  });
  expect(store.shapeRandomIntervalSeconds()).toBe(60);
  expect(prevInterval).not.toBe(60);

  // Exported snapshot never embeds ptiloAccount and keeps schemaVersion=1
  const exported = store.exportCustomizersSnapshot();
  expect(exported.schemaVersion).toBe(1);
  expect("ptiloAccount" in (exported as unknown as Record<string, unknown>)).toBe(false);
  expect(store.resolveMobileDockTabs().some((t) => t.id === "wulfperl")).toBe(false);
});

test("R39 freya_defaults alignment: IN_TOP_BAR bubble, cardAspectMode, fixedHeroShape, dockProfiles, following moduleOrder & cross-site pruning", async () => {
  const { ptiloWs, minimalWs } = buildDefaultWorkspaces();
  const { adapter } = createMockAdapter(
    {
      ptiloExtensions: {
        desktopDockProfile: {
          tabOrder: ["discover", "search", "me"],
          hiddenTabs: ["downloads"],
        },
        mobileDockProfile: {
          tabOrder: ["discover", "wulfperl", "search", "me"],
          hiddenTabs: ["stats"],
        },
      },
      navigation: {
        mobileBubblePlacement: "IN_TOP_BAR",
        siteDockLayouts: {
          minimal: {
            dockTabOrder: ["search", "ranking", "discover", "me", "wulfperl"],
            dockHiddenTabs: [],
            mobileDockTabOrder: ["search", "wulfperl", "ranking", "discover", "me"],
            mobileDockHiddenTabs: [],
          },
        },
      },
      cards: {
        cardAspectMode: "PORTRAIT",
      },
      detail: {
        moduleOrder: ["tags", "stats"],
        toolbarCustomization: {
          contexts: {
            following: {
              moduleOrder: ["identity", "comments", "related"],
            },
          },
        },
      },
    },
    { activeTab: "discover" },
    { workspaces: [ptiloWs, minimalWs], activeWorkspaceId: "ptilo" },
  );

  const store = createFreyaSharedStore(adapter);
  await store.hydrate();

  // 1. freya_defaults.ts card defaults & UPPERCASE aspectMode alias
  expect(store.cardAspectMode()).toBe("portrait");
  expect(store.cardMinWidthDp()).toBe(210);

  // 2. mobileBubblePlacement default UPPER_SNAKE_CASE normalizes cleanly on export
  expect(store.exportCustomizersSnapshot().bubblePlacement).toBe("inTopBar");

  // 3. detail.toolbarCustomization.contexts.following.moduleOrder beats detail.moduleOrder
  expect(store.detailModuleOrder()).toEqual(["identity", "comments", "related"]);

  // 4. ptiloExtensions.*DockProfile fallback when navigation.*DockTabOrder is absent
  expect(store.resolveDesktopDestinations(ptiloWs, false).slice(0, 3).map((d) => d.id)).toEqual([
    "discover",
    "search",
    "me",
  ]);
  expect(store.resolveMobileDockTabs(ptiloWs).map((d) => d.id)).toEqual([
    "discover",
    "search",
    "me",
  ]);
  expect(store.resolveMobileDockTabs(ptiloWs, false).some((d) => d.id === "wulfperl")).toBe(false);

  // 5. Cross-site pruning on minimalWs (visibleTabNames: ["SEARCH", "DISCOVER"])
  expect(store.resolveDesktopDestinations(minimalWs, true).map((d) => d.id)).toEqual([
    "search",
    "discover",
    "wulfperl",
  ]);
  expect(store.resolveMobileDockTabs(minimalWs).map((d) => d.id)).toEqual([
    "search",
    "discover",
  ]);
  expect(store.resolveMobileDockTabs(minimalWs, false).some((d) => d.id === "wulfperl")).toBe(false);

  // 6. importCustomizersSnapshot accepts UPPER_SNAKE_CASE bubblePlacement, cardAspectMode & fixedHeroShape
  await store.importCustomizersSnapshot({
    schemaVersion: 1,
    bubblePlacement: "IN_BOTTOM_DOCK",
    shape: { fixedHeroShape: "CLOVER_4_LEAF" },
    cards: { cardAspectMode: "LANDSCAPE" },
  });
  expect(store.exportCustomizersSnapshot().bubblePlacement).toBe("inBottomDock");
  expect(store.cardAspectMode()).toBe("landscape");
  expect(store.stringValue("appearance.shapeFixedHeroPreset", "")).toBe("CLOVER_4_LEAF");

  await store.importCustomizersSnapshot({
    schemaVersion: 1,
    bubblePlacement: "FLOATING_ABOVE_DOCK",
    cards: { cardAspectMode: "MASONRY" },
  });
  expect(store.exportCustomizersSnapshot().bubblePlacement).toBe("floatingAboveDock");
  expect(store.cardAspectMode()).toBe("masonry");
});

test("R42 legacy config key migration: flat topBar, dock/shape/cards aliases & mobile wulfperl stays hidden", async () => {
  const { adapter } = createMockAdapter();
  const store = createFreyaSharedStore(adapter);
  const res = await store.importCustomizersSnapshot({
    // No schemaVersion (legacy v0 payload)
    ptiloAccount: { token: "strip-legacy-token" },
    topBar: {
      showSearchBox: true,
      mergeHeaderRows: false,
      tabDisplayMode: "expanded",
      topBarActions: [{ id: "sync", placement: "overflow", shaped: true }],
    },
    bubblePlacement: "IN_TOP_BAR",
    dock: {
      tabOrder: ["recommend", "wulfperl", "discover", "me"],
      hiddenTabs: ["stats"],
      mobileDockLabelMode: "iconOnly",
    },
    shape: {
      enabled: false,
      intervalSeconds: 999,
      fixedHeroShape: "CLOVER_4_LEAF",
    },
    cards: {
      feedLayoutMode: "grid",
      cardAspectMode: "LANDSCAPE",
      cardCornerRadiusDp: 20,
      cardGridSpacingDp: 10,
      minWidthDp: 120,
    },
  });

  expect(res.migratedFromVersion).toBe(0);
  expect("ptiloAccount" in store.snapshot()).toBe(false);

  // Flat legacy topBar migrated into default zone
  const topCfg = store.resolveTopBarConfigForPage("recommend");
  expect(topCfg.showSearchBox).toBe(true);
  expect(topCfg.mergeHeaderRows).toBe(false);
  expect(topCfg.tabDisplayMode).toBe("expanded");
  expect(topCfg.topBarActions).toEqual([
    { id: "sync", placement: "overflow", shaped: true },
  ]);

  // Bubble & dock legacy aliases migrated; mobile wulfperl strictly hidden by default
  expect(store.exportCustomizersSnapshot().bubblePlacement).toBe("inTopBar");
  expect(store.stringValue("navigation.mobileDockLabelMode", "")).toBe("iconOnly");
  expect(store.resolveMobileDockTabs().map((t) => t.id)).toEqual([
    "recommend",
    "discover",
    "me",
  ]);
  expect(store.resolveMobileDockTabs().some((t) => t.id === "wulfperl")).toBe(false);

  // Shape legacy aliases migrated and clamped [5, 300]
  expect(store.shapeMorphEnabled()).toBe(false);
  expect(store.shapeRandomIntervalSeconds()).toBe(300);
  expect(store.stringValue("appearance.shapeFixedHeroPreset", "")).toBe("CLOVER_4_LEAF");

  // Cards legacy aliases migrated and clamped
  expect(store.cardLayoutMode()).toBe("masonry");
  expect(store.cardAspectMode()).toBe("landscape");
  expect(store.cardCornerRadiusDp()).toBe(20);
  expect(store.cardGridSpacingDp()).toBe(10);
  expect(store.cardMinWidthDp()).toBe(140);
});

test("R43 freyaSharedStoreHelpers pure unit tests: KV helpers, clamping, hex normalization & import parser", () => {
  expect(clampInt(-5, 0, 32)).toBe(0);
  expect(clampInt(99, 0, 32)).toBe(32);
  expect(clampInt(12.6, 0, 32)).toBe(13);

  expect(normalizeHexSeed(" #ab12cd ")).toBe("#AB12CD");
  expect(normalizeHexSeed("#123")).toBeNull();
  expect(normalizeHexSeed("not-hex")).toBeNull();

  expect(decodeStringList('["a", " b ", ""]')).toEqual(["a", "b"]);
  expect(decodeStringList("x, y, , z")).toEqual(["x", "y", "z"]);

  const nested = writeNested({}, "cards.cardCornerRadiusDp", 16);
  expect(readNested(nested, "cards.cardCornerRadiusDp")).toBe(16);

  const flat = flattenKv({
    ptiloAccount: { token: "strip" },
    cards: { cardCornerRadiusDp: 16 },
  });
  expect("ptiloAccount.token" in flat).toBe(false);
  expect(flat["cards.cardCornerRadiusDp"]).toBe("16");

  const parsed = parseCustomizersImportPayload({
    ptiloAccount: { token: "strip" },
    bubblePlacement: "IN_TOP_BAR",
    shape: { intervalSeconds: 999 },
    cards: { minWidthDp: 100 },
  });
  expect(parsed.migratedFromVersion).toBe(0);
  expect(parsed.updates.some((u) => u.key === "ptiloAccount")).toBe(false);
  expect(parsed.updates.find((u) => u.key === "navigation.mobileBubblePlacement")?.value).toBe("inTopBar");
  expect(parsed.updates.find((u) => u.key === "appearance.shapeRandomIntervalSeconds")?.value).toBe(300);
  expect(parsed.updates.find((u) => u.key === "cards.cardMinWidthDp")?.value).toBe(140);
});
