/**
 * 1:1 port of Flutter `flutter/packages/venire_design_system/lib/src/ui/venire_hover_chrome.dart`
 * (`VenireHoverRevealOverlay` + `VenireHoverBackPill`).
 *
 * - Rest state: hides overlay & passes pointer events through (`pointerEvents: "none"`).
 * - Trigger: top `triggerHeight` (default 88px) band via non-blocking `onMouseMove` / `onMouseLeave`
 *   on the host container, or direct hover over the revealed overlay pill itself.
 * - Motion: fast opacity fade + spatial slide/scale from `hiddenOffset` (`-0.12` X) and `hiddenScale` (`0.96`).
 */

import { signal, Text, View, type JSX, type MouseEvent } from "nsh";
import { Icon } from "nsh-m3";
import { ARROW_BACK } from "nsh-m3/icons/rounded";
import {
  buildVenireTransitionStyle,
  useVenireMotionRole,
} from "../expressive/expressive_motion";
import { detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";

export const VENIRE_HOVER_BACK_TRIGGER_HEIGHT = 88;
export const VENIRE_HOVER_BACK_PADDING = 12;
export const VENIRE_HOVER_BACK_HIDDEN_SCALE = 0.96;
/** Approximate `-0.12` horizontal slide offset for the back pill (~76px wide). */
export const VENIRE_HOVER_BACK_HIDDEN_OFFSET_X = -10;

export interface VenireHoverRevealState {
  readonly zoneHovered: () => boolean;
  readonly overlayHovered: () => boolean;
  readonly visible: () => boolean;
  readonly onHostMouseMove: (event: MouseEvent) => void;
  readonly onHostMouseLeave: () => void;
  readonly setOverlayHovered: (hovered: boolean) => void;
}

export function createVenireHoverRevealState(options?: {
  readonly triggerHeight?: number;
  readonly alwaysVisible?: () => boolean;
}): VenireHoverRevealState {
  const triggerHeight = options?.triggerHeight ?? VENIRE_HOVER_BACK_TRIGGER_HEIGHT;
  const zoneHovered = signal(false);
  const overlayHovered = signal(false);

  const visible = () =>
    Boolean(options?.alwaysVisible?.()) || zoneHovered() || overlayHovered();

  const onHostMouseMove = (event: MouseEvent) => {
    const y = event.position.y;
    const inside = y >= 0 && y <= triggerHeight;
    if (zoneHovered() !== inside) {
      zoneHovered.set(inside);
    }
  };

  const onHostMouseLeave = () => {
    if (zoneHovered()) {
      zoneHovered.set(false);
    }
  };

  const setOverlayHovered = (hovered: boolean) => {
    if (overlayHovered() !== hovered) {
      overlayHovered.set(hovered);
    }
  };

  return {
    zoneHovered,
    overlayHovered,
    visible,
    onHostMouseMove,
    onHostMouseLeave,
    setOverlayHovered,
  };
}

export interface VenireHoverBackPillProps {
  readonly testID?: string;
  readonly label: string;
  readonly scheme: () => VenireDetailScheme;
  readonly onPress: () => void;
}

export function VenireHoverBackPill(props: VenireHoverBackPillProps) {
  const pressed = signal(false);
  const motion = useVenireMotionRole("microEffect");
  const s = () => props.scheme();

  return (
    <View
      testID={props.testID ?? "ptilo_detail_canvas_hover_back_btn"}
      accessibilityLabel={props.label}
      role="button"
      class="flex-row items-center"
      style={{
        cursor: "pointer",
        paddingLeft: 10,
        paddingTop: 7,
        paddingRight: 14,
        paddingBottom: 7,
        gap: 4,
        borderRadius: pressed() ? 12 : 999,
        backgroundColor: detailHexAlpha(s().surfaceContainerHigh, 0.90),
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, 0.28),
        ...buildVenireTransitionStyle(motion(), "border-radius, background-color"),
      }}
      onPressDown={() => pressed.set(true)}
      onPressUp={() => pressed.set(false)}
      onPress={props.onPress}
    >
      <Icon source={ARROW_BACK} size={16} color={s().onSurface} />
      <Text
        class="text-[12px] leading-[16px] font-bold"
        style={{ color: s().onSurface }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export interface VenireHoverRevealOverlayProps {
  readonly testID?: string;
  readonly state: VenireHoverRevealState;
  readonly padding?: number;
  readonly hiddenOffsetX?: number;
  readonly hiddenScale?: number;
  readonly children: JSX.Element;
}

export function VenireHoverRevealOverlay(props: VenireHoverRevealOverlayProps) {
  const motion = useVenireMotionRole("mediaChrome");
  const visible = () => props.state.visible();
  const inset = props.padding ?? VENIRE_HOVER_BACK_PADDING;
  const hiddenX = props.hiddenOffsetX ?? VENIRE_HOVER_BACK_HIDDEN_OFFSET_X;
  const hiddenScale = props.hiddenScale ?? VENIRE_HOVER_BACK_HIDDEN_SCALE;

  return (
    <View
      testID={props.testID ?? "ptilo_detail_hover_back_overlay"}
      style={{
        position: "absolute",
        top: inset,
        left: inset,
        zIndex: 40,
        pointerEvents: visible() ? "auto" : "none",
        opacity: visible() ? 1 : 0,
        transform: visible()
          ? [{ translateX: 0 }, { scale: 1 }]
          : [{ translateX: hiddenX }, { scale: hiddenScale }],
        ...buildVenireTransitionStyle(motion(), "opacity, transform"),
      }}
      onMouseEnter={() => props.state.setOverlayHovered(true)}
      onMouseLeave={() => props.state.setOverlayHovered(false)}
    >
      {props.children}
    </View>
  );
}
