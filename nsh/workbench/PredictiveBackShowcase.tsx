/**
 * NSH-42 / NSH-53 Predictive Back 4-level+ chain verification showcase.
 *
 * Models the exact Android `on_back_press` / `app.back()` consumption order
 * aligned with `vendor/ptilo/flutter/lib/shell/ptilo_structural_back_policy.dart`:
 *   1. `searchOverlayOpen` -> close search overlay (return `true`)
 *   2. `modalOpen` / `drawerOpen` / `switcherOpen` -> close top floating surface (return `true`)
 *   3. `detailSubModule` -> close nested detail submodule while keeping parent detail alive (return `true`)
 *   4. `activeDetailId` Detail overlay -> close Detail (return `true`)
 *   5. `settingsSubPage` -> close Settings sub-page (return `true`)
 *   6. Non-`recommend` sub-tab -> return to `"recommend"` (return `true`)
 *   7. Root (`"recommend"`, no overlays) -> return `false` to yield to Android system back
 */

import { signal, Text, View } from "nsh";
import { VenireFloatingBackButton } from "../packages/venire-ui/src/components/chrome/VenireFloatingBackButton";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive";

export type PredictiveBackNavId = "recommend" | "discover" | "search" | "me";

export interface PredictiveBackSnapshot {
  readonly switcherOpen: boolean;
  readonly activeDetailId: string | null;
  readonly selectedNav: PredictiveBackNavId;
  readonly searchOverlayOpen?: boolean;
  readonly settingsSubPage?: string | null;
  readonly modalOpen?: boolean;
  readonly drawerOpen?: boolean;
  readonly detailSubModule?: string | null;
}

export interface PredictiveBackStepResult {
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
  readonly next: PredictiveBackSnapshot;
}

export function resolvePredictiveBackStep(
  state: PredictiveBackSnapshot,
): PredictiveBackStepResult {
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
  if (state.activeDetailId !== null) {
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
  if (state.selectedNav !== "recommend") {
    return {
      consumed: true,
      action: "return_recommend",
      next: { ...state, selectedNav: "recommend" },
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
    if (safeCooldown > 0 && nowMs - lastBackAtMs < safeCooldown) {
      return {
        consumed: true,
        debounced: true,
        action: "debounced",
        next: state,
      };
    }
    lastBackAtMs = nowMs;
    const step = resolvePredictiveBackStep(state);
    return {
      consumed: step.consumed,
      debounced: false,
      action: step.action,
      next: step.next,
    };
  };
}

function PredictiveBackShowcaseContent() {
  const theme = useVenireExpressiveTheme();
  const switcherOpen = signal(true);
  const activeDetailId = signal<string | null>("artwork-123");
  const detailSubModule = signal<string | null>(null);
  const selectedNav = signal<PredictiveBackNavId>("search");
  const searchOverlayOpen = signal(false);
  const modalOpen = signal(false);
  const drawerOpen = signal(false);
  const lastAction = signal<PredictiveBackStepResult["action"] | "none">("none");
  const lastConsumed = signal<boolean | null>(null);
  const backCount = signal(0);

  const handleRootBackPress = (): boolean => {
    const result = resolvePredictiveBackStep({
      switcherOpen: switcherOpen(),
      activeDetailId: activeDetailId(),
      detailSubModule: detailSubModule(),
      selectedNav: selectedNav(),
      searchOverlayOpen: searchOverlayOpen(),
      modalOpen: modalOpen(),
      drawerOpen: drawerOpen(),
    });
    switcherOpen.set(result.next.switcherOpen);
    activeDetailId.set(result.next.activeDetailId);
    detailSubModule.set(result.next.detailSubModule ?? null);
    selectedNav.set(result.next.selectedNav);
    searchOverlayOpen.set(Boolean(result.next.searchOverlayOpen));
    modalOpen.set(Boolean(result.next.modalOpen));
    drawerOpen.set(Boolean(result.next.drawerOpen));
    lastAction.set(result.action);
    lastConsumed.set(result.consumed);
    backCount.set(backCount() + 1);
    return result.consumed;
  };

  const canGoBack = () =>
    searchOverlayOpen() ||
    modalOpen() ||
    drawerOpen() ||
    switcherOpen() ||
    detailSubModule() !== null ||
    activeDetailId() !== null ||
    selectedNav() !== "recommend";

  const chipStyle = () => ({
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: theme().colors.surfaceContainerHigh,
  });

  return (
    <View
      testID="predictive-back-showcase"
      style={{
        flex: 1,
        padding: 16,
        paddingTop: 64,
        rowGap: 12,
        backgroundColor: theme().colors.surface,
      }}
    >
      <VenireFloatingBackButton
        corner="top-left"
        offsetX={16}
        offsetY={14}
        label="返回"
        shortcutHint="Esc"
        visible={canGoBack}
        onPress={() => {
          handleRootBackPress();
        }}
      />

      <Text
        style={{
          fontSize: 18,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      >
        {"Predictive Back 逐级消费验证 (NSH-42 / NSH-53)"}
      </Text>

      <View style={{ rowGap: 6 }}>
        <Text testID="pb-state-search" style={{ color: theme().colors.onSurfaceVariant }}>
          {`searchOverlayOpen: ${String(searchOverlayOpen())}`}
        </Text>
        <Text testID="pb-state-modal" style={{ color: theme().colors.onSurfaceVariant }}>
          {`modalOpen: ${String(modalOpen())}`}
        </Text>
        <Text testID="pb-state-drawer" style={{ color: theme().colors.onSurfaceVariant }}>
          {`drawerOpen: ${String(drawerOpen())}`}
        </Text>
        <Text testID="pb-state-popover" style={{ color: theme().colors.onSurfaceVariant }}>
          {`switcherOpen: ${String(switcherOpen())}`}
        </Text>
        <Text testID="pb-state-detail-submodule" style={{ color: theme().colors.onSurfaceVariant }}>
          {`detailSubModule: ${detailSubModule() ?? "null"}`}
        </Text>
        <Text testID="pb-state-detail" style={{ color: theme().colors.onSurfaceVariant }}>
          {`activeDetailId: ${activeDetailId() ?? "null"}`}
        </Text>
        <Text testID="pb-state-tab" style={{ color: theme().colors.onSurfaceVariant }}>
          {`selectedNav: ${selectedNav()}`}
        </Text>
        <Text testID="pb-last-action" style={{ color: theme().colors.onSurface }}>
          {`lastAction: ${lastAction()}`}
        </Text>
        <Text testID="pb-last-consumed" style={{ color: theme().colors.onSurface }}>
          {`lastConsumed: ${String(lastConsumed())}`}
        </Text>
        <Text testID="pb-back-count" style={{ color: theme().colors.onSurface }}>
          {`backCount: ${String(backCount())}`}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
        <View
          role="button"
          testID="pb-open-search-overlay"
          accessibilityLabel="打开搜索子浮层"
          onPress={() => searchOverlayOpen.set(true)}
          style={chipStyle()}
        >
          <Text style={{ color: theme().colors.onSurface }}>{"打开搜索浮层"}</Text>
        </View>
        <View
          role="button"
          testID="pb-open-modal"
          accessibilityLabel="打开模态弹窗"
          onPress={() => modalOpen.set(true)}
          style={chipStyle()}
        >
          <Text style={{ color: theme().colors.onSurface }}>{"打开弹窗"}</Text>
        </View>
        <View
          role="button"
          testID="pb-open-drawer"
          accessibilityLabel="打开侧边抽屉"
          onPress={() => drawerOpen.set(true)}
          style={chipStyle()}
        >
          <Text style={{ color: theme().colors.onSurface }}>{"打开抽屉"}</Text>
        </View>
        <View
          role="button"
          testID="pb-open-popover"
          accessibilityLabel="打开工作区切换 Popover"
          onPress={() => switcherOpen.set(true)}
          style={chipStyle()}
        >
          <Text style={{ color: theme().colors.onSurface }}>{"打开 Popover"}</Text>
        </View>
        <View
          role="button"
          testID="pb-open-detail"
          accessibilityLabel="打开详情页浮层"
          onPress={() => activeDetailId.set("artwork-123")}
          style={chipStyle()}
        >
          <Text style={{ color: theme().colors.onSurface }}>{"打开详情"}</Text>
        </View>
        <View
          role="button"
          testID="pb-open-detail-submodule"
          accessibilityLabel="打开详情子模块"
          onPress={() => detailSubModule.set("comments")}
          style={chipStyle()}
        >
          <Text style={{ color: theme().colors.onSurface }}>{"打开详情子模块"}</Text>
        </View>
        <View
          role="button"
          testID="pb-select-subtab-search"
          accessibilityLabel="切换到搜索子 Tab"
          onPress={() => selectedNav.set("search")}
          style={chipStyle()}
        >
          <Text style={{ color: theme().colors.onSurface }}>{"切到搜索 Tab"}</Text>
        </View>
        <View
          role="button"
          testID="pb-trigger-back"
          accessibilityLabel="模拟系统返回键 app.back()"
          onPress={() => {
            handleRootBackPress();
          }}
          style={chipStyle()}
        >
          <Text style={{ color: theme().colors.onSurface }}>{"模拟 Back"}</Text>
        </View>
      </View>
    </View>
  );
}

export function PredictiveBackShowcase() {
  return (
    <VenireExpressiveThemeProvider preset="energy" appearanceOverride="light">
      <PredictiveBackShowcaseContent />
    </VenireExpressiveThemeProvider>
  );
}
