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
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "DOWNLOAD", "PIXIV_FOLLOWING", "PIXIV_RANKING"],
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
  const sessionStore: Record<string, WorkspaceSessionSnapshot> = { ...(options?.sessionsByWorkspace ?? {}) };
  let currentActiveId = options?.activeWorkspaceId ?? wsList[0]?.id ?? "ptilo";
  if (!(currentActiveId in sessionStore)) {
    sessionStore[currentActiveId] = { ...initialSession };
  }
  const adapter: FreyaBackendAdapter = {
    async exportSettingsSnapshot() {
      if (options?.failExport) throw new Error("settings export offline");
      return { ...initialSnapshot };
    },
    async fetchSetting() { return null; },
    async saveSetting(key, value) { savedSettings.push({ key, value }); },
    async fetchWorkspaces() {
      if (options?.failFetchWorkspaces) throw new Error("workspace list offline");
      return { workspaces: wsList, orderedWorkspaces: orderedList, activeWorkspaceId: currentActiveId, categoryOrder: [], hiddenSiteKeys: [] };
    },
    async switchWorkspace(workspaceId) {
      if (options?.failSwitchWorkspace) throw new Error("switch failed");
      currentActiveId = workspaceId;
      return { workspaces: wsList, orderedWorkspaces: orderedList, activeWorkspaceId: workspaceId, categoryOrder: [], hiddenSiteKeys: [] };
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
  expect(store.workspaces().map((w) => w.id)).toEqual(["ptilo", "rossi", "telegram"]);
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
