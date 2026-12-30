/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_expressive_dialog_shell.dart`.
 *
 * Shared expressive dialog shell with title, subtitle, scrollable body slot, and footer actions.
 * Motion aligned with `expressive_motion.tsx` / `nsh-m3@0.3.3` `fastSpatial` (`overlayDialog`).
 */

import { Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  evaluateVenireSpringCurve,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireSpringSpec,
  type VenireTransitionStyle,
} from "../expressive/expressive_motion";

export interface PtiloExpressiveDialogShellMotionSpec {
  readonly role: "overlayDialog";
  readonly m3Token: ReturnType<typeof resolveM3MotionToken>;
  readonly spring: VenireSpringSpec;
  readonly durationMs: number;
  readonly enterScale: number;
  readonly exitScale: number;
  readonly enableSpatialTransform: boolean;
  readonly isInstant: boolean;
  readonly layoutSpring: ReturnType<typeof resolveBridgedM3LayoutSpring>;
}

export function resolveDialogShellMotionSpec(
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): PtiloExpressiveDialogShellMotionSpec {
  const disable = systemReducedMotion || explicitReducedMotion;
  const spec = resolveVenireMotionSpec("overlayDialog", tier, disable);
  return {
    role: "overlayDialog",
    m3Token: resolveM3MotionToken("overlayDialog"),
    spring: spec.spring,
    durationMs: spec.durationMs,
    enterScale: spec.enterScale,
    exitScale: spec.exitScale,
    enableSpatialTransform: spec.enableSpatialTransform,
    isInstant: spec.isInstant,
    layoutSpring: resolveBridgedM3LayoutSpring("overlayDialog", tier, disable),
  };
}

/**
 * Computes animated dialog container style (opacity + scale + transition).
 * Strictly snaps to `0 | 1` with zero transform/transition under `reducedMotion` / `off`.
 */
export function resolveDialogShellPanelStyle(
  rawProgress: number,
  open: boolean,
  spec: PtiloExpressiveDialogShellMotionSpec,
): VenireTransitionStyle & {
  readonly opacity: number;
  readonly transform?: string;
} {
  if (spec.isInstant) {
    return { opacity: open ? 1 : 0 };
  }
  const clamped = Math.max(0, Math.min(1, rawProgress));
  const fullSpec: VenireMotionSpec = {
    role: spec.role,
    tier: spec.enableSpatialTransform ? "rich" : "reduced",
    spring: spec.spring,
    durationMs: spec.durationMs,
    enableSpatialTransform: spec.enableSpatialTransform,
    enableSharedFlight: false,
    staggerStepMs: 0,
    slideDistance: 0,
    exitScale: spec.exitScale,
    enterScale: spec.enterScale,
    parallaxExitFactor: 0.35,
    isInstant: spec.isInstant,
  };
  const transition = buildVenireTransitionStyle(fullSpec, "opacity, transform", "opacity");
  if (!spec.enableSpatialTransform) {
    return { opacity: clamped, ...transition };
  }
  const eased = evaluateVenireSpringCurve(
    spec.spring,
    clamped,
    Math.max(0.16, spec.durationMs / 1000),
  );
  const scale = spec.enterScale + (1 - spec.enterScale) * eased;
  return {
    opacity: eased,
    transform: `scale(${Number(scale.toFixed(4))})`,
    ...transition,
  };
}

export interface PtiloExpressiveDialogShellProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly children?: JSX.Element;
  readonly actions?: JSX.Element;
  readonly onClose?: () => void;
  readonly motionTier?: VenireMotionTier;
  readonly reducedMotion?: boolean;
  readonly testID?: string;
}

/** Shared expressive modal dialog container shell. */
export function Tree_PtiloExpressiveDialogShell_build(
  props: PtiloExpressiveDialogShellProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const effectiveTier = (): VenireMotionTier => props.motionTier ?? motion().tier;
  const isReduced = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion);
  const dialogSpec = () => resolveDialogShellMotionSpec(effectiveTier(), isReduced());
  const dialogTransition = () =>
    buildVenireTransitionStyle(
      resolveVenireMotionSpec("overlayDialog", effectiveTier(), isReduced()),
      "opacity, transform",
      "opacity",
    );

  const handleClose = () => {
    if (!dialogSpec().isInstant) {
      configureVenireLayoutSpring("overlayDialog", effectiveTier(), isReduced());
    }
    props.onClose?.();
  };

  return (
    <View
      testID={props.testID ?? "ptilo_expressive_dialog_shell"}
      accessibilityLabel={`${props.title ?? "设置"}对话框`}
      style={{
        padding: 18,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
        ...dialogTransition(),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 17,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            {props.title ?? "设置"}
          </Text>
          {props.subtitle ? (
            <Text
              style={{
                fontSize: 12,
                color: theme().colors.onSurfaceVariant,
                flexShrink: 1,
              }}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>
        {props.onClose ? (
          <Button
            variant="text"
            size="extraSmall"
            shape="round"
            accessibilityLabel="关闭对话框"
            onPress={handleClose}
          >
            关闭
          </Button>
        ) : null}
      </View>

      <Divider />
      {props.children ?? null}
      {props.actions ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          {props.actions}
        </View>
      ) : null}
    </View>
  );
}
