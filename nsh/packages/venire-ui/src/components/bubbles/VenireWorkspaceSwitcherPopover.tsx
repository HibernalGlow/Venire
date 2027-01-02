/**
 * Atomic `VenireWorkspaceSwitcherPopover` desktop Anchored Popover component.
 * Replaces mobile `BottomSheet` on desktop, ported 1:1 from `_buildCompactPanel`
 * and `_ExpressiveGroupedRow` in:
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_workspace_switcher_stage.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_workspace_switcher_tiles.dart`
 *
 * Supports:
 * 1. Interactive NSH `<Popover>` mode (pass `trigger` to anchor against any trigger view)
 * 2. Controlled anchored overlay panel mode (pass `open` + `anchorLeft`/`anchorTop` + optional
 *    `enterProgress` 0..1 for deterministic motion keyframe verification)
 */

import { Canvas, Scroll, Text, View } from "nsh";
import { Popover } from "nsh/base";
import {
  configureVenireLayoutSpring,
  evaluateVenireSpringCurve,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionTier,
  type VenireSpringSpec,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { VenireWorkspaceEmblem } from "../sidebar/VenireWorkspaceEmblem";

export interface VenireWorkspaceSwitcherMotionSpec {
  readonly role: "overlayPopover";
  readonly m3Token: ReturnType<typeof resolveM3MotionToken>;
  readonly spring: VenireSpringSpec;
  readonly layoutSpring: ReturnType<typeof resolveBridgedM3LayoutSpring>;
  readonly durationMs: number;
  readonly enterScale: number;
  readonly slideDistance: number;
  readonly enableSpatialTransform: boolean;
  readonly isInstant: boolean;
}

export function resolveWorkspaceSwitcherMotionSpec(
  tier: VenireMotionTier,
  systemReducedMotion = false,
  reducedMotion = false,
): VenireWorkspaceSwitcherMotionSpec {
  const effectiveSystemReduced = systemReducedMotion || reducedMotion;
  const spec = resolveVenireMotionSpec("overlayPopover", tier, effectiveSystemReduced);
  return {
    role: "overlayPopover",
    m3Token: resolveM3MotionToken("overlayPopover"),
    spring: spec.spring,
    layoutSpring: resolveBridgedM3LayoutSpring("overlayPopover", tier, effectiveSystemReduced),
    durationMs: spec.durationMs,
    enterScale: spec.enterScale,
    slideDistance: spec.slideDistance,
    enableSpatialTransform: spec.enableSpatialTransform,
    isInstant: spec.isInstant,
  };
}

export function resolveWorkspaceSwitcherProgress(
  rawProgress: number | undefined,
  targetOpen: boolean,
  spec: VenireWorkspaceSwitcherMotionSpec,
): number {
  const target = targetOpen ? 1 : 0;
  if (spec.isInstant || rawProgress === undefined) return target;
  const t = Math.max(0, Math.min(1, rawProgress));
  if (t === 0 || t === 1) return t;
  return evaluateVenireSpringCurve(
    spec.spring,
    t,
    Math.max(0.16, spec.durationMs / 1000),
  );
}

export interface VenireWorkspaceSwitcherPopoverClasses {
  readonly popupStartingClass: string;
  readonly popupEndingClass: string;
  readonly popupClass: string;
}

/** Maps a duration (ms) to a static Tailwind transition-duration class (avoids dynamic JIT gaps). */
export function staticPopoverDurationClass(durationMs: number): string {
  if (durationMs <= 85) return "duration-75";
  if (durationMs <= 125) return "duration-100";
  if (durationMs <= 175) return "duration-150";
  if (durationMs <= 250) return "duration-200";
  return "duration-300";
}

/** Maps unified `overlayPopover` spec to native NSH `<Popover>` static transition classes. */
export function resolveWorkspaceSwitcherPopoverClasses(
  spec: VenireWorkspaceSwitcherMotionSpec,
): VenireWorkspaceSwitcherPopoverClasses {
  if (spec.isInstant) {
    return {
      popupStartingClass: "",
      popupEndingClass: "",
      popupClass: "",
    };
  }
  const durClass = staticPopoverDurationClass(spec.durationMs);
  if (!spec.enableSpatialTransform) {
    return {
      popupStartingClass: "opacity-0",
      popupEndingClass: "opacity-0",
      popupClass: `transition-opacity ${durClass}`,
    };
  }
  return {
    popupStartingClass: "opacity-0 scale-95",
    popupEndingClass: "opacity-0 scale-95",
    popupClass: `transition-all ${durClass}`,
  };
}

export interface VenireWorkspaceSwitcherTransform {
  readonly opacity: number;
  readonly scale: number;
  readonly dx: number;
  readonly dy: number;
}

/** Computes controlled overlay panel transform with top-left pivot compensation. */
export function resolveWorkspaceSwitcherTransform(
  progress: number,
  panelWidth: number,
  panelHeight: number,
  spec: VenireWorkspaceSwitcherMotionSpec,
): VenireWorkspaceSwitcherTransform {
  const p = Math.max(0, Math.min(1, progress));
  if (!spec.enableSpatialTransform) {
    return { opacity: p, scale: 1, dx: 0, dy: 0 };
  }
  const scale = spec.enterScale + (1 - spec.enterScale) * p;
  return {
    opacity: p,
    scale,
    dx: -((1 - scale) * panelWidth) / 2,
    dy: -((1 - scale) * panelHeight) / 2,
  };
}
import {
  getBubbleScheme,
  hexWithAlpha,
  lerpHex,
  resolveVenireInteractiveSurfaceState,
  resolveWorkspaceTonalColors,
  type BubbleThemeMode,
  type VenireEnergyBubbleScheme,
  type VenireSwitcherWorkspaceItem,
} from "./types";

export interface VenireWorkspaceSwitcherPopoverProps {
  readonly workspaces: readonly VenireSwitcherWorkspaceItem[];
  readonly activeWorkspaceId: () => string;
  readonly focusedWorkspaceId?: () => string;
  readonly isDark: () => boolean;
  readonly themeMode?: () => BubbleThemeMode;
  readonly scheme?: () => VenireEnergyBubbleScheme;
  readonly menuTitle?: string;
  readonly manageLabel?: string;
  readonly currentBadgeLabel?: string;
  readonly showManageAction?: boolean;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onManageWorkspaces?: () => void;
  readonly onToggleFullscreen?: () => void;
  readonly onDismiss?: () => void;
  /** Optional cancel callback for Escape / Android Predictive Back. */
  readonly onCancel?: () => void;
  /** Optional back-press interceptor; return `true` when consumed. */
  readonly onBackPress?: () => boolean;

  /** Interactive NSH `<Popover>` mode: trigger element that toggles the popover. */
  readonly trigger?: unknown;
  readonly open?: () => boolean;
  readonly onOpenChange?: (open: boolean) => void;

  /**
   * Controlled anchored overlay mode (used when rendering directly over a host stage
   * or capturing deterministic motion keyframes):
   */
  readonly panelWidth?: number;
  readonly maxPanelHeight?: number;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  readonly anchorLeft?: number;
  readonly anchorTop?: number;
  readonly showScrim?: boolean;
  /** 0..1 entrance animation progress bridged through `overlayPopover` spring curve. */
  readonly enterProgress?: () => number;
  /** Optional explicit reduced-motion override for isolated tests/harnesses. */
  readonly reducedMotion?: boolean;
}

function FullscreenGlyph(props: { color: () => string; size?: number }) {
  const dim = props.size ?? 15;
  return (
    <Canvas
      style={{ width: dim, height: dim }}
      draw={(cx, sz) => {
        const s = Math.min(sz.width, sz.height);
        const u = s / 24;
        cx.strokeStyle = props.color();
        cx.lineWidth = 2.0 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        const a = 4.5 * u;
        const b = 9.5 * u;
        const c = 14.5 * u;
        const d = 19.5 * u;
        cx.beginPath();
        cx.moveTo(a, b);
        cx.lineTo(a, a);
        cx.lineTo(b, a);
        cx.moveTo(c, a);
        cx.lineTo(d, a);
        cx.lineTo(d, b);
        cx.moveTo(d, c);
        cx.lineTo(d, d);
        cx.lineTo(c, d);
        cx.moveTo(b, d);
        cx.lineTo(a, d);
        cx.lineTo(a, c);
        cx.stroke();
      }}
    />
  );
}

/** M3E connected grouped item corner radii (`VenireShapes.groupedItemRadius`). */
function groupedItemRadii(index: number, totalCount: number) {
  if (totalCount <= 1) {
    return {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    };
  }
  if (index === 0) {
    return {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 4,
      borderBottomRightRadius: 4,
    };
  }
  if (index === totalCount - 1) {
    return {
      borderTopLeftRadius: 4,
      borderTopRightRadius: 4,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    };
  }
  return {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  };
}

function SwitcherPanelContent(props: VenireWorkspaceSwitcherPopoverProps) {
  const menuTitle = props.menuTitle ?? "切换工作空间";
  const manageLabel = props.manageLabel ?? "管理 / 新建工作空间…";
  const currentBadgeLabel = props.currentBadgeLabel ?? "当前";
  const showManageAction = props.showManageAction ?? true;
  const count = props.workspaces.length;
  const expressive = useVenireExpressiveTheme();

  const scheme = (): VenireEnergyBubbleScheme =>
    props.scheme
      ? props.scheme()
      : getBubbleScheme(props.isDark(), props.themeMode?.() ?? "energy", expressive().colors);

  const maxPanelH = Math.max(
    220,
    Math.min(props.maxPanelHeight ?? 500, (props.viewportHeight ?? 760) - 32),
  );
  const listMaxH = Math.max(100, maxPanelH - 63 - (showManageAction ? 51 : 0) - 4);

  return (
    <View
      class="flex-col overflow-hidden"
      style={{
        width: props.panelWidth ?? 336,
        maxHeight: maxPanelH,
        borderRadius: 26,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: hexWithAlpha(scheme().outlineVariant, 0.42),
      }}
    >
      {/* Header: 63px inner height (+1px top border +2px list pt = y=366 exact match) */}
      <View class="h-[63px] flex-row items-center justify-between pl-[14px] pt-[10px] pr-[16px] pb-[6px]">
        <View class="flex-row items-center flex-1 min-w-0">
          <Text
            class="text-[14px] leading-[20px] font-semibold truncate"
            style={{ color: scheme().onSurface }}
          >
            {menuTitle}
          </Text>
          <View
            class="ml-[6px] px-[6px] py-[1.5px] rounded-full"
            style={{
              backgroundColor: scheme().secondaryContainer,
            }}
          >
            <Text
              class="text-[10px] leading-[13px] font-semibold truncate"
              style={{
                color: scheme().onSecondaryContainer,
              }}
            >
              {`${count}`}
            </Text>
          </View>
        </View>

        {/* M3EIconButton xs tonal round */}
        <View
          role="button"
          accessibilityLabel="切换全屏工作区"
          onPress={() => props.onToggleFullscreen?.()}
          class="w-[32px] h-[32px] rounded-full items-center justify-center"
          style={{
            backgroundColor: scheme().m3eTonalBg,
          }}
        >
          <FullscreenGlyph
            size={15}
            color={() => scheme().m3eTonalFg}
          />
        </View>
      </View>

      {/* M3E Connected Grouped List: rows 51(+2 border=53) / 50 / 50 + 2px gaps + 11px bottom pad */}
      <Scroll style={{ maxHeight: listMaxH, flexShrink: 1 }}>
        <View class="flex-col gap-[2px] pl-[8px] pt-[2px] pr-[8px] pb-[11px]">
        {props.workspaces.map((ws, index) => {
          const isCurrent = () => props.activeWorkspaceId() === ws.id;
          const isFocused = () =>
            props.focusedWorkspaceId
              ? props.focusedWorkspaceId() === ws.id
              : isCurrent();
          const tonal = () =>
            resolveWorkspaceTonalColors(
              ws.accentColor,
              scheme(),
              isCurrent(),
              isFocused(),
            );
          const surfaceState = () =>
            resolveVenireInteractiveSurfaceState({
              selected: isCurrent(),
              focused: !isCurrent() && isFocused(),
              radius: count <= 1 ? 16 : 4,
              pressedRadius: 12,
              scheme: scheme(),
            });
          const radii = groupedItemRadii(index, count);
          const displayTitle = ws.pinned ? `${ws.name} ★` : ws.name;
          const badge = isCurrent() ? currentBadgeLabel : ws.badgeText;

          return (
            <View
              role="button"
              accessibilityLabel={`切换到工作空间 ${ws.name}`}
              onPress={() => {
                if (surfaceState().interactive) {
                  props.onSelectWorkspace(ws.id);
                }
              }}
              class="flex-row items-center px-[10px]"
              style={{
                height: isCurrent() ? 53 : 50,
                opacity: surfaceState().contentOpacity,
                ...radii,
                backgroundColor: (() => {
                  const st = surfaceState();
                  const base = tonal().container;
                  return st.stateLayerAlpha > 0
                    ? lerpHex(base, scheme().primary, st.stateLayerAlpha)
                    : base;
                })(),
                borderWidth:
                  surfaceState().borderAlpha > 0 ? surfaceState().borderWidth : 0,
                borderColor:
                  surfaceState().borderAlpha > 0
                    ? tonal().outline ?? surfaceState().borderColor
                    : "transparent",
              }}
            >
              <VenireWorkspaceEmblem
                id={ws.id}
                siteKey={ws.siteKey}
                glyph={ws.glyph}
                index={index}
                iconText={ws.iconText}
                accentColor={ws.accentColor}
                isActive={isCurrent}
                size={32}
                isDark={props.isDark}
              />

              <View class="flex-1 ml-[9px] min-w-0">
                <Text
                  class={`text-[14px] leading-[17px] truncate ${
                    isCurrent() ? "font-semibold" : "font-medium"
                  }`}
                  style={{ color: scheme().onSurface }}
                >
                  {displayTitle}
                </Text>
                {ws.subtitle ? (
                  <Text
                    class="text-[12px] leading-[16px] mt-[2px] truncate"
                    style={{
                      color: scheme().onSurfaceVariant,
                    }}
                  >
                    {ws.subtitle}
                  </Text>
                ) : null}
              </View>

              {badge ? (
                <View
                  class="ml-[6px] shrink-0 max-w-[72px] px-[7px] py-[2px] rounded-full overflow-hidden"
                  style={{
                    backgroundColor: tonal().badgeFill,
                  }}
                >
                  <Text
                    class="text-[11px] leading-[14px] font-semibold truncate"
                    style={{
                      color: tonal().badgeForeground,
                    }}
                  >
                    {badge}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
        </View>
      </Scroll>

      {/* Footer manage button: 41px pill + 10px bottom pad (+1px border = y=586 exact match) */}
      {showManageAction ? (
        <View class="pl-[8px] pr-[8px] pb-[10px]">
          <View
            role="button"
            accessibilityLabel={manageLabel}
            onPress={() => props.onManageWorkspaces?.()}
            class="w-full h-[41px] rounded-full flex-row items-center justify-center gap-[8px]"
            style={{
              backgroundColor: scheme().m3eTonalBg,
            }}
          >
            <VenireGlyph
              name="sliders"
              size={15}
              color={() => scheme().m3eTonalFg}
            />
            <Text
              class="text-[13px] leading-[18px] font-medium truncate"
              style={{
                color: scheme().m3eTonalFg,
              }}
            >
              {manageLabel}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function VenireWorkspaceSwitcherPopover(
  props: VenireWorkspaceSwitcherPopoverProps,
) {
  const motion = useVenireMotion();
  const motionSpec = () =>
    resolveWorkspaceSwitcherMotionSpec(
      motion().tier,
      motion().systemReducedMotion,
      props.reducedMotion === true,
    );

  const emitDismiss = () => {
    if (props.onBackPress?.()) return;
    props.onDismiss?.();
    props.onCancel?.();
  };

  // Mode 1: Native NSH Anchored Popover with trigger
  if (props.trigger) {
    const popupClasses = () => resolveWorkspaceSwitcherPopoverClasses(motionSpec());
    return (
      <Popover
        open={props.open ? props.open() : undefined}
        onOpenChange={(ev) => {
          const spec = motionSpec();
          if (!spec.isInstant && spec.enableSpatialTransform) {
            configureVenireLayoutSpring(
              "overlayPopover",
              motion().tier,
              motion().systemReducedMotion || props.reducedMotion === true,
            );
          }
          props.onOpenChange?.(ev.open);
          if (!ev.open) emitDismiss();
        }}
        placement="bottom"
        align="start"
        offset={8}
        closeOnEscape={true}
        closeOnPressOutside={true}
        popupStartingClass={popupClasses().popupStartingClass}
        popupEndingClass={popupClasses().popupEndingClass}
        popupClass={popupClasses().popupClass}
        trigger={props.trigger as any}
      >
        <SwitcherPanelContent {...props} />
      </Popover>
    );
  }

  // Mode 2: Controlled anchored overlay panel (supports deterministic enterProgress 0..1)
  const targetOpen = () => (props.open ? props.open() : true);
  const enter = () =>
    resolveWorkspaceSwitcherProgress(
      props.enterProgress ? props.enterProgress() : undefined,
      targetOpen(),
      motionSpec(),
    );

  const isVisible = () => enter() > 0.001;
  const panelW = props.panelWidth ?? 336;
  const maxPanelH = Math.max(
    220,
    Math.min(props.maxPanelHeight ?? 500, (props.viewportHeight ?? 760) - 32),
  );
  const estRowsH = Math.max(53, props.workspaces.length * 52 + 12);
  const estH = Math.min(
    maxPanelH,
    63 + estRowsH + ((props.showManageAction ?? true) ? 51 : 0) + 4,
  );
  const clampedLeft = Math.max(
    12,
    Math.min(
      props.anchorLeft ?? 12,
      Math.max(12, (props.viewportWidth ?? 1180) - panelW - 12),
    ),
  );
  const clampedTop = Math.max(
    16,
    Math.min(
      props.anchorTop ?? 300,
      Math.max(16, (props.viewportHeight ?? 760) - estH - 16),
    ),
  );
  // Emulate Flutter Alignment.topLeft scale pivot around clampedLeft/clampedTop
  const panelTransform = () =>
    resolveWorkspaceSwitcherTransform(enter(), panelW, estH, motionSpec());

  const expressive = useVenireExpressiveTheme();
  const overlayColor = (alpha: number) =>
    hexWithAlpha(
      props.isDark()
        ? expressive().colors.surfaceContainerLowest
        : expressive().colors.onSurface,
      alpha,
    );

  return (
    <View
      class="absolute inset-0"
      style={{
        display: isVisible() ? "flex" : "none",
        zIndex: 55,
      }}
    >
      {props.showScrim ? (
        <View
          role="button"
          accessibilityLabel="关闭工作区切换面板"
          onPress={emitDismiss}
          class="absolute inset-0"
          style={{
            backgroundColor: overlayColor(0.24 * enter()),
          }}
        />
      ) : null}

      {/* Material elevation 6 soft halo matching Flutter compact panel shadow */}
      {!props.isDark() ? (
        <View
          class="absolute"
          style={{
            left: clampedLeft - 6 + panelTransform().dx,
            top: clampedTop - 6 + panelTransform().dy,
            width: panelW + 12,
            height: estH + 12,
            borderRadius: 32,
            opacity: panelTransform().opacity,
            backgroundColor: overlayColor(0.18),
            transform: [{ scale: panelTransform().scale }],
          }}
        />
      ) : null}

      <View
        class="absolute"
        style={{
          left: clampedLeft + panelTransform().dx,
          top: clampedTop + panelTransform().dy,
          opacity: panelTransform().opacity,
          transform: [{ scale: panelTransform().scale }],
        }}
      >
        <SwitcherPanelContent {...props} />
      </View>
    </View>
  );
}
