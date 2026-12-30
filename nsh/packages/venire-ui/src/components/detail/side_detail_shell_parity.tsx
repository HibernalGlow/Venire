/**
 * 1:1 Flutter -> NSH parity implementation for:
 * `flutter/packages/venire_side_detail/lib/src/shell/venire_side_detail_shell.dart`
 *
 * Exports all 8 matching public symbols:
 * VenireSideDetailTab, VenireSideDetailTabStyle, VenireSideDetailTabStyleScope,
 * VenireSideDetailTabCover, VenireSideDetailTabMenuAction,
 * VenireSideDetailTabStrip, VenireSideDetailShell, VenireHoverDetailTabs.
 */

import { context, signal, Scroll, Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha, detailSchemeFromExpressiveColors } from "./detail_tokens";

export interface VenireSideDetailTabInit {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  readonly leading?: JSX.Element;
  readonly tooltip?: string;
  readonly closable?: boolean;
  readonly itemKey?: string;
}

/** 侧栏详情内嵌标签项（领域无关：可用于 Ptilo 多作品切换、Rossi 面板/书签页切换等）。 */
export class VenireSideDetailTab {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  readonly leading?: JSX.Element;
  readonly tooltip?: string;
  readonly closable: boolean;
  readonly itemKey?: string;

  constructor(init: VenireSideDetailTabInit) {
    this.id = init.id;
    this.label = init.label;
    this.icon = init.icon;
    this.leading = init.leading;
    this.tooltip = init.tooltip;
    this.closable = init.closable ?? false;
    this.itemKey = init.itemKey;
  }
}

/** 详情标签外观（封面/标题组合与密度），由 VenireSideDetailTabStrip 统一下发。 */
export enum VenireSideDetailTabStyle {
  standard = "standard",
  compact = "compact",
  coverOnly = "coverOnly",
  labelOnly = "labelOnly",
}

const tabStyleContext = context<VenireSideDetailTabStyle | undefined>(undefined);

export interface VenireSideDetailTabStyleScopeProps {
  readonly style: VenireSideDetailTabStyle;
  readonly children?: JSX.Element;
}

/** 向下传递当前标签外观，让宿主构造的 VenireSideDetailTabCover 自动匹配密度。 */
export function VenireSideDetailTabStyleScope(props: VenireSideDetailTabStyleScopeProps) {
  return <tabStyleContext.Provider value={props.style}>{props.children}</tabStyleContext.Provider>;
}

VenireSideDetailTabStyleScope.maybeStyleOf = (): VenireSideDetailTabStyle | undefined =>
  tabStyleContext();

export interface VenireSideDetailTabCoverSize {
  readonly width: number;
  readonly height: number;
}

export interface VenireSideDetailTabCoverProps {
  readonly child?: JSX.Element;
  readonly fallbackIcon?: string;
  readonly selected?: boolean;
  readonly size?: VenireSideDetailTabCoverSize;
  readonly radius?: number;
}

/** 标签左侧的圆角小封面：有图用图，无图给主题渐变底板 + 图标兜底。 */
export function VenireSideDetailTabCover(props: VenireSideDetailTabCoverProps) {
  const state = useVenireExpressiveTheme()();
  const scheme = detailSchemeFromExpressiveColors(state.colors, state.isDark, state.amoledBlack);
  const compact =
    props.size == null &&
    VenireSideDetailTabStyleScope.maybeStyleOf() === VenireSideDetailTabStyle.compact;
  const resolvedSize =
    props.size ?? (compact ? { width: 20, height: 24 } : VenireSideDetailTabCover.defaultSize);
  const resolvedRadius = props.radius ?? (compact ? 4 : VenireSideDetailTabCover.defaultRadius);

  return (
    <View
      class="relative overflow-hidden items-center justify-center"
      style={{
        width: resolvedSize.width,
        height: resolvedSize.height,
        borderRadius: resolvedRadius,
        flexShrink: 0,
        backgroundColor: scheme.surfaceContainerHighest,
        borderWidth: props.selected ? 1.5 : 0,
        borderColor: props.selected ? detailHexAlpha(scheme.primary, 0.8) : "transparent",
      }}
    >
      <View
        class="absolute inset-0"
        style={{ backgroundColor: detailHexAlpha(scheme.primaryContainer, 0.9), opacity: 0.72 }}
      />
      {props.child ? (
        <View class="relative w-full h-full">{props.child}</View>
      ) : props.fallbackIcon ? (
        <Text class="relative text-[12px] leading-[14px] font-medium" style={{ color: scheme.onPrimaryContainer }}>
          {props.fallbackIcon}
        </Text>
      ) : null}
    </View>
  );
}

VenireSideDetailTabCover.defaultSize = { width: 26, height: 32 } as const satisfies VenireSideDetailTabCoverSize;
VenireSideDetailTabCover.defaultRadius = 5;

export interface VenireSideDetailTabMenuActionInit {
  readonly id: string;
  readonly label: string;
  readonly onInvoke: () => void;
  readonly icon?: string;
  readonly enabled?: boolean;
  readonly danger?: boolean;
  readonly dividerBefore?: boolean;
}

/** 浏览器式标签操作项（右键菜单 / 更多菜单）。 */
export class VenireSideDetailTabMenuAction {
  readonly id: string;
  readonly label: string;
  readonly onInvoke: () => void;
  readonly icon?: string;
  readonly enabled: boolean;
  readonly danger: boolean;
  readonly dividerBefore: boolean;

  constructor(init: VenireSideDetailTabMenuActionInit) {
    this.id = init.id;
    this.label = init.label;
    this.onInvoke = init.onInvoke;
    this.icon = init.icon;
    this.enabled = init.enabled ?? true;
    this.danger = init.danger ?? false;
    this.dividerBefore = init.dividerBefore ?? false;
  }
}

export interface VenireSideDetailEdgePadding {
  readonly left?: number;
  readonly right?: number;
  readonly top?: number;
  readonly bottom?: number;
}

export interface VenireSideDetailTabStripProps {
  readonly tabs: readonly VenireSideDetailTab[];
  readonly activeTabId: string | null;
  readonly onSelectTab: (tabId: string) => void;
  readonly onCloseTab?: (tabId: string) => void;
  readonly tabMenuActionsOf?: (tab: VenireSideDetailTab, index: number) => readonly VenireSideDetailTabMenuAction[] | undefined;
  readonly onReorderTabs?: (oldIndex: number, newIndex: number) => void;
  readonly closeTooltip?: string;
  readonly leading?: JSX.Element;
  readonly trailing?: readonly JSX.Element[];
  readonly stripKey?: string;
  readonly height?: number;
  readonly maxTabWidth?: number;
  readonly maxLabelWidth?: number;
  readonly tabStyle?: VenireSideDetailTabStyle;
  readonly backgroundColor?: string;
  readonly showBottomBorder?: boolean;
  readonly contentPadding?: VenireSideDetailEdgePadding;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** 内嵌在侧栏详情顶部的可滚动胶囊标签条。 */
export function VenireSideDetailTabStrip(props: VenireSideDetailTabStripProps) {
  const state = useVenireExpressiveTheme()();
  const scheme = detailSchemeFromExpressiveColors(state.colors, state.isDark, state.amoledBlack);
  const hoveredTabId = signal<string | null>(null);
  const openMenuTabId = signal<string | null>(null);

  const trailingItems = props.trailing ?? [];
  if (props.tabs.length === 0 && props.leading == null && trailingItems.length === 0) return null;

  const height = props.height ?? 42;
  const maxTabWidth = props.maxTabWidth ?? 176;
  const maxLabelWidth = props.maxLabelWidth ?? clamp(maxTabWidth - 36, 48, 240);
  const tabStyle = props.tabStyle ?? VenireSideDetailTabStyle.standard;
  const compact = tabStyle === VenireSideDetailTabStyle.compact;
  const showBottomBorder = props.showBottomBorder ?? true;
  const actionSize = compact ? 16 : 18;

  const openMenuIndex = openMenuTabId() == null ? -1 : props.tabs.findIndex((t) => t.id === openMenuTabId());
  const openMenuTab = openMenuIndex >= 0 ? props.tabs[openMenuIndex] : null;
  const openMenuActions = openMenuTab && props.tabMenuActionsOf ? props.tabMenuActionsOf(openMenuTab, openMenuIndex) ?? [] : [];

  return (
    <View
      class="relative w-full"
      accessibilityLabel="详情标签条"
      style={{
        backgroundColor: props.backgroundColor ?? scheme.surfaceContainerLow,
        borderBottomWidth: showBottomBorder ? 1 : 0,
        borderBottomColor: showBottomBorder ? detailHexAlpha(scheme.outlineVariant, 0.2) : "transparent",
      }}
    >
      <View
        class="flex-row items-center"
        style={{
          height,
          paddingLeft: props.contentPadding?.left ?? 8,
          paddingRight: props.contentPadding?.right ?? 8,
          paddingTop: props.contentPadding?.top ?? 0,
          paddingBottom: props.contentPadding?.bottom ?? 0,
          gap: 6,
        }}
      >
        {props.leading ? <View style={{ flexShrink: 0 }}>{props.leading}</View> : null}

        <Scroll class="flex-1 min-w-0">
          <View class="flex-row items-center py-[1px]" style={{ gap: 6 }}>
            {props.tabs.map((tab, index) => {
              const selected = tab.id === props.activeTabId;
              const hovered = hoveredTabId() === tab.id;
              const hasCover = tab.leading != null || tab.icon != null;
              const showCover = tabStyle !== VenireSideDetailTabStyle.labelOnly;
              const showLabel = tabStyle !== VenireSideDetailTabStyle.coverOnly || !hasCover;
              const canClose = tab.closable && props.onCloseTab != null;
              const hasMenu = (props.tabMenuActionsOf?.(tab, index) ?? []).length > 0;
              const showClose = canClose && (selected || hovered);
              const bgColor = selected
                ? scheme.surfaceContainerHighest
                : hovered
                  ? scheme.surfaceContainerHigh
                  : scheme.surfaceContainerLow;
              const fgColor = selected ? scheme.onSurface : scheme.onSurfaceVariant;
              const borderColor = selected
                ? scheme.primary
                : hovered
                  ? detailHexAlpha(scheme.outlineVariant, 0.72)
                  : "transparent";

              return (
                <VenireSideDetailTabStyleScope style={tabStyle}>
                  <View
                    class="flex-row items-center overflow-hidden"
                    onMouseEnter={() => hoveredTabId.set(tab.id)}
                    onMouseLeave={() => {
                      if (hoveredTabId() === tab.id) hoveredTabId.set(null);
                    }}
                    style={{
                      maxWidth: maxTabWidth,
                      height: compact ? 32 : 40,
                      paddingLeft: compact ? 3 : 4,
                      paddingRight: canClose ? (compact ? 2 : 3) : compact ? 8 : 10,
                      borderRadius: compact ? 7 : 8,
                      backgroundColor: bgColor,
                      borderWidth: selected ? 2 : 1,
                      borderColor,
                      flexShrink: 0,
                      gap: 2,
                    }}
                  >
                    <View
                      role="button"
                      accessibilityLabel={tab.tooltip && tab.tooltip.length > 0 ? tab.tooltip : `切换标签 ${tab.label}`}
                      accessibilityState={{ selected }}
                      onPress={() => props.onSelectTab(tab.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") props.onSelectTab(tab.id);
                      }}
                      class="flex-row items-center min-w-0 py-[1px]"
                      style={{ gap: compact ? 4 : 6, flexShrink: 1 }}
                    >
                      {showCover && tab.leading ? (
                        <View style={{ flexShrink: 0 }}>{tab.leading}</View>
                      ) : showCover && tab.icon ? (
                        <Text class={compact ? "text-[12px]" : "text-[14px]"} style={{ color: fgColor, flexShrink: 0 }}>
                          {tab.icon}
                        </Text>
                      ) : null}
                      {showLabel ? (
                        <Text
                          class={`truncate ${compact ? "text-[12px] leading-[15px]" : "text-[13px] leading-[16px]"} ${selected ? "font-bold" : "font-medium"}`}
                          style={{ maxWidth: maxLabelWidth, color: fgColor, flexShrink: 1 }}
                        >
                          {tab.label}
                        </Text>
                      ) : null}
                    </View>

                    {props.onReorderTabs && hovered && index > 0 ? (
                      <View
                        role="button"
                        accessibilityLabel={`向左移动标签 ${tab.label}`}
                        onPress={() => props.onReorderTabs?.(index, index - 1)}
                        class="items-center justify-center rounded-full"
                        style={{ width: actionSize, height: actionSize, flexShrink: 0 }}
                      >
                        <Text class="text-[11px] leading-[12px]" style={{ color: fgColor }}>‹</Text>
                      </View>
                    ) : null}
                    {props.onReorderTabs && hovered && index < props.tabs.length - 1 ? (
                      <View
                        role="button"
                        accessibilityLabel={`向右移动标签 ${tab.label}`}
                        onPress={() => props.onReorderTabs?.(index, index + 1)}
                        class="items-center justify-center rounded-full"
                        style={{ width: actionSize, height: actionSize, flexShrink: 0 }}
                      >
                        <Text class="text-[11px] leading-[12px]" style={{ color: fgColor }}>›</Text>
                      </View>
                    ) : null}
                    {hasMenu ? (
                      <View
                        role="button"
                        accessibilityLabel={`打开标签 ${tab.label} 的菜单`}
                        onPress={() => openMenuTabId.set(openMenuTabId() === tab.id ? null : tab.id)}
                        class="items-center justify-center rounded-full"
                        style={{ width: actionSize, height: actionSize, flexShrink: 0 }}
                      >
                        <Text class="text-[11px] leading-[12px]" style={{ color: fgColor }}>⋯</Text>
                      </View>
                    ) : null}
                    {canClose ? (
                      <View
                        role="button"
                        accessibilityLabel={props.closeTooltip ?? `关闭标签 ${tab.label}`}
                        onPress={() => {
                          if (openMenuTabId() === tab.id) openMenuTabId.set(null);
                          props.onCloseTab?.(tab.id);
                        }}
                        class="items-center justify-center rounded-full"
                        style={{ width: actionSize, height: actionSize, flexShrink: 0, opacity: showClose ? 1 : 0.35 }}
                      >
                        <Text
                          class={compact ? "text-[11px] leading-[12px]" : "text-[12px] leading-[13px]"}
                          style={{ color: detailHexAlpha(fgColor, selected ? 0.82 : 0.65) }}
                        >
                          ×
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </VenireSideDetailTabStyleScope>
              );
            })}
          </View>
        </Scroll>

        {trailingItems.length > 0 ? (
          <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
            {trailingItems.map((item) => item)}
          </View>
        ) : null}
      </View>

      {openMenuTab && openMenuActions.length > 0 ? (
        <View
          class="flex-col py-[4px] mx-[8px] mb-[6px] rounded-[12px]"
          accessibilityLabel={`标签 ${openMenuTab.label} 操作菜单`}
          style={{
            backgroundColor: scheme.surfaceContainerHigh,
            borderWidth: 1,
            borderColor: detailHexAlpha(scheme.outlineVariant, 0.32),
          }}
        >
          {openMenuActions.map((action) => (
            <View class="flex-col">
              {action.dividerBefore ? (
                <View
                  class="my-[4px] mx-[8px]"
                  style={{ height: 1, backgroundColor: detailHexAlpha(scheme.outlineVariant, 0.28) }}
                />
              ) : null}
              <View
                role="button"
                accessibilityLabel={action.label}
                accessibilityState={{ disabled: !action.enabled }}
                onPress={() => {
                  if (!action.enabled) return;
                  openMenuTabId.set(null);
                  action.onInvoke();
                }}
                class="flex-row items-center px-[12px] py-[8px]"
                style={{ gap: 8, opacity: action.enabled ? 1 : 0.45 }}
              >
                {action.icon ? (
                  <Text class="text-[12px]" style={{ color: action.danger ? scheme.error : scheme.onSurface }}>
                    {action.icon}
                  </Text>
                ) : null}
                <Text
                  class="text-[13px] font-medium truncate"
                  style={{ color: action.danger ? scheme.error : scheme.onSurface }}
                >
                  {action.label}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface VenireSideDetailShellProps {
  readonly body: JSX.Element;
  readonly tabs?: readonly VenireSideDetailTab[];
  readonly activeTabId?: string | null;
  readonly onSelectTab?: (tabId: string) => void;
  readonly onCloseTab?: (tabId: string) => void;
  readonly tabMenuActionsOf?: (tab: VenireSideDetailTab, index: number) => readonly VenireSideDetailTabMenuAction[] | undefined;
  readonly onReorderTabs?: (oldIndex: number, newIndex: number) => void;
  readonly closeTooltip?: string;
  readonly leading?: JSX.Element;
  readonly trailing?: readonly JSX.Element[];
  readonly footer?: JSX.Element;
  readonly stripKey?: string;
  readonly showTabsWhenSingle?: boolean;
  readonly stripHeight?: number;
  readonly maxTabWidth?: number;
  readonly maxLabelWidth?: number;
  readonly tabStyle?: VenireSideDetailTabStyle;
  readonly backgroundColor?: string;
  readonly stripPadding?: VenireSideDetailEdgePadding;
}

/** 统一侧栏详情容器：将内嵌标签页、可选头部动作与正文融为一体。 */
export function VenireSideDetailShell(props: VenireSideDetailShellProps) {
  const tabs = props.tabs ?? [];
  const showTabsWhenSingle = props.showTabsWhenSingle ?? false;
  const hasEmbeddedTabBar =
    (tabs.length > 1 || (showTabsWhenSingle && tabs.length > 0)) && props.onSelectTab != null;

  if (!hasEmbeddedTabBar && props.footer == null) return props.body;

  return (
    <View class="flex-1 flex-col min-h-0 min-w-0">
      {hasEmbeddedTabBar && props.onSelectTab ? (
        <VenireSideDetailTabStrip
          stripKey={props.stripKey}
          tabs={tabs}
          activeTabId={props.activeTabId ?? null}
          onSelectTab={props.onSelectTab}
          onCloseTab={props.onCloseTab}
          tabMenuActionsOf={props.tabMenuActionsOf}
          onReorderTabs={props.onReorderTabs}
          closeTooltip={props.closeTooltip}
          leading={props.leading}
          trailing={props.trailing}
          height={props.stripHeight}
          maxTabWidth={props.maxTabWidth}
          maxLabelWidth={props.maxLabelWidth}
          tabStyle={props.tabStyle}
          backgroundColor={props.backgroundColor}
          contentPadding={props.stripPadding}
        />
      ) : null}
      <View class="flex-1 min-h-0 min-w-0">{props.body}</View>
      {props.footer ?? null}
    </View>
  );
}

export interface VenireHoverDetailTabsProps {
  readonly strip: JSX.Element;
  readonly showLabel: string;
  readonly hideLabel: string;
  readonly count: number;
}

/** 置于详情栈顶部的悬停/点击展开标签栏入口。 */
export function VenireHoverDetailTabs(props: VenireHoverDetailTabsProps) {
  const state = useVenireExpressiveTheme()();
  const scheme = detailSchemeFromExpressiveColors(state.colors, state.isDark, state.amoledBlack);
  const open = signal(false);

  return (
    <View
      class="items-center justify-start w-full"
      onMouseEnter={() => open.set(true)}
      onMouseLeave={() => open.set(false)}
    >
      {open() ? (
        <View class="flex-row items-center w-full" style={{ backgroundColor: scheme.surfaceContainerLow, gap: 4 }}>
          <View class="flex-1 min-w-0">{props.strip}</View>
          <View
            role="button"
            accessibilityLabel={props.hideLabel || "收起详情标签"}
            onPress={() => open.set(false)}
            class="items-center justify-center rounded-full"
            style={{ width: 32, height: 32, flexShrink: 0 }}
          >
            <Text class="text-[14px] leading-[16px]" style={{ color: scheme.onSurfaceVariant }}>⌃</Text>
          </View>
        </View>
      ) : (
        <View
          role="button"
          accessibilityLabel={props.showLabel || "展开详情标签"}
          onPress={() => open.set(true)}
          class="flex-row items-center justify-center rounded-full px-[12px]"
          style={{ height: 32, backgroundColor: scheme.secondaryContainer, gap: 6 }}
        >
          <Text class="text-[12px] font-semibold" style={{ color: scheme.onSecondaryContainer }}>标签</Text>
          {props.count > 1 ? (
            <View class="items-center justify-center rounded-full px-[6px]" style={{ height: 18, backgroundColor: scheme.primary }}>
              <Text class="text-[11px] font-bold leading-[14px]" style={{ color: scheme.onPrimary }}>
                {`${props.count}`}
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}
