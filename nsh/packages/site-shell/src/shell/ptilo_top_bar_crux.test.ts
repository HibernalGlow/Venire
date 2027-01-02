import { describe, expect, test } from "bun:test";
import {
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
  PTILO_TOP_BAR_ACTION_IDS,
  PTILO_TOP_BAR_PAGE_IDS,
  type PtiloAvailableActionDescriptor,
} from "./ptilo_top_bar_config";
import {
  applyTopBarConfigEvent,
  createInitialTopBarConfigState,
  dispatchTopBarConfigEvent,
  topBarConfigEvents,
  type TopBarConfigBridgeLike,
} from "./ptilo_top_bar_crux";

const SAMPLE_AVAILABLE: readonly PtiloAvailableActionDescriptor[] = [
  { id: PTILO_TOP_BAR_ACTION_IDS.bubble, defaultPlacement: "visible", isSlotPlaceholder: true },
  { id: PTILO_TOP_BAR_ACTION_IDS.uiMode, defaultPlacement: "visible" },
  { id: PTILO_TOP_BAR_ACTION_IDS.sync, defaultPlacement: "visible" },
  { id: PTILO_TOP_BAR_ACTION_IDS.settings, defaultPlacement: "visible" },
  { id: PTILO_TOP_BAR_ACTION_IDS.search, defaultPlacement: "hidden" },
  { id: PTILO_TOP_BAR_ACTION_IDS.refresh, defaultPlacement: "hidden" },
];

describe("ptilo_top_bar_crux", () => {
  test("covers all 21 canonical page scopes (19 Ptilo + 2 Rossi)", () => {
    expect(PTILO_TOP_BAR_PAGE_IDS.length).toBe(21);
    const unique = new Set(PTILO_TOP_BAR_PAGE_IDS);
    expect(unique.size).toBe(21);
    expect(unique.has("rossi:discover")).toBe(true);
    expect(unique.has("rossi:bookshelf")).toBe(true);
  });

  test("granular events mutate active scope and preserve slot invariants", () => {
    let st = createInitialTopBarConfigState();
    expect(st.revision).toBe(0);

    st = applyTopBarConfigEvent(st, topBarConfigEvents.setActiveScope("discover")).state;
    st = applyTopBarConfigEvent(st, topBarConfigEvents.toggleShowSearchBox()).state;
    st = applyTopBarConfigEvent(st, topBarConfigEvents.toggleMergeHeaderRows()).state;
    st = applyTopBarConfigEvent(st, topBarConfigEvents.setTabDisplayMode("expanded")).state;
    st = applyTopBarConfigEvent(
      st,
      topBarConfigEvents.setTopBarActionPlacement(
        PTILO_TOP_BAR_ACTION_IDS.bubble,
        "overflow",
        SAMPLE_AVAILABLE,
      ),
    ).state;
    st = applyTopBarConfigEvent(
      st,
      topBarConfigEvents.setTopBarActionShaped(PTILO_TOP_BAR_ACTION_IDS.settings, true),
    ).state;
    st = applyTopBarConfigEvent(st, topBarConfigEvents.moveTopBarAction(3, 1)).state;
    const finalRes = applyTopBarConfigEvent(
      st,
      topBarConfigEvents.setAllTopBarActionsShaped(true, SAMPLE_AVAILABLE),
    );

    expect(finalRes.view.revision).toBe(8);
    expect(finalRes.view.hasUnsavedChanges).toBe(true);
    expect(finalRes.view.effectiveZone.showSearchBox).toBe(true);
    expect(finalRes.view.effectiveZone.mergeHeaderRows).toBe(false);
    expect(finalRes.view.effectiveZone.tabDisplayMode).toBe("expanded");

    const bubble = finalRes.view.effectiveZone.topBarActions.find(
      (r) => r.id === PTILO_TOP_BAR_ACTION_IDS.bubble,
    );
    expect(bubble?.placement).toBe("visible");
    expect(bubble?.shaped).toBe(false);

    expect(finalRes.view.effectiveZone.topBarActions[1]?.id).toBe(
      PTILO_TOP_BAR_ACTION_IDS.settings,
    );
    expect(finalRes.view.effectiveZone.topBarActions[1]?.shaped).toBe(true);
    expect(finalRes.view.overridePageIds).toEqual(["discover"]);

    // Global default stays untouched.
    expect(finalRes.state.draft.defaultConfig.showSearchBox).toBe(false);
    expect(finalRes.state.draft.defaultConfig.mergeHeaderRows).toBe(true);
  });

  test("commitDraft emits persistSettings effects and round-trips through hydrate", () => {
    let st = createInitialTopBarConfigState();
    st = applyTopBarConfigEvent(st, topBarConfigEvents.setActiveScope("ranking")).state;
    st = applyTopBarConfigEvent(st, topBarConfigEvents.toggleShowSearchBox()).state;
    st = applyTopBarConfigEvent(st, topBarConfigEvents.setDraftBubblePlacement("inTopBar")).state;

    const committed = applyTopBarConfigEvent(st, topBarConfigEvents.commitDraft());
    expect(committed.view.hasUnsavedChanges).toBe(false);
    expect(committed.effects.length).toBe(2);
    expect(committed.effects[0]?.key).toBe(K_PTILO_TOP_BAR_CUSTOMIZATION_KEY);
    expect(committed.effects[1]?.key).toBe(K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY);

    const fresh = applyTopBarConfigEvent(
      createInitialTopBarConfigState(),
      topBarConfigEvents.hydrate(committed.effects[0]!.valueJson, "inTopBar"),
    );
    expect(fresh.view.persistedBubblePlacement).toBe("inTopBar");
    expect(fresh.view.overridePageIds).toEqual(["ranking"]);
    expect(fresh.state.persisted.pageOverrides.ranking?.showSearchBox).toBe(true);
  });

  test("discardDraft, resetAllToDefault, and malformed hydrate recover cleanly", () => {
    let st = createInitialTopBarConfigState();
    st = applyTopBarConfigEvent(st, topBarConfigEvents.hydrate("{broken", "IN_TOP_BAR")).state;
    expect(st.persistedBubble).toBe("inTopBar");
    expect(st.persisted.defaultConfig.showSearchBox).toBe(false);

    st = applyTopBarConfigEvent(st, topBarConfigEvents.toggleShowSearchBox()).state;
    const discarded = applyTopBarConfigEvent(st, topBarConfigEvents.discardDraft());
    expect(discarded.view.hasUnsavedChanges).toBe(false);
    expect(discarded.view.effectiveZone.showSearchBox).toBe(false);

    const reset = applyTopBarConfigEvent(discarded.state, topBarConfigEvents.resetAllToDefault());
    expect(reset.view.draftBubblePlacement).toBe("floatingAboveDock");
    expect(reset.view.overridePageIds).toEqual([]);
  });

  test("dispatchTopBarConfigEvent uses native bridge when healthy and falls back on throw", () => {
    const base = createInitialTopBarConfigState();
    const healthyBridge: TopBarConfigBridgeLike = {
      dispatchTopBarConfigEvent: (eventJson) => {
        const parsed = JSON.parse(eventJson) as { type: string };
        expect(parsed.type).toBe("toggleShowSearchBox");
        return {
          viewJson: JSON.stringify({
            revision: 42,
            activeScopePageId: null,
            hasUnsavedChanges: true,
            persistedBubblePlacement: "floatingAboveDock",
            draftBubblePlacement: "floatingAboveDock",
            effectiveZone: { ...base.draft.defaultConfig, showSearchBox: true },
            overridePageIds: [],
          }),
          effectsJson: "[]",
        };
      },
    };
    const nativeRes = dispatchTopBarConfigEvent(
      healthyBridge,
      base,
      topBarConfigEvents.toggleShowSearchBox(),
    );
    expect(nativeRes.source).toBe("native");
    expect(nativeRes.view.revision).toBe(42);
    expect(nativeRes.view.effectiveZone.showSearchBox).toBe(true);

    const brokenBridge: TopBarConfigBridgeLike = {
      dispatchTopBarConfigEvent: () => {
        throw new Error("bridge unavailable");
      },
    };
    const fallbackRes = dispatchTopBarConfigEvent(
      brokenBridge,
      base,
      topBarConfigEvents.toggleShowSearchBox(),
    );
    expect(fallbackRes.source).toBe("fallback");
    expect(fallbackRes.view.revision).toBe(1);
    expect(fallbackRes.view.effectiveZone.showSearchBox).toBe(true);
  });
});
