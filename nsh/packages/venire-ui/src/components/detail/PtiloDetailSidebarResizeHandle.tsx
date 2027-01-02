// Hand-maintained NSH TSX component (NSH-53 R47 / NSH-68 R58 / NSH-80 R167)
// Extracted from `PtiloDetailSidebarModes.tsx` to keep module size under the 1000-line cap.
// Contains: `PtiloSidebarResizeHandle`, `PtiloFloatingDragHeader`, `PtiloSidebarPlaceholder`,
// `createSidebarResizeDragController`, `computeSidebarResizeSignedDelta`, and `resolveDetailSidebarMotionRole`.

import { Text, View, signal } from "nsh";
import { Button, Card } from "nsh-m3";
import {
  configureVenireLayoutSpring,
  useVenireMotion,
  type VenireMotionRole,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha } from "./detail_tokens";
import {
  DETAIL_RESIZE_DRAG_THRESHOLD,
  type PtiloDartSidebarSide,
  type PtiloDetailSidebarMode,
} from "./detail_sidebar_modes_contract";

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

export interface PtiloSidebarResizeHandleProps {
  readonly mode: "dockedLeft" | "dockedRight";
  readonly onResizeDelta?: (deltaWidth: number) => void;
  readonly onCollapse: () => void;
  readonly onResizeEnd?: () => void;
  readonly controller?: SidebarResizeDragController;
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
  const localDragging = signal(false);
  const controller = props.controller ?? createSidebarResizeDragController({
    getMode: () => props.mode,
    onResizeDelta: (delta) => props.onResizeDelta?.(delta),
    onResizeEnd: () => props.onResizeEnd?.(),
    onDraggingChange: (next) => localDragging.set(next),
  });
  const dragging = () => props.controller?.isDragging() ?? localDragging();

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
            : detailHexAlpha(c().onSurfaceVariant, 0.35),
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
          testID="ptilo_floating_dock_left_btn"
          accessibilityLabel="停靠左侧"
          accessibilityState={{ selected: snapLeft() }}
          onPress={() => {
            triggerModeMotion("dockedLeft");
            props.onDockLeft();
          }}
          class="px-[6px] py-[4px] rounded-[8px]"
          style={{ cursor: "pointer", backgroundColor: headerActionBg(snapLeft()) }}
        >
          <Text style={{ fontSize: 13, color: headerActionFg(snapLeft()) }}>◧</Text>
        </View>
        <View
          testID="ptilo_floating_center_btn"
          accessibilityLabel="悬浮居中"
          accessibilityState={{ selected: false }}
          onPress={() => {
            triggerModeMotion("floatingCenter");
            props.onCenter();
          }}
          class="px-[6px] py-[4px] rounded-[8px]"
          style={{ cursor: "pointer", backgroundColor: headerActionBg(false) }}
        >
          <Text style={{ fontSize: 13, color: headerActionFg(false) }}>▣</Text>
        </View>
        <View
          testID="ptilo_floating_dock_right_btn"
          accessibilityLabel="停靠右侧"
          accessibilityState={{ selected: snapRight() }}
          onPress={() => {
            triggerModeMotion("dockedRight");
            props.onDockRight();
          }}
          class="px-[6px] py-[4px] rounded-[8px]"
          style={{ cursor: "pointer", backgroundColor: headerActionBg(snapRight()) }}
        >
          <Text style={{ fontSize: 13, color: headerActionFg(snapRight()) }}>◨</Text>
        </View>
        <View
          testID="ptilo_floating_close_btn"
          accessibilityLabel="收起详情侧栏"
          accessibilityState={{ expanded: true }}
          onPress={() => {
            triggerModeMotion("fullFloating");
            props.onClose();
          }}
          class="px-[6px] py-[4px] rounded-[8px]"
          style={{ cursor: "pointer", backgroundColor: headerActionBg(false) }}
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
