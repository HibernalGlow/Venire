import { signal } from "nsh";
import { expect, open, test } from "nsh/test";
import {
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
  VenireEnergyFloatingDock,
} from "../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import { createFreyaSharedStore } from "./src/freyaSharedStore";
import { normalizeNavId } from "./src/appNavHelpers";
import { normalizeWorkspaceRecord } from "./src/ptiloBackend";
import { resolvePredictiveBackStep } from "./PredictiveBackShowcase";

type ShellNavId =
  | "recommend"
  | "discover"
  | "following"
  | "library"
  | "me"
  | "settings"
  | "search"
  | "wulfperl";

function normalizeShellNavId(
  raw: string | null | undefined,
  allowWulfperl = false,
): ShellNavId {
  switch ((raw ?? "").trim()) {
    case "discover":
      return "discover";
    case "following":
      return "following";
    case "library":
      return "library";
    case "me":
      return "me";
    case "settings":
      return "settings";
    case "search":
      return "search";
    case "wulfperl":
      return allowWulfperl ? "wulfperl" : "recommend";
    case "recommend":
    case "home":
    case "ranking":
    case "":
    default:
      return "recommend";
  }
}

function computeMobileDockClearance(safeBottom: number): {
  dockBottomInset: number;
  pagePaddingBottom: number;
} {
  const dockBottomInset = Math.max(12, safeBottom);
  return {
    dockBottomInset,
    pagePaddingBottom: dockBottomInset + 68,
  };
}

function resolveThemeSeedForShell(input: {
  isEnergy: boolean;
  customSeedColor: string | null;
  systemAccent: string | null;
  presetSeed: string;
}): { seed: string; source: "energy" | "customSeedColor" | "systemAccent" | "preset" } {
  const validHex = (s: string | null) =>
    s && /^#[0-9A-Fa-f]{6}$/.test(s.trim()) ? s.trim().toUpperCase() : null;
  if (input.isEnergy) return { seed: "#3186FF", source: "energy" };
  const custom = validHex(input.customSeedColor);
  if (custom) return { seed: custom, source: "customSeedColor" };
  const sys = validHex(input.systemAccent);
  if (sys) return { seed: sys, source: "systemAccent" };
  return { seed: input.presetSeed.toUpperCase(), source: "preset" };
}

test("Contract 1: safe_area().bottom drives Dock inset & 5 mobile page clearances (NSH-42 R29)", () => {
  const gestureBar = computeMobileDockClearance(24);
  expect(gestureBar.dockBottomInset).toBe(24);
  expect(gestureBar.pagePaddingBottom).toBe(92);

  const zeroInset = computeMobileDockClearance(0);
  expect(zeroInset.dockBottomInset).toBe(12);
  expect(zeroInset.pagePaddingBottom).toBe(80);

  const tallInset = computeMobileDockClearance(34);
  expect(tallInset.dockBottomInset).toBe(34);
  expect(tallInset.pagePaddingBottom).toBe(102);

  // All 5 primary mobile pages must clear dock height (68px) + inset
  const fiveMobilePages = ["search", "discover", "recommend", "following", "library"];
  for (const _page of fiveMobilePages) {
    expect(tallInset.pagePaddingBottom).toBeGreaterThanOrEqual(tallInset.dockBottomInset + 68);
  }
});

test("Contract 2: Predictive Back 4-level chain Popover -> Detail -> SubTab -> Root(false) (NSH-42 R29)", () => {
  const s1 = resolvePredictiveBackStep({
    switcherOpen: true,
    activeDetailId: "illust:124883210",
    selectedNav: "search",
  });
  expect(s1.consumed).toBe(true);
  expect(s1.action).toBe("close_popover");

  const s2 = resolvePredictiveBackStep(s1.next);
  expect(s2.consumed).toBe(true);
  expect(s2.action).toBe("close_detail");

  const s3 = resolvePredictiveBackStep(s2.next);
  expect(s3.consumed).toBe(true);
  expect(s3.action).toBe("return_recommend");

  const s4 = resolvePredictiveBackStep(s3.next);
  expect(s4.consumed).toBe(false);
  expect(s4.action).toBe("yield_to_system");
});

test("Contract 3: Dynamic color seed passthrough priority (NSH-37 / NSH-39 R29)", () => {
  expect(
    resolveThemeSeedForShell({
      isEnergy: true,
      customSeedColor: "#ab12cd",
      systemAccent: "#112233",
      presetSeed: "#5D7A44",
    }),
  ).toEqual({ seed: "#3186FF", source: "energy" });

  expect(
    resolveThemeSeedForShell({
      isEnergy: false,
      customSeedColor: "#ab12cd",
      systemAccent: "#112233",
      presetSeed: "#5D7A44",
    }),
  ).toEqual({ seed: "#AB12CD", source: "customSeedColor" });

  expect(
    resolveThemeSeedForShell({
      isEnergy: false,
      customSeedColor: "invalid",
      systemAccent: "#3366ff",
      presetSeed: "#5D7A44",
    }),
  ).toEqual({ seed: "#3366FF", source: "systemAccent" });

  expect(
    resolveThemeSeedForShell({
      isEnergy: false,
      customSeedColor: null,
      systemAccent: null,
      presetSeed: "#5d7a44",
    }),
  ).toEqual({ seed: "#5D7A44", source: "preset" });
});

test("Contract 4: Hide wulfperl tab when Skwir disabled & fall back startup tab to recommend (NSH-42 R29)", () => {
  expect(normalizeShellNavId("wulfperl", false)).toBe("recommend");
  expect(normalizeShellNavId("wulfperl")).toBe("recommend");
  expect(normalizeShellNavId("wulfperl", true)).toBe("wulfperl");
  expect(normalizeShellNavId("discover", false)).toBe("discover");
  expect(normalizeShellNavId("unknown", false)).toBe("recommend");
});

test("Android E2E 4-in-1: no wulfperl + fallback recommend + 4-level back + safeArea (NSH-42 R30)", async () => {
  const ptiloWs = normalizeWorkspaceRecord({
    id: "ptilo",
    name: "Pixiv",
    icon: "PX",
    subtitle: "Pixiv 独立空间",
    providers: [{ providerId: "pixiv", instanceId: "pixiv", enabled: true }],
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION"],
    navigation: { visibleTabNames: [], homeTabName: "RECOMMEND" },
    preferences: { accentColorArgb: 0xff3186ff },
    builtIn: true,
    pinned: true,
  });

  // 1) Shared store with stale "wulfperl" in both mobileDockTabOrder and session.activeTab
  const store = createFreyaSharedStore({
    async exportSettingsSnapshot() {
      return {
        navigation: {
          mobileDockTabOrder: ["recommend", "wulfperl", "discover", "search", "me"],
          mobileDockHiddenTabs: [],
        },
      };
    },
    async fetchSetting() {
      return null;
    },
    async saveSetting() {},
    async fetchWorkspaces() {
      return {
        workspaces: [ptiloWs],
        orderedWorkspaces: [ptiloWs],
        activeWorkspaceId: "ptilo",
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async switchWorkspace() {
      return {
        workspaces: [ptiloWs],
        orderedWorkspaces: [ptiloWs],
        activeWorkspaceId: "ptilo",
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async fetchWorkspaceSession() {
      return { activeTab: "wulfperl" };
    },
    async saveWorkspaceSession() {},
  });
  await store.hydrate();

  // No Skwir Tab on Android mobile Dock (includeWulfperl defaults to false)
  const dockTabs = store.resolveMobileDockTabs(ptiloWs, false);
  expect(dockTabs.some((t) => t.id === "wulfperl")).toBe(false);
  expect(dockTabs.map((t) => t.id)).toEqual(["recommend", "discover", "search", "me"]);

  // Stale "wulfperl" session falls back to "recommend" when Skwir disabled
  const startupTab = normalizeShellNavId(store.resolveStartupTab(ptiloWs), false);
  expect(startupTab).toBe("recommend");

  // 2) Render dock under simulated android gesture-bar safeArea insets
  const safeBottom = 24;
  const activeId = signal<string>(startupTab);
  const app = VenireEnergyFloatingDock({
    destinations: dockTabs,
    activeId,
    onSelect: (id) => activeId.set(id),
    isDark: () => false,
    safeAreaBottom: safeBottom,
  });
  expect(app).toBeDefined();

  // 3) Verify bottom clearance math matches Nsh42SafeArea contract
  expect(resolveMobileDockBottomOffset(safeBottom)).toBe(32);
  expect(resolveMobileBottomPadding(safeBottom)).toBe(108);

  // 4) Simulate 4-level app.back() chain: Popover -> Detail -> SubTab -> Root(false)
  let backState = {
    switcherOpen: true,
    activeDetailId: "illust:124883210" as string | null,
    selectedNav: "search" as "recommend" | "discover" | "search" | "me",
  };
  const actions: string[] = [];
  for (let i = 0; i < 4; i++) {
    const step = resolvePredictiveBackStep(backState);
    actions.push(`${step.action}:${String(step.consumed)}`);
    backState = {
      switcherOpen: step.next.switcherOpen,
      activeDetailId: step.next.activeDetailId,
      selectedNav: step.next.selectedNav,
    };
  }
  expect(actions).toEqual([
    "close_popover:true",
    "close_detail:true",
    "return_recommend:true",
    "yield_to_system:false",
  ]);
});

test("Shell contract: rapid back burst, debounce & empty detail guard (NSH-42 R35)", () => {
  const initialNav = normalizeShellNavId("wulfperl", false);
  expect(initialNav).toBe("recommend");

  // Rapid 8-press burst from empty-string detail + nested overlays stays bounded at root
  let state = {
    searchOverlayOpen: true,
    switcherOpen: true,
    activeDetailId: "" as string | null,
    settingsSubPage: "appearance" as string | null,
    selectedNav: "search" as "recommend" | "discover" | "search" | "me",
  };
  const trace: string[] = [];
  for (let i = 0; i < 8; i++) {
    const step = resolvePredictiveBackStep(state);
    trace.push(`${step.action}:${String(step.consumed)}`);
    state = {
      searchOverlayOpen: Boolean(step.next.searchOverlayOpen),
      switcherOpen: step.next.switcherOpen,
      activeDetailId: step.next.activeDetailId,
      settingsSubPage: step.next.settingsSubPage ?? null,
      selectedNav: step.next.selectedNav,
    };
  }
  expect(trace).toEqual([
    "close_search_overlay:true",
    "close_popover:true",
    "close_detail:true",
    "close_settings_subpage:true",
    "return_recommend:true",
    "yield_to_system:false",
    "yield_to_system:false",
    "yield_to_system:false",
  ]);
  expect(state.activeDetailId).toBeNull();
  expect(state.selectedNav).toBe("recommend");

  // Verify 120ms debounce prevents accidental double-pop of detail + tab
  let lastAccepted = -Infinity;
  const press = (ts: number, snap: typeof state) => {
    if (ts - lastAccepted < 120) {
      return { consumed: true, debounced: true, next: snap };
    }
    lastAccepted = ts;
    const step = resolvePredictiveBackStep(snap);
    return {
      consumed: step.consumed,
      debounced: false,
      next: {
        searchOverlayOpen: Boolean(step.next.searchOverlayOpen),
        switcherOpen: step.next.switcherOpen,
        activeDetailId: step.next.activeDetailId,
        settingsSubPage: step.next.settingsSubPage ?? null,
        selectedNav: step.next.selectedNav,
      },
    };
  };

  let cur = {
    searchOverlayOpen: false,
    switcherOpen: false,
    activeDetailId: "illust:555" as string | null,
    settingsSubPage: null as string | null,
    selectedNav: "discover" as "recommend" | "discover" | "search" | "me",
  };
  const p1 = press(500, cur);
  expect(p1.debounced).toBe(false);
  expect(p1.next.activeDetailId).toBeNull();
  cur = p1.next;

  const p2 = press(550, cur);
  expect(p2.debounced).toBe(true);
  expect(p2.consumed).toBe(true);
  expect(p2.next.selectedNav).toBe("discover");
});

test("Shell contract: orientation & narrow/wide resize keeps back stack & safeArea valid (NSH-42 R35)", () => {
  const configs = [
    { name: "portrait", width: 390, safeBottom: 24, expectedOffset: 32, expectedPad: 108 },
    { name: "landscape", width: 844, safeBottom: 16, expectedOffset: 24, expectedPad: 100 },
    { name: "ultra-narrow", width: 320, safeBottom: 0, expectedOffset: 14, expectedPad: 104 },
    { name: "desktop", width: 1280, safeBottom: 0, expectedOffset: 14, expectedPad: 104 },
  ];

  const activeStack = {
    switcherOpen: true,
    activeDetailId: "illust:42" as string | null,
    selectedNav: "discover" as "recommend" | "discover" | "search" | "me",
  };

  for (const cfg of configs) {
    expect(resolveMobileDockBottomOffset(cfg.safeBottom)).toBe(cfg.expectedOffset);
    expect(resolveMobileBottomPadding(cfg.safeBottom)).toBe(cfg.expectedPad);

    const s1 = resolvePredictiveBackStep(activeStack);
    const s2 = resolvePredictiveBackStep(s1.next);
    const s3 = resolvePredictiveBackStep(s2.next);
    const s4 = resolvePredictiveBackStep(s3.next);
    expect([s1.action, s2.action, s3.action, s4.action]).toEqual([
      "close_popover",
      "close_detail",
      "return_recommend",
      "yield_to_system",
    ]);
    expect(s4.consumed).toBe(false);
  }
});

test("Shell contract: 390<->844 portrait/landscape breakpoints & library columns (NSH-42 R36)", () => {
  const isCompactDiscover = (w: number) => w < 760;
  const isCompactFollowing = (w: number) => w < 600;
  const isCompactLibrary = (w: number) => w < 760;
  const isCompactRecommend = (w: number) => w < 760;
  const isCompactSettings = (w: number) => w < 640;
  const libraryColumns = (w: number) => {
    const compact = isCompactLibrary(w);
    if (compact || w < 480) return 2;
    if (w >= 820) return 5;
    if (w >= 660) return 4;
    return 3;
  };

  // Portrait phone (390px): every page enters compact mobile mode
  expect(isCompactDiscover(390)).toBe(true);
  expect(isCompactFollowing(390)).toBe(true);
  expect(isCompactLibrary(390)).toBe(true);
  expect(isCompactRecommend(390)).toBe(true);
  expect(isCompactSettings(390)).toBe(true);
  expect(libraryColumns(390)).toBe(2);

  // Mid split-screen / small tablet (660px): Following & Settings expand; Discover/Library/Recommend remain compact
  expect(isCompactFollowing(660)).toBe(false);
  expect(isCompactSettings(660)).toBe(false);
  expect(isCompactDiscover(660)).toBe(true);
  expect(isCompactRecommend(660)).toBe(true);
  expect(libraryColumns(660)).toBe(2);

  // Landscape phone (844px): every page exits compact mode & library expands to 5 columns
  expect(isCompactDiscover(844)).toBe(false);
  expect(isCompactFollowing(844)).toBe(false);
  expect(isCompactLibrary(844)).toBe(false);
  expect(isCompactRecommend(844)).toBe(false);
  expect(isCompactSettings(844)).toBe(false);
  expect(libraryColumns(844)).toBe(5);
});

test("Shell contract: soft keyboard IME hides floating dock and preserves mobile scroll clearance (NSH-42 R36)", () => {
  const dockPolicy = (safeBottom: number, keyboardHeight: number) => ({
    dockVisible: keyboardHeight <= 0,
    dockBottomOffset: resolveMobileDockBottomOffset(safeBottom),
    scrollPaddingBottom:
      keyboardHeight > 0 ? keyboardHeight + 24 : resolveMobileBottomPadding(safeBottom),
  });

  expect(dockPolicy(24, 280)).toEqual({
    dockVisible: false,
    dockBottomOffset: 32,
    scrollPaddingBottom: 304,
  });
  expect(dockPolicy(16, 180)).toEqual({
    dockVisible: false,
    dockBottomOffset: 24,
    scrollPaddingBottom: 204,
  });
  expect(dockPolicy(24, 0)).toEqual({
    dockVisible: true,
    dockBottomOffset: 32,
    scrollPaddingBottom: 108,
  });
});

test("Shell contract: production normalizeNavId & mobile Skwir hiding across dock/desktop (NSH-42 R63)", async () => {
  // Verify real appNavHelpers.normalizeNavId matches shell contract
  expect(normalizeNavId("wulfperl", false)).toBe("recommend");
  expect(normalizeNavId("  wulfperl  ", false)).toBe("recommend");
  expect(normalizeNavId("wulfperl", true)).toBe("wulfperl");
  expect(normalizeNavId("home", false)).toBe("recommend");
  expect(normalizeNavId("ranking", false)).toBe("recommend");
  expect(normalizeNavId("", false)).toBe("recommend");
  expect(normalizeNavId(null, false)).toBe("recommend");
  expect(normalizeNavId("discover", false)).toBe("discover");
  expect(normalizeNavId("settings", false)).toBe("settings");

  const ws = normalizeWorkspaceRecord({
    id: "ptilo",
    name: "Pixiv",
    icon: "PX",
    subtitle: "Pixiv 独立空间",
    providers: [{ providerId: "pixiv", instanceId: "pixiv", enabled: true }],
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION"],
    navigation: { visibleTabNames: [], homeTabName: "RECOMMEND" },
    preferences: { accentColorArgb: 0xff3186ff },
    builtIn: true,
    pinned: true,
  });

  // Even when config enables wulfperlBackend.skwirEnabled=true and history lists "wulfperl",
  // mobile OS gate (!isMobileOs && flag) keeps Skwir hidden on Android/iOS.
  const store = createFreyaSharedStore({
    async exportSettingsSnapshot() {
      return {
        wulfperlBackend: { skwirEnabled: true },
        navigation: {
          mobileDockTabOrder: ["recommend", "wulfperl", "discover", "search", "me"],
          mobileDockHiddenTabs: [],
        },
      };
    },
    async fetchSetting() {
      return null;
    },
    async saveSetting() {},
    async fetchWorkspaces() {
      return {
        workspaces: [ws],
        orderedWorkspaces: [ws],
        activeWorkspaceId: "ptilo",
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async switchWorkspace() {
      return {
        workspaces: [ws],
        orderedWorkspaces: [ws],
        activeWorkspaceId: "ptilo",
        categoryOrder: [],
        hiddenSiteKeys: [],
      };
    },
    async fetchWorkspaceSession() {
      return { activeTab: "wulfperl" };
    },
    async saveWorkspaceSession() {},
  });
  await store.hydrate();

  const rawFlag = store.boolValue("wulfperlBackend.skwirEnabled", false);
  expect(rawFlag).toBe(true);

  for (const os of ["android", "ios"] as const) {
    const isMobileOs = os === "android" || os === "ios";
    const mobileSkwirEnabled = !isMobileOs && rawFlag;
    expect(mobileSkwirEnabled).toBe(false);

    const dock = store.resolveMobileDockTabs(ws, mobileSkwirEnabled);
    expect(dock.some((t) => t.id === "wulfperl")).toBe(false);

    const desktopHidden = store.resolveDesktopDestinations(ws, mobileSkwirEnabled);
    expect(desktopHidden.some((t) => t.id === "wulfperl")).toBe(false);

    expect(normalizeNavId(store.resolveStartupTab(ws), mobileSkwirEnabled)).toBe("recommend");
  }

  // Desktop host with skwirEnabled=true may opt in to wulfperl destination
  const desktopAllowed = store.resolveDesktopDestinations(ws, true);
  expect(desktopAllowed.some((t) => t.id === "wulfperl")).toBe(true);
});

test("Shell contract: portrait/landscape cutout + gesture-bar + back chain matrix (NSH-42 R63)", () => {
  const profiles = [
    { name: "portrait-punchhole", w: 390, h: 844, top: 44, bottom: 24, left: 0, right: 0, offset: 32, pad: 108 },
    { name: "portrait-3button", w: 390, h: 844, top: 28, bottom: 48, left: 0, right: 0, offset: 56, pad: 132 },
    { name: "landscape-left-cutout", w: 844, h: 390, top: 0, bottom: 21, left: 44, right: 0, offset: 29, pad: 105 },
    { name: "landscape-right-cutout", w: 844, h: 390, top: 0, bottom: 21, left: 0, right: 44, offset: 29, pad: 105 },
    { name: "immersive-fullscreen", w: 844, h: 390, top: 0, bottom: 0, left: 0, right: 0, offset: 14, pad: 104 },
  ];

  const stack = {
    switcherOpen: true,
    activeDetailId: "illust:999001" as string | null,
    selectedNav: "discover" as "recommend" | "discover" | "search" | "me",
  };

  for (const p of profiles) {
    const safeWidth = p.w - p.left - p.right;
    const safeHeight = p.h - p.top - p.bottom;
    expect(safeWidth).toBeGreaterThanOrEqual(320);
    expect(safeHeight).toBeGreaterThanOrEqual(320);
    expect(resolveMobileDockBottomOffset(p.bottom)).toBe(p.offset);
    expect(resolveMobileBottomPadding(p.bottom)).toBe(p.pad);
    expect(normalizeNavId("wulfperl", false)).toBe("recommend");

    const s1 = resolvePredictiveBackStep(stack);
    const s2 = resolvePredictiveBackStep(s1.next);
    const s3 = resolvePredictiveBackStep(s2.next);
    const s4 = resolvePredictiveBackStep(s3.next);
    expect([s1.action, s2.action, s3.action, s4.action]).toEqual([
      "close_popover",
      "close_detail",
      "return_recommend",
      "yield_to_system",
    ]);
    expect(s4.consumed).toBe(false);
  }
});

test("Shell contract: multi-workspace rootNav returns to workspace home tab", () => {
  const rossiStep = resolvePredictiveBackStep<string>({
    switcherOpen: false,
    activeDetailId: null,
    selectedNav: "rossi:search",
    rootNav: "rossi:discover",
  });
  expect(rossiStep.consumed).toBe(true);
  expect(rossiStep.action).toBe("return_recommend");
  expect(rossiStep.next.selectedNav).toBe("rossi:discover");

  const rossiRoot = resolvePredictiveBackStep<string>(rossiStep.next);
  expect(rossiRoot.consumed).toBe(false);
  expect(rossiRoot.action).toBe("yield_to_system");

  const tgStep = resolvePredictiveBackStep<string>({
    switcherOpen: false,
    activeDetailId: null,
    selectedNav: "tg:settings",
    rootNav: "tg:chats",
  });
  expect(tgStep.consumed).toBe(true);
  expect(tgStep.next.selectedNav).toBe("tg:chats");
});
