/**
 * Pure sampling gesture recorder pad (`NSH-50`).
 *
 * Mirrors `flutter/packages/venire_gesture_commands/lib/src/gesture_recorder_pad.dart`.
 *
 * Architectural boundary:
 * - Collects raw pointer/stylus `{ x, y, timestampMs }[]` samples with a simple
 *   jitter-suppression distance floor (`>= 3px`).
 * - Draws the live trail on `<Canvas>` and renders a minimal HUD status chip.
 * - Forwards sampled trajectories to Rust `ptilo-gesture` via `onPreviewStroke`
 *   and `onCommitStroke`. Contains ZERO template matching, angle, direction-chain,
 *   or Protractor logic in TSX.
 */

import { Canvas, Text, View, signal, type CanvasContext2D, type JSX } from "nsh";
import { Button, Icon } from "nsh-m3";
import { DELETE, GESTURE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface GestureSamplePoint {
  readonly x: number;
  readonly y: number;
  readonly timestampMs: number;
}

export interface VenireGestureRecorderPadProps {
  readonly height?: number;
  readonly minMoveDeltaPx?: number;
  readonly hintText?: string;
  readonly liveHudLabel?: string | null;
  readonly disabled?: boolean;
  readonly onPreviewStroke?: (points: readonly GestureSamplePoint[]) => void;
  readonly onCommitStroke?: (points: readonly GestureSamplePoint[]) => void;
  readonly onClear?: () => void;
  readonly testID?: string;
}

const DEFAULT_MIN_MOVE_DELTA_PX = 3;

export function shouldAppendGestureSample(
  last: GestureSamplePoint | undefined,
  next: GestureSamplePoint,
  minDeltaPx = DEFAULT_MIN_MOVE_DELTA_PX,
): boolean {
  if (!last) return true;
  const dx = next.x - last.x;
  const dy = next.y - last.y;
  return dx * dx + dy * dy >= minDeltaPx * minDeltaPx;
}

export function serializeGestureSamplePoints(
  points: readonly GestureSamplePoint[],
): string {
  return JSON.stringify(
    points.map((pt) => ({
      x: Math.round(pt.x * 100) / 100,
      y: Math.round(pt.y * 100) / 100,
      timestampMs: Math.round(pt.timestampMs),
    })),
  );
}

function drawTrail(
  ctx: CanvasContext2D,
  points: readonly GestureSamplePoint[],
  strokeColor: string,
  dotColor: string,
) {
  if (points.length === 0) return;
  ctx.beginPath();
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = strokeColor;
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  const start = points[0];
  ctx.beginPath();
  ctx.fillStyle = dotColor;
  ctx.arc(start.x, start.y, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function VenireGestureRecorderPad(
  props: VenireGestureRecorderPadProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const points = signal<readonly GestureSamplePoint[]>([]);
  const isDrawing = signal(false);
  const padHeight = () => props.height ?? 180;
  const minDelta = () => props.minMoveDeltaPx ?? DEFAULT_MIN_MOVE_DELTA_PX;

  const clear = () => {
    points.set([]);
    isDrawing.set(false);
    props.onClear?.();
  };

  const appendPoint = (x: number, y: number, timestampMs: number) => {
    const current = points();
    const next: GestureSamplePoint = { x, y, timestampMs };
    if (!shouldAppendGestureSample(current[current.length - 1], next, minDelta())) {
      return;
    }
    const updated = [...current, next];
    points.set(updated);
    props.onPreviewStroke?.(updated);
  };

  const handleCommit = () => {
    if (!isDrawing()) return;
    isDrawing.set(false);
    const captured = points();
    if (captured.length > 0) {
      props.onCommitStroke?.(captured);
    }
  };

  return (
    <View
      testID={props.testID ?? "venire-gesture-recorder-pad"}
      style={{
        rowGap: 8,
        minWidth: 0,
      }}
    >
      <View
        style={{
          height: padHeight(),
          borderRadius: 18,
          borderWidth: 1,
          borderColor: isDrawing()
            ? theme().colors.primary
            : theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerLowest,
          overflow: "hidden",
          position: "relative",
        }}
        onPointerDown={(e: { x?: number; y?: number; timeStamp?: number }) => {
          if (props.disabled) return;
          isDrawing.set(true);
          points.set([]);
          appendPoint(e.x ?? 0, e.y ?? 0, e.timeStamp ?? Date.now());
        }}
        onPointerMove={(e: { x?: number; y?: number; timeStamp?: number }) => {
          if (props.disabled || !isDrawing()) return;
          appendPoint(e.x ?? 0, e.y ?? 0, e.timeStamp ?? Date.now());
        }}
        onPointerUp={() => handleCommit()}
        onPointerCancel={() => {
          isDrawing.set(false);
          points.set([]);
        }}
      >
        <Canvas
          style={{ width: "100%", height: "100%" }}
          draw={(ctx: CanvasContext2D, w: number, h: number) => {
            ctx.clearRect(0, 0, w, h);
            drawTrail(
              ctx,
              points(),
              theme().colors.primary,
              theme().colors.tertiary,
            );
          }}
        />
        {points().length === 0 ? (
          <View
            style={{
              position: "absolute",
              inset: 0,
              alignItems: "center",
              justifyContent: "center",
              rowGap: 6,
            }}
          >
            <Icon source={GESTURE} size={24} color="onSurfaceVariant" />
            <Text
              style={{
                fontSize: 12,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              {props.hintText ?? "在此绘制单笔手势（轨迹直接交由 Rust ptilo-gesture 识别）"}
            </Text>
          </View>
        ) : null}
        {props.liveHudLabel ? (
          <View
            testID="venire-gesture-recorder-hud"
            style={{
              position: "absolute",
              top: 10,
              alignSelf: "center",
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: theme().colors.onSecondaryContainer,
              }}
            >
              {props.liveHudLabel}
            </Text>
          </View>
        ) : null}
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {`采样点数：${points().length}`}
        </Text>
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          disabled={points().length === 0}
          accessibilityLabel="清空轨迹"
          onPress={clear}
        >
          <Icon source={DELETE} size={14} color="onSurfaceVariant" />
          清空
        </Button>
      </View>
    </View>
  );
}
