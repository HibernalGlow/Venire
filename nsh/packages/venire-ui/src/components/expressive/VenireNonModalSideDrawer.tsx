/**
 * Venire Non-Modal Side Drawer (zero full-screen modal scrim).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_non_modal_side_drawer.dart`
 *
 * Reuses `nsh-m3@0.3.3` (`Card`, `Divider`, `IconButton`, `Icon`) and Batch 1/2
 * expressive modules (`VenireSuperellipseSurface`, `VENIRE_SHAPE_TOKENS`,
 * `useVenireExpressiveTheme`, `useVenireMotion`, `configureVenireLayoutSpring`).
 */

import { Text, View, type JSX } from "nsh";
import { Divider, Icon, IconButton } from "nsh-m3";
import { CLOSE } from "nsh-m3/icons/rounded";
import {
  configureVenireLayoutSpring,
  evaluateVenireSpringCurve,
  resolveBridgedM3LayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionTier,
  type VenireSpringSpec,
} from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";
import { VENIRE_SHAPE_TOKENS, VenireSuperellipseSurface } from "./VenireSuperellipse";

export interface VenireSideDrawerMotionSpec {
  readonly role: "overlaySheet";
  readonly m3Token: ReturnType<typeof resolveM3MotionToken>;
  readonly spring: VenireSpringSpec;
  readonly layoutSpring: ReturnType<typeof resolveBridgedM3LayoutSpring>;
  readonly durationMs: number;
  readonly slideDistance: number;
  readonly enableSpatialTransform: boolean;
  readonly isInstant: boolean;
}

export function resolveSideDrawerMotionSpec(
  tier: VenireMotionTier,
  systemReducedMotion = false,
  reducedMotion = false,
): VenireSideDrawerMotionSpec {
  const effectiveSystemReduced = systemReducedMotion || reducedMotion;
  const spec = resolveVenireMotionSpec("overlaySheet", tier, effectiveSystemReduced);
  return {
    role: "overlaySheet",
    m3Token: resolveM3MotionToken("overlaySheet"),
    spring: spec.spring,
    layoutSpring: resolveBridgedM3LayoutSpring("overlaySheet", tier, effectiveSystemReduced),
    durationMs: spec.durationMs,
    slideDistance: spec.slideDistance,
    enableSpatialTransform: spec.enableSpatialTransform,
    isInstant: spec.isInstant,
  };
}

export type VenireNonModalSideDrawerVariant = "landscapeSplit" | "desktopInspector";

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes effective drawer width matching Flutter `venire_non_modal_side_drawer.dart`:
 * default `320` for `landscapeSplit`, `340` for `desktopInspector`, clamped to
 * `220..clamp(maxWidth * 0.52, 220, 440)`.
 */
export function computeVenireSideDrawerWidth(
  variant: VenireNonModalSideDrawerVariant,
  requestedWidth?: number,
  maxContainerWidth = 1280,
): number {
  const defaultWidth = variant === "desktopInspector" ? 340 : 320;
  const maxAllowed = clamp(maxContainerWidth * 0.52, 220, 440);
  return Math.round(clamp(requestedWidth ?? defaultWidth, 220, maxAllowed));
}

export interface VenireSideDrawerGeometry {
  readonly progress: number;
  readonly isVisible: boolean;
  readonly yieldRight: number;
  readonly contentScale: number;
  readonly slideOffset: number;
  readonly opacity: number;
}

/**
 * Computes deterministic drawer geometry & motion transform matching Dart
 * `venire_non_modal_side_drawer.dart` (`TweenAnimationBuilder` over `overlaySheet`).
 * Under `reducedMotion` / `isInstant`, snaps to `0` or `1` with neutral scale (`1.0`).
 */
export function computeSideDrawerGeometry(input: {
  readonly open: boolean;
  readonly variant: VenireNonModalSideDrawerVariant;
  readonly effectiveWidth: number;
  readonly drawerPadding: number;
  readonly contentGap: number;
  readonly rawProgress?: number;
  readonly motion: VenireSideDrawerMotionSpec;
}): VenireSideDrawerGeometry {
  const target = input.open ? 1 : 0;
  let progress: number;
  if (input.motion.isInstant) {
    progress = target;
  } else if (input.rawProgress === undefined) {
    progress = target;
  } else {
    const t = clamp(input.rawProgress, 0, 1);
    progress = evaluateVenireSpringCurve(
      input.motion.spring,
      t,
      Math.max(0.15, input.motion.durationMs / 1000),
    );
  }

  const reservedWidth = input.effectiveWidth + input.drawerPadding + input.contentGap;
  const yieldRight = reservedWidth * progress;
  const contentScale =
    input.variant === "landscapeSplit" && input.motion.enableSpatialTransform
      ? 1.0 - 0.03 * progress
      : 1.0;
  const slideOffset = input.motion.enableSpatialTransform
    ? (input.effectiveWidth + input.drawerPadding) * (1.0 - progress)
    : 0;

  return {
    progress,
    isVisible: progress > 0.001,
    yieldRight,
    contentScale,
    slideOffset,
    opacity: clamp(progress, 0, 1),
  };
}

export interface VenireNonModalSideDrawerProps {
  readonly open: boolean;
  readonly variant?: VenireNonModalSideDrawerVariant;
  readonly width?: number;
  readonly maxContainerWidth?: number;
  readonly drawerPadding?: number;
  readonly contentGap?: number;
  readonly dismissOnContentTap?: boolean;
  readonly onDismiss?: () => void;
  /** Optional explicit reduced-motion override for isolated tests/harnesses. */
  readonly reducedMotion?: boolean;
  /** Optional 0..1 normalized progress for deterministic keyframe filmstrip capture. */
  readonly enterProgress?: () => number;
  /** Optional built-in header title inside the drawer. */
  readonly title?: string;
  readonly subtitle?: string;
  readonly headerTrailing?: JSX.Element;
  readonly drawerContent?: JSX.Element;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

/**
 * Non-modal side drawer that yields space from main content without a dark modal scrim.
 * - `landscapeSplit`: yields right padding and applies gentle scale (`0.97`) when motion allows.
 * - `desktopInspector`: yields right padding cleanly at scale `1.0`.
 */
export function VenireNonModalSideDrawer(props: VenireNonModalSideDrawerProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();

  const variant: VenireNonModalSideDrawerVariant = props.variant ?? "desktopInspector";
  const drawerPadding = props.drawerPadding ?? 12;
  const contentGap = props.contentGap ?? 12;
  const effectiveWidth = computeVenireSideDrawerWidth(
    variant,
    props.width,
    props.maxContainerWidth ?? 1280,
  );

  const drawerMotion = () =>
    resolveSideDrawerMotionSpec(
      motion().tier,
      motion().systemReducedMotion,
      props.reducedMotion === true,
    );

  // Trigger critically-damped layout animation on toggle when motion allows.
  const activeSpec = drawerMotion();
  if (props.open && !activeSpec.isInstant && activeSpec.enableSpatialTransform) {
    configureVenireLayoutSpring(
      "overlaySheet",
      motion().tier,
      motion().systemReducedMotion || props.reducedMotion === true,
    );
  }

  const geometry = () =>
    computeSideDrawerGeometry({
      open: props.open,
      variant,
      effectiveWidth,
      drawerPadding,
      contentGap,
      rawProgress: props.enterProgress ? props.enterProgress() : undefined,
      motion: drawerMotion(),
    });

  const mainContent = () => {
    const g = geometry();
    return (
      <View
        style={{
          flex: 1,
          paddingRight: g.yieldRight,
          ...(g.contentScale !== 1.0 ? { transform: `scale(${g.contentScale})` } : {}),
        }}
      >
        {props.children}
      </View>
    );
  };

  const colors = () => theme().colors;
  const isDark = () => theme().isDark;
  const isAmoledDark = () => theme().isDark && theme().amoledBlack;
  const drawerFillColor = () =>
    isDark() ? colors().surfaceContainer : colors().surfaceContainerLow;
  const drawerBorderColor = () =>
    isDark() ? colors().outline : colors().outlineVariant;
  const headerBackgroundColor = () =>
    isDark() ? colors().surfaceContainerHigh : colors().surfaceContainer;
  const closeButtonLabel = props.title ? `关闭${props.title}` : "关闭侧栏";
  const drawerLabel = props.title ? `${props.title}侧栏` : "侧栏";

  return (
    <View
      testID={props.testID}
      style={{
        flex: 1,
        position: "relative",
        flexDirection: "row",
      }}
    >
      {props.dismissOnContentTap && props.open ? (
        <View
          accessibilityLabel={props.title ? `关闭${props.title}侧栏` : "关闭侧栏"}
          accessibilityState={{ expanded: props.open, disabled: !props.open }}
          role="button"
          onPress={props.onDismiss}
          style={{ flex: 1 }}
        >
          {mainContent()}
        </View>
      ) : (
        mainContent()
      )}

      {geometry().isVisible ? (
        <View
          accessibilityLabel={drawerLabel}
          accessibilityState={{ expanded: props.open }}
          style={{
            position: "absolute",
            top: drawerPadding,
            bottom: drawerPadding,
            right: drawerPadding,
            width: effectiveWidth,
            opacity: geometry().opacity,
            ...(geometry().slideOffset !== 0
              ? { transform: [{ translateX: geometry().slideOffset }] }
              : {}),
          }}
        >
          <VenireSuperellipseSurface
            radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
            fillColor={drawerFillColor()}
            borderColor={drawerBorderColor()}
            borderWidth={1}
            style={{
              flex: 1,
              overflow: "hidden",
            }}
          >
            {props.title ? (
              <View>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingLeft: 16,
                    paddingRight: 10,
                    paddingTop: 12,
                    paddingBottom: 10,
                    gap: 8,
                    backgroundColor: headerBackgroundColor(),
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "600",
                        color: colors().onSurface,
                      }}
                    >
                      {props.title}
                    </Text>
                    {props.subtitle ? (
                      <Text
                        style={{
                          fontSize: 12,
                          color: colors().onSurfaceVariant,
                        }}
                      >
                        {props.subtitle}
                      </Text>
                    ) : null}
                  </View>
                  {props.headerTrailing ?? null}
                  {props.onDismiss ? (
                    <IconButton
                      accessibilityLabel={closeButtonLabel}
                      accessibilityState={{ expanded: props.open, disabled: !props.open }}
                      variant="text"
                      size="small"
                      disabled={!props.open}
                      onPress={() => {
                        if (props.open) props.onDismiss?.();
                      }}
                    >
                      <Icon
                        source={CLOSE}
                        size={18}
                        color={isDark() ? "onSurface" : "onSurfaceVariant"}
                      />
                    </IconButton>
                  ) : null}
                </View>
                <Divider
                  orientation="horizontal"
                  inset="inset"
                  color={isAmoledDark() ? "outline" : "outlineVariant"}
                />
              </View>
            ) : null}

            <View
              style={{
                flex: 1,
                padding: 12,
                backgroundColor: drawerFillColor(),
              }}
            >
              {props.drawerContent}
            </View>
          </VenireSuperellipseSurface>
        </View>
      ) : null}
    </View>
  );
}
