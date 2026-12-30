/**
 * Flutter -> NSH 1:1 parity components for:
 * - `flutter/packages/venire_settings_kit/lib/src/venire_settings_live_preview.dart`
 * - `flutter/packages/venire_settings_kit/lib/src/venire_settings_live_preview_painters.dart`
 * - `flutter/packages/venire_settings_kit/lib/src/venire_settings_preview_layers.dart`
 */

import { Text, View, createSignal } from "nsh";
import { VENIRE_ENERGY_SURFACES, VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import {
  VenireLivePreviewDisplayMode,
  VenireLivePreviewInteraction,
  VenireLivePreviewItem,
  VenireLivePreviewLayoutTier,
  VenireLivePreviewOverflow,
  VenireLivePreviewPlacement,
  VenireLivePreviewStageOnlyScope,
  VenireLivePreviewStrings,
  VenirePreviewDashedBorderPainter,
  VenirePreviewLayerRegistry,
  VenirePreviewLayerScope,
  venireContrastOn,
  venireExpressiveAccentPalette,
  withColorAlpha,
} from "./settings_kit_preview_parity_models";

export * from "./settings_kit_preview_parity_models";

interface PreviewTheme {
  readonly isDark: boolean;
  readonly surface: string;
  readonly surfaceContainer: string;
  readonly surfaceHighest: string;
  readonly borderColor: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly secondary: string;
  readonly tertiary: string;
  readonly tertiaryContainer: string;
  readonly onTertiaryContainer: string;
  readonly error: string;
}

function resolvePreviewTheme(isDark = false, isEnergy = false): PreviewTheme {
  const m3 = isDark ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  const energy = isDark ? VENIRE_ENERGY_SURFACES.dark : VENIRE_ENERGY_SURFACES.light;
  return {
    isDark,
    surface: isEnergy ? energy.canvas : m3.canvas,
    surfaceContainer: isEnergy ? (isDark ? "#0D0E10" : "#FFFFFF") : m3.surfaceContainer,
    surfaceHighest: isEnergy ? energy.surfaceHigh : m3.surfaceHighest,
    borderColor: isEnergy ? energy.outlineHairline : m3.borderHex,
    onSurface: isEnergy ? energy.neutralInk : m3.onSurface,
    onSurfaceVariant: isDark ? "#C4C8BA" : "#44483E",
    primary: isEnergy ? "#3186FF" : m3.primary,
    onPrimary: isEnergy ? "#FFFFFF" : m3.onPrimary,
    secondary: isDark ? "#BFCBAD" : "#56624B",
    tertiary: m3.tertiary,
    tertiaryContainer: m3.tertiaryContainer,
    onTertiaryContainer: isDark ? "#BCEBEC" : "#002020",
    error: m3.error,
  };
}

export interface VenirePreviewTogglePipBadgeProps {
  readonly value: boolean;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

/** 真开关的迷你原位开关指示标。 */
export function VenirePreviewTogglePipBadge(props: VenirePreviewTogglePipBadgeProps) {
  const theme = resolvePreviewTheme(props.isDark, props.isEnergy);
  const trackStyle = {
    width: 18,
    height: 11,
    padding: 1.5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: props.value ? theme.primary : theme.borderColor,
    backgroundColor: props.value ? theme.primary : theme.surfaceHighest,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: props.value ? ("flex-end" as const) : ("flex-start" as const),
  };
  const knobStyle = { width: 6, height: 6, borderRadius: 999, backgroundColor: props.value ? theme.onPrimary : theme.onSurfaceVariant };
  return (
    <View style={trackStyle}>
      <View style={knobStyle} />
    </View>
  );
}

export interface VenirePreviewCyclePipBadgeProps {
  readonly active: boolean;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

/** 可切换项（点击切换 · 长按详述）的迷你循环指示标。 */
export function VenirePreviewCyclePipBadge(props: VenirePreviewCyclePipBadgeProps) {
  const theme = resolvePreviewTheme(props.isDark, props.isEnergy);
  const pillStyle = {
    height: 15,
    paddingHorizontal: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: withColorAlpha(theme.tertiary, props.active ? 1 : 0.65),
    backgroundColor: props.active ? theme.tertiary : theme.tertiaryContainer,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  };
  return (
    <View style={pillStyle}>
      <Text style={{ fontSize: 9, fontWeight: "700", color: props.active ? venireContrastOn(theme.tertiary) : theme.onTertiaryContainer }}>↻</Text>
    </View>
  );
}

export interface VenirePreviewLayerCaptureStageProps {
  readonly registry: VenirePreviewLayerRegistry;
  readonly stage: unknown;
  readonly width: number;
  readonly revision: number;
  readonly isTargetVisible: (id: string) => boolean;
}

/** 在指定舞台宽度下渲染真实预览舞台并注册子图层。 */
export function VenirePreviewLayerCaptureStage(props: VenirePreviewLayerCaptureStageProps) {
  const scope = new VenirePreviewLayerScope({ registry: props.registry });
  return VenirePreviewLayerScope.withScope(scope, () => (
    <View style={{ width: props.width }} data-revision={String(props.revision)}>
      {props.stage as never}
    </View>
  ));
}

export interface VenirePreviewLayerTargetProps {
  readonly id: string;
  readonly child: unknown;
  readonly registry?: VenirePreviewLayerRegistry | null;
}

/** 包裹可被图层拆解捕获的子节点。 */
export function VenirePreviewLayerTarget(props: VenirePreviewLayerTargetProps) {
  const registry = props.registry ?? VenirePreviewLayerScope.maybeOf();
  if (!registry) return <View>{props.child as never}</View>;
  const handleLayout = (e: { nativeEvent?: { layout?: { width?: number; height?: number } } }) => {
    const w = e?.nativeEvent?.layout?.width;
    const h = e?.nativeEvent?.layout?.height;
    if (typeof w === "number" && typeof h === "number" && w > 0 && h > 0) {
      registry.capture(props.id, w, h, props.child);
    }
  };
  return <View onLayout={handleLayout}>{props.child as never}</View>;
}

interface LivePreviewHostBridge {
  wrapTarget(id: string, child: unknown): unknown;
  isTargetVisible(id: string): boolean;
}

const livePreviewBridgeStack: LivePreviewHostBridge[] = [];

export interface VenirePreviewTargetProps {
  readonly id: string;
  readonly child: unknown;
}

/** 在 `VenireSettingsLivePreview.stageBuilder` 内包裹预览元素，使其可点选、可锚定。 */
export function VenirePreviewTarget(props: VenirePreviewTargetProps) {
  const activeBridge =
    livePreviewBridgeStack.length > 0 ? livePreviewBridgeStack[livePreviewBridgeStack.length - 1] : null;
  if (!activeBridge) return <View>{props.child as never}</View>;
  return <View>{activeBridge.wrapTarget(props.id, props.child) as never}</View>;
}

export interface VenireWidgetPlacement {
  readonly widgetId: string;
  readonly column: number;
  readonly row: number;
  readonly colSpan?: number;
  readonly rowSpan?: number;
}

export interface VenireSettingsLivePreviewProps {
  readonly items: readonly VenireLivePreviewItem[];
  readonly stageBuilder: (context?: unknown) => unknown;
  readonly strings: VenireLivePreviewStrings;
  readonly overflow?: VenireLivePreviewOverflow;
  readonly initialDisplayMode?: VenireLivePreviewDisplayMode;
  readonly enableCanvasMode?: boolean;
  readonly enableLayoutCustomization?: boolean;
  readonly narrowBreakpoint?: number;
  readonly minStageWidth?: number;
  readonly calloutCardWidth?: number;
  readonly calloutGap?: number;
  readonly popoverWidth?: number;
  readonly stageSpacerCells?: number;
  readonly initialPlacements?: readonly VenireWidgetPlacement[];
  readonly onPlacementsChanged?: (next: readonly VenireWidgetPlacement[]) => void;
  readonly onPinItem?: (item: VenireLivePreviewItem) => void;
  readonly availableWidth?: number;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

function isInPlaceDirect(item: VenireLivePreviewItem): boolean {
  return (
    item.interaction === VenireLivePreviewInteraction.toggle ||
    item.interaction === VenireLivePreviewInteraction.cycle
  );
}

/** 实时预览组件（ADR-0029）。 */
export function VenireSettingsLivePreview(props: VenireSettingsLivePreviewProps) {
  const overflow = props.overflow ?? VenireLivePreviewOverflow.auto;
  const enableCanvasMode = props.enableCanvasMode ?? true;
  const enableLayoutCustomization = props.enableLayoutCustomization ?? true;
  const minStageWidth = props.minStageWidth ?? 340;
  const calloutCardWidth = props.calloutCardWidth ?? 224;
  const calloutGap = props.calloutGap ?? 24;
  const popoverWidth = props.popoverWidth ?? 260;
  const stageOnly = VenireLivePreviewStageOnlyScope.isStageOnly();
  const theme = resolvePreviewTheme(props.isDark, props.isEnergy);

  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  const [highlightId, setHighlightId] = createSignal<string | null>(null);
  const [displayMode, setDisplayMode] = createSignal<VenireLivePreviewDisplayMode>(
    props.initialDisplayMode ?? VenireLivePreviewDisplayMode.auto,
  );
  const [orphanOpen, setOrphanOpen] = createSignal(false);
  const [editingLayout, setEditingLayout] = createSignal(false);
  const [shapeSeed, setShapeSeed] = createSignal(0);
  const [measuredWidth, setMeasuredWidth] = createSignal(props.availableWidth ?? 960);

  const effectiveWidth = props.availableWidth ?? measuredWidth();
  const mountedTargetIds = new Set<string>();

  const isCallout = (item: VenireLivePreviewItem): boolean => {
    if (stageOnly || isInPlaceDirect(item)) return false;
    if (overflow === VenireLivePreviewOverflow.popover) return false;
    if (overflow === VenireLivePreviewOverflow.callout) return true;
    return item.placement !== VenireLivePreviewPlacement.inline;
  };

  const hasCallout = !stageOnly && props.items.some(isCallout);
  const breakpoint = props.narrowBreakpoint ?? (overflow === VenireLivePreviewOverflow.popover ? 560 : 760);
  const dualRequired = hasCallout ? (calloutCardWidth + calloutGap) * 2 + minStageWidth : 0;
  const singleRequired = hasCallout ? calloutCardWidth + calloutGap + minStageWidth : 0;
  const singleBreakpoint = props.narrowBreakpoint ?? 520;

  let layoutTier: VenireLivePreviewLayoutTier = VenireLivePreviewLayoutTier.dualCallout;
  if (!hasCallout) {
    layoutTier = effectiveWidth <= breakpoint ? VenireLivePreviewLayoutTier.narrow : VenireLivePreviewLayoutTier.dualCallout;
  } else if (effectiveWidth > breakpoint && effectiveWidth >= dualRequired) {
    layoutTier = VenireLivePreviewLayoutTier.dualCallout;
  } else if (effectiveWidth > singleBreakpoint && effectiveWidth >= singleRequired) {
    layoutTier = VenireLivePreviewLayoutTier.singleCallout;
  } else {
    layoutTier = VenireLivePreviewLayoutTier.narrow;
  }

  const isCanvas = !stageOnly && displayMode() === VenireLivePreviewDisplayMode.canvas;
  const isNarrow = !isCanvas && (displayMode() === VenireLivePreviewDisplayMode.list || layoutTier === VenireLivePreviewLayoutTier.narrow);
  const palette = venireExpressiveAccentPalette({ isDark: theme.isDark, primary: theme.primary, secondary: theme.secondary, tertiary: theme.tertiary, error: theme.error });

  const accentFor = (item: VenireLivePreviewItem): string => {
    if (item.accentColor) return item.accentColor;
    let idx = 0;
    for (const candidate of props.items) {
      if (candidate.id === item.id) break;
      if (isCallout(candidate)) idx += 1;
    }
    return palette[idx % palette.length];
  };

  const findItem = (id: string | null): VenireLivePreviewItem | null => {
    if (!id) return null;
    return props.items.find((item) => item.id === id) ?? null;
  };

  const bridge: LivePreviewHostBridge = {
    isTargetVisible: (id: string) => findItem(id)?.visible ?? true,
    wrapTarget: (id: string, child: unknown) => {
      mountedTargetIds.add(id);
      const item = findItem(id);
      if (!item) return child;
      const hi = highlightId() === id || selectedId() === id;
      const accent = accentFor(item);
      const dashed = new VenirePreviewDashedBorderPainter({ color: hi ? accent : withColorAlpha(accent, 0.52) }).toBorderStyle();
      const targetStyle = hi ? { ...dashed, backgroundColor: withColorAlpha(accent, 0.08), padding: 2 } : { padding: 2 };
      const targetLabel =
        item.interaction === VenireLivePreviewInteraction.toggle
          ? props.strings.tapToToggle ?? `切换${item.label}`
          : item.interaction === VenireLivePreviewInteraction.cycle
            ? props.strings.tapToCycleHoldDetails ?? `循环切换${item.label}`
            : `编辑${item.label}`;
      const handlePress = () => {
        if (item.interaction === VenireLivePreviewInteraction.toggle && item.onVisibleChanged) {
          item.onVisibleChanged(!item.visible);
          return;
        }
        if (item.interaction === VenireLivePreviewInteraction.cycle && item.onCycle) {
          item.onCycle();
          return;
        }
        setSelectedId(selectedId() === id ? null : id);
        setHighlightId(hi ? null : id);
      };
      return (
        <View role="button" accessibilityLabel={targetLabel} accessibilityState={{ checked: item.visible, selected: hi }} onPress={handlePress} style={targetStyle}>
          <View>{child as never}</View>
          {item.interaction === VenireLivePreviewInteraction.toggle ? (
            <View style={{ position: "absolute", right: 2, top: 2 }}>
              <VenirePreviewTogglePipBadge value={item.visible} isDark={props.isDark} isEnergy={props.isEnergy} />
            </View>
          ) : null}
          {item.interaction === VenireLivePreviewInteraction.cycle ? (
            <View style={{ position: "absolute", right: 2, top: 2 }}>
              <VenirePreviewCyclePipBadge active={hi} isDark={props.isDark} isEnergy={props.isEnergy} />
            </View>
          ) : null}
        </View>
      );
    },
  };

  const stageContent = (() => {
    livePreviewBridgeStack.push(bridge);
    try {
      return props.stageBuilder();
    } finally {
      livePreviewBridgeStack.pop();
    }
  })();

  const seenIds = new Set<string>();
  const calloutItems = props.items.filter((item) => isCallout(item) && !seenIds.has(item.id) && (seenIds.add(item.id), true));
  const orderedItems = [...calloutItems].sort((a, b) => b.importance - a.importance);

  const renderCard = (item: VenireLivePreviewItem, index: number, closable = false) => {
    const accent = accentFor(item);
    const active = highlightId() === item.id || selectedId() === item.id;
    const badgeStyle = {
      width: 20,
      height: 20,
      borderRadius: 999,
      backgroundColor: active ? accent : withColorAlpha(accent, 0.16),
      alignItems: "center" as const,
      justifyContent: "center" as const,
    };
    const cardStyle = {
      width: isNarrow ? undefined : calloutCardWidth,
      borderRadius: 16 + ((shapeSeed() + index) % 3) * 2,
      backgroundColor: theme.surfaceContainer,
      borderWidth: active ? 1.5 : 1,
      borderColor: active ? accent : theme.borderColor,
      padding: 10,
      gap: 6,
    };
    return (
      <View key={`lp-card-${item.id}`} style={cardStyle}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={badgeStyle}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: active ? venireContrastOn(accent) : accent }}>{String(index + 1)}</Text>
          </View>
          <View role="button" accessibilityLabel={`高亮${item.label}`} onPress={() => setHighlightId(highlightId() === item.id ? null : item.id)} style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: theme.onSurface }}>{item.label}</Text>
          </View>
          {item.onVisibleChanged ? (
            <View role="button" accessibilityLabel={`${item.visible ? props.strings.show : props.strings.hidden}${item.label}`} accessibilityState={{ checked: item.visible }} onPress={() => item.onVisibleChanged?.(!item.visible)}>
              <VenirePreviewTogglePipBadge value={item.visible} isDark={props.isDark} isEnergy={props.isEnergy} />
            </View>
          ) : null}
          {props.onPinItem ? (
            <View role="button" accessibilityLabel={props.strings.pin ?? `固定${item.label}`} onPress={() => props.onPinItem?.(item)} style={{ paddingHorizontal: 5, paddingVertical: 2, borderRadius: 999, backgroundColor: theme.surfaceHighest }}>
              <Text style={{ fontSize: 10, color: theme.onSurfaceVariant }}>固定</Text>
            </View>
          ) : null}
          {closable ? (
            <View role="button" accessibilityLabel={props.strings.close} onPress={() => setSelectedId(null)} style={{ paddingHorizontal: 5, paddingVertical: 2, borderRadius: 999, backgroundColor: theme.surfaceHighest }}>
              <Text style={{ fontSize: 10, color: theme.onSurfaceVariant }}>×</Text>
            </View>
          ) : null}
        </View>
        {item.description ? <Text style={{ fontSize: 11, color: theme.onSurfaceVariant }}>{item.description}</Text> : null}
        {item.hasEditor ? <View>{item.editorBuilder() as never}</View> : null}
      </View>
    );
  };

  const modeBar = enableCanvasMode ? (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6, marginBottom: 8 }}>
      {(
        [
          [VenireLivePreviewDisplayMode.auto, props.strings.modeCallout],
          [VenireLivePreviewDisplayMode.canvas, props.strings.modeCanvas],
          [VenireLivePreviewDisplayMode.list, props.strings.modeList],
        ] as const
      ).map(([mode, label]) => {
        const selected = displayMode() === mode;
        const btnStyle = { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: selected ? theme.primary : theme.surfaceHighest };
        return (
          <View
            key={`lp-mode-${mode}`}
            role="button"
            accessibilityLabel={`切换到${label}模式`}
            accessibilityState={{ selected }}
            onPress={() => {
              setDisplayMode(mode);
              if (mode === VenireLivePreviewDisplayMode.canvas) setEditingLayout(false);
            }}
            style={btnStyle}
          >
            <Text style={{ fontSize: 11, fontWeight: selected ? "700" : "500", color: selected ? theme.onPrimary : theme.onSurfaceVariant }}>{label}</Text>
          </View>
        );
      })}
      <View role="button" accessibilityLabel={props.strings.shuffleShapes} onPress={() => setShapeSeed(shapeSeed() + 1)} style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: theme.surfaceHighest }}>
        <Text style={{ fontSize: 11, color: theme.onSurfaceVariant }}>{props.strings.shuffleShapes}</Text>
      </View>
      {enableLayoutCustomization ? (
        <View
          role="button"
          accessibilityLabel={editingLayout() ? props.strings.doneLayout : props.strings.editLayout}
          onPress={() => {
            setEditingLayout(!editingLayout());
            setSelectedId(null);
            setHighlightId(null);
          }}
          style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: theme.surfaceHighest }}
        >
          <Text style={{ fontSize: 11, color: theme.onSurfaceVariant }}>{editingLayout() ? props.strings.doneLayout : props.strings.editLayout}</Text>
        </View>
      ) : null}
    </View>
  ) : null;

  const selectedItem = findItem(selectedId());
  const leftItems = orderedItems.filter((_, i) => i % 2 === 0);
  const rightItems = orderedItems.filter((_, i) => i % 2 === 1);
  const orphanItems = props.strings.more ? orderedItems.filter((item) => !mountedTargetIds.has(item.id)) : [];
  const primaryItems = props.strings.more ? orderedItems.filter((item) => mountedTargetIds.has(item.id)) : orderedItems;

  return (
    <View
      onLayout={(e: { nativeEvent?: { layout?: { width?: number } } }) => {
        const w = e?.nativeEvent?.layout?.width;
        if (typeof w === "number" && w > 0) setMeasuredWidth(w);
      }}
      style={{ gap: 10 }}
    >
      {modeBar}
      {isNarrow || isCanvas || !hasCallout ? (
        <View style={{ gap: 10 }}>
          <View style={{ minWidth: minStageWidth > effectiveWidth ? effectiveWidth : minStageWidth }}>{stageContent as never}</View>
          {selectedItem && !isCallout(selectedItem) ? <View style={{ maxWidth: popoverWidth }}>{renderCard(selectedItem, 0, true)}</View> : null}
          {!stageOnly && primaryItems.length > 0 ? <View style={{ gap: 8 }}>{primaryItems.map((item, idx) => renderCard(item, idx))}</View> : null}
          {!stageOnly && props.strings.more && orphanItems.length > 0 ? (
            <View style={{ gap: 8 }}>
              <View role="button" accessibilityLabel={`${props.strings.more} ${orphanItems.length}`} accessibilityState={{ expanded: orphanOpen() }} onPress={() => setOrphanOpen(!orphanOpen())} style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: theme.surfaceHighest }}>
                <Text style={{ fontSize: 11, fontWeight: "600", color: theme.onSurfaceVariant }}>{`${props.strings.more} ${orphanItems.length}`}</Text>
              </View>
              {orphanOpen() ? <View style={{ gap: 8 }}>{orphanItems.map((item, idx) => renderCard(item, primaryItems.length + idx))}</View> : null}
            </View>
          ) : null}
        </View>
      ) : layoutTier === VenireLivePreviewLayoutTier.dualCallout ? (
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: calloutGap }}>
          <View style={{ width: calloutCardWidth, gap: 8 }}>{leftItems.map((item, idx) => renderCard(item, idx * 2))}</View>
          <View style={{ flex: 1, minWidth: minStageWidth }}>{stageContent as never}</View>
          <View style={{ width: calloutCardWidth, gap: 8 }}>{rightItems.map((item, idx) => renderCard(item, idx * 2 + 1))}</View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: calloutGap }}>
          <View style={{ flex: 1, minWidth: minStageWidth }}>{stageContent as never}</View>
          <View style={{ width: calloutCardWidth, gap: 8 }}>{orderedItems.map((item, idx) => renderCard(item, idx))}</View>
        </View>
      )}
    </View>
  );
}
