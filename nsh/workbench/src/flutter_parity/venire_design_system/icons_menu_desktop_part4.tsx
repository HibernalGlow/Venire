/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_design_system/lib/src/desktop/`:
 * - `venire_desktop_feel.dart`
 * - `venire_anchored_popover.dart`
 */
import { Scroll, Text, View, context, signal, type JSX, type ViewStyle } from "nsh";
import { Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  VenireContextMenuDefinition, VenireContextMenuLayout, VenireContextMenuPlan, resolveVenireContextMenu,
} from "./icons_menu_desktop_part2";
import { buildVenireContextMenuItems, type VenireContextMenuViewOf, type VenireMoreMenuItem } from "./icons_menu_desktop_part3";

const lerpDouble = (a: number, b: number, t: number): number => a + (b - a) * t;
function withAlpha(hex: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return hex;
  const v = m[1];
  return `rgba(${Number.parseInt(v.slice(0, 2), 16)}, ${Number.parseInt(v.slice(2, 4), 16)}, ${Number.parseInt(v.slice(4, 6), 16)}, ${clamped.toFixed(3)})`;
}

// ---------------------------------------------------------------------------
// venire_desktop_feel.dart
// ---------------------------------------------------------------------------

export class VenireDesktopFeelTokens {
  readonly hoverAlpha: number; readonly pressAlpha: number; readonly rippleEnabled: boolean; readonly hoverBounceEnabled: boolean;
  readonly scrollbarThickness: number; readonly scrollbarMinHeight: number; readonly scrollbarUnhoverAlpha: number; readonly scrollbarHoverAlpha: number;
  readonly contextMenuWidth: number; readonly contextMenuRowHeight: number; readonly contextMenuRowRadius: number;
  readonly dynamicSeedSnapOnDesktop: boolean; readonly bottomSheetDisallowed: boolean;

  constructor(init?: Partial<VenireDesktopFeelTokens>) {
    this.hoverAlpha = init?.hoverAlpha ?? 0.08; this.pressAlpha = init?.pressAlpha ?? 0.12;
    this.rippleEnabled = init?.rippleEnabled ?? false; this.hoverBounceEnabled = init?.hoverBounceEnabled ?? false;
    this.scrollbarThickness = init?.scrollbarThickness ?? 8.0; this.scrollbarMinHeight = init?.scrollbarMinHeight ?? 32.0;
    this.scrollbarUnhoverAlpha = init?.scrollbarUnhoverAlpha ?? 0.25; this.scrollbarHoverAlpha = init?.scrollbarHoverAlpha ?? 0.50;
    this.contextMenuWidth = init?.contextMenuWidth ?? 248.0; this.contextMenuRowHeight = init?.contextMenuRowHeight ?? 32.0;
    this.contextMenuRowRadius = init?.contextMenuRowRadius ?? 10.0;
    this.dynamicSeedSnapOnDesktop = init?.dynamicSeedSnapOnDesktop ?? true; this.bottomSheetDisallowed = init?.bottomSheetDisallowed ?? true;
  }
  static defaults(): VenireDesktopFeelTokens { return new VenireDesktopFeelTokens(); }
  copyWith(patch: Partial<VenireDesktopFeelTokens>): VenireDesktopFeelTokens {
    return new VenireDesktopFeelTokens({
      hoverAlpha: patch.hoverAlpha ?? this.hoverAlpha, pressAlpha: patch.pressAlpha ?? this.pressAlpha,
      rippleEnabled: patch.rippleEnabled ?? this.rippleEnabled, hoverBounceEnabled: patch.hoverBounceEnabled ?? this.hoverBounceEnabled,
      scrollbarThickness: patch.scrollbarThickness ?? this.scrollbarThickness, scrollbarMinHeight: patch.scrollbarMinHeight ?? this.scrollbarMinHeight,
      scrollbarUnhoverAlpha: patch.scrollbarUnhoverAlpha ?? this.scrollbarUnhoverAlpha, scrollbarHoverAlpha: patch.scrollbarHoverAlpha ?? this.scrollbarHoverAlpha,
      contextMenuWidth: patch.contextMenuWidth ?? this.contextMenuWidth, contextMenuRowHeight: patch.contextMenuRowHeight ?? this.contextMenuRowHeight,
      contextMenuRowRadius: patch.contextMenuRowRadius ?? this.contextMenuRowRadius,
      dynamicSeedSnapOnDesktop: patch.dynamicSeedSnapOnDesktop ?? this.dynamicSeedSnapOnDesktop, bottomSheetDisallowed: patch.bottomSheetDisallowed ?? this.bottomSheetDisallowed,
    });
  }
  lerp(other: VenireDesktopFeelTokens, t: number): VenireDesktopFeelTokens {
    return new VenireDesktopFeelTokens({
      hoverAlpha: lerpDouble(this.hoverAlpha, other.hoverAlpha, t), pressAlpha: lerpDouble(this.pressAlpha, other.pressAlpha, t),
      rippleEnabled: t < 0.5 ? this.rippleEnabled : other.rippleEnabled, hoverBounceEnabled: t < 0.5 ? this.hoverBounceEnabled : other.hoverBounceEnabled,
      scrollbarThickness: lerpDouble(this.scrollbarThickness, other.scrollbarThickness, t), scrollbarMinHeight: lerpDouble(this.scrollbarMinHeight, other.scrollbarMinHeight, t),
      scrollbarUnhoverAlpha: lerpDouble(this.scrollbarUnhoverAlpha, other.scrollbarUnhoverAlpha, t), scrollbarHoverAlpha: lerpDouble(this.scrollbarHoverAlpha, other.scrollbarHoverAlpha, t),
      contextMenuWidth: lerpDouble(this.contextMenuWidth, other.contextMenuWidth, t), contextMenuRowHeight: lerpDouble(this.contextMenuRowHeight, other.contextMenuRowHeight, t),
      contextMenuRowRadius: lerpDouble(this.contextMenuRowRadius, other.contextMenuRowRadius, t),
      dynamicSeedSnapOnDesktop: t < 0.5 ? this.dynamicSeedSnapOnDesktop : other.dynamicSeedSnapOnDesktop, bottomSheetDisallowed: t < 0.5 ? this.bottomSheetDisallowed : other.bottomSheetDisallowed,
    });
  }
  equals(other: unknown): boolean {
    if (!(other instanceof VenireDesktopFeelTokens)) return false;
    return other.hoverAlpha === this.hoverAlpha && other.pressAlpha === this.pressAlpha && other.rippleEnabled === this.rippleEnabled
      && other.hoverBounceEnabled === this.hoverBounceEnabled && other.scrollbarThickness === this.scrollbarThickness
      && other.scrollbarMinHeight === this.scrollbarMinHeight && other.scrollbarUnhoverAlpha === this.scrollbarUnhoverAlpha
      && other.scrollbarHoverAlpha === this.scrollbarHoverAlpha && other.contextMenuWidth === this.contextMenuWidth
      && other.contextMenuRowHeight === this.contextMenuRowHeight && other.contextMenuRowRadius === this.contextMenuRowRadius
      && other.dynamicSeedSnapOnDesktop === this.dynamicSeedSnapOnDesktop && other.bottomSheetDisallowed === this.bottomSheetDisallowed;
  }
}

interface DesktopFeelScopeData { readonly enabled: boolean; readonly tokens: VenireDesktopFeelTokens; }
const DesktopFeelContext = context<DesktopFeelScopeData | null>(null);
export interface VenireDesktopFeelScopeProps { readonly enabled?: boolean; readonly tokens?: VenireDesktopFeelTokens; readonly children?: JSX.Element; }

export function VenireDesktopFeelScope(props: VenireDesktopFeelScopeProps): JSX.Element {
  return <DesktopFeelContext.Provider value={{ enabled: props.enabled ?? true, tokens: props.tokens ?? VenireDesktopFeelTokens.defaults() }}>{props.children}</DesktopFeelContext.Provider>;
}
VenireDesktopFeelScope.maybeOf = (): DesktopFeelScopeData | null => DesktopFeelContext();
VenireDesktopFeelScope.isActive = (): boolean => DesktopFeelContext()?.enabled ?? true;
VenireDesktopFeelScope.tokensOf = (): VenireDesktopFeelTokens => DesktopFeelContext()?.tokens ?? VenireDesktopFeelTokens.defaults();
VenireDesktopFeelScope.shouldSnapDynamicSeed = (): boolean => VenireDesktopFeelScope.isActive() && VenireDesktopFeelScope.tokensOf().dynamicSeedSnapOnDesktop;
VenireDesktopFeelScope.themeSeedTransitionDurationMs = (fallbackMs: number): number => VenireDesktopFeelScope.shouldSnapDynamicSeed() ? 0 : fallbackMs;
VenireDesktopFeelScope.isBottomSheetDisallowed = (): boolean => VenireDesktopFeelScope.isActive() && VenireDesktopFeelScope.tokensOf().bottomSheetDisallowed;

export interface VenireDesktopStateLayerProps {
  readonly onTap?: (() => void) | null; readonly enabled?: boolean; readonly selected?: boolean;
  readonly borderRadius?: number; readonly tintColor?: string; readonly hoverAlpha?: number;
  readonly pressAlpha?: number; readonly selectedAlpha?: number; readonly semanticsLabel?: string;
  readonly onHoverChanged?: (hovered: boolean) => void; readonly onPressedChanged?: (pressed: boolean) => void;
  readonly testID?: string; readonly children?: JSX.Element;
}

export function VenireDesktopStateLayer(props: VenireDesktopStateLayerProps): JSX.Element {
  const tokens = VenireDesktopFeelScope.tokensOf();
  const c = useVenireExpressiveTheme()().colors;
  const hovered = signal(false), pressed = signal(false);
  const enabled = props.enabled ?? true, selected = props.selected ?? false;
  const interactive = enabled && props.onTap != null;
  const alpha = !enabled ? 0 : pressed() ? (props.pressAlpha ?? tokens.pressAlpha) : hovered() ? (props.hoverAlpha ?? tokens.hoverAlpha) : selected ? (props.selectedAlpha ?? 0.12) : 0;
  const layerStyle: ViewStyle = { borderRadius: props.borderRadius ?? 12, backgroundColor: alpha > 0 ? withAlpha(props.tintColor ?? c.onSurface, alpha) : "transparent" };
  if (!interactive) return <View testID={props.testID} style={layerStyle}>{props.children}</View>;
  return (
    <View
      testID={props.testID} role="button" accessibilityLabel={props.semanticsLabel ?? "桌面交互项"} accessibilityState={{ disabled: !enabled, selected }}
      onPress={() => props.onTap?.()}
      onPressDown={() => { pressed.set(true); props.onPressedChanged?.(true); }}
      onPressUp={() => { pressed.set(false); props.onPressedChanged?.(false); }}
      onMouseEnter={() => { hovered.set(true); props.onHoverChanged?.(true); }}
      onMouseLeave={() => { hovered.set(false); props.onHoverChanged?.(false); }}
      style={layerStyle}
    >
      {props.children}
    </View>
  );
}

export interface VenireDesktopScrollbarProps { readonly thumbColor?: string; readonly children?: JSX.Element; }
export function VenireDesktopScrollbar(props: VenireDesktopScrollbarProps): JSX.Element {
  const tokens = VenireDesktopFeelScope.tokensOf();
  const c = useVenireExpressiveTheme()().colors;
  const hovered = signal(false);
  const thumbStyle: ViewStyle = {
    position: "absolute", top: 4, right: 2, width: tokens.scrollbarThickness, minHeight: tokens.scrollbarMinHeight,
    borderRadius: 999, backgroundColor: withAlpha(props.thumbColor ?? c.onSurface, hovered() ? tokens.scrollbarHoverAlpha : tokens.scrollbarUnhoverAlpha),
  };
  return (
    <View testID="venire_desktop_scrollbar" onMouseEnter={() => hovered.set(true)} onMouseLeave={() => hovered.set(false)} style={{ position: "relative", flex: 1 }}>
      <Scroll style={{ flex: 1 }}>{props.children}</Scroll>
      <View style={thumbStyle} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// venire_anchored_popover.dart
// ---------------------------------------------------------------------------

export enum VenirePopoverPlacement {
  belowStart = "belowStart", belowEnd = "belowEnd", aboveStart = "aboveStart",
  aboveEnd = "aboveEnd", rightStart = "rightStart", leftStart = "leftStart",
}
export interface PopoverRect { readonly left: number; readonly top: number; readonly width: number; readonly height: number; }
export interface PopoverSize { readonly width: number; readonly height: number; }
export interface PopoverEdgeInsets { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number; }
const DEFAULT_MARGIN: PopoverEdgeInsets = { left: 8, top: 8, right: 8, bottom: 8 };

export function resolveVenireAnchoredPopoverRect(params: {
  readonly anchor: PopoverRect; readonly popoverSize: PopoverSize; readonly viewportSize: PopoverSize;
  readonly preferredPlacement?: VenirePopoverPlacement; readonly gap?: number; readonly viewportMargin?: PopoverEdgeInsets;
}): PopoverRect {
  const { anchor, popoverSize, viewportSize } = params;
  const p = params.preferredPlacement ?? VenirePopoverPlacement.belowStart;
  const gap = params.gap ?? 6, m = params.viewportMargin ?? DEFAULT_MARGIN;
  const right = anchor.left + anchor.width, bottom = anchor.top + anchor.height;
  const minL = m.left, minT = m.top;
  const maxL = Math.max(minL, viewportSize.width - m.right - popoverSize.width);
  const maxT = Math.max(minT, viewportSize.height - m.bottom - popoverSize.height);
  const flipBelow = () => { const f = anchor.top - gap - popoverSize.height; return f >= minT ? f : bottom + gap; };
  const flipAbove = () => { const f = bottom + gap; return f + popoverSize.height <= viewportSize.height - m.bottom ? f : anchor.top - gap - popoverSize.height; };
  const flipStart = () => { const f = right - popoverSize.width; return f >= minL ? f : anchor.left; };
  const flipEnd = () => { const f = anchor.left; return f + popoverSize.width <= viewportSize.width - m.right ? f : right - popoverSize.width; };
  let left = anchor.left, top = bottom + gap;
  if (p === VenirePopoverPlacement.belowStart) {
    left = anchor.left + popoverSize.width > viewportSize.width - m.right ? flipStart() : anchor.left;
    top = bottom + gap + popoverSize.height > viewportSize.height - m.bottom ? flipBelow() : bottom + gap;
  } else if (p === VenirePopoverPlacement.belowEnd) {
    left = right - popoverSize.width < minL ? flipEnd() : right - popoverSize.width;
    top = bottom + gap + popoverSize.height > viewportSize.height - m.bottom ? flipBelow() : bottom + gap;
  } else if (p === VenirePopoverPlacement.aboveStart) {
    left = anchor.left + popoverSize.width > viewportSize.width - m.right ? flipStart() : anchor.left;
    top = anchor.top - gap - popoverSize.height < minT ? flipAbove() : anchor.top - gap - popoverSize.height;
  } else if (p === VenirePopoverPlacement.aboveEnd) {
    left = right - popoverSize.width < minL ? flipEnd() : right - popoverSize.width;
    top = anchor.top - gap - popoverSize.height < minT ? flipAbove() : anchor.top - gap - popoverSize.height;
  } else if (p === VenirePopoverPlacement.rightStart) {
    left = right + gap + popoverSize.width > viewportSize.width - m.right ? (anchor.left - gap - popoverSize.width >= minL ? anchor.left - gap - popoverSize.width : right + gap) : right + gap;
    top = anchor.top + popoverSize.height > viewportSize.height - m.bottom && bottom - popoverSize.height >= minT ? bottom - popoverSize.height : anchor.top;
  } else {
    left = anchor.left - gap - popoverSize.width < minL ? (right + gap + popoverSize.width <= viewportSize.width - m.right ? right + gap : anchor.left - gap - popoverSize.width) : anchor.left - gap - popoverSize.width;
    top = anchor.top + popoverSize.height > viewportSize.height - m.bottom && bottom - popoverSize.height >= minT ? bottom - popoverSize.height : anchor.top;
  }
  return { left: Math.max(minL, Math.min(maxL, left)), top: Math.max(minT, Math.min(maxT, top)), width: popoverSize.width, height: popoverSize.height };
}

export interface DesktopPopoverRequest {
  readonly anchorRect: PopoverRect; readonly placement: VenirePopoverPlacement; readonly gap: number;
  readonly viewportMargin: PopoverEdgeInsets; readonly minWidth?: number; readonly maxWidth?: number;
  readonly maxHeight: number; readonly content: () => JSX.Element;
}
export const activeDesktopPopoverSignal = signal<DesktopPopoverRequest | null>(null);

export function showVenireDesktopAnchoredPopover(params: {
  readonly anchorRect: PopoverRect; readonly builder: () => JSX.Element; readonly placement?: VenirePopoverPlacement;
  readonly gap?: number; readonly viewportMargin?: PopoverEdgeInsets; readonly minWidth?: number; readonly maxWidth?: number; readonly maxHeight?: number;
}): void {
  activeDesktopPopoverSignal.set({
    anchorRect: params.anchorRect, placement: params.placement ?? VenirePopoverPlacement.belowStart,
    gap: params.gap ?? 6, viewportMargin: params.viewportMargin ?? DEFAULT_MARGIN,
    minWidth: params.minWidth, maxWidth: params.maxWidth, maxHeight: params.maxHeight ?? 440, content: params.builder,
  });
}

export interface VenireAnchoredPopoverProps {
  readonly triggerBuilder: (open: () => void) => JSX.Element; readonly popoverBuilder: () => JSX.Element;
  readonly anchorRect?: PopoverRect; readonly placement?: VenirePopoverPlacement; readonly gap?: number;
  readonly viewportMargin?: PopoverEdgeInsets; readonly minWidth?: number; readonly maxWidth?: number; readonly maxHeight?: number;
}
export function VenireAnchoredPopover(props: VenireAnchoredPopoverProps): JSX.Element {
  return <View>{props.triggerBuilder(() => showVenireDesktopAnchoredPopover({
    anchorRect: props.anchorRect ?? { left: 0, top: 0, width: 1, height: 1 }, placement: props.placement,
    gap: props.gap, viewportMargin: props.viewportMargin, minWidth: props.minWidth, maxWidth: props.maxWidth,
    maxHeight: props.maxHeight, builder: props.popoverBuilder,
  }))}</View>;
}

export interface VenireDesktopCompactContextMenuProps {
  readonly items: readonly VenireMoreMenuItem[]; readonly header?: JSX.Element; readonly footer?: JSX.Element; readonly onDismiss?: () => void;
}
export function VenireDesktopCompactContextMenu(props: VenireDesktopCompactContextMenuProps): JSX.Element {
  const tokens = VenireDesktopFeelScope.tokensOf();
  const theme = useVenireExpressiveTheme()(), c = theme.colors;
  return (
    <View testID="venire_desktop_compact_context_menu" style={{ width: tokens.contextMenuWidth, padding: 6, borderRadius: 14, backgroundColor: theme.isDark ? c.surfaceContainerHigh : c.surfaceContainerLowest, gap: 2 }}>
      {props.header ?? null}
      {props.items.map((item, i) => {
        const enabled = item.onPressed != null;
        const baseColor = item.danger ? c.error : c.onSurface;
        const fg = enabled ? baseColor : withAlpha(baseColor, 0.38);
        return (
          <View>
            {item.dividerBefore && i > 0 ? <Divider /> : null}
            {item.sectionTitle ? <Text style={{ paddingHorizontal: 10, paddingTop: 6, paddingBottom: 2, fontSize: 11, color: c.onSurfaceVariant }}>{item.sectionTitle}</Text> : null}
            <VenireDesktopStateLayer enabled={enabled} borderRadius={tokens.contextMenuRowRadius} tintColor={item.danger ? c.error : c.onSurface} semanticsLabel={item.label} onTap={enabled ? () => { props.onDismiss?.(); item.onPressed?.(); } : null}>
              <View style={{ minHeight: tokens.contextMenuRowHeight, flexDirection: "row", alignItems: "center", paddingHorizontal: 10, gap: 10 }}>
                {item.icon ? <VenireGlyph name={item.icon as VenireGlyphName} size={16} color={() => fg} /> : null}
                <Text style={{ flex: 1, fontSize: 13, fontWeight: "500", color: fg }}>{item.label}</Text>
                {item.detail ? <Text style={{ fontSize: 12, color: c.onSurfaceVariant }}>{item.detail}</Text> : null}
                {item.checked ? <VenireGlyph name="check" size={14} color={() => c.primary} /> : null}
              </View>
            </VenireDesktopStateLayer>
          </View>
        );
      })}
      {props.footer ?? null}
    </View>
  );
}

export function showVenireDesktopCompactContextMenu(params: {
  readonly anchorRect: PopoverRect; readonly items: readonly VenireMoreMenuItem[];
  readonly placement?: VenirePopoverPlacement; readonly header?: JSX.Element; readonly footer?: JSX.Element;
}): void {
  const tokens = VenireDesktopFeelScope.tokensOf();
  showVenireDesktopAnchoredPopover({
    anchorRect: params.anchorRect, placement: params.placement ?? VenirePopoverPlacement.belowStart,
    minWidth: tokens.contextMenuWidth, maxWidth: tokens.contextMenuWidth,
    builder: () => <VenireDesktopCompactContextMenu items={params.items} header={params.header} footer={params.footer} onDismiss={() => activeDesktopPopoverSignal.set(null)} />,
  });
}

export function showVenireDesktopCompactContextMenuFromDefinition(params: {
  readonly anchorRect: PopoverRect; readonly definition: VenireContextMenuDefinition;
  readonly viewOf: VenireContextMenuViewOf; readonly layout?: VenireContextMenuLayout | null;
  readonly placement?: VenirePopoverPlacement; readonly moreLabel?: string;
}): void {
  const plan = resolveVenireContextMenu(params.definition, params.layout);
  const items = buildVenireContextMenuItems(plan, params.viewOf, {
    moreLabel: params.moreLabel ?? "More",
    onMore: plan.collapsed.length === 0 ? undefined : () => showVenireDesktopCompactContextMenu({
      anchorRect: params.anchorRect, placement: params.placement ?? VenirePopoverPlacement.belowStart,
      items: buildVenireContextMenuItems(new VenireContextMenuPlan({ list: plan.collapsed }), params.viewOf),
    }),
  });
  showVenireDesktopCompactContextMenu({ anchorRect: params.anchorRect, placement: params.placement ?? VenirePopoverPlacement.belowStart, items });
}

export function showVenireAdaptivePanel(params: {
  readonly anchorRect: PopoverRect; readonly builder: () => JSX.Element; readonly desktopPlacement?: VenirePopoverPlacement;
  readonly desktopMinWidth?: number; readonly desktopMaxWidth?: number; readonly mobileSheetBuilder?: (builder: () => JSX.Element) => void;
}): void {
  if (VenireDesktopFeelScope.isBottomSheetDisallowed()) {
    showVenireDesktopAnchoredPopover({ anchorRect: params.anchorRect, placement: params.desktopPlacement ?? VenirePopoverPlacement.belowStart, minWidth: params.desktopMinWidth, maxWidth: params.desktopMaxWidth, builder: params.builder });
    return;
  }
  if (params.mobileSheetBuilder) { params.mobileSheetBuilder(params.builder); return; }
  showVenireDesktopAnchoredPopover({ anchorRect: params.anchorRect, builder: params.builder });
}
