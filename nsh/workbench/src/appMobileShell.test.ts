/**
 * NSH-42 R71 Contract tests for `src/appMobileShell.ts`:
 * - Native `safeArea()` & `keyboardFrame()` reactive inset normalization (no hardcoded 32/20 fallback)
 * - Native `BackHandler.on("press", ...)` registration, 5-level consumption order, yield-to-system, and cleanup
 */

import { signal, type Edges } from "nsh";
import { expect, test } from "nsh/test";
import {
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
} from "../../packages/venire-ui/src/components/mobile/mobileDockLayout";
import {
  bindAppRootBackHandler,
  createAppMobileSafeArea,
  createAppRootBackHandler,
  normalizeSafeAreaEdge,
  normalizeSafeAreaEdges,
  shouldHideMobileBottomDock,
  toPredictiveBackNavId,
  type BackHandlerLike,
} from "./appMobileShell";

test("normalizeSafeAreaEdge & normalizeSafeAreaEdges sanitize invalid, negative and fractional values", () => {
  expect(normalizeSafeAreaEdge(undefined)).toBe(0);
  expect(normalizeSafeAreaEdge(null)).toBe(0);
  expect(normalizeSafeAreaEdge(Number.NaN)).toBe(0);
  expect(normalizeSafeAreaEdge(-12)).toBe(0);
  expect(normalizeSafeAreaEdge(0)).toBe(0);
  expect(normalizeSafeAreaEdge(28.4)).toBe(28);
  expect(normalizeSafeAreaEdge(33.6)).toBe(34);

  expect(normalizeSafeAreaEdges(null)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  expect(
    normalizeSafeAreaEdges({ top: 44.2, right: -4, bottom: 23.8, left: Number.NaN }),
  ).toEqual({
    top: 44,
    right: 0,
    bottom: 24,
    left: 0,
  });
});

test("createAppMobileSafeArea tracks reactive safeArea edges without hardcoded 32/20 fallback", () => {
  const insets = signal<Edges>({ top: 0, right: 0, bottom: 0, left: 0 });
  const ime = signal({ height: 0, duration: 0 });
  const shell = createAppMobileSafeArea({
    readSafeArea: insets,
    readKeyboardFrame: ime,
  });

  // Immersive / desktop zero insets stay 0 (never hardcoded 32/20)
  expect(shell.safeTop()).toBe(0);
  expect(shell.safeBottom()).toBe(0);
  expect(shell.safeLeft()).toBe(0);
  expect(shell.safeRight()).toBe(0);
  expect(shell.dockVisible()).toBe(true);
  expect(shell.dockBottomOffset()).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);

  // Android portrait punch-hole + gesture bar (top 28, bottom 24)
  insets.set({ top: 28, right: 0, bottom: 24, left: 0 });
  expect(shell.safeTop()).toBe(28);
  expect(shell.safeBottom()).toBe(24);
  expect(shell.dockBottomOffset()).toBe(32);
  expect(shell.contentBottomPadding()).toBe(108);

  // Android 3-button navigation bar (top 28, bottom 48)
  insets.set({ top: 28, right: 0, bottom: 48, left: 0 });
  expect(shell.safeBottom()).toBe(48);
  expect(shell.dockBottomOffset()).toBe(56);
  expect(shell.contentBottomPadding()).toBe(132);

  // Landscape cutout (left 44, bottom 21)
  insets.set({ top: 0, right: 0, bottom: 21, left: 44 });
  expect(shell.safeTop()).toBe(0);
  expect(shell.safeLeft()).toBe(44);
  expect(shell.safeBottom()).toBe(21);
  expect(shell.dockBottomOffset()).toBe(29);
  expect(shell.contentBottomPadding()).toBe(105);

  // Soft keyboard open (280px): hides floating dock and reserves keyboard + 24px breathing room
  ime.set({ height: 280, duration: 250 });
  expect(shell.keyboardHeight()).toBe(280);
  expect(shell.dockVisible()).toBe(false);
  expect(shell.contentBottomPadding()).toBe(304);

  // Soft keyboard closed: restores dock and safe-area clearance
  ime.set({ height: 0, duration: 200 });
  expect(shell.dockVisible()).toBe(true);
  expect(shell.contentBottomPadding()).toBe(105);
});

test("toPredictiveBackNavId maps non-recommend shell tabs into returnable sub-tabs", () => {
  expect(toPredictiveBackNavId("recommend")).toBe("recommend");
  expect(toPredictiveBackNavId("discover")).toBe("discover");
  expect(toPredictiveBackNavId("search")).toBe("search");
  expect(toPredictiveBackNavId("me")).toBe("me");
  expect(toPredictiveBackNavId("following")).toBe("search");
  expect(toPredictiveBackNavId("library")).toBe("search");
  expect(toPredictiveBackNavId("settings")).toBe("search");
  expect(toPredictiveBackNavId("quickReview")).toBe("search");
});

test("bindAppRootBackHandler hooks BackHandler.on('press') with 5-level chain and idempotent cleanup", () => {
  const topCustomizerOpen = signal(true);
  const switcherOpen = signal(true);
  const activeDetailId = signal<string | null>("illust:124883210");
  const selectedNav = signal<string>("settings");
  const events: string[] = [];

  let registeredListener: (() => boolean | void) | null = null;
  let unsubscribedCount = 0;
  let registeredCleanup: (() => void) | null = null;

  const fakeBackHandler: BackHandlerLike = {
    on(event, listener) {
      expect(event).toBe("press");
      registeredListener = listener;
      return () => {
        unsubscribedCount += 1;
        if (registeredListener === listener) {
          registeredListener = null;
        }
      };
    },
  };

  const binding = bindAppRootBackHandler(
    {
      topCustomizerOpen,
      switcherOpen,
      activeDetailId,
      selectedNav,
      onCloseTopCustomizer: () => {
        events.push("close_customizer");
        topCustomizerOpen.set(false);
      },
      onCloseSwitcher: () => {
        events.push("close_switcher");
        switcherOpen.set(false);
      },
      onCloseDetail: () => {
        events.push("close_detail");
        activeDetailId.set(null);
      },
      onReturnRecommend: () => {
        events.push("return_recommend");
        selectedNav.set("recommend");
      },
    },
    {
      backHandler: fakeBackHandler,
      registerCleanup: (fn) => {
        registeredCleanup = fn;
      },
    },
  );

  expect(registeredListener).not.toBeNull();
  expect(registeredCleanup).not.toBeNull();

  // Press 1: closes topCustomizer modal
  expect(registeredListener!()).toBe(true);
  expect(topCustomizerOpen()).toBe(false);
  expect(switcherOpen()).toBe(true);

  // Press 2: closes workspace switcher popover
  expect(registeredListener!()).toBe(true);
  expect(switcherOpen()).toBe(false);
  expect(activeDetailId()).toBe("illust:124883210");

  // Press 3: closes detail overlay
  expect(registeredListener!()).toBe(true);
  expect(activeDetailId()).toBeNull();
  expect(selectedNav()).toBe("settings");

  // Press 4: returns from settings sub-tab to recommend
  expect(registeredListener!()).toBe(true);
  expect(selectedNav()).toBe("recommend");

  // Press 5: root recommend state yields false to Android system predictive back
  expect(registeredListener!()).toBe(false);
  expect(events).toEqual([
    "close_customizer",
    "close_switcher",
    "close_detail",
    "return_recommend",
  ]);

  // Cleanup unsubscribes exactly once even if called twice
  registeredCleanup!();
  binding.dispose();
  expect(unsubscribedCount).toBe(1);
  expect(registeredListener).toBeNull();
});

test("createAppRootBackHandler handles missing BackHandler gracefully", () => {
  const activeDetailId = signal<string | null>("illust:777");
  const binding = bindAppRootBackHandler(
    {
      topCustomizerOpen: () => false,
      switcherOpen: () => false,
      activeDetailId,
      selectedNav: () => "recommend",
      onCloseTopCustomizer: () => {},
      onCloseSwitcher: () => {},
      onCloseDetail: () => activeDetailId.set(null),
      onReturnRecommend: () => {},
    },
    {
      backHandler: null,
      registerCleanup: null,
    },
  );

  expect(binding.handleBackPress()).toBe(true);
  expect(activeDetailId()).toBeNull();
  expect(binding.handleBackPress()).toBe(false);
  binding.dispose();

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

test("root back consumes customizer, bubble layers, then the underlying detail", () => {
  const closed: string[] = [];
  let modal = true, layers = 2;
  const back = createAppRootBackHandler({
    topCustomizerOpen: () => modal, switcherOpen: () => false,
    activeDetailId: () => "illust:1", selectedNav: () => "search",
    onCloseTopCustomizer: () => { modal = false; closed.push("modal"); },
    onCloseSwitcher: () => closed.push("switcher"),
    onBubbleBack: () => {
      if (!layers) return false;
      layers--;
      closed.push("bubble");
      return true;
    },
    onCloseDetail: () => closed.push("detail"), onReturnRecommend: () => closed.push("feed"),
  });
  for (let i = 0; i < 4; i++) expect(back()).toBe(true);
  expect(closed).toEqual(["modal","bubble","bubble","detail"]);
});

test("shouldHideMobileBottomDock hides dock on quickReview, settings, stats, downloads and unpinned tabs", () => {
  const defaultDock = ["recommend", "discover", "following", "library", "me"];
  expect(shouldHideMobileBottomDock({ activeNav: "recommend", dockTabIds: defaultDock })).toBe(false);
  expect(shouldHideMobileBottomDock({ activeNav: "following", dockTabIds: defaultDock })).toBe(false);
  expect(shouldHideMobileBottomDock({ activeNav: "quickReview", dockTabIds: defaultDock })).toBe(true);
  expect(shouldHideMobileBottomDock({ activeNav: "downloads", dockTabIds: defaultDock })).toBe(true);
  expect(shouldHideMobileBottomDock({ activeNav: "stats", dockTabIds: defaultDock })).toBe(true);
  expect(shouldHideMobileBottomDock({ activeNav: "search", dockTabIds: defaultDock })).toBe(true);
  expect(shouldHideMobileBottomDock({ activeNav: "settings", dockTabIds: [...defaultDock, "settings"] })).toBe(true);
  expect(shouldHideMobileBottomDock({ activeNav: "recommend", dockTabIds: defaultDock, hideForExtraOverlay: true })).toBe(true);
});
