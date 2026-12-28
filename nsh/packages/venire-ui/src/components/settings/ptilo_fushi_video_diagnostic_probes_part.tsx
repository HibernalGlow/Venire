/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_fushi_video_diagnostic_probes_part.dart`.
 *
 * Video diagnostic probe cards, MPV compatibility matrix section, and log output section.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloProbeResultItem {
  readonly id: string;
  readonly label: string;
  readonly status: string;
}

/** Probes section listing video codec/hardware probe statuses. */
export function Tree__PtiloFushiVideoDiagnosticProbes__buildProbesSection(
  props: {
    readonly probes?: readonly PtiloProbeResultItem[];
    readonly onRunProbes?: () => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const probes = () => props.probes ?? [];

  return (
    <View testID={props.testID ?? "ptilo_video_probes_section"} style={{ rowGap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          解码探针
        </Text>
        {props.onRunProbes ? (
          <Button variant="tonal" size="extraSmall" shape="round" accessibilityLabel="运行解码探针" onPress={() => props.onRunProbes?.()}>
            运行
          </Button>
        ) : null}
      </View>

      {probes().length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          暂无探针结果
        </Text>
      ) : (
        <View style={{ rowGap: 4 }}>
          <Each items={probes()} key={(item, idx) => `probe_${item.id}_${idx}`}>
            {(item) => (
              <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 }}>
                <Text style={{ fontSize: 12, color: theme().colors.onSurface }}>{item.label}</Text>
                <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.primary }}>{item.status}</Text>
              </View>
            )}
          </Each>
        </View>
      )}
    </View>
  );
}

/** MPV codec/hwdec capability matrix section. */
export function Tree__PtiloFushiVideoDiagnosticProbes__buildMpvMatrixSection(
  props: {
    readonly entries?: readonly PtiloProbeResultItem[];
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const entries = () => props.entries ?? [];

  return (
    <View testID={props.testID ?? "ptilo_video_mpv_matrix_section"} style={{ rowGap: 8 }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
        MPV 能力矩阵
      </Text>
      {entries().length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          未检测到矩阵数据
        </Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each items={entries()} key={(item, idx) => `mpv_${item.id}_${idx}`}>
            {(item) => (
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 10,
                  backgroundColor: theme().colors.surfaceContainerHigh,
                }}
              >
                <Text style={{ fontSize: 11, color: theme().colors.onSurface }}>
                  {`${item.label}: ${item.status}`}
                </Text>
              </View>
            )}
          </Each>
        </View>
      )}
    </View>
  );
}

/** Diagnostic log tail viewer section. */
export function Tree__PtiloFushiVideoDiagnosticProbes__buildLogSection(
  props: {
    readonly lines?: readonly string[];
    readonly onClear?: () => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const lines = () => props.lines ?? [];

  return (
    <View testID={props.testID ?? "ptilo_video_log_section"} style={{ rowGap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          诊断日志
        </Text>
        {props.onClear ? (
          <Button variant="text" size="extraSmall" accessibilityLabel="清空日志" onPress={() => props.onClear?.()}>
            清空
          </Button>
        ) : null}
      </View>

      <View
        style={{
          padding: 10,
          borderRadius: 12,
          backgroundColor: theme().colors.surfaceContainerLowest,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          rowGap: 2,
        }}
      >
        {lines().length === 0 ? (
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            暂无日志输出
          </Text>
        ) : (
          <Each items={lines()} key={(line, idx) => `diag_log_${idx}_${line.slice(0, 8)}`}>
            {(line) => (
              <Text style={{ fontSize: 11, color: theme().colors.onSurface }}>{line}</Text>
            )}
          </Each>
        )}
      </View>
    </View>
  );
}
