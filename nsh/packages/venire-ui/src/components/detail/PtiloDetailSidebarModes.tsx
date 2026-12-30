// Hand-maintained NSH TSX component (NSH-53 R47 / NSH-68 R58 / NSH-80 R167 / R178)
// Reference (read-only): vendor/ptilo/flutter/lib/features/detail/ptilo_detail_presentation.dart
//                        vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_layout.dart
// Complete landscape persistent detail sidebar mode system:
// floatingCenter / fullFloating / dockedLeft / dockedRight + expand/collapse + drag clamp + widescreen policy.
// Motion: wired to unified `expressive_motion.tsx` tokens aligned against `nsh-m3@0.3.3`
// Motion curves/springs (critically-damped zero-overshoot) with strict `reducedMotion` degradation.

import { View, signal } from "nsh";
import type { JSX } from "nsh";
import { Button } from "nsh-m3";
import {
  configureVenireLayoutSpring,
  useVenireMotion,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha } from "./detail_tokens";
import {
  DETAIL_CENTER_HORIZONTAL_INSET,
  DETAIL_FLOATING_EDGE_MARGIN,
  DETAIL_SIDEBAR_DEFAULT_WIDTH,
  clampFloatingPosition,
  clampFloatingWidth,
  clampSidebarWidth,
  computeSidebarLayoutMetrics,
  getSidebarModeMeta,
  resolveSidebarModePolicy,
  type FloatingPoint,
  type PtiloDetailSidebarMode,
} from "./detail_sidebar_modes_contract";
import {
  PtiloFloatingDragHeader,
  PtiloSidebarPlaceholder,
  PtiloSidebarResizeHandle,
  resolveDetailSidebarMotionRole,
} from "./PtiloDetailSidebarResizeHandle";
import {
  PtiloSidebarModeSwitcher,
  computeDetailSidebarPanelTransform,
  resolveDetailSidebarMotionSpec,
  resolveDetailSidebarTransitionStyle,
} from "./PtiloDetailSidebarModeSwitcher";

export * from "./detail_sidebar_modes_contract";
export {
  PtiloFloatingDragHeader,
  PtiloSidebarPlaceholder,
  PtiloSidebarResizeHandle,
  computeSidebarResizeSignedDelta,
  createSidebarResizeDragController,
  resolveDetailSidebarMotionRole,
  type PtiloFloatingDragHeaderProps,
  type PtiloSidebarPlaceholderProps,
  type PtiloSidebarResizeHandleProps,
  type SidebarResizeDragController,
} from "./PtiloDetailSidebarResizeHandle";
export {
  PtiloSidebarModeSwitcher,
  computeDetailSidebarPanelTransform,
  resolveDetailSidebarM3Token,
  resolveDetailSidebarMotionSpec,
  resolveDetailSidebarPanelStyle,
  resolveDetailSidebarProgress,
  resolveDetailSidebarTransitionStyle,
  type PtiloSidebarModeSwitcherProps,
} from "./PtiloDetailSidebarModeSwitcher";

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
          backgroundColor: isDark() ? c().surfaceContainerLow : c().surface,
          borderLeftWidth: side === "right" ? 1 : 0,
          borderRightWidth: side === "left" ? 1 : 0,
          borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.44 : 0.72),
          ...resolveDetailSidebarTransitionStyle(activeMotionSpec()),
        }}
      >
        <View class="flex-1 flex-col" style={{ minWidth: 0, height: "100%" }}>
          {props.showModeSwitcher !== false ? (
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: isDark() ? undefined : c().surfaceContainerLow,
                borderBottomWidth: 1,
                borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.34 : 0.62),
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
              right:
                policy().effectiveMode === "floatingCenter" && !props.isPhone
                  ? Math.max(DETAIL_CENTER_HORIZONTAL_INSET, metrics().left)
                  : undefined,
              top: metrics().top,
              width: metrics().width,
              height: metrics().height,
              borderRadius: policy().effectiveMode === "floatingCenter" ? (props.isPhone ? 0 : 28) : 24,
              backgroundColor: isDark() ? c().surfaceContainerLow : c().surface,
              borderWidth: props.isPhone && policy().effectiveMode === "floatingCenter" ? 0 : 1,
              borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.48 : 0.78),
              boxShadow:
                props.isPhone && policy().effectiveMode === "floatingCenter"
                  ? "none"
                  : [
                      {
                        x: 0,
                        y: 12,
                        blur: 32,
                        color: detailHexAlpha(c().scrim, isDark() ? 0.42 : 0.16),
                      },
                      {
                        x: 0,
                        y: 2,
                        blur: 8,
                        color: detailHexAlpha(c().scrim, isDark() ? 0.24 : 0.08),
                      },
                    ],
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
                  backgroundColor: isDark() ? undefined : c().surfaceContainerLow,
                  borderBottomWidth: 1,
                  borderColor: detailHexAlpha(c().outlineVariant, isDark() ? 0.34 : 0.62),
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
