// Standalone adapter for XPostCard._ActionButton (`x_post_card.dart:604-648`).
import { Canvas, Text, View } from "nsh";
import { Button, Tooltip } from "nsh-m3";
import { formatXCount } from "./x_formatters";
import type { XUiScheme } from "./x_tokens";

export type XActionIconKind = "reply" | "retweet" | "like" | "bookmark";

export interface XActionButtonProps {
  readonly testID?: string;
  readonly icon: XActionIconKind;
  readonly tooltip: string;
  readonly count?: number | null;
  readonly active?: boolean;
  readonly activeColor?: () => string;
  readonly disabled?: boolean;
  readonly scheme: () => XUiScheme;
  readonly onPress?: () => void;
}

function drawActionIcon(
  cx: Parameters<NonNullable<Parameters<typeof Canvas>[0]["draw"]>>[0],
  size: number,
  icon: XActionIconKind,
  color: string,
  active: boolean,
) {
  const u = size / 18;
  cx.strokeStyle = color;
  cx.fillStyle = color;
  cx.lineWidth = 1.5 * u;
  cx.lineCap = "round";
  cx.lineJoin = "round";
  cx.beginPath();
  if (icon === "reply") {
    cx.roundRect(2.5 * u, 3 * u, 13 * u, 9.5 * u, 2.5 * u);
    cx.stroke();
    cx.beginPath();
    cx.moveTo(5.5 * u, 12.5 * u);
    cx.lineTo(5 * u, 15.5 * u);
    cx.lineTo(8.5 * u, 12.5 * u);
    cx.stroke();
  } else if (icon === "retweet") {
    cx.moveTo(3 * u, 6.5 * u);
    cx.lineTo(13.5 * u, 6.5 * u);
    cx.lineTo(11 * u, 4 * u);
    cx.moveTo(15 * u, 11.5 * u);
    cx.lineTo(4.5 * u, 11.5 * u);
    cx.lineTo(7 * u, 14 * u);
    cx.stroke();
  } else if (icon === "like") {
    cx.moveTo(9 * u, 14.5 * u);
    cx.bezierCurveTo(4 * u, 11.2 * u, 2.5 * u, 8.2 * u, 2.5 * u, 6.2 * u);
    cx.arc(5.75 * u, 6.2 * u, 3.25 * u, Math.PI, 0);
    cx.arc(12.25 * u, 6.2 * u, 3.25 * u, Math.PI, 0);
    cx.bezierCurveTo(15.5 * u, 8.2 * u, 14 * u, 11.2 * u, 9 * u, 14.5 * u);
    if (active) {
      cx.fill();
    } else {
      cx.stroke();
    }
  } else {
    cx.moveTo(4.5 * u, 3 * u);
    cx.lineTo(13.5 * u, 3 * u);
    cx.lineTo(13.5 * u, 15 * u);
    cx.lineTo(9 * u, 11.8 * u);
    cx.lineTo(4.5 * u, 15 * u);
    cx.closePath();
    if (active) {
      cx.fill();
    } else {
      cx.stroke();
    }
  }
}

export function XActionButton(props: XActionButtonProps) {
  const effectiveColor = () => {
    const s = props.scheme();
    if (props.active) return props.activeColor?.() ?? s.primary;
    return s.onSurfaceVariant;
  };
  const label = () => formatXCount(props.count);
  const canPress = () => !props.disabled && props.onPress != null;
  const a11yLabel = () => {
    const base = props.tooltip || props.icon;
    const formatted = label();
    return formatted.length > 0 ? `${base}，${formatted}` : base;
  };

  const button = (
    <Button
      testID={props.testID}
      variant="text"
      size="extraSmall"
      shape="round"
      accessibilityLabel={a11yLabel()}
      accessibilityState={{ selected: !!props.active, disabled: !canPress() }}
      disabled={!canPress()}
      onPress={() => {
        if (canPress()) props.onPress?.();
      }}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 6,
        minHeight: 30,
        opacity: props.disabled ? 0.45 : 1,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 4,
        }}
      >
        <Canvas
          accessibilityLabel={`${props.icon} 图标`}
          style={{ width: 18, height: 18 }}
          draw={(cx, sz) =>
            drawActionIcon(
              cx,
              Math.min(sz.width, sz.height),
              props.icon,
              effectiveColor(),
              !!props.active,
            )
          }
        />
        {label().length > 0 ? (
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              lineHeight: 16,
              color: effectiveColor(),
            }}
          >
            {label()}
          </Text>
        ) : null}
      </View>
    </Button>
  );

  if (props.tooltip) {
    return (
      <Tooltip text={props.tooltip} disabled={!!props.disabled}>
        {button}
      </Tooltip>
    );
  }
  return button;
}
