/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_fushi_video_diagnostic_panel.dart`.
 *
 * Video diagnostic telemetry panel: session badge, engine/fit selector summary,
 * telemetry metric tiles, and panel container.
 */

import { Text, View, type JSX } from "nsh";
import { Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloTelemetryTileProps {
  readonly label?: string;
  readonly value?: string;
  readonly valueColor?: string;
  readonly testID?: string;
}

export interface PtiloVideoDiagnosticPanelProps {
  readonly sessionState?: string;
  readonly engine?: string;
  readonly fitMode?: string;
  readonly fps?: string;
  readonly bitrate?: string;
  readonly droppedFrames?: string;
  readonly testID?: string;
}

function formatSessionStateLabel(raw?: string): string {
  const value = raw?.trim();
  if (!value) return "空闲";
  switch (value.toLowerCase()) {
    case "idle":
      return "空闲";
    case "playing":
      return "播放中";
    case "paused":
      return "已暂停";
    case "buffering":
      return "缓冲中";
    case "loading":
    case "opening":
      return "加载中";
    case "error":
    case "failed":
      return "异常";
    case "ended":
    case "completed":
      return "已结束";
    default:
      return value;
  }
}

function formatEngineLabel(raw?: string): string {
  const value = raw?.trim();
  if (!value) return "自动";
  switch (value.toLowerCase()) {
    case "auto":
      return "自动";
    case "mpv":
      return "MPV 内核";
    case "media_kit":
    case "mediakit":
      return "MediaKit";
    case "fushi":
      return "Fushi 内核";
    case "native":
      return "原生播放器";
    default:
      return value;
  }
}

function formatFitModeLabel(raw?: string): string {
  const value = raw?.trim();
  if (!value) return "适应画布";
  switch (value.toLowerCase()) {
    case "contain":
      return "适应画布";
    case "cover":
      return "裁剪填充";
    case "fill":
      return "拉伸填充";
    case "fitwidth":
    case "fit_width":
      return "适应宽度";
    case "fitheight":
    case "fit_height":
      return "适应高度";
    case "none":
      return "原始尺寸";
    case "scaledown":
    case "scale_down":
      return "缩小适应";
    default:
      return value;
  }
}

function hasDroppedFrames(raw?: string): boolean {
  if (!raw) return false;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0;
}

/** Single telemetry metric tile. */
export function Tree__TelemetryTile_build(
  props: PtiloTelemetryTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_telemetry_tile"}
      style={{
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 88,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 2,
      }}
    >
      <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        {props.label ?? "指标"}
      </Text>
      <Text
        style={{
          fontSize: 14,
          fontWeight: "700",
          color: props.valueColor ?? theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {props.value ?? "--"}
      </Text>
    </View>
  );
}

/** Session status pill badge. */
export function Tree__PtiloFushiVideoDiagnosticPanelState__buildSessionBadge(
  props: { readonly sessionState?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const normalized = (props.sessionState ?? "").trim().toLowerCase();
  const label = formatSessionStateLabel(props.sessionState);
  const isError = normalized === "error" || normalized === "failed" || label === "异常";
  const isPlaying = normalized === "playing" || label === "播放中";
  const isBusy =
    normalized === "buffering" ||
    normalized === "loading" ||
    normalized === "opening" ||
    label === "缓冲中" ||
    label === "加载中";

  const backgroundColor = isError
    ? theme().colors.error
    : isPlaying
      ? theme().colors.primaryContainer
      : isBusy
        ? theme().colors.tertiaryContainer
        : theme().colors.secondaryContainer;

  const textColor = isError
    ? theme().colors.onError
    : isPlaying
      ? theme().colors.onPrimaryContainer
      : isBusy
        ? theme().colors.onTertiaryContainer
        : theme().colors.onSecondaryContainer;

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor,
        flexShrink: 1,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: textColor, flexShrink: 1 }}>
        {label}
      </Text>
    </View>
  );
}

/** Engine and video fit configuration summary section. */
export function Tree__PtiloFushiVideoDiagnosticPanelState__buildEngineAndFitSection(
  props: { readonly engine?: string; readonly fitMode?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        {`解码引擎：${formatEngineLabel(props.engine)}`}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        {`填充模式：${formatFitModeLabel(props.fitMode)}`}
      </Text>
    </View>
  );
}

/** Telemetry tiles row. */
export function Tree__PtiloFushiVideoDiagnosticPanelState__buildTelemetrySection(
  props: PtiloVideoDiagnosticPanelProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const droppedColor = hasDroppedFrames(props.droppedFrames)
    ? theme().colors.error
    : theme().colors.onSurface;

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Tree__TelemetryTile_build label="帧率" value={props.fps ?? "--"} />
      <Tree__TelemetryTile_build label="码率" value={props.bitrate ?? "--"} />
      <Tree__TelemetryTile_build
        label="丢帧"
        value={props.droppedFrames ?? "0"}
        valueColor={droppedColor}
      />
    </View>
  );
}

/** Inner panel layout combining badge, engine summary, and telemetry metrics. */
export function Tree__PtiloFushiVideoDiagnosticPanelState__buildPanel(
  props: PtiloVideoDiagnosticPanelProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          视频诊断面板
        </Text>
        <Tree__PtiloFushiVideoDiagnosticPanelState__buildSessionBadge
          sessionState={props.sessionState}
        />
      </View>
      <Divider />
      <Tree__PtiloFushiVideoDiagnosticPanelState__buildEngineAndFitSection
        engine={props.engine}
        fitMode={props.fitMode}
      />
      <Tree__PtiloFushiVideoDiagnosticPanelState__buildTelemetrySection {...props} />
    </View>
  );
}

/** Root diagnostic panel component. */
export function Tree__PtiloFushiVideoDiagnosticPanelState_build(
  props: PtiloVideoDiagnosticPanelProps = {},
): JSX.Element {
  return (
    <View testID={props.testID ?? "ptilo_fushi_video_diagnostic_panel"}>
      <Tree__PtiloFushiVideoDiagnosticPanelState__buildPanel {...props} />
    </View>
  );
}
