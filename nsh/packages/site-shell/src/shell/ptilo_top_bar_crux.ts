/**
 * Pure TS Crux event contract and local fallback state machine mirroring
 * `core/venire_state_core/src/domain/top_bar_config.rs` (`TopBarConfigEvent`,
 * `TopBarConfigEffect`, `TopBarConfigState`, `TopBarConfigView`).
 *
 * Serde wire format matches Rust `#[serde(tag = "type", rename_all = "camelCase")]`.
 * Kept framework-agnostic so `venire-state-nshm` can dispatch these exact
 * payloads once the native top-bar slice is exposed in the bridge crate.
 */

import {
  clearTopBarPageOverride,
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
  K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
  K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
  moveTopBarRule,
  parseMobileBubblePlacement,
  resolveTopBarZoneForPage,
  sanitizeTopBarCustomization,
  serializeTopBarCustomization,
  setTopBarRulePlacement,
  withTopBarDefault,
  withTopBarPageOverride,
  type PtiloAvailableActionDescriptor,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
  type PtiloMobileBubblePlacement,
  type PtiloTopBarCustomization,
  type PtiloTopBarTabMode,
  type PtiloTopBarZoneConfig,
} from "./ptilo_top_bar_config";

export type TopBarConfigEffect = {
  readonly kind: "persistSettings";
  readonly key: string;
  readonly valueJson: string;
};

export type TopBarConfigEvent =
  | {
      readonly type: "hydrate";
      readonly customizationJson: string;
      readonly bubblePlacement: string | null;
    }
  | { readonly type: "setActiveScope"; readonly pageId: string | null }
  | { readonly type: "updateDraftZone"; readonly zone: PtiloTopBarZoneConfig }
  | { readonly type: "toggleShowSearchBox" }
  | { readonly type: "toggleMergeHeaderRows" }
  | { readonly type: "setTabDisplayMode"; readonly mode: PtiloTopBarTabMode }
  | {
      readonly type: "moveTopBarAction";
      readonly fromIndex: number;
      readonly toIndex: number;
    }
  | {
      readonly type: "setTopBarActionPlacement";
      readonly id: string;
      readonly placement: PtiloHeaderItemPlacement;
      readonly available: readonly PtiloAvailableActionDescriptor[];
    }
  | {
      readonly type: "setTopBarActionShaped";
      readonly id: string;
      readonly shaped: boolean;
    }
  | {
      readonly type: "setAllTopBarActionsShaped";
      readonly shaped: boolean;
      readonly available: readonly PtiloAvailableActionDescriptor[];
    }
  | {
      readonly type: "setDraftBubblePlacement";
      readonly placement: PtiloMobileBubblePlacement;
    }
  | { readonly type: "clearDraftPageOverride"; readonly pageId: string }
  | { readonly type: "discardDraft" }
  | { readonly type: "resetAllToDefault" }
  | { readonly type: "commitDraft" };

export interface TopBarConfigState {
  readonly revision: number;
  readonly persisted: PtiloTopBarCustomization;
  readonly draft: PtiloTopBarCustomization;
  readonly persistedBubble: PtiloMobileBubblePlacement;
  readonly draftBubble: PtiloMobileBubblePlacement;
  readonly activeScopePageId: string | null;
}

export interface TopBarConfigView {
  readonly revision: number;
  readonly activeScopePageId: string | null;
  readonly hasUnsavedChanges: boolean;
  readonly persistedBubblePlacement: PtiloMobileBubblePlacement;
  readonly draftBubblePlacement: PtiloMobileBubblePlacement;
  readonly effectiveZone: PtiloTopBarZoneConfig;
  readonly overridePageIds: readonly string[];
}

export interface TopBarConfigApplyResult {
  readonly state: TopBarConfigState;
  readonly effects: readonly TopBarConfigEffect[];
  readonly view: TopBarConfigView;
}

/** Optional thin native bridge contract for `venire-state-nshm`. */
export interface TopBarConfigBridgeLike {
  dispatchTopBarConfigEvent(eventJson: string): {
    readonly viewJson: string;
    readonly effectsJson?: string;
  };
}

export const topBarConfigEvents = {
  hydrate: (
    customizationJson: string,
    bubblePlacement: string | null = null,
  ): TopBarConfigEvent => ({
    type: "hydrate",
    customizationJson,
    bubblePlacement,
  }),
  setActiveScope: (pageId: string | null): TopBarConfigEvent => ({
    type: "setActiveScope",
    pageId,
  }),
  updateDraftZone: (zone: PtiloTopBarZoneConfig): TopBarConfigEvent => ({
    type: "updateDraftZone",
    zone,
  }),
  toggleShowSearchBox: (): TopBarConfigEvent => ({
    type: "toggleShowSearchBox",
  }),
  toggleMergeHeaderRows: (): TopBarConfigEvent => ({
    type: "toggleMergeHeaderRows",
  }),
  setTabDisplayMode: (mode: PtiloTopBarTabMode): TopBarConfigEvent => ({
    type: "setTabDisplayMode",
    mode,
  }),
  moveTopBarAction: (
    fromIndex: number,
    toIndex: number,
  ): TopBarConfigEvent => ({
    type: "moveTopBarAction",
    fromIndex,
    toIndex,
  }),
  setTopBarActionPlacement: (
    id: string,
    placement: PtiloHeaderItemPlacement,
    available: readonly PtiloAvailableActionDescriptor[],
  ): TopBarConfigEvent => ({
    type: "setTopBarActionPlacement",
    id,
    placement,
    available,
  }),
  setTopBarActionShaped: (
    id: string,
    shaped: boolean,
  ): TopBarConfigEvent => ({
    type: "setTopBarActionShaped",
    id,
    shaped,
  }),
  setAllTopBarActionsShaped: (
    shaped: boolean,
    available: readonly PtiloAvailableActionDescriptor[],
  ): TopBarConfigEvent => ({
    type: "setAllTopBarActionsShaped",
    shaped,
    available,
  }),
  setDraftBubblePlacement: (
    placement: PtiloMobileBubblePlacement,
  ): TopBarConfigEvent => ({
    type: "setDraftBubblePlacement",
    placement,
  }),
  clearDraftPageOverride: (pageId: string): TopBarConfigEvent => ({
    type: "clearDraftPageOverride",
    pageId,
  }),
  discardDraft: (): TopBarConfigEvent => ({ type: "discardDraft" }),
  resetAllToDefault: (): TopBarConfigEvent => ({ type: "resetAllToDefault" }),
  commitDraft: (): TopBarConfigEvent => ({ type: "commitDraft" }),
} as const;

export function createInitialTopBarConfigState(): TopBarConfigState {
  return {
    revision: 0,
    persisted: EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
    draft: EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
    persistedBubble: "floatingAboveDock",
    draftBubble: "floatingAboveDock",
    activeScopePageId: null,
  };
}

function hydrateCustomizationLenient(raw: string): PtiloTopBarCustomization {
  try {
    return sanitizeTopBarCustomization(JSON.parse(raw));
  } catch {
    return EMPTY_PTILO_TOP_BAR_CUSTOMIZATION;
  }
}

function activeZoneOf(state: TopBarConfigState): PtiloTopBarZoneConfig {
  return state.activeScopePageId
    ? resolveTopBarZoneForPage(state.draft, state.activeScopePageId)
    : state.draft.defaultConfig;
}

function withActiveZone(
  state: TopBarConfigState,
  zone: PtiloTopBarZoneConfig,
): PtiloTopBarCustomization {
  return state.activeScopePageId
    ? withTopBarPageOverride(state.draft, state.activeScopePageId, zone)
    : withTopBarDefault(state.draft, zone);
}

function cloneRule(rule: PtiloHeaderItemRule): PtiloHeaderItemRule {
  return { id: rule.id, placement: rule.placement, shaped: Boolean(rule.shaped) };
}

function jsonEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function projectTopBarConfigView(
  state: TopBarConfigState,
): TopBarConfigView {
  const hasUnsavedChanges =
    !jsonEqual(
      serializeTopBarCustomization(state.draft),
      serializeTopBarCustomization(state.persisted),
    ) || state.draftBubble !== state.persistedBubble;

  return {
    revision: state.revision,
    activeScopePageId: state.activeScopePageId,
    hasUnsavedChanges,
    persistedBubblePlacement: state.persistedBubble,
    draftBubblePlacement: state.draftBubble,
    effectiveZone: activeZoneOf(state),
    overridePageIds: Object.keys(state.draft.pageOverrides).sort(),
  };
}

/**
 * Pure reducer mirroring `TopBarConfigState::apply` in Rust `top_bar_config.rs`.
 * Every event increments `revision` monotonically and never mutates prior state.
 */
export function applyTopBarConfigEvent(
  state: TopBarConfigState,
  event: TopBarConfigEvent,
): TopBarConfigApplyResult {
  let next: TopBarConfigState = state;
  const effects: TopBarConfigEffect[] = [];

  switch (event.type) {
    case "hydrate": {
      const hydrated = hydrateCustomizationLenient(event.customizationJson);
      const bubble = parseMobileBubblePlacement(event.bubblePlacement);
      next = {
        ...state,
        persisted: hydrated,
        draft: hydrated,
        persistedBubble: bubble,
        draftBubble: bubble,
      };
      break;
    }
    case "setActiveScope": {
      const trimmed =
        event.pageId && event.pageId.trim().length > 0
          ? event.pageId
          : null;
      next = { ...state, activeScopePageId: trimmed };
      break;
    }
    case "updateDraftZone": {
      next = { ...state, draft: withActiveZone(state, event.zone) };
      break;
    }
    case "toggleShowSearchBox": {
      const zone = activeZoneOf(state);
      next = {
        ...state,
        draft: withActiveZone(state, {
          ...zone,
          showSearchBox: !zone.showSearchBox,
        }),
      };
      break;
    }
    case "toggleMergeHeaderRows": {
      const zone = activeZoneOf(state);
      next = {
        ...state,
        draft: withActiveZone(state, {
          ...zone,
          mergeHeaderRows: !zone.mergeHeaderRows,
        }),
      };
      break;
    }
    case "setTabDisplayMode": {
      const zone = activeZoneOf(state);
      next = {
        ...state,
        draft: withActiveZone(state, { ...zone, tabDisplayMode: event.mode }),
      };
      break;
    }
    case "moveTopBarAction": {
      const zone = activeZoneOf(state);
      next = {
        ...state,
        draft: withActiveZone(state, {
          ...zone,
          topBarActions: moveTopBarRule(
            zone.topBarActions,
            event.fromIndex,
            event.toIndex,
          ),
        }),
      };
      break;
    }
    case "setTopBarActionPlacement": {
      const zone = activeZoneOf(state);
      next = {
        ...state,
        draft: withActiveZone(state, {
          ...zone,
          topBarActions: setTopBarRulePlacement(
            zone.topBarActions,
            event.id,
            event.placement,
            event.available,
          ),
        }),
      };
      break;
    }
    case "setTopBarActionShaped": {
      const zone = activeZoneOf(state);
      next = {
        ...state,
        draft: withActiveZone(state, {
          ...zone,
          topBarActions: zone.topBarActions.map((r) =>
            r.id === event.id ? { ...cloneRule(r), shaped: event.shaped } : cloneRule(r),
          ),
        }),
      };
      break;
    }
    case "setAllTopBarActionsShaped": {
      const slotIds = new Set(
        event.available.filter((a) => a.isSlotPlaceholder).map((a) => a.id),
      );
      const zone = activeZoneOf(state);
      next = {
        ...state,
        draft: withActiveZone(state, {
          ...zone,
          topBarActions: zone.topBarActions.map((r) =>
            slotIds.has(r.id)
              ? cloneRule(r)
              : { ...cloneRule(r), shaped: event.shaped },
          ),
        }),
      };
      break;
    }
    case "setDraftBubblePlacement": {
      next = { ...state, draftBubble: parseMobileBubblePlacement(event.placement) };
      break;
    }
    case "clearDraftPageOverride": {
      next = {
        ...state,
        draft: clearTopBarPageOverride(state.draft, event.pageId),
      };
      break;
    }
    case "discardDraft": {
      next = {
        ...state,
        draft: state.persisted,
        draftBubble: state.persistedBubble,
      };
      break;
    }
    case "resetAllToDefault": {
      next = {
        ...state,
        draft: withTopBarDefault(
          EMPTY_PTILO_TOP_BAR_CUSTOMIZATION,
          DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
        ),
        draftBubble: "floatingAboveDock",
      };
      break;
    }
    case "commitDraft": {
      next = {
        ...state,
        persisted: state.draft,
        persistedBubble: state.draftBubble,
      };
      effects.push({
        kind: "persistSettings",
        key: K_PTILO_TOP_BAR_CUSTOMIZATION_KEY,
        valueJson: JSON.stringify(serializeTopBarCustomization(next.persisted)),
      });
      effects.push({
        kind: "persistSettings",
        key: K_PTILO_MOBILE_BUBBLE_PLACEMENT_KEY,
        valueJson: JSON.stringify(next.persistedBubble),
      });
      break;
    }
  }

  const finalState: TopBarConfigState = {
    ...next,
    revision: state.revision + 1,
  };
  return {
    state: finalState,
    effects,
    view: projectTopBarConfigView(finalState),
  };
}

/**
 * Dispatches via native bridge when available, falling back cleanly to the
 * identical pure TS reducer when `bridge` is absent or throws.
 */
export function dispatchTopBarConfigEvent(
  bridge: TopBarConfigBridgeLike | null | undefined,
  fallbackState: TopBarConfigState,
  event: TopBarConfigEvent,
): {
  readonly source: "native" | "fallback";
  readonly view: TopBarConfigView;
  readonly effects: readonly TopBarConfigEffect[];
  readonly fallbackState: TopBarConfigState;
} {
  if (bridge) {
    try {
      const res = bridge.dispatchTopBarConfigEvent(JSON.stringify(event));
      const view = JSON.parse(res.viewJson) as TopBarConfigView;
      const effects = res.effectsJson
        ? (JSON.parse(res.effectsJson) as TopBarConfigEffect[])
        : [];
      return { source: "native", view, effects, fallbackState };
    } catch {
      // Fall through to pure reducer to preserve UI responsiveness.
    }
  }
  const local = applyTopBarConfigEvent(fallbackState, event);
  return {
    source: "fallback",
    view: local.view,
    effects: local.effects,
    fallbackState: local.state,
  };
}
