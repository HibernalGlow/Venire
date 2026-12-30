/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_design_system/lib/src/calm/` (Part 2):
 * - `calm_display.dart`: `CalmProgressBar`, `CalmAvatar`, `CalmDivider`
 * - `calm_navigation.dart`: `CalmNavItem`, `CalmBottomNavBar`, `CalmNavRail`,
 *   `CalmSidebarItem`, `CalmTabController`, `CalmUnderlineTabBar`, `CalmUnderlineTabs`, `CalmBreadcrumb`
 */
import { Scroll, Text, View, cleanup, signal, type JSX, type ViewStyle } from "nsh";
import { Divider, LinearProgressIndicator } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  CalmLayoutMode,
  deriveCalmPalette,
  formatBadgeCount,
  resolveCalmMetrics,
  withHexAlpha,
  type CalmIconInput,
  type CalmResolvedMetrics,
  type CalmSemanticPalette,
  type ValueChanged,
  type VoidCallback,
} from "./calm_dialogs_and_nav_theme";

export * from "./calm_dialogs_and_nav_theme";

// ---------------------------------------------------------------------------
// calm_display.dart: CalmProgressBar, CalmAvatar, CalmDivider
// ---------------------------------------------------------------------------

export interface CalmProgressBarProps {
  readonly value?: number | null;
  readonly label?: string;
  readonly trailingText?: string;
  readonly height?: number;
  readonly color?: string;
  readonly layoutMode?: CalmLayoutMode;
}

/** 胶囊线性进度条（支持定长与不定长动画态、标签与等宽进度文本）。 */
export function CalmProgressBar(props: CalmProgressBarProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const fill = props.color ?? c.accent;
  const barHeight = props.height ?? 6;
  const hasHeader = props.label != null || props.trailingText != null;
  const clamped = props.value == null ? null : Math.max(0, Math.min(1, props.value));

  return (
    <View testID="calm_progress_bar" style={{ width: "100%", gap: hasHeader ? 6 : 0 }}>
      {hasHeader ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {props.label != null ? (
            <Text style={{ flex: 1, fontSize: m.label, fontWeight: "500", color: c.text2 }}>{props.label}</Text>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {props.trailingText != null ? (
            <Text style={{ fontSize: m.caption, fontWeight: "600", color: fill }}>{props.trailingText}</Text>
          ) : null}
        </View>
      ) : null}
      {clamped == null ? (
        <LinearProgressIndicator />
      ) : (
        <View style={{ width: "100%", height: barHeight, borderRadius: 999, backgroundColor: c.surface2, overflow: "hidden" }}>
          <View style={{ width: `${Math.round(clamped * 100)}%`, height: barHeight, borderRadius: 999, backgroundColor: fill }} />
        </View>
      )}
    </View>
  );
}

export interface CalmAvatarProps {
  readonly text?: string;
  readonly icon?: CalmIconInput;
  readonly size?: number;
  readonly badge?: string;
  readonly backgroundColor?: string;
  readonly foregroundColor?: string;
  readonly layoutMode?: CalmLayoutMode;
}

/** 轻盈圆形头像（支持首字/图标兜底、柔和描边环与右下角徽章）。 */
export function CalmAvatar(props: CalmAvatarProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const size = props.size ?? 40;
  const bg = props.backgroundColor ?? c.accentSoft;
  const fg = props.foregroundColor ?? c.accent;
  const badgeFontSize = m.isMobile ? m.navBadge : 8.5;
  const badgeHeight = m.isMobile ? 18 : 16;
  const initial = props.text && props.text.length > 0 ? props.text[0] : null;

  return (
    <View testID="calm_avatar" style={{ width: size, height: size, position: "relative" }}>
      <View
        style={{
          width: size, height: size, borderRadius: size / 2,
          backgroundColor: bg, borderWidth: 1.5, borderColor: c.accentBorder,
          alignItems: "center", justifyContent: "center",
        }}
      >
        {initial != null ? (
          <Text style={{ fontSize: size * 0.4, fontWeight: "700", color: fg }}>{initial}</Text>
        ) : (
          <VenireGlyph name={props.icon ?? "person"} size={Math.round(size * 0.48)} color={() => fg} />
        )}
      </View>
      {props.badge != null && props.badge.length > 0 ? (
        <View
          style={{
            position: "absolute", right: -3, bottom: -2, minHeight: badgeHeight,
            paddingHorizontal: 5, paddingVertical: 1, borderRadius: 999,
            backgroundColor: c.accent, borderWidth: 1.5, borderColor: c.surface,
            alignItems: "center", justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: badgeFontSize, fontWeight: "700", color: c.accentFg }}>{props.badge}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface CalmDividerProps {
  readonly label?: string;
  readonly layoutMode?: CalmLayoutMode;
}

/** 柔和细分割线（支持居中提示文字）。 */
export function CalmDivider(props: CalmDividerProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  if (!props.label || props.label.length === 0) return <Divider />;
  return (
    <View testID="calm_divider" style={{ width: "100%", flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View style={{ flex: 1 }}><Divider /></View>
      <Text style={{ fontSize: m.caption, color: c.text3 }}>{props.label}</Text>
      <View style={{ flex: 1 }}><Divider /></View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_navigation.dart
// ---------------------------------------------------------------------------

/** 五端统一导航项模型（手机底栏 / 平板 Rail / 桌面侧栏共用）。 */
export class CalmNavItem {
  readonly label: string;
  readonly icon: CalmIconInput;
  readonly activeIcon?: CalmIconInput;
  readonly badgeCount?: number;
  readonly shortcut?: string;

  constructor(init: { label: string; icon: CalmIconInput; activeIcon?: CalmIconInput; badgeCount?: number; shortcut?: string }) {
    this.label = init.label;
    this.icon = init.icon;
    this.activeIcon = init.activeIcon;
    this.badgeCount = init.badgeCount;
    this.shortcut = init.shortcut;
  }
}

function CalmBottomNavCell(props: {
  readonly item: CalmNavItem;
  readonly active: boolean;
  readonly compact: boolean;
  readonly onTap: VoidCallback;
  readonly calm: CalmSemanticPalette;
  readonly metrics: CalmResolvedMetrics;
}): JSX.Element {
  const c = props.calm;
  const m = props.metrics;
  const badge = props.item.badgeCount;
  const useExpandedPhone = m.isPhone && !props.compact;
  const pillWidth = useExpandedPhone ? 56 : 46;
  const pillHeight = useExpandedPhone ? 32 : m.mode === CalmLayoutMode.tablet ? 30 : 26;
  const iconSize = useExpandedPhone ? 22 : m.mode === CalmLayoutMode.tablet ? 20 : 18;
  const labelFontSize = props.compact && m.isMobile ? 11.5 : m.navLabel;
  const badgeHeight = m.isMobile ? 18 : 15;
  const iconColor = props.active ? c.accent : c.text3;

  return (
    <View
      role="button"
      accessibilityLabel={`导航至${props.item.label}`}
      accessibilityState={{ selected: props.active }}
      onPress={props.onTap}
      style={{ alignItems: "center", justifyContent: "center", gap: 3 }}
    >
      <View style={{ position: "relative" }}>
        <View
          style={{
            width: pillWidth, height: pillHeight, borderRadius: 999,
            backgroundColor: props.active ? c.accentSoft : "transparent",
            alignItems: "center", justifyContent: "center",
          }}
        >
          <VenireGlyph name={props.active ? (props.item.activeIcon ?? props.item.icon) : props.item.icon} size={iconSize} color={() => iconColor} filled={props.active} />
        </View>
        {badge != null && badge > 0 ? (
          <View
            style={{
              position: "absolute", right: -2, top: -3, minWidth: badgeHeight, minHeight: badgeHeight,
              paddingHorizontal: 4, paddingVertical: 1, borderRadius: 999,
              backgroundColor: c.accent, alignItems: "center", justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: m.navBadge, fontWeight: "700", color: c.accentFg }}>{formatBadgeCount(badge)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={{ fontSize: labelFontSize, fontWeight: props.active ? "600" : "400", color: iconColor }}>
        {props.item.label}
      </Text>
    </View>
  );
}

export interface CalmBottomNavBarProps {
  readonly items: readonly CalmNavItem[];
  readonly currentIndex: number;
  readonly onChanged: ValueChanged<number>;
  readonly borderRadius?: number;
  readonly layoutMode?: CalmLayoutMode;
}

/** 手机端轻盈底部导航栏（胶囊选中高亮 + 右上角微徽章）。 */
export function CalmBottomNavBar(props: CalmBottomNavBarProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const barStyle: ViewStyle = {
    flexDirection: "row", alignItems: "center",
    paddingLeft: 6, paddingRight: 6, paddingTop: 6, paddingBottom: 8,
    backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
    borderRadius: props.borderRadius ?? 0,
  };
  return (
    <View testID="calm_bottom_nav_bar" style={barStyle}>
      {props.items.map((item, i) => (
        <View style={{ flex: 1 }}>
          <CalmBottomNavCell item={item} active={i === props.currentIndex} compact={false} onTap={() => props.onChanged(i)} calm={c} metrics={m} />
        </View>
      ))}
    </View>
  );
}

export interface CalmNavRailProps {
  readonly items: readonly CalmNavItem[];
  readonly currentIndex: number;
  readonly onChanged: ValueChanged<number>;
  readonly fullHeight?: boolean;
  readonly footer?: JSX.Element;
  readonly borderRadius?: number;
  readonly layoutMode?: CalmLayoutMode;
}

/** 平板端轻盈左侧导航轨（64px 宽）。 */
export function CalmNavRail(props: CalmNavRailProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const fullHeight = props.fullHeight ?? false;
  const cells = props.items.map((item, i) => (
    <CalmBottomNavCell item={item} active={i === props.currentIndex} compact={true} onTap={() => props.onChanged(i)} calm={c} metrics={m} />
  ));
  return (
    <View
      testID="calm_nav_rail"
      style={{
        width: 64, flex: fullHeight ? 1 : undefined,
        paddingHorizontal: 6, paddingVertical: 8,
        backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
        borderRadius: props.borderRadius ?? (fullHeight ? 0 : 16),
        gap: 6, alignItems: "center",
      }}
    >
      {fullHeight ? (
        <Scroll style={{ flex: 1, width: "100%" }}>
          <View style={{ gap: 6, alignItems: "center" }}>{cells}</View>
        </Scroll>
      ) : (
        <View style={{ gap: 6, alignItems: "center" }}>{cells}</View>
      )}
      {props.footer ? <View style={{ marginTop: 2 }}>{props.footer}</View> : null}
    </View>
  );
}

export interface CalmSidebarItemProps {
  readonly item: CalmNavItem;
  readonly active: boolean;
  readonly onTap: VoidCallback;
  readonly layoutMode?: CalmLayoutMode;
}

/** 桌面端侧边栏导航项（带徽章或快捷键提示）。 */
export function CalmSidebarItem(props: CalmSidebarItemProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const badge = props.item.badgeCount;
  const iconSize = m.isPhone ? 19 : m.mode === CalmLayoutMode.tablet ? 18 : 16;
  const fg = props.active ? c.accent : c.text2;

  return (
    <View
      role="button"
      accessibilityLabel={`切换到${props.item.label}`}
      accessibilityState={{ selected: props.active }}
      onPress={props.onTap}
      style={{
        minHeight: m.inputHeight, paddingHorizontal: 11, paddingVertical: 6,
        borderRadius: 11, backgroundColor: props.active ? c.accentSoft : "transparent",
        flexDirection: "row", alignItems: "center", gap: 10,
      }}
    >
      <VenireGlyph name={props.active ? (props.item.activeIcon ?? props.item.icon) : props.item.icon} size={iconSize} color={() => fg} filled={props.active} />
      <Text style={{ flex: 1, fontSize: m.bodyLarge, fontWeight: props.active ? "600" : "400", color: props.active ? c.accent : c.text }}>
        {props.item.label}
      </Text>
      {badge != null && badge > 0 ? (
        <View
          style={{
            minHeight: m.badgeHeight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999,
            backgroundColor: props.active ? c.accent : c.accentSoft,
            alignItems: "center", justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: m.badge, fontWeight: "600", color: props.active ? c.accentFg : c.accent }}>
            {formatBadgeCount(badge)}
          </Text>
        </View>
      ) : props.item.shortcut ? (
        <Text style={{ fontSize: m.micro, color: c.text3 }}>{props.item.shortcut}</Text>
      ) : null}
    </View>
  );
}

/** 轻量 TabController（与 `CalmUnderlineTabBar` 共享选中索引）。 */
export class CalmTabController {
  private _index: number;
  readonly length: number;
  private readonly _listeners = new Set<VoidCallback>();

  constructor(options: { length: number; initialIndex?: number }) {
    this.length = Math.max(0, options.length);
    this._index = Math.max(0, Math.min(Math.max(0, this.length - 1), options.initialIndex ?? 0));
  }
  get index(): number { return this._index; }
  set index(next: number) { this.animateTo(next); }
  animateTo(next: number): void {
    const clamped = Math.max(0, Math.min(Math.max(0, this.length - 1), next));
    if (clamped === this._index) return;
    this._index = clamped;
    for (const listener of this._listeners) listener();
  }
  addListener(listener: VoidCallback): void { this._listeners.add(listener); }
  removeListener(listener: VoidCallback): void { this._listeners.delete(listener); }
  dispose(): void { this._listeners.clear(); }
}

export interface CalmUnderlineTabBarProps {
  readonly controller: CalmTabController;
  readonly labels: readonly string[];
  readonly height?: number;
  readonly horizontalPadding?: number;
  readonly layoutMode?: CalmLayoutMode;
}

/** 与 `TabBarView` 共享 `CalmTabController` 的下划线标签栏。 */
export function CalmUnderlineTabBar(props: CalmUnderlineTabBarProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const activeIndex = signal(props.controller.index);
  const onSync = () => activeIndex.set(props.controller.index);
  props.controller.addListener(onSync);
  cleanup(() => props.controller.removeListener(onSync));

  const height = props.height ?? 46;
  const hPad = props.horizontalPadding ?? 11;
  const current = activeIndex();

  return (
    <Scroll horizontal={true} style={{ height, width: "100%" }}>
      <View testID="calm_underline_tab_bar" style={{ flexDirection: "row", alignItems: "center", height }}>
        {props.labels.map((label, i) => {
          const active = i === current;
          return (
            <View
              role="button"
              accessibilityLabel={`切换标签页${label}`}
              accessibilityState={{ selected: active }}
              onPress={() => props.controller.animateTo(i)}
              style={{ height, paddingHorizontal: hPad, justifyContent: "center", alignItems: "center", position: "relative" }}
            >
              <Text style={{ fontSize: m.bodyLarge, fontWeight: active ? "600" : "500", color: active ? c.text : c.text3 }}>{label}</Text>
              <View style={{ position: "absolute", bottom: 0, height: 2, width: active ? 24 : 0, borderRadius: 999, backgroundColor: c.accent }} />
            </View>
          );
        })}
      </View>
    </Scroll>
  );
}

export interface CalmUnderlineTabEntry<T> {
  readonly value: T;
  readonly label: string;
  readonly count?: number | null;
}

export interface CalmUnderlineTabsProps<T> {
  readonly items: readonly CalmUnderlineTabEntry<T>[];
  readonly value: T;
  readonly onChanged: ValueChanged<T>;
  readonly layoutMode?: CalmLayoutMode;
}

/** 下划线轻盈标签栏（用于浏览页「图源 / 扩展 / 迁移」等二级分栏）。 */
export function CalmUnderlineTabs<T>(props: CalmUnderlineTabsProps<T>): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  return (
    <View testID="calm_underline_tabs" style={{ flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: c.border, gap: 18 }}>
      {props.items.map((entry, idx) => {
        const active = entry.value === props.value;
        return (
          <View
            role="button"
            accessibilityLabel={`切换分栏${entry.label}`}
            accessibilityState={{ selected: active }}
            onPress={() => props.onChanged(entry.value)}
            style={{ alignItems: "center" }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", paddingTop: m.isPhone ? 8 : 6, paddingBottom: m.isPhone ? 10 : 8, gap: 5 }}>
              <Text style={{ fontSize: m.body, fontWeight: active ? "600" : "400", color: active ? c.accent : c.text2 }}>{entry.label}</Text>
              {entry.count != null ? (
                <Text style={{ fontSize: m.badge, color: withHexAlpha(active ? c.accent : c.text3, 0.85) }}>{String(entry.count)}</Text>
              ) : null}
            </View>
            <View style={{ height: 2.5, width: active ? 24 : 0, borderRadius: 999, backgroundColor: c.accent }} />
          </View>
        );
      })}
    </View>
  );
}

export interface CalmBreadcrumbProps {
  readonly segments: readonly string[];
  readonly onTapSegment?: ValueChanged<number>;
  readonly layoutMode?: CalmLayoutMode;
}

/** 轻盈面包屑路径（适用于文件夹层级、图源钻取）。 */
export function CalmBreadcrumb(props: CalmBreadcrumbProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const c = deriveCalmPalette(theme().colors, theme().isDark);
  const m = resolveCalmMetrics(props.layoutMode);
  const lastIndex = props.segments.length - 1;
  return (
    <View testID="calm_breadcrumb" style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
      {props.segments.map((seg, i) => {
        const isLast = i === lastIndex;
        const interactive = !isLast && props.onTapSegment != null;
        return (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            {i > 0 ? <VenireGlyph name="chevronForward" size={Math.round(m.bodyCompact + 2)} color={() => c.text3} /> : null}
            {interactive ? (
              <View role="button" accessibilityLabel={`返回路径${seg}`} onPress={() => props.onTapSegment?.(i)}>
                <Text style={{ fontSize: m.bodyCompact, fontWeight: "400", color: c.text3 }}>{seg}</Text>
              </View>
            ) : (
              <Text style={{ fontSize: m.bodyCompact, fontWeight: isLast ? "600" : "400", color: isLast ? c.text : c.text3 }}>{seg}</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}
