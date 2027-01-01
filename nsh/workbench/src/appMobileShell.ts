/**
 * NSH-42 Mobile Shell helpers for `App.tsx`:
 * 1. Reactive native Safe Area & IME clearance (`safeArea()`, `keyboardFrame()` from `"nsh"`).
 * 2. Android native Predictive Back binding (`BackHandler.on("press", ...)` from `"nsh/mobile"`).
 */

import { cleanup, keyboardFrame, safeArea, type Edges } from "nsh";
import { BackHandler } from "nsh/mobile";
import {
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
} from "../../packages/venire-ui/src/components/mobile/mobileDockLayout";
import {
  resolvePredictiveBackStep,
  type PredictiveBackNavId,
  type PredictiveBackStepResult,
} from "./predictiveBackPolicy";

export interface BackHandlerLike {
  on(event: "press", listener: () => boolean | void): () => void;
}

export interface KeyboardFrameLike {
  readonly height: number;
  readonly duration?: number;
}

export interface NormalizedSafeAreaEdges {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface AppMobileSafeAreaOptions {
  readonly readSafeArea?: () => Partial<Edges> | null | undefined;
  readonly readKeyboardFrame?: () => KeyboardFrameLike | null | undefined;
  readonly imeBottomSpacing?: number;
}

export interface AppMobileSafeAreaState {
  readonly edges: () => NormalizedSafeAreaEdges;
  readonly safeTop: () => number;
  readonly safeBottom: () => number;
  readonly safeLeft: () => number;
  readonly safeRight: () => number;
  readonly keyboardHeight: () => number;
  readonly dockVisible: () => boolean;
  readonly dockBottomOffset: () => number;
  readonly contentBottomPadding: () => number;
}

export interface AppRootBackHandlerOptions {
  readonly searchOverlayOpen?: () => boolean;
  readonly topCustomizerOpen: () => boolean;
  readonly drawerOpen?: () => boolean;
  readonly switcherOpen: () => boolean;
  readonly detailSubModule?: () => string | null;
  readonly activeDetailId: () => string | null;
  readonly settingsSubPage?: () => string | null;
  readonly selectedNav: () => string;
  readonly rootNav?: () => string;
  readonly onCloseSearchOverlay?: () => void;
  readonly onCloseTopCustomizer: () => void;
  readonly onCloseDrawer?: () => void;
  readonly onCloseSwitcher: () => void;
  readonly onCloseDetailSubModule?: () => void;
  readonly onBubbleBack?: () => boolean;
  readonly onCloseDetail: () => void;
  readonly onCloseSettingsSubPage?: () => void;
  readonly onReturnRoot?: (rootNav: string) => void;
  readonly onReturnRecommend: () => void;
}

export interface AppRootBackBindingDeps {
  readonly backHandler?: BackHandlerLike | null;
  readonly registerCleanup?: ((fn: () => void) => void) | null;
}

export interface AppRootBackBinding {
  readonly handleBackPress: () => boolean;
  readonly dispose: () => void;
}

export function normalizeSafeAreaEdge(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value);
}

export function normalizeSafeAreaEdges(
  raw?: Partial<Edges> | null,
): NormalizedSafeAreaEdges {
  return {
    top: normalizeSafeAreaEdge(raw?.top),
    right: normalizeSafeAreaEdge(raw?.right),
    bottom: normalizeSafeAreaEdge(raw?.bottom),
    left: normalizeSafeAreaEdge(raw?.left),
  };
}

export function createAppMobileSafeArea(
  options?: AppMobileSafeAreaOptions,
): AppMobileSafeAreaState {
  const readEdges = options?.readSafeArea ?? safeArea;
  const readKeyboard = options?.readKeyboardFrame ?? keyboardFrame;
  const imeBottomSpacing = options?.imeBottomSpacing ?? 24;

  const edges = (): NormalizedSafeAreaEdges => normalizeSafeAreaEdges(readEdges());
  const safeTop = (): number => edges().top;
  const safeBottom = (): number => edges().bottom;
  const safeLeft = (): number => edges().left;
  const safeRight = (): number => edges().right;
  const keyboardHeight = (): number => normalizeSafeAreaEdge(readKeyboard()?.height);
  const dockVisible = (): boolean => keyboardHeight() <= 0;
  const dockBottomOffset = (): number =>
    resolveMobileDockBottomOffset(safeBottom, MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  const contentBottomPadding = (): number => {
    const ime = keyboardHeight();
    return ime > 0 ? ime + imeBottomSpacing : resolveMobileBottomPadding(safeBottom);
  };

  return {
    edges,
    safeTop,
    safeBottom,
    safeLeft,
    safeRight,
    keyboardHeight,
    dockVisible,
    dockBottomOffset,
    contentBottomPadding,
  };
}

export interface MobileDockHidePolicyInput {
  readonly activeNav: string;
  readonly dockTabIds: readonly string[];
  readonly hideForExtraOverlay?: boolean;
}

/**
 * 1:1 port of Flutter `shouldShowPtiloBottomDock` (inverted for `hidden` prop):
 * - Always hide on `settings` (even if pinned) or when an overlay/reader/bubble hides the dock.
 * - Automatically hide on secondary pages not pinned to the mobile dock (e.g. `quickReview`,
 *   `downloads`, `stats`, unpinned `search`).
 */
export function shouldHideMobileBottomDock(input: MobileDockHidePolicyInput): boolean {
  if (input.hideForExtraOverlay) return true;
  if (input.activeNav === "settings") return true;
  return !input.dockTabIds.includes(input.activeNav);
}

export function toPredictiveBackNavId(nav: string): PredictiveBackNavId {
  if (nav === "recommend" || nav === "discover" || nav === "search" || nav === "me") {
    return nav;
  }
  return "search";
}

export function createAppRootBackHandler(
  options: AppRootBackHandlerOptions,
): () => boolean {
  return (): boolean => {
    const searchOpen = Boolean(options.searchOverlayOpen?.());
    const modalOpen = options.topCustomizerOpen();
    const drawerOpen = Boolean(options.drawerOpen?.());
    const switcherOpen = options.switcherOpen();
    if (!searchOpen && !modalOpen && !drawerOpen && !switcherOpen && options.onBubbleBack?.()) {
      return true;
    }
    const targetRoot = options.rootNav?.() ?? "recommend";
    const step: PredictiveBackStepResult<string> = resolvePredictiveBackStep<string>({
      searchOverlayOpen: searchOpen,
      modalOpen,
      drawerOpen,
      switcherOpen,
      detailSubModule: options.detailSubModule?.() ?? null,
      activeDetailId: options.activeDetailId(),
      settingsSubPage: options.settingsSubPage?.() ?? null,
      selectedNav: options.selectedNav(),
      rootNav: targetRoot,
    });
    if (!step.consumed) return false;
    switch (step.action) {
      case "close_search_overlay":
        options.onCloseSearchOverlay?.();
        return true;
      case "close_modal":
        options.onCloseTopCustomizer();
        return true;
      case "close_drawer":
        options.onCloseDrawer?.();
        return true;
      case "close_popover":
        options.onCloseSwitcher();
        return true;
      case "close_detail_submodule":
        options.onCloseDetailSubModule?.();
        return true;
      case "close_detail":
        options.onCloseDetail();
        return true;
      case "close_settings_subpage":
        options.onCloseSettingsSubPage?.();
        return true;
      case "return_recommend":
        if (options.onReturnRoot) options.onReturnRoot(targetRoot);
        else options.onReturnRecommend();
        return true;
      default:
        return false;
    }
  };
}

export function bindAppRootBackHandler(
  options: AppRootBackHandlerOptions,
  deps?: AppRootBackBindingDeps,
): AppRootBackBinding {
  const handleBackPress = createAppRootBackHandler(options);
  const handler = deps && "backHandler" in deps ? deps.backHandler : BackHandler;
  const registerCleanup =
    deps && "registerCleanup" in deps ? deps.registerCleanup : cleanup;

  const unsubscribe =
    handler && typeof handler.on === "function"
      ? handler.on("press", handleBackPress)
      : () => {};

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    unsubscribe();
  };

  registerCleanup?.(dispose);

  return {
    handleBackPress,
    dispose,
  };
}
