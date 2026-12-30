import { Text, View } from "nsh";
import { Button } from "nsh-m3";
import {
  DetailBentoSectionHeader,
  DetailMiniPill,
} from "../../packages/venire-ui/src/components/detail/bento_detail_surfaces_parity";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
} from "../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  VenireSideDetailTabStyle,
  VenireSideDetailTabStyleScope,
} from "../../packages/venire-ui/src/components/detail/side_detail_shell_parity";
import {
  PtiloSidebarModeSwitcher,
  clampSidebarWidth,
  type PtiloDetailSidebarMode,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  DEFAULT_DETAIL_SIDEBAR_MODULES,
  PtiloDetailModuleOrderCustomizer,
  PtiloDetailSidebarTabStrip,
  type PtiloDetailModuleEntry,
  type PtiloDetailSidebarTab,
  type PtiloDetailTabStyle,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder";
import { describeResponsiveMediaLayout } from "../../packages/venire-ui/src/components/detail/PtiloResponsiveMediaLayout";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";

export type DesktopSidebarPresentationState =
  | "hidden"
  | "collapsedEdgePill"
  | "expandedPanel";

/** Narrow docked threshold below which the header switches mode pills to compact icon-only. */
export const DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH = 460;

/** Ordered cycle for the detail sidebar tab strip display style badge. */
export const DETAIL_TAB_STYLE_CYCLE: readonly PtiloDetailTabStyle[] = [
  "standard",
  "compact",
  "coverOnly",
  "labelOnly",
];

/** Resolves whether the desktop detail sidebar renders expanded, collapsed edge pill, or hidden. */
export function resolveDesktopSidebarPresentationState(params: {
  readonly hasArtwork: boolean;
  readonly isFloating: boolean;
  readonly expanded: boolean;
}): DesktopSidebarPresentationState {
  if (!params.hasArtwork) return "hidden";
  if (params.isFloating) {
    return params.expanded ? "expandedPanel" : "hidden";
  }
  return params.expanded ? "expandedPanel" : "collapsedEdgePill";
}

/** Resolves header density so `模块排序` and `关闭` never clip at 34% docked width. */
export function resolveDesktopSidebarHeaderDensity(panelWidth: number): {
  readonly iconOnlyModeSwitcher: boolean;
} {
  return {
    iconOnlyModeSwitcher: !Number.isFinite(panelWidth) || panelWidth < DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH,
  };
}

/** Resolves active docked sidebar width, honoring manual drag width without orientation snapback. */
export function resolveDesktopSidebarActiveWidth(params: {
  readonly userResized: boolean;
  readonly requestedWidth: number;
  readonly recommendedWidth: number;
  readonly viewportWidth: number;
}): number {
  const raw = params.userResized ? params.requestedWidth : params.recommendedWidth;
  return clampSidebarWidth(raw, params.viewportWidth);
}

/** Resolves the Chinese accessibility label for the active desktop detail sidebar mode. */
export function resolveDesktopSidebarModeA11yLabel(mode: PtiloDetailSidebarMode): string {
  if (mode === "dockedRight") return "桌面详情右侧停靠栏";
  if (mode === "dockedLeft") return "桌面详情左侧停靠栏";
  if (mode === "floatingCenter") return "桌面详情居中悬浮窗";
  return "桌面详情自由悬浮窗";
}

function resolveVenireSideDetailTabStyle(style: PtiloDetailTabStyle): VenireSideDetailTabStyle {
  if (style === "compact") return VenireSideDetailTabStyle.compact;
  if (style === "coverOnly") return VenireSideDetailTabStyle.coverOnly;
  if (style === "labelOnly") return VenireSideDetailTabStyle.labelOnly;
  return VenireSideDetailTabStyle.standard;
}

export interface DesktopDetailDockedHeaderProps {
  readonly mode: PtiloDetailSidebarMode;
  readonly expanded: boolean;
  readonly panelWidth: number;
  readonly dark: boolean;
  readonly orderEditorOpen: boolean;
  readonly onChangeMode: (mode: PtiloDetailSidebarMode) => void;
  readonly onToggleExpanded: () => void;
  readonly onToggleOrderEditor: () => void;
  readonly onClose: () => void;
}

export function DesktopDetailDockedHeader(props: DesktopDetailDockedHeaderProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const density = resolveDesktopSidebarHeaderDensity(props.panelWidth);

  return (
    <View
      testID="desktop_detail_docked_header"
      accessibilityLabel="桌面详情侧栏顶栏"
      class="flex-row flex-wrap items-center justify-between px-[10px] py-[6px] shrink-0 overflow-hidden"
      style={{
        width: "100%",
        minWidth: 0,
        backgroundColor: c().surfaceContainerLow,
        borderBottomWidth: 1,
        borderBottomColor: detailHexAlpha(c().outlineVariant, props.dark ? 0.48 : 0.36),
        columnGap: 6,
        rowGap: 4,
      }}
    >
      <View style={{ flexShrink: 1, minWidth: 0, maxWidth: "100%" }}>
        <PtiloSidebarModeSwitcher
          mode={props.mode}
          expanded={props.expanded}
          compact={true}
          iconOnly={density.iconOnlyModeSwitcher}
          onChangeMode={props.onChangeMode}
          onToggleExpanded={props.onToggleExpanded}
        />
      </View>
      <View
        class="flex-row flex-wrap items-center"
        style={{
          columnGap: 4,
          rowGap: 4,
          flexShrink: 0,
          maxWidth: "100%",
          justifyContent: "flex-end",
          marginLeft: "auto",
        }}
      >
        <View
          accessibilityState={{
            expanded: props.orderEditorOpen,
            selected: props.orderEditorOpen,
          }}
          style={{ flexShrink: 0 }}
        >
          <Button
            testID="desktop_detail_module_order_toggle"
            variant={props.orderEditorOpen ? "filled" : "tonal"}
            size="extraSmall"
            accessibilityLabel={
              props.orderEditorOpen ? "完成模块排序并收起面板" : "打开模块排序面板"
            }
            label={props.orderEditorOpen ? "完成排序" : "模块排序"}
            onPress={props.onToggleOrderEditor}
          />
        </View>
        <View accessibilityState={{ expanded: true }} style={{ flexShrink: 0 }}>
          <Button
            testID="desktop_detail_sidebar_close"
            variant="text"
            size="extraSmall"
            accessibilityLabel="关闭详情侧栏"
            label="关闭"
            onPress={props.onClose}
          />
        </View>
      </View>
    </View>
  );
}

export interface DesktopDetailTabStripSectionProps {
  readonly tabs: readonly PtiloDetailSidebarTab[];
  readonly activeTabId: string | null;
  readonly tabStyle: PtiloDetailTabStyle;
  readonly dark: boolean;
  readonly onSelectTab: (tabId: string) => void;
  readonly onCloseTab: (tabId: string) => void;
  readonly onCloseAllTabs: () => void;
}

export function DesktopDetailTabStripSection(props: DesktopDetailTabStripSectionProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <View
      class="shrink-0"
      style={{
        paddingHorizontal: 8,
        paddingTop: 6,
        paddingBottom: 4,
        backgroundColor: c().surfaceContainerLow,
        borderBottomWidth: 1,
        borderBottomColor: detailHexAlpha(c().outlineVariant, props.dark ? 0.34 : 0.26),
      }}
    >
      <VenireSideDetailTabStyleScope style={resolveVenireSideDetailTabStyle(props.tabStyle)}>
        <PtiloDetailSidebarTabStrip
          tabs={props.tabs}
          activeTabId={props.activeTabId}
          tabStyle={props.tabStyle}
          showNewButton={false}
          showCloseAll={props.tabs.length > 1}
          onSelectTab={props.onSelectTab}
          onCloseTab={props.onCloseTab}
          onCloseAllTabs={props.onCloseAllTabs}
        />
      </VenireSideDetailTabStyleScope>
    </View>
  );
}

export interface DesktopDetailResponsiveBadgeRowProps {
  readonly layoutInfo: Parameters<typeof describeResponsiveMediaLayout>[0];
  readonly tabStyle: PtiloDetailTabStyle;
  readonly dark: boolean;
  readonly onCycleTabStyle: () => void;
}

export function DesktopDetailResponsiveBadgeRow(props: DesktopDetailResponsiveBadgeRowProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const scheme = () => detailSchemeFromExpressiveColors(c(), props.dark, theme().amoledBlack);

  return (
    <View
      testID="desktop_detail_responsive_badge_row"
      class="flex-row items-center justify-between px-[10px] py-[4px] shrink-0 overflow-hidden"
      style={{
        minWidth: 0,
        columnGap: 8,
        backgroundColor: props.dark ? c().surfaceContainerLowest : c().surfaceContainer,
        borderBottomWidth: 1,
        borderBottomColor: detailHexAlpha(c().outlineVariant, props.dark ? 0.34 : 0.24),
      }}
    >
      <Text
        style={{
          flex: 1,
          minWidth: 0,
          fontSize: 10.5,
          fontWeight: "500",
          color: c().onSurfaceVariant,
        }}
      >
        {describeResponsiveMediaLayout(props.layoutInfo)}
      </Text>
      <View style={{ flexShrink: 0 }}>
        <DetailMiniPill
          testID="desktop_detail_tab_style_cycle"
          label={`标签:${props.tabStyle}`}
          highlighted={props.tabStyle !== "standard"}
          accessibilityLabel={`切换标签栏显示样式，当前为 ${props.tabStyle}`}
          onTap={props.onCycleTabStyle}
          scheme={scheme()}
        />
      </View>
    </View>
  );
}

export interface DesktopDetailModuleOrderSectionProps {
  readonly modules: readonly PtiloDetailModuleEntry[];
  readonly dark: boolean;
  readonly onChange: (next: readonly PtiloDetailModuleEntry[], json: string) => void;
  readonly onReset: (defaults: readonly PtiloDetailModuleEntry[]) => void;
}

export function DesktopDetailModuleOrderSection(props: DesktopDetailModuleOrderSectionProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const scheme = () => detailSchemeFromExpressiveColors(c(), props.dark, theme().amoledBlack);

  return (
    <View
      class="p-[10px] shrink-0"
      style={{
        backgroundColor: c().surface,
        borderBottomWidth: 1,
        borderBottomColor: detailHexAlpha(c().outlineVariant, props.dark ? 0.34 : 0.24),
      }}
    >
      <View style={{ marginBottom: 8 }}>
        <DetailBentoSectionHeader
          testID="desktop_detail_module_order_header"
          title="模块排序"
          countText={`${props.modules.length}`}
          leadingShape="rounded"
          leadingIconGlyph="↕"
          scheme={scheme()}
        />
      </View>
      <PtiloDetailModuleOrderCustomizer
        modules={props.modules}
        onChange={props.onChange}
        onReset={() => props.onReset([...DEFAULT_DETAIL_SIDEBAR_MODULES])}
      />
    </View>
  );
}

export interface DesktopDetailCollapsedEdgePillProps {
  readonly isLeft: boolean;
  readonly dark: boolean;
  readonly onExpand: () => void;
}

export function DesktopDetailCollapsedEdgePill(props: DesktopDetailCollapsedEdgePillProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <View
      testID="desktop_detail_sidebar_collapsed_edge_pill"
      accessibilityState={{ expanded: false }}
      style={{
        position: "absolute",
        top: "50%",
        left: props.isLeft ? 8 : undefined,
        right: props.isLeft ? undefined : 8,
        zIndex: 44,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: detailHexAlpha(c().outlineVariant, props.dark ? 0.48 : 0.36),
        backgroundColor: c().surfaceContainerHigh,
      }}
    >
      <Button
        testID="desktop_detail_sidebar_expand_btn"
        variant="tonal"
        size="small"
        accessibilityLabel={props.isLeft ? "展开左侧详情停靠栏" : "展开右侧详情停靠栏"}
        label={props.isLeft ? "展开 ›" : "‹ 展开"}
        onPress={props.onExpand}
      />
    </View>
  );
}
