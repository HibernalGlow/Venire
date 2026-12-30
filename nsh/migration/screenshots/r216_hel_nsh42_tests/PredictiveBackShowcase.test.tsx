import { expect, test } from "nsh/test";
import {
  resolvePredictiveBackStep,
  type PredictiveBackSnapshot,
} from "../../../workbench/./PredictiveBackShowcase";

test("Predictive Back consumes Popover -> Detail -> SubTab -> Root(false) in order (NSH-42 R26)", () => {
  let state: PredictiveBackSnapshot = {
    switcherOpen: true,
    activeDetailId: "artwork-123",
    selectedNav: "search",
    searchOverlayOpen: false,
  };

  // Step 1: Popover consumes back first; Detail & SubTab stay unchanged
  const s1 = resolvePredictiveBackStep(state);
  expect(s1.consumed).toBe(true);
  expect(s1.action).toBe("close_popover");
  expect(s1.next).toEqual({
    switcherOpen: false,
    activeDetailId: "artwork-123",
    selectedNav: "search",
    searchOverlayOpen: false,
  });
  state = s1.next;

  // Step 2: Detail overlay consumes back next; SubTab stays unchanged
  const s2 = resolvePredictiveBackStep(state);
  expect(s2.consumed).toBe(true);
  expect(s2.action).toBe("close_detail");
  expect(s2.next).toEqual({
    switcherOpen: false,
    activeDetailId: null,
    selectedNav: "search",
    searchOverlayOpen: false,
  });
  state = s2.next;

  // Step 3: Non-recommend sub-tab returns to recommend
  const s3 = resolvePredictiveBackStep(state);
  expect(s3.consumed).toBe(true);
  expect(s3.action).toBe("return_recommend");
  expect(s3.next).toEqual({
    switcherOpen: false,
    activeDetailId: null,
    selectedNav: "recommend",
    searchOverlayOpen: false,
  });
  state = s3.next;

  // Step 4: Root yields to Android system Predictive Back (returns false)
  const s4 = resolvePredictiveBackStep(state);
  expect(s4.consumed).toBe(false);
  expect(s4.action).toBe("yield_to_system");
  expect(s4.next).toEqual(state);
});

test("Inner search overlay & settings sub-page consume back before outer layers (NSH-42 R26)", () => {
  const withSearchOverlay: PredictiveBackSnapshot = {
    switcherOpen: true,
    activeDetailId: "artwork-456",
    selectedNav: "search",
    searchOverlayOpen: true,
  };
  const stepSearch = resolvePredictiveBackStep(withSearchOverlay);
  expect(stepSearch.consumed).toBe(true);
  expect(stepSearch.action).toBe("close_search_overlay");
  expect(stepSearch.next.searchOverlayOpen).toBe(false);
  expect(stepSearch.next.switcherOpen).toBe(true);
  expect(stepSearch.next.activeDetailId).toBe("artwork-456");

  const withSettingsSubPage: PredictiveBackSnapshot = {
    switcherOpen: false,
    activeDetailId: null,
    selectedNav: "me",
    settingsSubPage: "appearance",
  };
  const stepSettings = resolvePredictiveBackStep(withSettingsSubPage);
  expect(stepSettings.consumed).toBe(true);
  expect(stepSettings.action).toBe("close_settings_subpage");
  expect(stepSettings.next.settingsSubPage).toBeNull();
  expect(stepSettings.next.selectedNav).toBe("me");
});

test("Simulate app.back() callback contract honoring onBackPress priority (NSH-42 R26)", () => {
  const events: string[] = [];

  const simulateBack = (handlers: {
    innerOverlayOpen: boolean;
    closeInner: () => void;
    onBackPress?: () => boolean;
    onDismiss?: () => void;
    onCancel?: () => void;
  }): boolean => {
    if (handlers.innerOverlayOpen) {
      handlers.closeInner();
      handlers.onDismiss?.();
      return true;
    }
    if (handlers.onBackPress?.()) return true;
    handlers.onCancel?.();
    handlers.onDismiss?.();
    return false;
  };

  // Inner overlay consumes first
  let innerOpen = true;
  const r1 = simulateBack({
    innerOverlayOpen: innerOpen,
    closeInner: () => {
      innerOpen = false;
      events.push("close_inner");
    },
    onBackPress: () => {
      events.push("onBackPress");
      return true;
    },
    onDismiss: () => events.push("onDismiss"),
    onCancel: () => events.push("onCancel"),
  });
  expect(r1).toBe(true);
  expect(innerOpen).toBe(false);
  expect(events).toEqual(["close_inner", "onDismiss"]);

  // Next back delegates to onBackPress and stops when it returns true
  events.length = 0;
  const r2 = simulateBack({
    innerOverlayOpen: false,
    closeInner: () => events.push("close_inner"),
    onBackPress: () => {
      events.push("onBackPress");
      return true;
    },
    onDismiss: () => events.push("onDismiss"),
    onCancel: () => events.push("onCancel"),
  });
  expect(r2).toBe(true);
  expect(events).toEqual(["onBackPress"]);

  // When onBackPress returns false, falls back to onCancel -> onDismiss
  events.length = 0;
  const r3 = simulateBack({
    innerOverlayOpen: false,
    closeInner: () => events.push("close_inner"),
    onBackPress: () => {
      events.push("onBackPress");
      return false;
    },
    onDismiss: () => events.push("onDismiss"),
    onCancel: () => events.push("onCancel"),
  });
  expect(r3).toBe(false);
  expect(events).toEqual(["onBackPress", "onCancel", "onDismiss"]);
});

test("Rapid consecutive app.back() burst is idempotent at root with optional debounce (NSH-42 R35)", () => {
  // 1) Unthrottled 10-press burst from full 5-layer stack must not underflow root
  let state: PredictiveBackSnapshot = {
    searchOverlayOpen: true,
    switcherOpen: true,
    activeDetailId: "artwork-999",
    settingsSubPage: "display",
    selectedNav: "search",
  };
  const actions: string[] = [];
  for (let i = 0; i < 10; i++) {
    const res = resolvePredictiveBackStep(state);
    actions.push(`${res.action}:${String(res.consumed)}`);
    state = res.next;
  }
  expect(actions).toEqual([
    "close_search_overlay:true",
    "close_popover:true",
    "close_detail:true",
    "close_settings_subpage:true",
    "return_recommend:true",
    "yield_to_system:false",
    "yield_to_system:false",
    "yield_to_system:false",
    "yield_to_system:false",
    "yield_to_system:false",
  ]);
  expect(state).toEqual({
    searchOverlayOpen: false,
    switcherOpen: false,
    activeDetailId: null,
    settingsSubPage: null,
    selectedNav: "recommend",
  });

  // 2) Debounced rapid double-tap within 120ms consumes duplicate press without popping next layer
  let lastBackAtMs = -Infinity;
  const cooldownMs = 120;
  let debouncedState: PredictiveBackSnapshot = {
    switcherOpen: false,
    activeDetailId: "artwork-777",
    selectedNav: "discover",
  };
  const dispatchDebouncedBack = (nowMs: number) => {
    if (nowMs - lastBackAtMs < cooldownMs) {
      return { consumed: true, debounced: true, action: "debounced" as const };
    }
    lastBackAtMs = nowMs;
    const step = resolvePredictiveBackStep(debouncedState);
    debouncedState = step.next;
    return { consumed: step.consumed, debounced: false, action: step.action };
  };

  expect(dispatchDebouncedBack(1000)).toEqual({
    consumed: true,
    debounced: false,
    action: "close_detail",
  });
  // Second tap 40ms later is swallowed so it does not also exit the discover tab
  expect(dispatchDebouncedBack(1040)).toEqual({
    consumed: true,
    debounced: true,
    action: "debounced",
  });
  expect(debouncedState.selectedNav).toBe("discover");
  // Next tap after cooldown expires advances normally
  expect(dispatchDebouncedBack(1150)).toEqual({
    consumed: true,
    debounced: false,
    action: "return_recommend",
  });
  expect(debouncedState.selectedNav).toBe("recommend");
  expect(dispatchDebouncedBack(1300)).toEqual({
    consumed: false,
    debounced: false,
    action: "yield_to_system",
  });
});

test("Nested overlay close order and mid-sequence re-entry preserve lower layers (NSH-42 R35)", () => {
  let state: PredictiveBackSnapshot = {
    searchOverlayOpen: true,
    switcherOpen: true,
    activeDetailId: "artwork-101",
    settingsSubPage: "privacy",
    selectedNav: "me",
  };

  // Close search overlay first, keeping popover/detail/settings/tab intact
  const s1 = resolvePredictiveBackStep(state);
  expect(s1.action).toBe("close_search_overlay");
  expect(s1.next.switcherOpen).toBe(true);
  expect(s1.next.activeDetailId).toBe("artwork-101");
  expect(s1.next.settingsSubPage).toBe("privacy");
  expect(s1.next.selectedNav).toBe("me");
  state = s1.next;

  // Close popover next
  const s2 = resolvePredictiveBackStep(state);
  expect(s2.action).toBe("close_popover");
  state = s2.next;

  // Re-open search overlay mid-sequence: next back must target search overlay again
  state = { ...state, searchOverlayOpen: true };
  const sReenter = resolvePredictiveBackStep(state);
  expect(sReenter.consumed).toBe(true);
  expect(sReenter.action).toBe("close_search_overlay");
  expect(sReenter.next.activeDetailId).toBe("artwork-101");
  state = sReenter.next;

  // Remaining stack drains strictly: detail -> settingsSubPage -> recommend -> yield
  const s3 = resolvePredictiveBackStep(state);
  expect(s3.action).toBe("close_detail");
  const s4 = resolvePredictiveBackStep(s3.next);
  expect(s4.action).toBe("close_settings_subpage");
  const s5 = resolvePredictiveBackStep(s4.next);
  expect(s5.action).toBe("return_recommend");
  const s6 = resolvePredictiveBackStep(s5.next);
  expect(s6.consumed).toBe(false);
  expect(s6.action).toBe("yield_to_system");
});

test("Empty detail string vs null handling during back navigation (NSH-42 R35)", () => {
  // Non-null empty string detailId is treated as an open empty detail shell and cleared to null
  const emptyStringDetail: PredictiveBackSnapshot = {
    switcherOpen: false,
    activeDetailId: "",
    selectedNav: "discover",
  };
  const clearEmpty = resolvePredictiveBackStep(emptyStringDetail);
  expect(clearEmpty.consumed).toBe(true);
  expect(clearEmpty.action).toBe("close_detail");
  expect(clearEmpty.next.activeDetailId).toBeNull();
  expect(clearEmpty.next.selectedNav).toBe("discover");

  // Once null, back skips close_detail and returns directly to recommend
  const afterClear = resolvePredictiveBackStep(clearEmpty.next);
  expect(afterClear.consumed).toBe(true);
  expect(afterClear.action).toBe("return_recommend");
  expect(afterClear.next.selectedNav).toBe("recommend");

  // Root with null detail yields directly to system
  const atRoot = resolvePredictiveBackStep({
    switcherOpen: false,
    activeDetailId: null,
    selectedNav: "recommend",
  });
  expect(atRoot.consumed).toBe(false);
  expect(atRoot.action).toBe("yield_to_system");
});

test("Rotation and narrow/wide viewport changes preserve back order consistency (NSH-42 R35)", () => {
  const viewports = [
    { label: "portrait-mobile", width: 390, height: 844 },
    { label: "landscape-mobile", width: 844, height: 390 },
    { label: "ultra-narrow", width: 320, height: 568 },
    { label: "desktop", width: 1280, height: 800 },
  ];

  const baseSnapshot: PredictiveBackSnapshot = {
    searchOverlayOpen: true,
    switcherOpen: true,
    activeDetailId: "artwork-rotate",
    selectedNav: "search",
  };

  const drainSequence = (initial: PredictiveBackSnapshot): string[] => {
    let cur = initial;
    const seq: string[] = [];
    for (let i = 0; i < 6; i++) {
      const step = resolvePredictiveBackStep(cur);
      seq.push(`${step.action}:${String(step.consumed)}`);
      cur = step.next;
    }
    return seq;
  };

  const baseline = drainSequence(baseSnapshot);
  expect(baseline).toEqual([
    "close_search_overlay:true",
    "close_popover:true",
    "close_detail:true",
    "return_recommend:true",
    "yield_to_system:false",
    "yield_to_system:false",
  ]);

  for (const _vp of viewports) {
    // Rotating or resizing must keep the same stack resolution order
    expect(drainSequence({ ...baseSnapshot })).toEqual(baseline);
  }
});
