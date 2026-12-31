/**
 * 1:1 Flutter → NSH parity port for `flutter/packages/venire_bento_detail/lib/src/`:
 * - `bento_surfaces.dart`: `BentoTileSurface`, `DetailBentoSurface`, `DetailBentoSectionHeader`, `DetailMiniPill`
 * - `bookmark_artist_cue.dart` & `bookmark_artist_cue_widget.dart` (split & re-exported from `./bento_bookmark_cue_parity`)
 * - `venire_bento_detail_surface.dart`: `VenireBentoDetailMode`, `VenireDetailCollapsePill`,
 *   `VenireBentoDetailModuleCard`, `VenireBentoDetailSurface`
 */

import { Text, View, type ViewStyle } from "nsh";
import {
  VENIRE_DETAIL_SCHEME_CALM_DARK,
  detailHexAlpha,
  resolveDetailBentoStyle,
  type DetailBentoVariant,
  type VenireDetailScheme,
} from "./detail_tokens";

export type { DetailBentoVariant };

export {
  kBookmarkArtistCueDuration,
  kBookmarkArtistCueHoverGrace,
  BookmarkArtistCuePlacement,
  shouldTriggerBookmarkArtistCue,
  BookmarkArtistCueStore,
  resolveBookmarkArtistPlacement,
  BookmarkArtistAnchor,
  type ActiveBookmarkArtistCue,
  type BookmarkArtistCueListener,
  type CueRect,
  type CueSize,
  type CueOffset,
  type BookmarkArtistAnchorProps,
} from "./bento_bookmark_cue_parity";

// ---------------------------------------------------------------------------
// 1. bento_surfaces.dart
// ---------------------------------------------------------------------------

export interface BentoTileSurfaceProps {
  readonly selected: boolean;
  readonly onTap?: () => void;
  readonly children?: unknown;
  readonly enabled?: boolean;
  readonly cornerRadius?: number;
  readonly pressedCornerRadius?: number;
  readonly pressed?: boolean;
  readonly containerColor?: string;
  readonly semanticLabel?: string;
  readonly scheme?: Pick<VenireDetailScheme, "primary" | "primaryContainer" | "surfaceContainerHigh">;
  readonly layout?: ViewStyle;
  readonly testID?: string;
}

/**
 * 便当磁贴交互容器：
 * - 默认 `surfaceContainerHigh`，选中态显示 `2.5px primary` 描边 + `primaryContainer`；
 * - 按压态平滑形变圆角（`28 -> 16`）+ `0.965` 缩放反馈。
 */
export function BentoTileSurface(props: BentoTileSurfaceProps) {
  const s = props.scheme ?? VENIRE_DETAIL_SCHEME_CALM_DARK;
  const enabled = props.enabled ?? true;
  const actionable = enabled && props.onTap !== undefined;
  const pressed = actionable && Boolean(props.pressed);
  const radius = pressed ? (props.pressedCornerRadius ?? 16) : (props.cornerRadius ?? 28);
  const bg = () => props.selected
    ? s.primaryContainer
    : (props.containerColor ?? s.surfaceContainerHigh);
  const a11yLabel = props.semanticLabel ?? (props.selected ? "已选中的便当磁贴" : "便当磁贴");

  return (
    <View
      role={actionable ? "button" : undefined}
      testID={props.testID}
      activeStyle={actionable ? { borderRadius: props.pressedCornerRadius ?? 16, transform: [{ scale: 0.965 }] } : undefined}
      accessibilityLabel={a11yLabel}
      accessibilityState={{ selected: props.selected, disabled: !actionable }}
      onPress={actionable ? props.onTap : undefined}
      style={{ ...props.layout, cursor: "pointer",
        backgroundColor: bg(),
        borderRadius: radius,
        borderWidth: props.selected ? 2.5 : 0,
        borderColor: props.selected ? s.primary : "transparent",
        overflow: "hidden",
        transform: pressed ? [{ scale: 0.965 }] : undefined,
      }}
    >
      {props.children as never}
    </View>
  );
}

export interface DetailBentoSurfaceProps {
  readonly children?: unknown;
  readonly padding?: number;
  readonly radius?: number;
  readonly variant?: DetailBentoVariant;
  readonly scheme?: VenireDetailScheme;
  readonly testID?: string;
}

/** 详情页 Bento 信息卡外框（多形态 Expressive 非对称轮廓与 tonal 层级）。 */
export function DetailBentoSurface(props: DetailBentoSurfaceProps) {
  const s = props.scheme ?? VENIRE_DETAIL_SCHEME_CALM_DARK;
  const resolved = resolveDetailBentoStyle(props.variant ?? "standard", s, props.radius ?? 20);
  const pad = props.padding ?? 14;

  return (
    <View
      testID={props.testID}
      style={{
        backgroundColor: resolved.bg,
        borderTopLeftRadius: resolved.radii.borderTopLeftRadius,
        borderTopRightRadius: resolved.radii.borderTopRightRadius,
        borderBottomLeftRadius: resolved.radii.borderBottomLeftRadius,
        borderBottomRightRadius: resolved.radii.borderBottomRightRadius,
        borderWidth: 1,
        borderColor: resolved.borderColor,
        padding: pad,
        overflow: "hidden",
      }}
    >
      {props.children as never}
    </View>
  );
}

export interface DetailBentoSectionHeaderProps {
  readonly title: string;
  readonly countText?: string;
  readonly trailing?: readonly unknown[];
  readonly accentColor?: string;
  readonly leadingShape?: string;
  readonly leadingIconGlyph?: string;
  readonly scheme?: VenireDetailScheme;
  readonly testID?: string;
}

/** 通用 Bento 区块标题头（支持语义色条 / 徽标 + 标题 + 计数徽章 + 右侧控制胶囊）。 */
export function DetailBentoSectionHeader(props: DetailBentoSectionHeaderProps) {
  const s = props.scheme ?? VENIRE_DETAIL_SCHEME_CALM_DARK;
  const accent = props.accentColor ?? s.primary;
  const trailing = props.trailing ?? [];

  return (
    <View testID={props.testID} style={{ flexDirection: "row", alignItems: "center", minWidth: 0 }}>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", minWidth: 0 }}>
        {props.leadingShape ? (
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 7,
              backgroundColor: detailHexAlpha(accent, 0.2),
              alignItems: "center",
              justifyContent: "center",
              marginRight: 7,
            }}
          >
            {props.leadingIconGlyph ? (
              <Text style={{ fontSize: 11, fontWeight: "700", color: accent }}>
                {props.leadingIconGlyph}
              </Text>
            ) : (
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: accent }} />
            )}
          </View>
        ) : (
          <View style={{ width: 4, height: 14, borderRadius: 999, backgroundColor: accent, marginRight: 7 }} />
        )}
        <Text class="truncate" style={{ fontSize: 14, lineHeight: 20, fontWeight: "800", color: s.onSurface, flexShrink: 1 }}>
          {props.title}
        </Text>
        {props.countText ? (
          <View style={{ marginLeft: 6, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: s.surfaceContainerHigh }}>
            <Text style={{ fontSize: 11, lineHeight: 14, fontWeight: "700", color: s.onSurfaceVariant }}>
              {props.countText}
            </Text>
          </View>
        ) : null}
      </View>
      {trailing.length > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", marginLeft: 6 }}>
          {trailing.map((item, idx) => (
            <View style={{ marginLeft: idx > 0 ? 5 : 0 }}>
              {item as never}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface DetailMiniPillProps {
  readonly label: string;
  readonly leadingIconGlyph?: string;
  readonly trailingIconGlyph?: string;
  readonly highlighted?: boolean;
  readonly onTap?: () => void;
  readonly accessibilityLabel?: string;
  readonly scheme?: VenireDetailScheme;
  readonly testID?: string;
}

/** 微缩胶囊标签（多选 / 收起 / 放大 / 自动 / 全部）。 */
export function DetailMiniPill(props: DetailMiniPillProps) {
  const s = props.scheme ?? VENIRE_DETAIL_SCHEME_CALM_DARK;
  const highlighted = Boolean(props.highlighted);
  const fg = highlighted ? s.onPrimaryContainer : s.onSurfaceVariant;
  const bg = highlighted ? s.primaryContainer : s.surfaceContainerHigh;
  const clickable = props.onTap !== undefined;

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={clickable ? { selected: highlighted, disabled: false } : undefined}
      onPress={props.onTap}
      style={{ cursor: "pointer",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 9,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: bg,
        overflow: "hidden",
      }}
    >
      {props.leadingIconGlyph ? (
        <Text style={{ fontSize: 12, color: fg, marginRight: 3 }}>{props.leadingIconGlyph}</Text>
      ) : null}
      <Text class="truncate" style={{ fontSize: 11, lineHeight: 14, fontWeight: highlighted ? "700" : "600", color: fg }}>
        {props.label}
      </Text>
      {props.trailingIconGlyph ? (
        <Text style={{ fontSize: 12, color: fg, marginLeft: 3 }}>{props.trailingIconGlyph}</Text>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 2. venire_bento_detail_surface.dart
// ---------------------------------------------------------------------------

export const VenireBentoDetailMode = {
  inline: "inline",
  panel: "panel",
} as const;

export type VenireBentoDetailMode =
  (typeof VenireBentoDetailMode)[keyof typeof VenireBentoDetailMode];

export interface VenireDetailCollapsePillProps {
  readonly label: string;
  readonly onPressed: () => void;
  readonly iconGlyph?: string;
  readonly elevated?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly testID?: string;
}

/** 统一 Expressive 收起胶囊（Ptilo 详情页与 Rossi 原地展开共用）。 */
export function VenireDetailCollapsePill(props: VenireDetailCollapsePillProps) {
  const s = props.scheme ?? VENIRE_DETAIL_SCHEME_CALM_DARK;
  const elevated = Boolean(props.elevated);
  const bg = elevated ? s.primaryContainer : s.secondaryContainer;
  const fg = elevated ? s.onPrimaryContainer : s.onSecondaryContainer;

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label}
      onPress={props.onPressed}
      style={{ cursor: "pointer",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        minHeight: elevated ? 40 : 44,
        paddingHorizontal: elevated ? 18 : 20,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: bg,
        borderWidth: elevated ? 1 : 0,
        borderColor: elevated ? detailHexAlpha(s.primary, 0.24) : "transparent",
      }}
    >
      <Text style={{ fontSize: 16, color: fg, marginRight: 6 }}>{props.iconGlyph ?? "▴"}</Text>
      <Text style={{ fontSize: 13, lineHeight: 18, fontWeight: "700", color: fg }}>{props.label}</Text>
    </View>
  );
}

export interface VenireBentoDetailModuleCardProps {
  readonly children?: unknown;
  readonly variant?: DetailBentoVariant;
  readonly title?: string;
  readonly countText?: string;
  readonly accentColor?: string;
  readonly leadingShape?: string;
  readonly leadingIconGlyph?: string;
  readonly trailing?: readonly unknown[];
  readonly padding?: number;
  readonly collapsible?: boolean;
  readonly collapsed?: boolean;
  readonly onToggleCollapsed?: () => void;
  readonly expandLabel?: string;
  readonly collapseLabel?: string;
  readonly scheme?: VenireDetailScheme;
  readonly testID?: string;
}

/** 统一 Bento 详情模块卡：复用 `DetailBentoSurface`、`DetailBentoSectionHeader` 与可选折叠能力。 */
export function VenireBentoDetailModuleCard(props: VenireBentoDetailModuleCardProps) {
  const s = props.scheme ?? VENIRE_DETAIL_SCHEME_CALM_DARK;
  const collapsed = Boolean(props.collapsed);
  const hasHeader = Boolean(props.title && props.title.length > 0);
  const baseTrailing = props.trailing ?? [];
  const headerTrailing = props.collapsible
    ? [
        ...baseTrailing,
        <DetailMiniPill
          label={collapsed ? (props.expandLabel ?? "展开") : (props.collapseLabel ?? "收起")}
          trailingIconGlyph={collapsed ? "▾" : "▴"}
          highlighted={!collapsed}
          accessibilityLabel={collapsed ? `展开${props.title ?? "模块"}` : `收起${props.title ?? "模块"}`}
          onTap={props.onToggleCollapsed}
          scheme={s}
        />,
      ]
    : baseTrailing;

  return (
    <DetailBentoSurface testID={props.testID} variant={props.variant ?? "standard"} padding={props.padding ?? 14} scheme={s}>
      <View style={{ flexDirection: "column" }}>
        {hasHeader ? (
          <DetailBentoSectionHeader
            title={props.title ?? ""}
            countText={props.countText}
            accentColor={props.accentColor}
            leadingShape={props.leadingShape}
            leadingIconGlyph={props.leadingIconGlyph}
            trailing={headerTrailing}
            scheme={s}
          />
        ) : null}
        {collapsed ? null : (
          <View style={{ marginTop: hasHeader ? 10 : 0 }}>{props.children as never}</View>
        )}
      </View>
    </DetailBentoSurface>
  );
}

export interface VenireBentoDetailSurfaceProps {
  readonly mode?: VenireBentoDetailMode;
  readonly title?: string;
  readonly titleWidget?: unknown;
  readonly headerLeading?: unknown;
  readonly headerTrailing?: readonly unknown[];
  readonly showTopClose?: boolean;
  readonly onClose?: () => void;
  readonly closeTooltip?: string;
  readonly heroModule?: unknown;
  readonly primaryModules?: readonly unknown[];
  readonly secondaryModules?: readonly unknown[];
  readonly fullWidthModules?: readonly unknown[];
  readonly splitBreakpoint?: number;
  readonly availableWidth?: number;
  readonly primaryFlex?: number;
  readonly secondaryFlex?: number;
  readonly spacing?: number;
  readonly contentPadding?: number;
  readonly showBottomCollapse?: boolean;
  readonly collapseLabel?: string;
  readonly bottomActions?: readonly unknown[];
  readonly scheme?: VenireDetailScheme;
}

/** 跨模块统一的 Bento 详情面（Ptilo 详情面板 / Rossi 展墙原地展开 / 文件管理器共用）。 */
export function VenireBentoDetailSurface(props: VenireBentoDetailSurfaceProps) {
  const s = props.scheme ?? VENIRE_DETAIL_SCHEME_CALM_DARK;
  const mode = props.mode ?? VenireBentoDetailMode.inline;
  const spacing = props.spacing ?? 10;
  const pad = props.contentPadding ?? 14;
  const collapseLabel = props.collapseLabel ?? "收起详情";
  const showTopClose = (props.showTopClose ?? true) && props.onClose !== undefined;
  const headerTrailing = props.headerTrailing ?? [];
  const primaryModules = props.primaryModules ?? [];
  const secondaryModules = props.secondaryModules ?? [];
  const fullWidthModules = props.fullWidthModules ?? [];
  const splitBreakpoint = props.splitBreakpoint ?? 760;
  const isWide = (props.availableWidth ?? splitBreakpoint) >= splitBreakpoint;
  const hasTitle = props.titleWidget !== undefined || Boolean(props.title && props.title.length > 0);
  const hasHeader = hasTitle || props.headerLeading !== undefined || headerTrailing.length > 0 || showTopClose;
  const hasMiddle = primaryModules.length > 0 || secondaryModules.length > 0;
  const hasBottom =
    (props.bottomActions !== undefined && props.bottomActions.length > 0) ||
    (Boolean(props.showBottomCollapse) && props.onClose !== undefined);

  const inner = (
    <View style={{ flexDirection: "column", gap: spacing }}>
      {hasHeader ? (
        <View style={{ flexDirection: "row", alignItems: "center", minWidth: 0 }}>
          {props.headerLeading ? <View style={{ marginRight: 8 }}>{props.headerLeading as never}</View> : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            {props.titleWidget
              ? (props.titleWidget as never)
              : props.title
                ? (
                  <Text class="truncate" style={{ fontSize: 16, lineHeight: 22, fontWeight: "800", color: s.onSurface }}>
                    {props.title}
                  </Text>
                )
                : null}
          </View>
          {headerTrailing.map((item, idx) => (
            <View style={{ marginLeft: 6 }}>{item as never}</View>
          ))}
          {showTopClose ? (
            <View
              testID="venire_bento_detail_top_close"
              accessibilityLabel={props.closeTooltip ?? collapseLabel}
              onPress={props.onClose}
              style={{ cursor: "pointer", width: 48, height: 48, marginLeft: 4, alignItems: "center", justifyContent: "center", borderRadius: 24 }}
            >
              <Text style={{ fontSize: 20, color: s.onSurfaceVariant }}>×</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {props.heroModule ? (props.heroModule as never) : null}

      {hasMiddle ? (
        isWide && primaryModules.length > 0 && secondaryModules.length > 0 ? (
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <View style={{ flex: props.primaryFlex ?? 3, flexDirection: "column", gap: spacing }}>
              {primaryModules.map((m) => <View>{m as never}</View>)}
            </View>
            <View style={{ width: spacing + 2 }} />
            <View style={{ flex: props.secondaryFlex ?? 2, flexDirection: "column", gap: spacing }}>
              {secondaryModules.map((m) => <View>{m as never}</View>)}
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: "column", gap: spacing }}>
            {[...primaryModules, ...secondaryModules].map((m) => (
              <View>{m as never}</View>
            ))}
          </View>
        )
      ) : null}

      {fullWidthModules.map((m) => <View>{m as never}</View>)}

      {hasBottom ? (
        <View style={{ paddingTop: 4, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 }}>
          {props.bottomActions && props.bottomActions.length > 0
            ? props.bottomActions.map((a) => <View>{a as never}</View>)
            : props.onClose
              ? (
                <VenireDetailCollapsePill
                  testID="venire_bento_detail_bottom_collapse"
                  label={collapseLabel}
                  onPressed={props.onClose}
                  scheme={s}
                />
              )
              : null}
        </View>
      ) : null}
    </View>
  );

  if (mode === VenireBentoDetailMode.panel) {
    return <View style={{ padding: pad }}>{inner}</View>;
  }

  return (
    <View
      testID="venire_bento_detail_inline_surface"
      style={{
        padding: pad,
        backgroundColor: s.surfaceContainerLow,
        borderRadius: 32,
        borderWidth: 1,
        borderColor: detailHexAlpha(s.outlineVariant, 0.28),
        overflow: "hidden",
      }}
    >
      {inner}
    </View>
  );
}
