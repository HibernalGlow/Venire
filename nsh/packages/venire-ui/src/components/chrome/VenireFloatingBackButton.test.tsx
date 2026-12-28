import { expect, test } from "nsh/test";
import {
  resolveFloatingBackCornerStyle,
  VenireFloatingBackButton,
} from "./VenireFloatingBackButton";
import {
  createPredictiveBackDispatcher,
  resolvePredictiveBackStep,
  type PredictiveBackSnapshot,
} from "../../../../workbench/PredictiveBackShowcase";

test("VenireFloatingBackButton resolves all 4 corners safely without negative offsets (NSH-53 R47)", () => {
  expect(resolveFloatingBackCornerStyle("top-left", 20, 12, 50)).toEqual({
    position: "absolute",
    top: 12,
    left: 20,
    zIndex: 50,
  });
  expect(resolveFloatingBackCornerStyle("top-right", 18, 24)).toEqual({
    position: "absolute",
    top: 24,
    right: 18,
    zIndex: 40,
  });
  expect(resolveFloatingBackCornerStyle("bottom-left", 16, 30)).toEqual({
    position: "absolute",
    bottom: 30,
    left: 16,
    zIndex: 40,
  });
  expect(resolveFloatingBackCornerStyle("bottom-right", -12, -8, 60)).toEqual({
    position: "absolute",
    bottom: 0,
    right: 0,
    zIndex: 60,
  });
  expect(resolveFloatingBackCornerStyle("top-left", Number.NaN, Number.POSITIVE_INFINITY)).toEqual({
    position: "absolute",
    top: 16,
    left: 16,
    zIndex: 40,
  });
  expect(typeof VenireFloatingBackButton).toBe("function");
});

test("Hardened Predictive Back consumes search -> modal -> drawer -> popover -> detailSubModule -> detail -> settings -> tab -> system (NSH-53 R47)", () => {
  let state: PredictiveBackSnapshot = {
    searchOverlayOpen: true,
    modalOpen: true,
    drawerOpen: true,
    switcherOpen: true,
    detailSubModule: "comments",
    activeDetailId: "artwork-53",
    settingsSubPage: "appearance",
    selectedNav: "discover",
  };

  const expectedActions = [
    "close_search_overlay",
    "close_modal",
    "close_drawer",
    "close_popover",
    "close_detail_submodule",
    "close_detail",
    "close_settings_subpage",
    "return_recommend",
    "yield_to_system",
  ] as const;

  const actualActions: string[] = [];
  for (let i = 0; i < expectedActions.length; i++) {
    const res = resolvePredictiveBackStep(state);
    actualActions.push(res.action);
    if (res.action === "yield_to_system") {
      expect(res.consumed).toBe(false);
    } else {
      expect(res.consumed).toBe(true);
    }
    state = res.next;
  }

  expect(actualActions).toEqual([...expectedActions]);
  expect(state).toEqual({
    searchOverlayOpen: false,
    modalOpen: false,
    drawerOpen: false,
    switcherOpen: false,
    detailSubModule: null,
    activeDetailId: null,
    settingsSubPage: null,
    selectedNav: "recommend",
  });
});

test("createPredictiveBackDispatcher debounces rapid double-taps and stays idempotent at root (NSH-53 R47)", () => {
  const dispatch = createPredictiveBackDispatcher(120);
  const initial: PredictiveBackSnapshot = {
    switcherOpen: false,
    modalOpen: true,
    detailSubModule: "tags",
    activeDetailId: "artwork-99",
    selectedNav: "me",
  };

  const s1 = dispatch(initial, 1000);
  expect(s1.consumed).toBe(true);
  expect(s1.debounced).toBe(false);
  expect(s1.action).toBe("close_modal");

  const dup = dispatch(s1.next, 1050);
  expect(dup.consumed).toBe(true);
  expect(dup.debounced).toBe(true);
  expect(dup.action).toBe("debounced");
  expect(dup.next.detailSubModule).toBe("tags");

  const s2 = dispatch(dup.next, 1150);
  expect(s2.consumed).toBe(true);
  expect(s2.debounced).toBe(false);
  expect(s2.action).toBe("close_detail_submodule");
  expect(s2.next.activeDetailId).toBe("artwork-99");
});
