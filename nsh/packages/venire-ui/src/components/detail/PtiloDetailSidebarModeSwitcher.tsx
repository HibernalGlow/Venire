// Hand-maintained NSH TSX component (NSH-53 R47 / NSH-68 R58 / NSH-80 R167 / R178)
// Pure detail sidebar mode motion calculations + 4-mode switcher component.
// Split from `PtiloDetailSidebarModes.tsx` and re-exported there for zero caller breakage.

import { Text, View } from "nsh";
import { Button } from "nsh-m3";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  evaluateVenireSpringCurve,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireTransitionStyle,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha } from "./detail_tokens";
import {
  PTILO_DETAIL_SIDEBAR_MODE_LIST,
  type PtiloDetailSidebarMode,
} from "./detail_sidebar_modes_contract";
import { resolveDetailSidebarMotionRole } from "./PtiloDetailSidebarResizeHandle";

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
  return buildVenireTransitionStyle(spec, "opacity, transform", "opacity");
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
      style={{ columnGap: 6, rowGap: 6 }}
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
              paddingHorizontal: iconOnly() ? 7 : props.compact ? 9 : 12,
              paddingVertical: iconOnly() ? 5 : props.compact ? 5 : 6,
              minWidth: iconOnly() ? 28 : undefined,
              columnGap: iconOnly() ? 0 : props.compact ? 5 : 6,
              borderRadius: 999,
              borderCurve: "continuous",
              backgroundColor: active
                ? c().secondaryContainer
                : isDark()
                  ? c().surfaceContainerHigh
                  : c().surfaceContainerHighest,
              borderWidth: 1,
              borderColor: active
                ? detailHexAlpha(c().primary, isDark() ? 0.68 : 0.78)
                : detailHexAlpha(c().outlineVariant, isDark() ? 0.56 : 0.86),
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
                  color: active
                    ? c().onSecondaryContainer
                    : isDark()
                      ? c().onSurfaceVariant
                      : c().onSurface,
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
