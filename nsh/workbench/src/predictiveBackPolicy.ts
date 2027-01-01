/**
 * Pure Predictive Back consumption-order policy extracted from
 * `PredictiveBackShowcase.tsx` so `appMobileShell.ts` and headless tests
 * do not transitively pull in `expressive_theme.tsx` / `nsh-m3`.
 *
 * Aligned with `vendor/ptilo/flutter/lib/shell/ptilo_structural_back_policy.dart`.
 */

export type PredictiveBackNavId = "recommend" | "discover" | "search" | "me";

export interface PredictiveBackSnapshot<TNav extends string = PredictiveBackNavId> {
  readonly switcherOpen: boolean;
  readonly activeDetailId: string | null;
  readonly selectedNav: TNav;
  readonly rootNav?: TNav;
  readonly searchOverlayOpen?: boolean;
  readonly settingsSubPage?: string | null;
  readonly modalOpen?: boolean;
  readonly drawerOpen?: boolean;
  readonly detailSubModule?: string | null;
}

export interface PredictiveBackStepResult<TNav extends string = PredictiveBackNavId> {
  readonly consumed: boolean;
  readonly action:
    | "close_search_overlay"
    | "close_modal"
    | "close_drawer"
    | "close_popover"
    | "close_detail_submodule"
    | "close_detail"
    | "close_settings_subpage"
    | "return_recommend"
    | "yield_to_system";
  readonly next: PredictiveBackSnapshot<TNav>;
}

export function resolvePredictiveBackStep<TNav extends string = PredictiveBackNavId>(
  state: PredictiveBackSnapshot<TNav>,
): PredictiveBackStepResult<TNav> {
  if (!state || typeof state !== "object") {
    return {
      consumed: false,
      action: "yield_to_system",
      next: {
        switcherOpen: false,
        activeDetailId: null,
        selectedNav: "recommend" as TNav,
      },
    };
  }
  if (state.searchOverlayOpen) {
    return {
      consumed: true,
      action: "close_search_overlay",
      next: { ...state, searchOverlayOpen: false },
    };
  }
  if (state.modalOpen) {
    return {
      consumed: true,
      action: "close_modal",
      next: { ...state, modalOpen: false },
    };
  }
  if (state.drawerOpen) {
    return {
      consumed: true,
      action: "close_drawer",
      next: { ...state, drawerOpen: false },
    };
  }
  if (state.switcherOpen) {
    return {
      consumed: true,
      action: "close_popover",
      next: { ...state, switcherOpen: false },
    };
  }
  if (state.detailSubModule != null) {
    return {
      consumed: true,
      action: "close_detail_submodule",
      next: { ...state, detailSubModule: null },
    };
  }
  if (state.activeDetailId != null) {
    return {
      consumed: true,
      action: "close_detail",
      next: { ...state, activeDetailId: null },
    };
  }
  if (state.settingsSubPage != null) {
    return {
      consumed: true,
      action: "close_settings_subpage",
      next: { ...state, settingsSubPage: null },
    };
  }
  const rootNav = (state.rootNav ?? "recommend") as TNav;
  if (state.selectedNav !== rootNav) {
    return {
      consumed: true,
      action: "return_recommend",
      next: { ...state, selectedNav: rootNav },
    };
  }
  return {
    consumed: false,
    action: "yield_to_system",
    next: state,
  };
}

export interface PredictiveBackDispatchOutcome {
  readonly consumed: boolean;
  readonly debounced: boolean;
  readonly action: PredictiveBackStepResult["action"] | "debounced";
  readonly next: PredictiveBackSnapshot;
}

/**
 * Pure dispatcher factory with optional rapid-tap cooldown guard.
 * Swallows duplicate presses arriving within `cooldownMs` so a double-tap
 * cannot accidentally pop an extra underlying navigation layer.
 */
export function createPredictiveBackDispatcher(cooldownMs = 0) {
  let lastBackAtMs = -Infinity;
  const safeCooldown = Number.isFinite(cooldownMs) ? Math.max(0, cooldownMs) : 0;

  return (
    state: PredictiveBackSnapshot,
    nowMs = Date.now(),
  ): PredictiveBackDispatchOutcome => {
    const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
    if (safeCooldown > 0 && safeNow >= lastBackAtMs && safeNow - lastBackAtMs < safeCooldown) {
      return {
        consumed: true,
        debounced: true,
        action: "debounced",
        next: state,
      };
    }
    lastBackAtMs = safeNow;
    const step = resolvePredictiveBackStep(state);
    return {
      consumed: step.consumed,
      debounced: false,
      action: step.action,
      next: step.next,
    };
  };
}
