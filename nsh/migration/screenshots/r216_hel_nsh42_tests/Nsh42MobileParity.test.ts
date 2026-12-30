/**
 * `[V29-R93-HEL-NSH42-MOBILE-TEST]`
 * Pure `nsh/test` parity contract suite locking NSH-42 mobile shell invariants:
 * 1. Mobile Skwir (`wulfperl`) tab hidden by default across default, legacy order,
 *    profile, site-scoped dock layout, and empty-order fallback paths (with explicit
 *    opt-in `includeWulfperl = true` and 5-slot cap contracts).
 * 2. Safe-area inset normalization and fallback boundaries across `mobileDockLayout.ts`
 *    and `appMobileShell.ts` (zero, negative, NaN/Infinity, fractional, undefined,
 *    reactive getter, landscape cutout, 3-button nav, and IME open/close).
 * 3. Predictive Back consumption hierarchy, immutability, cooldown debounce guard,
 *    nav-id mapping, root handler callback routing, and idempotent cleanup.
 *
 * Constraints:
 * - Zero `node:*` imports — test runner imports strictly `expect`, `test` from `nsh/test`.
 * - Zero source modifications, zero `vendor/` edits, zero hotspot edits.
 *
 * Run with: `cd nsh/workbench && nsh test Nsh42MobileParity.test.ts`
 */

import { expect, test } from "nsh/test";
import {
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
  normalizeSafeAreaBottom,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
} from "../../../packages/venire-ui/src/components/mobile/mobileDockLayout";
import {
  bindAppRootBackHandler,
  createAppMobileSafeArea,
  createAppRootBackHandler,
  normalizeSafeAreaEdge,
  normalizeSafeAreaEdges,
  toPredictiveBackNavId,
  type BackHandlerLike,
} from "../../../workbench/src/appMobileShell";
import { createFreyaSharedStore } from "../../../workbench/src/freyaSharedStore";
import { normalizeWorkspaceRecord } from "../../../workbench/src/ptiloBackend";
import {
  createPredictiveBackDispatcher,
  resolvePredictiveBackStep,
  type PredictiveBackSnapshot,
} from "../../../workbench/src/predictiveBackPolicy";

function makeStoreWithKv(kv: Record<string, string>) {
  const store = createFreyaSharedStore({
    exportSettingsSnapshot: async () => ({}),
    fetchSetting: async () => null,
    saveSetting: async () => {},
    fetchWorkspaces: async () => ({
      activeWorkspaceId: "ptilo",
      workspaces: [],
      orderedWorkspaces: [],
      categoryOrder: [],
      hiddenSiteKeys: [],
    }),
    fetchWorkspaceSession: async () => ({}),
    saveWorkspaceSession: async () => {},
    switchWorkspace: async () => ({
      activeWorkspaceId: "ptilo",
      workspaces: [],
      orderedWorkspaces: [],
      categoryOrder: [],
      hiddenSiteKeys: [],
    }),
  });
  store.kvCache.set(kv);
  return store;
}

// ---------------------------------------------------------------------------
// 1. Mobile Skwir (wulfperl) tab default-hidden contract
// ---------------------------------------------------------------------------

test("NSH-42 #1: resolveMobileDockTabs hides wulfperl by default even when legacy order includes it", () => {
  const defaultStore = makeStoreWithKv({});
  const defaultIds = defaultStore.resolveMobileDockTabs().map((t) => t.id);
  expect(defaultIds).toEqual(["recommend", "discover", "following", "me"]);
  expect(defaultIds.includes("wulfperl")).toBe(false);

  // Legacy global mobileDockTabOrder explicitly containing wulfperl
  const legacyOrderStore = makeStoreWithKv({
    "navigation.mobileDockTabOrder": JSON.stringify([
      "recommend",
      "wulfperl",
      "discover",
      "me",
    ]),
  });
  const legacyIds = legacyOrderStore.resolveMobileDockTabs().map((t) => t.id);
  expect(legacyIds).toEqual(["recommend", "discover", "me"]);
  expect(legacyIds.includes("wulfperl")).toBe(false);

  // Legacy mobileDockProfile containing wulfperl
  const legacyProfileStore = makeStoreWithKv({
    "ptiloExtensions.mobileDockProfile": JSON.stringify({
      tabOrder: ["recommend", "discover", "wulfperl", "me"],
      hiddenTabs: [],
    }),
  });
  const profileIds = legacyProfileStore.resolveMobileDockTabs().map((t) => t.id);
  expect(profileIds).toEqual(["recommend", "discover", "me"]);
  expect(profileIds.includes("wulfperl")).toBe(false);

  // Empty mobileDockTabOrder falls back to defaults without wulfperl
  const emptyOrderStore = makeStoreWithKv({
    "navigation.mobileDockTabOrder": JSON.stringify([]),
  });
  const fallbackIds = emptyOrderStore.resolveMobileDockTabs().map((t) => t.id);
  expect(fallbackIds).toEqual(["recommend", "discover", "following", "me"]);
  expect(fallbackIds.includes("wulfperl")).toBe(false);
});

test("NSH-42 #2: resolveMobileDockTabs hides wulfperl on site-scoped dock layouts by default", () => {
  const siteWs = normalizeWorkspaceRecord({
    id: "danbooru",
    name: "Danbooru",
    icon: "DB",
    subtitle: "Danbooru",
    providers: [{ providerId: "danbooru", instanceId: "danbooru", enabled: true }],
    features: ["GALLERY", "DETAIL", "SEARCH", "COLLECTION", "DOWNLOAD"],
    navigation: { visibleTabNames: [], homeTabName: "RECOMMEND" },
    preferences: { defaultGalleryScope: "SINGLE", defaultSearchInstanceId: "danbooru" },
    builtIn: false,
    pinned: false,
  });

  const store = makeStoreWithKv({
    "navigation.siteDockLayouts": JSON.stringify({
      danbooru: {
        mobileDockTabOrder: ["recommend", "wulfperl", "search", "me"],
        mobileDockHiddenTabs: [],
      },
    }),
  });

  const defaultSiteIds = store.resolveMobileDockTabs(siteWs).map((t) => t.id);
  expect(defaultSiteIds).toEqual(["recommend", "search", "me"]);
  expect(defaultSiteIds.includes("wulfperl")).toBe(false);

  const optInSiteIds = store.resolveMobileDockTabs(siteWs, true).map((t) => t.id);
  expect(optInSiteIds).toEqual(["recommend", "wulfperl", "search", "me"]);
});

test("NSH-42 #3: resolveMobileDockTabs honors explicit opt-in, hiddenTabs override, and 5-slot cap", () => {
  // Explicit includeWulfperl=true with room (< 5) appends/keeps wulfperl
  const optInStore = makeStoreWithKv({
    "navigation.mobileDockTabOrder": JSON.stringify(["recommend", "discover", "following", "me"]),
    "navigation.mobileDockHiddenTabs": JSON.stringify([]),
  });
  expect(optInStore.resolveMobileDockTabs(undefined, true).map((t) => t.id)).toEqual([
    "recommend",
    "discover",
    "following",
    "me",
    "wulfperl",
  ]);

  // Explicit hiddenTabs suppresses wulfperl even when includeWulfperl=true
  const hiddenStore = makeStoreWithKv({
    "navigation.mobileDockTabOrder": JSON.stringify(["recommend", "wulfperl", "me"]),
    "navigation.mobileDockHiddenTabs": JSON.stringify(["wulfperl"]),
  });
  expect(hiddenStore.resolveMobileDockTabs(undefined, true).map((t) => t.id)).toEqual([
    "recommend",
    "me",
  ]);

  // 5-slot cap prevents appending wulfperl when 5 tabs already occupy the dock
  const fullStore = makeStoreWithKv({
    "navigation.mobileDockTabOrder": JSON.stringify([
      "recommend",
      "discover",
      "following",
      "search",
      "me",
    ]),
    "navigation.mobileDockHiddenTabs": JSON.stringify([]),
  });
  const fullIds = fullStore.resolveMobileDockTabs(undefined, true).map((t) => t.id);
  expect(fullIds.length).toBe(5);
  expect(fullIds.includes("wulfperl")).toBe(false);

  // Desktop default keeps wulfperl enabled as contrast baseline
  const desktopIds = optInStore.resolveDesktopDestinations().map((t) => t.id);
  expect(desktopIds.includes("wulfperl")).toBe(true);
});

// ---------------------------------------------------------------------------
// 2. Safe-area normalization & fallback boundary contract
// ---------------------------------------------------------------------------

test("NSH-42 #4: mobileDockLayout sanitizes invalid bottom insets and applies fallback constants", () => {
  expect(normalizeSafeAreaBottom(undefined)).toBe(0);
  expect(normalizeSafeAreaBottom(0)).toBe(0);
  expect(normalizeSafeAreaBottom(-18)).toBe(0);
  expect(normalizeSafeAreaBottom(Number.NaN)).toBe(0);
  expect(normalizeSafeAreaBottom(Number.POSITIVE_INFINITY)).toBe(0);
  expect(normalizeSafeAreaBottom(Number.NEGATIVE_INFINITY)).toBe(0);
  expect(normalizeSafeAreaBottom(23.4)).toBe(23);
  expect(normalizeSafeAreaBottom(23.6)).toBe(24);
  expect(normalizeSafeAreaBottom(() => 34.2)).toBe(34);
  expect(normalizeSafeAreaBottom(() => -5)).toBe(0);

  // Zero / invalid insets fall back to declared default constants
  expect(resolveMobileDockBottomOffset(undefined)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(resolveMobileDockBottomOffset(0)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(resolveMobileDockBottomOffset(-10, 18)).toBe(18);
  expect(resolveMobileDockBottomOffset(Number.NaN, 16)).toBe(16);

  // Positive insets always add 8px clearance above system gesture bar
  expect(resolveMobileDockBottomOffset(1)).toBe(9);
  expect(resolveMobileDockBottomOffset(24)).toBe(32);
  expect(resolveMobileDockBottomOffset(() => 48)).toBe(56);

  // Bottom content padding falls back to MAX_CLEARANCE when inset <= 0
  expect(resolveMobileBottomPadding(undefined)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
  expect(resolveMobileBottomPadding(0)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
  expect(resolveMobileBottomPadding(-4)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
  expect(resolveMobileBottomPadding(0, { fallback: 96 })).toBe(96);

  // Positive insets use (base ?? outerHeight + 20) + sa
  expect(resolveMobileBottomPadding(24)).toBe(MOBILE_DOCK_OUTER_HEIGHT_PX + 20 + 24);
  expect(resolveMobileBottomPadding(24, { base: 80 })).toBe(104);
  expect(resolveMobileBottomPadding(() => 48)).toBe(MOBILE_DOCK_OUTER_HEIGHT_PX + 20 + 48);
});

test("NSH-42 #5: createAppMobileSafeArea avoids hardcoded 32/20 fallback and handles IME transitions", () => {
  expect(normalizeSafeAreaEdge(undefined)).toBe(0);
  expect(normalizeSafeAreaEdge(null)).toBe(0);
  expect(normalizeSafeAreaEdge(Number.NaN)).toBe(0);
  expect(normalizeSafeAreaEdge(Number.POSITIVE_INFINITY)).toBe(0);
  expect(normalizeSafeAreaEdge(-9)).toBe(0);
  expect(normalizeSafeAreaEdge(27.5)).toBe(28);
  expect(
    normalizeSafeAreaEdges({ top: 31.2, right: -1, bottom: 24.4, left: Number.NaN }),
  ).toEqual({ top: 31, right: 0, bottom: 24, left: 0 });

  let currentEdges: { top?: number; right?: number; bottom?: number; left?: number } | null = {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  };
  let currentIme: { height: number; duration?: number } | null = { height: 0, duration: 0 };

  const shell = createAppMobileSafeArea({
    readSafeArea: () => currentEdges,
    readKeyboardFrame: () => currentIme,
    imeBottomSpacing: 20,
  });

  // Zero / immersive insets stay 0 (never hardcoded 32/20)
  expect(shell.edges()).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  expect(shell.dockVisible()).toBe(true);
  expect(shell.dockBottomOffset()).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);

  // Null sensor payload fails safely to zero edges + fallback clearance
  currentEdges = null;
  currentIme = null;
  expect(shell.edges()).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  expect(shell.keyboardHeight()).toBe(0);
  expect(shell.dockVisible()).toBe(true);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);

  // Landscape cutout + gesture bar
  currentEdges = { top: 0, right: 0, bottom: 21.6, left: 44.2 };
  expect(shell.safeLeft()).toBe(44);
  expect(shell.safeBottom()).toBe(22);
  expect(shell.dockBottomOffset()).toBe(30);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_OUTER_HEIGHT_PX + 20 + 22);

  // IME open hides dock and uses imeHeight + custom imeBottomSpacing
  currentIme = { height: 296.4, duration: 240 };
  expect(shell.keyboardHeight()).toBe(296);
  expect(shell.dockVisible()).toBe(false);
  expect(shell.contentBottomPadding()).toBe(316);

  // IME close restores dock and safe-area clearance
  currentIme = { height: 0, duration: 180 };
  expect(shell.dockVisible()).toBe(true);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_OUTER_HEIGHT_PX + 20 + 22);
});

// ---------------------------------------------------------------------------
// 3. Predictive Back policy & root BackHandler binding contract
// ---------------------------------------------------------------------------

test("NSH-42 #6: resolvePredictiveBackStep enforces full 8-level priority without mutating input", () => {
  const initial: PredictiveBackSnapshot = {
    searchOverlayOpen: true,
    modalOpen: true,
    drawerOpen: true,
    switcherOpen: true,
    detailSubModule: "comments",
    activeDetailId: "illust:999",
    settingsSubPage: "appearance",
    selectedNav: "me",
  };
  const snapshotBefore = JSON.stringify(initial);

  const expectedActions = [
    "close_search_overlay",
    "close_modal",
    "close_drawer",
    "close_popover",
    "close_detail_submodule",
    "close_detail",
    "close_settings_subpage",
    "return_recommend",
  ] as const;

  let cur = initial;
  for (const expectedAction of expectedActions) {
    const step = resolvePredictiveBackStep(cur);
    expect(step.consumed).toBe(true);
    expect(step.action).toBe(expectedAction);
    cur = step.next;
  }

  // Root recommend state yields to Android system predictive back
  const rootStep = resolvePredictiveBackStep(cur);
  expect(rootStep.consumed).toBe(false);
  expect(rootStep.action).toBe("yield_to_system");
  expect(rootStep.next).toEqual(cur);

  // Original input snapshot remains untouched
  expect(JSON.stringify(initial)).toBe(snapshotBefore);
});

test("NSH-42 #7: createPredictiveBackDispatcher guards rapid duplicate presses and sanitizes cooldown", () => {
  const state: PredictiveBackSnapshot = {
    switcherOpen: true,
    activeDetailId: "illust:123",
    selectedNav: "discover",
  };

  const dispatch = createPredictiveBackDispatcher(250);
  const first = dispatch(state, 1000);
  expect(first.consumed).toBe(true);
  expect(first.debounced).toBe(false);
  expect(first.action).toBe("close_popover");
  expect(first.next.switcherOpen).toBe(false);

  // Within cooldown window: swallowed without popping activeDetailId
  const tooSoon = dispatch(first.next, 1180);
  expect(tooSoon.consumed).toBe(true);
  expect(tooSoon.debounced).toBe(true);
  expect(tooSoon.action).toBe("debounced");
  expect(tooSoon.next.activeDetailId).toBe("illust:123");

  // At exact cooldown boundary: allowed to consume next layer
  const afterCooldown = dispatch(first.next, 1250);
  expect(afterCooldown.consumed).toBe(true);
  expect(afterCooldown.debounced).toBe(false);
  expect(afterCooldown.action).toBe("close_detail");
  expect(afterCooldown.next.activeDetailId).toBeNull();

  // Negative / NaN cooldown safely disables debouncing
  const negDispatch = createPredictiveBackDispatcher(-100);
  expect(negDispatch(state, 10).action).toBe("close_popover");
  expect(negDispatch(first.next, 11).action).toBe("close_detail");

  const nanDispatch = createPredictiveBackDispatcher(Number.NaN);
  expect(nanDispatch(state, 10).action).toBe("close_popover");
  expect(nanDispatch(first.next, 11).action).toBe("close_detail");
});

test("NSH-42 #8: appMobileShell maps nav IDs, dispatches root back chain, and cleans up idempotently", () => {
  expect(toPredictiveBackNavId("recommend")).toBe("recommend");
  expect(toPredictiveBackNavId("discover")).toBe("discover");
  expect(toPredictiveBackNavId("search")).toBe("search");
  expect(toPredictiveBackNavId("me")).toBe("me");
  expect(toPredictiveBackNavId("following")).toBe("search");
  expect(toPredictiveBackNavId("wulfperl")).toBe("search");
  expect(toPredictiveBackNavId("settings")).toBe("search");

  let topCustomizerOpen = true;
  let switcherOpen = true;
  let activeDetailId: string | null = "illust:42";
  let selectedNav = "following";
  const trace: string[] = [];

  let listener: (() => boolean | void) | null = null;
  let cleanupFn: (() => void) | null = null;
  let unsubscribeCount = 0;

  const fakeBackHandler: BackHandlerLike = {
    on(event, fn) {
      expect(event).toBe("press");
      listener = fn;
      return () => {
        unsubscribeCount += 1;
        listener = null;
      };
    },
  };

  const binding = bindAppRootBackHandler(
    {
      topCustomizerOpen: () => topCustomizerOpen,
      switcherOpen: () => switcherOpen,
      activeDetailId: () => activeDetailId,
      selectedNav: () => selectedNav,
      onCloseTopCustomizer: () => {
        trace.push("close_modal");
        topCustomizerOpen = false;
      },
      onCloseSwitcher: () => {
        trace.push("close_popover");
        switcherOpen = false;
      },
      onCloseDetail: () => {
        trace.push("close_detail");
        activeDetailId = null;
      },
      onReturnRecommend: () => {
        trace.push("return_recommend");
        selectedNav = "recommend";
      },
    },
    {
      backHandler: fakeBackHandler,
      registerCleanup: (fn) => {
        cleanupFn = fn;
      },
    },
  );

  expect(listener!()).toBe(true);
  expect(listener!()).toBe(true);
  expect(listener!()).toBe(true);
  expect(listener!()).toBe(true);
  expect(listener!()).toBe(false);
  expect(trace).toEqual([
    "close_modal",
    "close_popover",
    "close_detail",
    "return_recommend",
  ]);

  cleanupFn!();
  binding.dispose();
  expect(unsubscribeCount).toBe(1);
  expect(listener).toBeNull();

  // Direct handler without BackHandler still enforces yield-to-system at root
  const direct = createAppRootBackHandler({
    topCustomizerOpen: () => false,
    switcherOpen: () => false,
    activeDetailId: () => null,
    selectedNav: () => "recommend",
    onCloseTopCustomizer: () => {},
    onCloseSwitcher: () => {},
    onCloseDetail: () => {},
    onReturnRecommend: () => {},
  });
  expect(direct()).toBe(false);
});
