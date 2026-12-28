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

/** Single telemetry metric tile. */
export function Tree__TelemetryTile_build(
  props: PtiloTelemetryTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_telemetry_tile"}
      style={{
        minWidth: 96,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerHigh,
        rowGap: 2,
      }}
    >
      <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
        {props.label ?? "指标"}
      </Text>
      <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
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

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: theme().colors.primaryContainer,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.onPrimaryContainer }}>
        {props.sessionState ?? "空闲"}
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
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {`解码引擎：${props.engine ?? "自动"}`}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {`填充模式：${props.fitMode ?? "contain"}`}
      </Text>
    </View>
  );
}

/** Telemetry tiles row. */
export function Tree__PtiloFushiVideoDiagnosticPanelState__buildTelemetrySection(
  props: PtiloVideoDiagnosticPanelProps = {},
): JSX.Element {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Tree__TelemetryTile_build label="帧率" value={props.fps ?? "--"} />
      <Tree__TelemetryTile_build label="码率" value={props.bitrate ?? "--"} />
      <Tree__TelemetryTile_build label="丢帧" value={props.droppedFrames ?? "0"} />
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
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
          视频诊断面板
        </Text>
        <Tree__PtiloFushiVideoDiagnosticPanelState__buildSessionBadge sessionState={props.sessionState} />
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
