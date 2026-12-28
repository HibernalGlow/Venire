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
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionTier,
} from "./expressive_motion";

export interface VenireSideDrawerMotionSpec {
  readonly role: "overlaySheet";
  readonly m3Token: ReturnType<typeof resolveM3MotionToken>;
  readonly durationMs: number;
  readonly enableSpatialTransform: boolean;
  readonly isInstant: boolean;
}

export function resolveSideDrawerMotionSpec(
  tier: VenireMotionTier,
  systemReducedMotion = false,
): VenireSideDrawerMotionSpec {
  const spec = resolveVenireMotionSpec("overlaySheet", tier, systemReducedMotion);
  return {
    role: "overlaySheet",
    m3Token: resolveM3MotionToken("overlaySheet"),
    durationMs: spec.durationMs,
    enableSpatialTransform: spec.enableSpatialTransform,
    isInstant: spec.isInstant,
  };
}
import { useVenireExpressiveTheme } from "./expressive_theme";
import { VENIRE_SHAPE_TOKENS, VenireSuperellipseSurface } from "./VenireSuperellipse";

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

export interface VenireNonModalSideDrawerProps {
  readonly open: boolean;
  readonly variant?: VenireNonModalSideDrawerVariant;
  readonly width?: number;
  readonly maxContainerWidth?: number;
  readonly drawerPadding?: number;
  readonly contentGap?: number;
  readonly dismissOnContentTap?: boolean;
  readonly onDismiss?: () => void;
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

  // Trigger critically-damped layout animation on toggle when motion is enabled.
  const canAnimate = !motion().isOff && motion().tier !== "reduced";
  if (props.open && canAnimate) {
    configureVenireLayoutSpring("overlaySheet", motion().tier, motion().systemReducedMotion);
  }

  const contentYieldRight = props.open ? effectiveWidth + contentGap + drawerPadding : 0;
  const contentScale =
    props.open && variant === "landscapeSplit" && canAnimate ? 0.97 : 1.0;

  const mainContent = () => (
    <View
      style={{
        flex: 1,
        paddingRight: contentYieldRight,
        ...(contentScale !== 1.0 ? { transform: `scale(${contentScale})` } : {}),
      }}
    >
      {props.children}
    </View>
  );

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
          accessibilityLabel="关闭侧栏"
          role="button"
          onPress={props.onDismiss}
          style={{ flex: 1 }}
        >
          {mainContent()}
        </View>
      ) : (
        mainContent()
      )}

      {props.open ? (
        <View
          style={{
            position: "absolute",
            top: drawerPadding,
            bottom: drawerPadding,
            right: drawerPadding,
            width: effectiveWidth,
          }}
        >
          <VenireSuperellipseSurface
            radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
            fillColor={theme().colors.surfaceContainerLow}
            borderColor={theme().colors.outlineVariant}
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
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "600",
                        color: theme().colors.onSurface,
                      }}
                    >
                      {props.title}
                    </Text>
                    {props.subtitle ? (
                      <Text
                        style={{
                          fontSize: 12,
                          color: theme().colors.onSurfaceVariant,
                        }}
                      >
                        {props.subtitle}
                      </Text>
                    ) : null}
                  </View>
                  {props.headerTrailing ?? null}
                  {props.onDismiss ? (
                    <IconButton
                      accessibilityLabel="关闭"
                      variant="text"
                      size="small"
                      disabled={!props.open}
                      onPress={() => {
                        if (props.open) props.onDismiss?.();
                      }}
                    >
                      <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
                    </IconButton>
                  ) : null}
                </View>
                <Divider orientation="horizontal" inset="inset" color="outlineVariant" />
              </View>
            ) : null}

            <View style={{ flex: 1, padding: 12 }}>{props.drawerContent}</View>
          </VenireSuperellipseSurface>
        </View>
      ) : null}
    </View>
  );
}
