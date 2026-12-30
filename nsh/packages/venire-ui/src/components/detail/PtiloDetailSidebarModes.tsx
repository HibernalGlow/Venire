// Hand-maintained NSH TSX component (NSH-53 R47 / NSH-68 R58 / NSH-80 R167)
// Reference (read-only): vendor/ptilo/flutter/lib/features/detail/ptilo_detail_presentation.dart
//                        vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_layout.dart
// Complete landscape persistent detail sidebar mode system:
// floatingCenter / fullFloating / dockedLeft / dockedRight + expand/collapse + drag clamp + widescreen policy.
// Motion: wired to unified `expressive_motion.tsx` tokens aligned against `nsh-m3@0.3.3`
// Motion curves/springs (critically-damped zero-overshoot) with strict `reducedMotion` degradation.

import { Text, View, signal } from "nsh";
import type { JSX } from "nsh";
import { Button, Card } from "nsh-m3";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  evaluateVenireSpringCurve,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireTransitionStyle,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha } from "./detail_tokens";
import {
  DETAIL_FLOATING_EDGE_MARGIN,
  DETAIL_RESIZE_DRAG_THRESHOLD,
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  PTILO_DETAIL_SIDEBAR_MODE_LIST,
  clampFloatingPosition,
  clampFloatingWidth,
  clampSidebarWidth,
  computeSidebarLayoutMetrics,
  getSidebarModeMeta,
  resolveSidebarModePolicy,
  type FloatingPoint,
  type PtiloDartSidebarSide,
  type PtiloDetailSidebarMode,
} from "./detail_sidebar_modes_contract";

export * from "./detail_sidebar_modes_contract";

/** Maps each landscape detail sidebar mode to its canonical Venire semantic motion role. */
export function resolveDetailSidebarMotionRole(
  mode: PtiloDetailSidebarMode,
): VenireMotionRole {
  switch (mode) {
    case "dockedLeft":
    case "dockedRight":
      return "navWorkspace";
    case "floatingCenter":
      return "overlayDialog";
    case "fullFloating":
      return "overlaySheet";
  }
}

/** Returns the paired `nsh-m3@0.3.3` `MotionToken` for a detail sidebar mode. */
export function resolveDetailSidebarM3Token(mode: PtiloDetailSidebarMode) {
  return resolveM3MotionToken(resolveDetailSidebarMotionRole(mode));
}

/**
 * Resolves the unified critically-damped `VenireMotionSpec` for a detail sidebar mode.
 * Under `reducedMotion` (explicit or system) or `tier === "off"`, returns an instant
 * zero-overshoot, zero-transform spec (`durationMs: 0`, `isInstant: true`).
 */
export function resolveDetailSidebarMotionSpec(
  mode: PtiloDetailSidebarMode,
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireMotionSpec {
  const role = resolveDetailSidebarMotionRole(mode);
  return resolveVenireMotionSpec(role, tier, systemReducedMotion || explicitReducedMotion);
}

/**
 * Evaluates normalized spring progress for detail sidebar 4-mode transitions.
 * Strictly snaps to `0 | 1` when `spec.isInstant` or `reducedMotion` is active.
 */
export function resolveDetailSidebarProgress(
  rawProgress: number,
  targetExpanded: boolean,
  spec: VenireMotionSpec,
): number {
  if (spec.isInstant) {
    return targetExpanded ? 1 : 0;
  }
  const clamped = Math.max(0, Math.min(1, rawProgress));
  if (!spec.enableSpatialTransform) {
    return clamped;
  }
  const seconds = Math.max(0.16, spec.durationMs / 1000);
  return evaluateVenireSpringCurve(spec.spring, clamped, seconds);
}

/** Resolves CSS-style transition tokens for docked slots and floating panels. */
export function resolveDetailSidebarTransitionStyle(
  spec: VenireMotionSpec,
): VenireTransitionStyle {
  return buildVenireTransitionStyle(spec, "opacity, transform, width, left, top", "opacity");
}

/**
 * Computes optional subtle panel transform for floating overlays when spatial motion is allowed.
 * Strictly returns `undefined` under `reducedMotion` / `reduced` / `off` tiers.
 */
export function computeDetailSidebarPanelTransform(
  mode: PtiloDetailSidebarMode,
  spec: VenireMotionSpec,
): string | undefined {
  if (spec.isInstant || !spec.enableSpatialTransform) return undefined;
  if (mode === "floatingCenter" && spec.enterScale !== 1) {
    return `scale(${spec.enterScale})`;
  }
  return undefined;
}

/**
 * Computes animated panel style (opacity + transform + transition) for a detail sidebar mode.
 * Under `reducedMotion`, returns snapped opacity with zero transform and no transition.
 */
export function resolveDetailSidebarPanelStyle(
  mode: PtiloDetailSidebarMode,
  rawProgress: number,
  targetExpanded: boolean,
  spec: VenireMotionSpec,
): VenireTransitionStyle & {
  readonly opacity: number;
  readonly transform?: string;
} {
  const eased = resolveDetailSidebarProgress(rawProgress, targetExpanded, spec);
  const transition = resolveDetailSidebarTransitionStyle(spec);
  if (spec.isInstant || !spec.enableSpatialTransform) {
    return { opacity: eased, ...transition };
  }
  if (mode === "floatingCenter") {
    const scale = spec.enterScale + (1 - spec.enterScale) * eased;
    return {
      opacity: eased,
      transform: `scale(${Number(scale.toFixed(4))})`,
      ...transition,
    };
  }
  const dir = mode === "dockedLeft" ? -1 : 1;
  const tx = spec.slideDistance * (1 - eased) * dir;
  return {
    opacity: eased,
    transform: `translateX(${Number(tx.toFixed(2))}px)`,
    ...transition,
  };
}

export interface PtiloSidebarModeSwitcherProps {
  readonly mode: PtiloDetailSidebarMode;
  readonly expanded?: boolean;
  readonly onChangeMode: (mode: PtiloDetailSidebarMode) => void;
  readonly onToggleExpanded?: () => void;
  readonly compact?: boolean;
  /** Render icon-only mode pills + concise collapse trigger for narrow docked widths. */
  readonly iconOnly?: boolean;
  readonly motionTier?: VenireMotionTier;
  readonly reducedMotion?: boolean;
  readonly testID?: string;
}

/** Compact 4-mode switcher with optional expand/collapse trigger using `useVenireExpressiveTheme()`. */
export function PtiloSidebarModeSwitcher(props: PtiloSidebarModeSwitcherProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const c = () => theme().colors;
  const isDark = () => theme().isDark;
  const effectiveTier = (): VenireMotionTier => props.motionTier ?? motion().tier;
  const isReduced = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion);
  const iconOnly = () => Boolean(props.iconOnly);
  const isExpanded = () => props.expanded !== false;

  return (
    <View
      testID={props.testID ?? "ptilo_sidebar_mode_switcher"}
      accessibilityLabel="详情侧栏形态切换栏"
      class="flex-row items-center flex-wrap"
      style={{ columnGap: 4, rowGap: 4 }}
    >
      {PTILO_DETAIL_SIDEBAR_MODE_LIST.map((item) => {
        const active = props.mode === item.mode;
        return (
          <View
            role="button"
            testID={`ptilo_sidebar_mode_${item.mode}`}
            accessibilityLabel={
              active
                ? `当前侧边栏形态：${item.label}，${item.subtitle}`
                : `切换侧边栏形态：${item.label}，${item.subtitle}`
            }
            accessibilityState={{ selected: active }}
            onPress={() => {
              configureVenireLayoutSpring(
                resolveDetailSidebarMotionRole(item.mode),
                effectiveTier(),
                isReduced(),
              );
              props.onChangeMode(item.mode);
            }}
            class="flex-row items-center justify-center"
            style={{
              flexShrink: 0,
              paddingHorizontal: iconOnly() ? 7 : props.compact ? 8 : 10,
              paddingVertical: iconOnly() ? 4 : props.compact ? 5 : 6,
              minWidth: iconOnly() ? 28 : undefined,
              columnGap: iconOnly() ? 0 : 4,
              borderRadius: 999,
              backgroundColor: active
                ? c().secondaryContainer
                : c().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: active
                ? detailHexAlpha(c().primary, isDark() ? 0.68 : 0.58)
                : detailHexAlpha(c().outlineVariant, isDark() ? 0.56 : 0.72),
            }}
          >
            <Text
              style={{
                fontSize: 12,
                color: active ? c().onSecondaryContainer : c().onSurface,
              }}
            >
              {item.glyph}
            </Text>
            {!iconOnly() ? (
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: active ? "700" : "500",
                  color: active ? c().onSecondaryContainer : c().onSurfaceVariant,
                }}
              >
                {props.compact ? item.shortLabel : item.label}
              </Text>
            ) : null}
          </View>
        );
      })}

      {props.onToggleExpanded !== undefined ? (
        <View
          accessibilityLabel={isExpanded() ? "收起详情侧栏" : "展开详情侧栏"}
          accessibilityState={{ expanded: isExpanded() }}
        >
          <Button
            testID="ptilo_sidebar_toggle_expanded"
            variant="tonal"
            size={props.compact || iconOnly() ? "extraSmall" : "small"}
            label={
              iconOnly()
                ? isExpanded()
                  ? "收起"
                  : "展开"
                : isExpanded()
                  ? "收起侧栏"
                  : "展开侧栏"
            }
            onPress={() => {
              configureVenireLayoutSpring("navWorkspace", effectiveTier(), isReduced());
              props.onToggleExpanded?.();
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

export interface PtiloSidebarResizeHandleProps {
  readonly mode: "dockedLeft" | "dockedRight";
  readonly onResizeDelta: (deltaWidth: number) => void;
  readonly onCollapse: () => void;
  readonly onResizeEnd?: () => void;
  readonly motionTier?: VenireMotionTier;
  readonly reducedMotion?: boolean;
}

/** Computes the signed sidebar width delta from a horizontal pointer displacement. */
export function computeSidebarResizeSignedDelta(
  mode: "dockedLeft" | "dockedRight",
  dx: number,
): number {
  return mode === "dockedRight" ? -dx : dx;
}

export interface SidebarResizeDragController {
  readonly begin: (pageX: number) => void;
  readonly move: (pageX: number) => void;
  readonly end: () => void;
  readonly cancel: () => void;
  /** Returns true when a light tap should trigger collapse; returns false after a drag. */
  readonly consumePressShouldCollapse: () => boolean;
  readonly isTracking: () => boolean;
  readonly isDragging: () => boolean;
}

/**
 * Pure horizontal drag-vs-tap controller for `PtiloSidebarResizeHandle`.
 * Exceeding `DETAIL_RESIZE_DRAG_THRESHOLD` enters resize mode and suppresses
 * accidental collapse on release; sub-threshold taps collapse cleanly.
 */
export function createSidebarResizeDragController(options: {
  readonly getMode: () => "dockedLeft" | "dockedRight";
  readonly onResizeDelta: (deltaWidth: number) => void;
  readonly onResizeEnd?: () => void;
  readonly onDraggingChange?: (dragging: boolean) => void;
  readonly threshold?: number;
}): SidebarResizeDragController {
  const threshold = Math.max(1, options.threshold ?? DETAIL_RESIZE_DRAG_THRESHOLD);
  let tracking = false;
  let activeDragging = false;
  let startPageX = 0;
  let lastPageX = 0;
  let didDrag = false;

  const setDragging = (next: boolean) => {
    if (activeDragging !== next) {
      activeDragging = next;
      options.onDraggingChange?.(next);
    }
  };

  const begin = (pageX: number) => {
    if (!Number.isFinite(pageX)) return;
    tracking = true;
    startPageX = pageX;
    lastPageX = pageX;
    didDrag = false;
    setDragging(false);
  };

  const move = (pageX: number) => {
    if (!tracking || !Number.isFinite(pageX)) return;
    if (!activeDragging) {
      if (Math.abs(pageX - startPageX) < threshold) return;
      didDrag = true;
      setDragging(true);
      const dx = pageX - startPageX;
      lastPageX = pageX;
      if (dx !== 0) {
        options.onResizeDelta(computeSidebarResizeSignedDelta(options.getMode(), dx));
      }
      return;
    }
    const dx = pageX - lastPageX;
    if (dx === 0) return;
    lastPageX = pageX;
    options.onResizeDelta(computeSidebarResizeSignedDelta(options.getMode(), dx));
  };

  const end = () => {
    const wasDragging = activeDragging;
    tracking = false;
    setDragging(false);
    if (wasDragging) {
      options.onResizeEnd?.();
    }
  };

  const cancel = () => {
    tracking = false;
    didDrag = false;
    setDragging(false);
  };

  const consumePressShouldCollapse = (): boolean => {
    if (didDrag) {
      didDrag = false;
      return false;
    }
    if (activeDragging) {
      end();
      return false;
    }
    return true;
  };

  return {
    begin,
    move,
    end,
    cancel,
    consumePressShouldCollapse,
    isTracking: () => tracking,
    isDragging: () => activeDragging,
  };
}

/**
 * 1:1 port of `PtiloSidebarResizeHandle` in `ptilo_detail_presentation.dart`.
 * 14dp hit target with 4×52 pill grip; tap collapses, horizontal drag resizes.
 */
export function PtiloSidebarResizeHandle(props: PtiloSidebarResizeHandleProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const c = () => theme().colors;
  const isDark = () => theme().isDark;
  const dragging = signal(false);
  const controller = createSidebarResizeDragController({
    getMode: () => props.mode,
    onResizeDelta: (delta) => props.onResizeDelta(delta),
    onResizeEnd: () => props.onResizeEnd?.(),
    onDraggingChange: (next) => dragging.set(next),
  });

  const handlePress = () => {
    if (!controller.consumePressShouldCollapse()) return;
    configureVenireLayoutSpring(
      resolveDetailSidebarMotionRole(props.mode),
      props.motionTier ?? motion().tier,
      motion().systemReducedMotion || Boolean(props.reducedMotion),
    );
    props.onCollapse();
  };

  return (
    <View
      role="button"
      testID="ptilo_sidebar_resize_handle"
      accessibilityLabel={
        props.mode === "dockedRight"
          ? "右侧停靠栏调整握把，拖拽调整宽度，轻点收起"
          : "左侧停靠栏调整握把，拖拽调整宽度，轻点收起"
      }
      accessibilityState={{ expanded: true, busy: dragging() }}
      onPress={handlePress}
      onPressDown={(e) => {
        if (!controller.isTracking()) {
          controller.begin(e.pagePosition.x);
        }
      }}
      onPressUp={() => {
        if (controller.isTracking()) {
          controller.end();
        }
      }}
      onTouchStart={(e) => {
        e.stopPropagation();
        controller.begin(e.pageX);
      }}
      onTouchMove={(e) => {
        e.stopPropagation();
        controller.move(e.pageX);
      }}
      onTouchEnd={(e) => {
        e.stopPropagation();
        controller.end();
      }}
      onTouchCancel={(e) => {
        e.stopPropagation();
        controller.cancel();
      }}
      onMouseMove={(e) => {
        if (!controller.isTracking()) return;
        if (e.pointerType === "mouse" && e.pressedButton === null) {
          controller.end();
          return;
        }
        controller.move(e.pagePosition.x);
      }}
      onMouseUp={() => {
        if (!controller.isTracking()) return;
        controller.end();
      }}
      onMouseLeave={() => {
        if (controller.isDragging()) controller.end();
      }}
      style={{
        width: 14,
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        cursor: "col-resize",
        ...(dragging()
          ? {
              backgroundColor: detailHexAlpha(
                c().primaryContainer,
                isDark() ? 0.36 : 0.44,
              ),
            }
          : {}),
      }}
    >
      <View
        style={{
          width: dragging() ? 5 : 4,
          height: dragging() ? 64 : 52,
          borderRadius: 999,
          backgroundColor: dragging()
            ? c().primary
            : detailHexAlpha(c().onSurfaceVariant, isDark() ? 0.66 : 0.74),
        }}
      />
    </View>
  );
}

export interface PtiloFloatingDragHeaderProps {
  readonly snapHint: "dockedLeft" | "dockedRight" | null;
  readonly onDragDelta: (dx: number, dy: number) => void;
  readonly onDragEnd?: () => void;
  readonly onDockLeft: () => void;
  readonly onDockRight: () => void;
  readonly onCenter: () => void;
  readonly onClose: () => void;
  readonly motionTier?: VenireMotionTier;
  readonly reducedMotion?: boolean;
}

/** Drag bar header for `fullFloating` mode with edge-dock snap indicator and quick actions. */
export function PtiloFloatingDragHeader(props: PtiloFloatingDragHeaderProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const c = () => theme().colors;
  const isDark = () => theme().isDark;
  const dragging = signal(false);
  let lastPageX = 0;
  let lastPageY = 0;

  const triggerModeMotion = (targetMode: PtiloDetailSidebarMode) => {
    configureVenireLayoutSpring(
      resolveDetailSidebarMotionRole(targetMode),
      props.motionTier ?? motion().tier,
      motion().systemReducedMotion || Boolean(props.reducedMotion),
    );
  };

  const handleDragStart = (pageX: number, pageY: number) => {
    dragging.set(true);
    lastPageX = pageX;
    lastPageY = pageY;
  };

  const handleDragMove = (pageX: number, pageY: number) => {
    if (!dragging()) return;
    const dx = pageX - lastPageX;
    const dy = pageY - lastPageY;
    if (dx === 0 && dy === 0) return;
    lastPageX = pageX;
    lastPageY = pageY;
    props.onDragDelta(dx, dy);
  };

  const handleDragFinish = () => {
    if (!dragging()) return;
    dragging.set(false);
    props.onDragEnd?.();
  };

  const snapLeft = () => props.snapHint === "dockedLeft";
  const snapRight = () => props.snapHint === "dockedRight";
  const hasSnap = () => props.snapHint !== null;
  const headerActionBg = (highlighted: boolean) =>
    highlighted
      ? c().primary
      : hasSnap()
        ? detailHexAlpha(c().onPrimaryContainer, isDark() ? 0.14 : 0.12)
        : detailHexAlpha(c().surfaceContainerHighest, isDark() ? 0.72 : 0.84);
  const headerActionFg = (highlighted: boolean) =>
    highlighted ? c().onPrimary : hasSnap() ? c().onPrimaryContainer : c().onSurface;

  return (
    <View
      testID="ptilo_floating_drag_header"
      accessibilityLabel="全悬浮详情侧栏标题与停靠控制栏"
      class="flex-row items-center justify-between w-full"
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        columnGap: 6,
        backgroundColor: hasSnap() ? c().primaryContainer : c().surfaceContainerHigh,
        borderBottomWidth: 1,
        borderColor: hasSnap()
          ? detailHexAlpha(c().primary, isDark() ? 0.56 : 0.44)
          : detailHexAlpha(c().outlineVariant, isDark() ? 0.48 : 0.62),
      }}
    >
      <View
        testID="ptilo_floating_drag_handle"
        accessibilityLabel={
          snapLeft()
            ? "悬浮窗拖拽栏，松开停靠左侧"
            : snapRight()
              ? "悬浮窗拖拽栏，松开停靠右侧"
              : "拖拽移动全悬浮详情侧栏"
        }
        accessibilityState={{ busy: dragging() }}
        class="flex-row items-center"
        style={{
          columnGap: 6,
          flex: 1,
          minWidth: 0,
          cursor: dragging() ? "grabbing" : "grab",
        }}
        onTouchStart={(e) => {
          e.stopPropagation();
          handleDragStart(e.pageX, e.pageY);
        }}
        onTouchMove={(e) => {
          e.stopPropagation();
          handleDragMove(e.pageX, e.pageY);
        }}
        onTouchEnd={(e) => {
          e.stopPropagation();
          handleDragFinish();
        }}
        onTouchCancel={(e) => {
          e.stopPropagation();
          handleDragFinish();
        }}
      >
        <View
          style={{
            width: 28,
            height: 4,
            borderRadius: 999,
            backgroundColor: hasSnap()
              ? c().onPrimaryContainer
              : dragging()
                ? c().primary
                : detailHexAlpha(c().onSurfaceVariant, isDark() ? 0.66 : 0.74),
          }}
        />
        <Text
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: hasSnap() ? c().onPrimaryContainer : c().onSurfaceVariant,
          }}
        >
          {snapLeft()
            ? "松开停靠左侧"
            : snapRight()
              ? "松开停靠右侧"
              : "拖拽移动悬浮窗"}
        </Text>
      </View>

      <View class="flex-row items-center" style={{ columnGap: 4 }}>
        <View
          role="button"
          testID="ptilo_floating_dock_left_btn"
          accessibilityLabel="停靠左侧"
          accessibilityState={{ selected: snapLeft() }}
          onPress={() => {
            triggerModeMotion("dockedLeft");
            props.onDockLeft();
          }}
          class="px-[6px] py-[4px] rounded-[8px]"
          style={{ backgroundColor: headerActionBg(snapLeft()) }}
        >
          <Text style={{ fontSize: 13, color: headerActionFg(snapLeft()) }}>◧</Text>
        </View>
        <View
          role="button"
          testID="ptilo_floating_center_btn"
          accessibilityLabel="悬浮居中"
          accessibilityState={{ selected: false }}
          onPress={() => {
            triggerModeMotion("floatingCenter");
            props.onCenter();
          }}
          class="px-[6px] py-[4px] rounded-[8px]"
          style={{ backgroundColor: headerActionBg(false) }}
        >
          <Text style={{ fontSize: 13, color: headerActionFg(false) }}>▣</Text>
        </View>
        <View
          role="button"
          testID="ptilo_floating_dock_right_btn"
          accessibilityLabel="停靠右侧"
          accessibilityState={{ selected: snapRight() }}
          onPress={() => {
            triggerModeMotion("dockedRight");
            props.onDockRight();
          }}
          class="px-[6px] py-[4px] rounded-[8px]"
          style={{ backgroundColor: headerActionBg(snapRight()) }}
        >
          <Text style={{ fontSize: 13, color: headerActionFg(snapRight()) }}>◨</Text>
        </View>
        <View
          role="button"
          testID="ptilo_floating_close_btn"
          accessibilityLabel="收起详情侧栏"
          accessibilityState={{ expanded: true }}
          onPress={() => {
            triggerModeMotion("fullFloating");
            props.onClose();
          }}
          class="px-[6px] py-[4px] rounded-[8px]"
          style={{ backgroundColor: headerActionBg(false) }}
        >
          <Text style={{ fontSize: 13, color: headerActionFg(false) }}>✕</Text>
        </View>
      </View>
    </View>
  );
}

export interface PtiloSidebarPlaceholderProps {
  readonly side: PtiloDartSidebarSide;
  readonly onExpand?: () => void;
  readonly testID?: string;
}

/** 1:1 port of `PtiloIllustInspectorPlaceholder` for widescreen docked persistence. */
export function PtiloSidebarPlaceholder(props: PtiloSidebarPlaceholderProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isDark = () => theme().isDark;

  return (
    <View
      testID={props.testID ?? "ptilo_detail_sidebar_placeholder"}
      accessibilityLabel={
        props.side === "left" ? "左侧详情侧栏占位区" : "右侧详情侧栏占位区"
      }
      class="flex-1"
      style={{
        paddingLeft: props.side === "left" ? 16 : 0,
        paddingRight: props.side === "right" ? 16 : 0,
        paddingTop: 8,
        paddingBottom: 16,
      }}
    >
      <Card
        variant="outlined"
        style={{
          flex: 1,
          borderRadius: 28,
          backgroundColor: c().surfaceContainerLow,
          borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.44 : 0.58),
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 28,
          rowGap: 10,
        }}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 999,
            backgroundColor: detailHexAlpha(
              c().secondaryContainer,
              isDark() ? 0.76 : 0.9,
            ),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 26, color: c().onSecondaryContainer }}>
            {props.side === "left" ? "◧" : "◨"}
          </Text>
        </View>
        <Text
          style={{
            fontSize: 16,
            fontWeight: "600",
            color: c().onSurface,
            textAlign: "center",
          }}
        >
          尚未选择作品
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: c().onSurfaceVariant,
            textAlign: "center",
          }}
        >
          点击任意插画，就在这里查看标题、画师、标签与评论。
        </Text>
        <View
          style={{
            borderRadius: 999,
            backgroundColor: c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.36 : 0.48),
            paddingHorizontal: 12,
            paddingVertical: 6,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              color: c().onSurfaceVariant,
              textAlign: "center",
            }}
          >
            拖拽边缘调宽 · 轻点握把收起
          </Text>
        </View>
        {props.onExpand !== undefined ? (
          <View
            accessibilityLabel="展开详情侧栏"
            accessibilityState={{ expanded: false }}
          >
            <Button
              testID="ptilo_sidebar_placeholder_expand"
              variant="tonal"
              label="展开详情"
              onPress={() => props.onExpand?.()}
            />
          </View>
        ) : null}
      </Card>
    </View>
  );
}

export interface PtiloDetailSidebarModesProps {
  readonly mode: PtiloDetailSidebarMode;
  readonly expanded: boolean;
  readonly availableWidth: number;
  readonly availableHeight: number;
  readonly sidebarWidth?: number;
  readonly floatingPosition?: FloatingPoint;
  readonly isPhone?: boolean;
  readonly autoAdaptForNarrowWidth?: boolean;
  readonly narrowFallbackMode?: PtiloDetailSidebarMode;
  readonly keepPlaceholderWhenCollapsed?: boolean;
  readonly showModeSwitcher?: boolean;
  /** Optional explicit motion tier override (defaults to `VenireMotionScope`). */
  readonly motionTier?: VenireMotionTier;
  /** Optional explicit accessibility `reducedMotion` override. */
  readonly reducedMotion?: boolean;
  readonly background: JSX.Element;
  readonly sidebar: JSX.Element;
  readonly onChangeMode: (mode: PtiloDetailSidebarMode) => void;
  readonly onChangeExpanded: (expanded: boolean) => void;
  readonly onChangeSidebarWidth?: (width: number) => void;
  readonly onChangeFloatingPosition?: (pos: FloatingPoint) => void;
  readonly onResizeEnd?: () => void;
  readonly testID?: string;
}

/**
 * Landscape persistent detail sidebar host with fixed 3-slot row invariant:
 * - Slot 0: `dockedLeft` sidebar (or empty spacer)
 * - Slot 1: `background` (never unmounts when mode/expansion changes)
 * - Slot 2: `dockedRight` sidebar (or empty spacer)
 * Plus an overlay layer for `floatingCenter` and `fullFloating`.
 */
export function PtiloDetailSidebarModes(props: PtiloDetailSidebarModesProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const c = () => theme().colors;
  const isDark = () => theme().isDark;

  const effectiveTier = (): VenireMotionTier => props.motionTier ?? motion().tier;
  const isReducedMotion = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion);

  const widthState = signal(
    clampSidebarWidth(props.sidebarWidth ?? DETAIL_SIDEBAR_DEFAULT_WIDTH, props.availableWidth),
  );
  const floatPos = signal<FloatingPoint>(
    props.floatingPosition ?? {
      x: Math.max(
        DETAIL_FLOATING_EDGE_MARGIN,
        props.availableWidth -
          clampFloatingWidth(
            props.sidebarWidth ?? DETAIL_SIDEBAR_DEFAULT_WIDTH,
            props.availableWidth,
          ) -
          DETAIL_FLOATING_EDGE_MARGIN,
      ),
      y: DETAIL_FLOATING_EDGE_MARGIN,
    },
  );

  const policy = () =>
    resolveSidebarModePolicy({
      mode: props.mode,
      expanded: props.expanded,
      availableWidth: props.availableWidth,
      sidebarWidth: props.sidebarWidth ?? widthState(),
      isPhone: props.isPhone,
      autoAdaptForNarrowWidth: props.autoAdaptForNarrowWidth,
      narrowFallbackMode: props.narrowFallbackMode,
    });

  const activeMotionSpec = () =>
    resolveDetailSidebarMotionSpec(
      policy().effectiveMode,
      effectiveTier(),
      isReducedMotion(),
    );

  const triggerModeChange = (nextMode: PtiloDetailSidebarMode) => {
    configureVenireLayoutSpring(
      resolveDetailSidebarMotionRole(nextMode),
      effectiveTier(),
      isReducedMotion(),
    );
    props.onChangeMode(nextMode);
  };

  const triggerExpandedChange = (nextExpanded: boolean) => {
    configureVenireLayoutSpring(
      resolveDetailSidebarMotionRole(policy().effectiveMode),
      effectiveTier(),
      isReducedMotion(),
    );
    props.onChangeExpanded(nextExpanded);
  };

  const metrics = () =>
    computeSidebarLayoutMetrics({
      mode: policy().effectiveMode,
      viewportWidth: props.availableWidth,
      viewportHeight: props.availableHeight,
      sidebarWidth: props.sidebarWidth ?? widthState(),
      floatingPosition: props.floatingPosition ?? floatPos(),
    });

  const showLeftDocked = () =>
    policy().effectiveMode === "dockedLeft" &&
    (policy().expanded || (props.keepPlaceholderWhenCollapsed ?? false));

  const showRightDocked = () =>
    policy().effectiveMode === "dockedRight" &&
    (policy().expanded || (props.keepPlaceholderWhenCollapsed ?? false));

  const handleResizeDelta = (deltaWidth: number) => {
    const next = clampSidebarWidth((props.sidebarWidth ?? widthState()) + deltaWidth, props.availableWidth);
    widthState.set(next);
    props.onChangeSidebarWidth?.(next);
  };

  const handleFloatingDragDelta = (dx: number, dy: number) => {
    const cur = props.floatingPosition ?? floatPos();
    const m = metrics();
    const clamped = clampFloatingPosition({
      x: cur.x + dx,
      y: cur.y + dy,
      panelWidth: m.width,
      panelHeight: m.height,
      viewportWidth: props.availableWidth,
      viewportHeight: props.availableHeight,
    });
    floatPos.set(clamped);
    props.onChangeFloatingPosition?.(clamped);
  };

  const handleFloatingDragEnd = () => {
    const snap = metrics().snapHint;
    if (snap) {
      triggerModeChange(snap);
      triggerExpandedChange(true);
    }
  };

  const renderDockedSlot = (side: "left" | "right") => {
    const dockedMode = side === "left" ? "dockedLeft" : "dockedRight";
    return (
      <View
        testID={side === "left" ? "ptilo_sidebar_docked_left" : "ptilo_sidebar_docked_right"}
        accessibilityLabel={side === "left" ? "左侧停靠详情侧栏" : "右侧停靠详情侧栏"}
        accessibilityState={{ expanded: policy().expanded }}
        style={{
          width: metrics().width,
          height: "100%",
          flexShrink: 0,
          flexDirection: side === "left" ? "row" : "row-reverse",
          backgroundColor: c().surfaceContainerLow,
          borderLeftWidth: side === "right" ? 1 : 0,
          borderRightWidth: side === "left" ? 1 : 0,
          borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.44 : 0.58),
          ...resolveDetailSidebarTransitionStyle(activeMotionSpec()),
        }}
      >
        <View class="flex-1 flex-col" style={{ minWidth: 0, height: "100%" }}>
          {props.showModeSwitcher !== false ? (
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.34 : 0.46),
              }}
            >
              <PtiloSidebarModeSwitcher
                mode={policy().effectiveMode}
                expanded={policy().expanded}
                compact
                motionTier={props.motionTier}
                reducedMotion={props.reducedMotion}
                onChangeMode={triggerModeChange}
                onToggleExpanded={() => triggerExpandedChange(!props.expanded)}
              />
            </View>
          ) : null}
          {policy().expanded ? (
            <View class="flex-1" style={{ minHeight: 0 }}>
              {props.sidebar}
            </View>
          ) : (
            <PtiloSidebarPlaceholder
              side={side}
              onExpand={() => triggerExpandedChange(true)}
            />
          )}
        </View>
        <PtiloSidebarResizeHandle
          mode={dockedMode}
          motionTier={props.motionTier}
          reducedMotion={props.reducedMotion}
          onResizeDelta={handleResizeDelta}
          onCollapse={() => triggerExpandedChange(false)}
          onResizeEnd={props.onResizeEnd}
        />
      </View>
    );
  };

  return (
    <View
      testID={props.testID ?? "ptilo_detail_sidebar_modes_stage"}
      class="flex-1 w-full"
      style={{
        position: "relative",
        overflow: "hidden",
        backgroundColor: c().surface,
      }}
    >
      {/* Fixed 3-slot invariant row: slot 1 (background) never remounts */}
      <View class="flex-row flex-1 w-full" style={{ height: "100%" }}>
        <View testID="ptilo_sidebar_slot_left">
          {showLeftDocked() ? renderDockedSlot("left") : null}
        </View>

        <View
          testID="ptilo_sidebar_slot_background"
          class="flex-1"
          style={{ minWidth: 0, height: "100%" }}
        >
          {props.background}
        </View>

        <View testID="ptilo_sidebar_slot_right">
          {showRightDocked() ? renderDockedSlot("right") : null}
        </View>
      </View>

      {/* Collapsed docked edge pill to re-open quickly */}
      {policy().isDocked && !policy().expanded && !props.keepPlaceholderWhenCollapsed ? (
        <View
          testID="ptilo_sidebar_collapsed_edge_pill"
          accessibilityLabel={
            policy().effectiveMode === "dockedLeft"
              ? "展开左侧停靠详情侧栏"
              : "展开右侧停靠详情侧栏"
          }
          accessibilityState={{ expanded: false }}
          style={{
            position: "absolute",
            top: "50%",
            left: policy().effectiveMode === "dockedLeft" ? 8 : undefined,
            right: policy().effectiveMode === "dockedRight" ? 8 : undefined,
          }}
        >
          <Button
            testID="ptilo_sidebar_expand_edge_btn"
            variant="tonal"
            label={policy().effectiveMode === "dockedLeft" ? "展开 ›" : "‹ 展开"}
            onPress={() => triggerExpandedChange(true)}
          />
        </View>
      ) : null}

      {/* Floating overlay layer (`floatingCenter` / `fullFloating`) */}
      {policy().isFloating && policy().expanded ? (
        <View
          testID={
            policy().effectiveMode === "floatingCenter"
              ? "ptilo_sidebar_floating_center_overlay"
              : "ptilo_sidebar_full_floating_overlay"
          }
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: detailHexAlpha(c().scrim, metrics().scrimOpacity),
          }}
        >
          <View
            role="button"
            testID="ptilo_sidebar_overlay_scrim"
            accessibilityLabel="点击遮罩收起详情侧栏"
            accessibilityState={{ expanded: true }}
            onPress={() => triggerExpandedChange(false)}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />

          <View
            testID={
              policy().effectiveMode === "floatingCenter"
                ? "ptilo_sidebar_floating_center_panel"
                : "ptilo_sidebar_full_floating_panel"
            }
            accessibilityLabel={`${getSidebarModeMeta(policy().effectiveMode).label}详情侧栏`}
            accessibilityState={{ expanded: true }}
            style={{
              position: "absolute",
              left: metrics().left,
              top: metrics().top,
              width: metrics().width,
              height: metrics().height,
              borderRadius: policy().effectiveMode === "floatingCenter" ? (props.isPhone ? 0 : 28) : 24,
              backgroundColor: c().surfaceContainerLow,
              borderWidth: props.isPhone && policy().effectiveMode === "floatingCenter" ? 0 : 1,
              borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.48 : 0.62),
              overflow: "hidden",
              flexDirection: "column",
              ...resolveDetailSidebarTransitionStyle(activeMotionSpec()),
              ...(computeDetailSidebarPanelTransform(
                policy().effectiveMode,
                activeMotionSpec(),
              )
                ? {
                    transform: computeDetailSidebarPanelTransform(
                      policy().effectiveMode,
                      activeMotionSpec(),
                    ),
                  }
                : {}),
            }}
          >
            {metrics().showDragHeader ? (
              <PtiloFloatingDragHeader
                snapHint={metrics().snapHint}
                motionTier={props.motionTier}
                reducedMotion={props.reducedMotion}
                onDragDelta={handleFloatingDragDelta}
                onDragEnd={handleFloatingDragEnd}
                onDockLeft={() => triggerModeChange("dockedLeft")}
                onDockRight={() => triggerModeChange("dockedRight")}
                onCenter={() => triggerModeChange("floatingCenter")}
                onClose={() => triggerExpandedChange(false)}
              />
            ) : null}

            {props.showModeSwitcher !== false && !metrics().showDragHeader ? (
              <View
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.34 : 0.46),
                }}
              >
                <PtiloSidebarModeSwitcher
                  mode={policy().effectiveMode}
                  expanded={policy().expanded}
                  motionTier={props.motionTier}
                  reducedMotion={props.reducedMotion}
                  onChangeMode={triggerModeChange}
                  onToggleExpanded={() => triggerExpandedChange(false)}
                />
              </View>
            ) : null}

            <View class="flex-1" style={{ minHeight: 0 }}>
              {props.sidebar}
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
