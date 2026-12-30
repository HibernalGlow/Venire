/**
 * V29-R143-HEL-NSH42-EDGE-TESTS
 * Standalone pure `nsh/test` edge-case suite covering NSH-42 gaps from
 * `20261230-r140_hel-nsh42-gaps.md`:
 * - PB-1: Rebuild / remount double-bind prevention & idempotent dispose
 * - PB-2: Cooldown guard with +Infinity and clock rollback recovery
 * - PB-3: Mixed arbitration between activeDetailId and returnable sub-tabs
 * - SA-1: Portrait / landscape orientation flip clears stale edge insets
 * - SA-2: safeArea inset update while IME is open applies on IME close
 * - SA-3: Immersive 0 -> 24 -> 0 round-trip & base=0 bottom padding
 */

import { expect, test } from "nsh/test";
import {
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
} from "../../../packages/venire-ui/src/components/mobile/mobileDockLayout";
import {
  bindAppRootBackHandler,
  createAppMobileSafeArea,
  createAppRootBackHandler,
  toPredictiveBackNavId,
  type BackHandlerLike,
} from "../../../workbench/src/appMobileShell";
import {
  createPredictiveBackDispatcher,
  resolvePredictiveBackStep,
  type PredictiveBackSnapshot,
} from "../../../workbench/src/predictiveBackPolicy";

test("PB-1: remounting bindAppRootBackHandler unsubscribes previous listener and avoids double-firing", () => {
  const listeners: Array<() => boolean | void> = [];
  const cleanups: Array<() => void> = [];
  let unsubscribedTotal = 0;

  const fakeBackHandler: BackHandlerLike = {
    on(event, listener) {
      expect(event).toBe("press");
      listeners.push(listener);
      let removed = false;
      return () => {
        if (removed) return;
        removed = true;
        unsubscribedTotal += 1;
        const idx = listeners.indexOf(listener);
        if (idx >= 0) listeners.splice(idx, 1);
      };
    },
  };

  let mount1Closes = 0;
  let mount2Closes = 0;

  const binding1 = bindAppRootBackHandler(
    {
      topCustomizerOpen: () => false,
      switcherOpen: () => false,
      activeDetailId: () => "illust:1",
      selectedNav: () => "recommend",
      onCloseTopCustomizer: () => {},
      onCloseSwitcher: () => {},
      onCloseDetail: () => {
        mount1Closes += 1;
      },
      onReturnRecommend: () => {},
    },
    {
      backHandler: fakeBackHandler,
      registerCleanup: (fn) => cleanups.push(fn),
    },
  );
  expect(listeners.length).toBe(1);

  // Unmount mount 1 before mounting mount 2
  cleanups[0]!();
  expect(listeners.length).toBe(0);

  const binding2 = bindAppRootBackHandler(
    {
      topCustomizerOpen: () => false,
      switcherOpen: () => false,
      activeDetailId: () => "illust:2",
      selectedNav: () => "recommend",
      onCloseTopCustomizer: () => {},
      onCloseSwitcher: () => {},
      onCloseDetail: () => {
        mount2Closes += 1;
      },
      onReturnRecommend: () => {},
    },
    {
      backHandler: fakeBackHandler,
      registerCleanup: (fn) => cleanups.push(fn),
    },
  );
  expect(listeners.length).toBe(1);

  // Single press must only fire mount 2 once
  expect(listeners[0]!()).toBe(true);
  expect(mount1Closes).toBe(0);
  expect(mount2Closes).toBe(1);

  // Redundant dispose/cleanup on mount 1 is idempotent and leaves mount 2 intact
  binding1.dispose();
  cleanups[0]!();
  expect(listeners.length).toBe(1);
  expect(unsubscribedTotal).toBe(1);

  // Dispose mount 2 twice unsubscribes exactly once
  binding2.dispose();
  cleanups[1]!();
  expect(listeners.length).toBe(0);
  expect(unsubscribedTotal).toBe(2);
});

test("PB-2: createPredictiveBackDispatcher handles +Infinity cooldown and clock rollback recovery", () => {
  const baseState: PredictiveBackSnapshot = {
    switcherOpen: false,
    modalOpen: true,
    activeDetailId: "illust:100",
    selectedNav: "search",
  };

  // +Infinity cooldown falls back to 0 so back navigation is never permanently locked
  const infDispatcher = createPredictiveBackDispatcher(Number.POSITIVE_INFINITY);
  const firstInf = infDispatcher(baseState, 1000);
  expect(firstInf.debounced).toBe(false);
  expect(firstInf.action).toBe("close_modal");
  const secondInf = infDispatcher(firstInf.next, 1001);
  expect(secondInf.debounced).toBe(false);
  expect(secondInf.action).toBe("close_detail");

  // 250ms cooldown with clock rollback debounces until 250ms past lastBackAtMs, then recovers
  const dispatcher = createPredictiveBackDispatcher(250);
  const step1 = dispatcher(baseState, 1000);
  expect(step1.consumed).toBe(true);
  expect(step1.debounced).toBe(false);
  expect(step1.action).toBe("close_modal");

  // Clock rolls back before lastBackAtMs (900 < 1000): safeNow >= lastBackAtMs is false,
  // so dispatcher recovers immediately instead of locking back navigation, and resets lastBackAtMs = 900.
  const rolledBack = dispatcher(step1.next, 900);
  expect(rolledBack.consumed).toBe(true);
  expect(rolledBack.debounced).toBe(false);
  expect(rolledBack.action).toBe("close_detail");
  expect(rolledBack.next.activeDetailId).toBeNull();

  // Still inside 250ms window relative to the new lastBackAtMs (900 -> 1149 < 250)
  const stillDebounced = dispatcher(rolledBack.next, 1149);
  expect(stillDebounced.consumed).toBe(true);
  expect(stillDebounced.debounced).toBe(true);
  expect(stillDebounced.action).toBe("debounced");

  // Recovers cleanly at +250ms from 900 (1150ms)
  const recovered = dispatcher(rolledBack.next, 1150);
  expect(recovered.consumed).toBe(true);
  expect(recovered.debounced).toBe(false);
  expect(recovered.action).toBe("return_recommend");
  expect(recovered.next.selectedNav).toBe("recommend");
});

test("PB-3: mixed arbitration closes detail before returning sub-tab (wulfperl/settings) to recommend then yields", () => {
  for (const rawNav of ["wulfperl", "settings"]) {
    let activeDetailId: string | null = "illust:999";
    let selectedNav = rawNav;
    const events: string[] = [];

    const handleBack = createAppRootBackHandler({
      topCustomizerOpen: () => false,
      switcherOpen: () => false,
      activeDetailId: () => activeDetailId,
      selectedNav: () => selectedNav,
      onCloseTopCustomizer: () => events.push("close_customizer"),
      onCloseSwitcher: () => events.push("close_switcher"),
      onCloseDetail: () => {
        events.push("close_detail");
        activeDetailId = null;
      },
      onReturnRecommend: () => {
        events.push("return_recommend");
        selectedNav = "recommend";
      },
    });

    // Press 1: close detail first
    expect(handleBack()).toBe(true);
    expect(activeDetailId).toBeNull();
    expect(selectedNav).toBe(rawNav);

    // Press 2: return from sub-tab to recommend
    expect(handleBack()).toBe(true);
    expect(selectedNav).toBe("recommend");

    // Press 3: yield to system predictive back
    expect(handleBack()).toBe(false);
    expect(events).toEqual(["close_detail", "return_recommend"]);

    // Verify pure policy step mapping matches
    const mappedNav = toPredictiveBackNavId(rawNav);
    const step1 = resolvePredictiveBackStep({
      switcherOpen: false,
      activeDetailId: "illust:999",
      selectedNav: mappedNav,
    });
    expect(step1.action).toBe("close_detail");
    const step2 = resolvePredictiveBackStep(step1.next);
    expect(step2.action).toBe("return_recommend");
    const step3 = resolvePredictiveBackStep(step2.next);
    expect(step3.consumed).toBe(false);
    expect(step3.action).toBe("yield_to_system");
  }
});

test("SA-1: flipping between landscape and portrait clears stale left/right/top safe-area edges", () => {
  let insets = { top: 0, right: 0, bottom: 21, left: 44 };
  const shell = createAppMobileSafeArea({
    readSafeArea: () => insets,
    readKeyboardFrame: () => ({ height: 0 }),
  });

  // Landscape (cutout on left)
  expect(shell.edges()).toEqual({ top: 0, right: 0, bottom: 21, left: 44 });
  expect(shell.safeLeft()).toBe(44);
  expect(shell.safeRight()).toBe(0);

  // Flip to portrait: left must reset to 0
  insets = { top: 28, right: 0, bottom: 24, left: 0 };
  expect(shell.edges()).toEqual({ top: 28, right: 0, bottom: 24, left: 0 });
  expect(shell.safeLeft()).toBe(0);
  expect(shell.safeRight()).toBe(0);
  expect(shell.safeTop()).toBe(28);
  expect(shell.safeBottom()).toBe(24);

  // Flip to reverse landscape (cutout on right)
  insets = { top: 0, right: 44, bottom: 21, left: 0 };
  expect(shell.safeLeft()).toBe(0);
  expect(shell.safeRight()).toBe(44);

  // Flip back to portrait: right must reset to 0
  insets = { top: 28, right: 0, bottom: 24, left: 0 };
  expect(shell.safeLeft()).toBe(0);
  expect(shell.safeRight()).toBe(0);
});

test("SA-2: safeBottom changing while IME is open applies updated inset after keyboard closes", () => {
  let insets = { top: 28, right: 0, bottom: 24, left: 0 };
  let ime = { height: 0 };
  const shell = createAppMobileSafeArea({
    readSafeArea: () => insets,
    readKeyboardFrame: () => ime,
  });

  // Before IME: gesture bar 24px -> padding 84 + 24 = 108, dock offset 24 + 8 = 32
  expect(shell.dockVisible()).toBe(true);
  expect(shell.dockBottomOffset()).toBe(32);
  expect(shell.contentBottomPadding()).toBe(108);

  // Open IME (280px)
  ime = { height: 280 };
  expect(shell.dockVisible()).toBe(false);
  expect(shell.contentBottomPadding()).toBe(304);

  // While IME is open, switch from gesture bar (24) to 3-button nav bar (48)
  insets = { top: 28, right: 0, bottom: 48, left: 0 };
  expect(shell.safeBottom()).toBe(48);
  expect(shell.dockVisible()).toBe(false);
  expect(shell.contentBottomPadding()).toBe(304);
  expect(shell.dockBottomOffset()).toBe(56);

  // Close IME: dock restores and uses latest 48px inset (84 + 48 = 132), not stale 108
  ime = { height: 0 };
  expect(shell.dockVisible()).toBe(true);
  expect(shell.contentBottomPadding()).toBe(132);
  expect(shell.dockBottomOffset()).toBe(56);
});

test("SA-3: immersive 0 -> 24 -> 0 round-trip and base=0 padding have no stale offset or 32/20 fallback", () => {
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  const shell = createAppMobileSafeArea({
    readSafeArea: () => insets,
    readKeyboardFrame: () => ({ height: 0 }),
  });

  // Initial immersive zero
  expect(shell.safeBottom()).toBe(0);
  expect(shell.dockBottomOffset()).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);

  // Positive inset
  insets = { top: 0, right: 0, bottom: 24, left: 0 };
  expect(shell.safeBottom()).toBe(24);
  expect(shell.dockBottomOffset()).toBe(32);
  expect(shell.contentBottomPadding()).toBe(108);

  // Return to immersive zero: no residue
  insets = { top: 0, right: 0, bottom: 0, left: 0 };
  expect(shell.safeBottom()).toBe(0);
  expect(shell.dockBottomOffset()).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);

  // base=0 edge cases on layout helpers (no hardcoded 32/20 fallback)
  expect(resolveMobileBottomPadding(0, { base: 0 })).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
  expect(resolveMobileBottomPadding(24, { base: 0 })).toBe(24);
  expect(resolveMobileBottomPadding(0, { base: 0, fallback: 0 })).toBe(0);
  expect(resolveMobileDockBottomOffset(0, 0)).toBe(0);
});
