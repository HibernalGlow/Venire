import { computed } from "nsh";
import { PtiloDetailSidebarTabStrip, type PtiloDetailSidebarTab } from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import { resolvePtiloDetailZone, PTILO_DETAIL_CUSTOMIZER_DEFAULTS } from "../../packages/venire-ui/src/components/detail/detail_customizer_contract";
import type { PtiloDetailViewHostProps } from "./detailViewHostProps";
import type { createDetailTabs } from "./detailTabs";

type Slots = Required<Pick<PtiloDetailViewHostProps, "tabsCount" | "tabsSlot">>;
type Actions = ReturnType<typeof createDetailTabs>;
type TabSource = Pick<Actions,"activeTabId" | "handleSelectTab" | "handleCloseAll"> &
  Partial<Pick<Actions,"handleMoveTab" | "handleCloseTab" | "handleCloseRight" | "handleCloseOtherTabs">> &
  { tabs: () => readonly PtiloDetailSidebarTab[] };

// Main views use the navigation stack. Bubble views supply their own Crux
// history with only selection and close-all, as in PtiloBubbleWorkspaceHost.
export function detailTabStrip(
  source: TabSource,
  width: () => number,
  zone: () => ReturnType<typeof resolvePtiloDetailZone>,
): Slots {
  const tabsCount = () => zone().tabsMode === "module" && zone().hiddenModules.includes("tabs")
    ? 0 : source.tabs().length;
  return {
    tabsCount,
    tabsSlot: onVerticalWheel => tabsCount() > 1 ? (
      <PtiloDetailSidebarTabStrip
        tabs={source.tabs()} activeTabId={source.activeTabId()}
        tabStyle={zone().tabsStyle ?? "auto"} maxTabWidth={zone().tabsMaxWidth}
        containerWidth={width()} bare={true} showNewButton={false}
        showCloseAll={true} showCloseButton={zone().tabsShowCloseButton === true && !!source.handleCloseTab}
        onVerticalWheel={onVerticalWheel} onSelectTab={source.handleSelectTab}
        onCloseTab={source.handleCloseTab} onCloseAllTabs={source.handleCloseAll}
        onCloseToRight={source.handleCloseRight} onMoveTab={source.handleMoveTab}
        onCloseOtherTabs={source.handleCloseOtherTabs}
      />
    ) : null,
  };
}

export function detailTabZone(props: Pick<PtiloDetailViewHostProps,"contextId" | "customizerConfig">) {
  return computed(() => resolvePtiloDetailZone(
    props.customizerConfig?.() ?? PTILO_DETAIL_CUSTOMIZER_DEFAULTS, props.contextId?.() ?? "other",
  ));
}
