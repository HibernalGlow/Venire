/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_fushi_video_diagnostic_probes_part.dart`.
 *
 * Video diagnostic probe cards, MPV compatibility matrix section, and log output section.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme, type VenireResolvedColors } from "../expressive/expressive_theme";

export interface PtiloProbeResultItem {
  readonly id: string;
  readonly label: string;
  readonly status: string;
}

function formatProbeStatusLabel(raw: string): string {
  const value = raw.trim();
  if (!value) return "未知";
  switch (value.toLowerCase()) {
    case "ok":
    case "pass":
    case "passed":
    case "supported":
    case "available":
    case "ready":
      return "支持";
    case "fail":
    case "failed":
    case "error":
      return "失败";
    case "unsupported":
    case "unavailable":
      return "不支持";
    case "warn":
    case "warning":
    case "partial":
      return "部分支持";
    case "pending":
    case "idle":
      return "待检测";
    case "running":
    case "probing":
      return "检测中";
    case "skip":
    case "skipped":
      return "已跳过";
    case "unknown":
      return "未知";
    default:
      return value;
  }
}

function resolveProbeStatusColor(raw: string, colors: VenireResolvedColors): string {
  const value = raw.trim().toLowerCase();
  if (
    value === "ok" ||
    value === "pass" ||
    value === "passed" ||
    value === "supported" ||
    value === "available" ||
    value === "ready" ||
    value === "支持"
  ) {
    return colors.primary;
  }
  if (
    value === "fail" ||
    value === "failed" ||
    value === "error" ||
    value === "unsupported" ||
    value === "unavailable" ||
    value === "失败" ||
    value === "不支持"
  ) {
    return colors.error;
  }
  if (
    value === "warn" ||
    value === "warning" ||
    value === "partial" ||
    value === "running" ||
    value === "probing" ||
    value === "部分支持" ||
    value === "检测中"
  ) {
    return colors.tertiary;
  }
  return colors.onSurfaceVariant;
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
            fontSize: 13,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          解码探针
        </Text>
        {props.onRunProbes ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            accessibilityLabel="运行解码探针"
            accessibilityState={{ disabled: false }}
            onPress={() => props.onRunProbes?.()}
          >
            运行
          </Button>
        ) : null}
      </View>

      {probes().length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          暂无探针结果
        </Text>
      ) : (
        <View style={{ rowGap: 4 }}>
          <Each items={probes()} key={(item, idx) => `probe_${item.id}_${idx}`}>
            {(item) => (
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  paddingVertical: 4,
                  borderBottomWidth: 1,
                  borderBottomColor: theme().colors.outlineVariant,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: theme().colors.onSurface,
                    flexShrink: 1,
                    minWidth: 0,
                  }}
                >
                  {item.label}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: resolveProbeStatusColor(item.status, theme().colors),
                    flexShrink: 1,
                  }}
                >
                  {formatProbeStatusLabel(item.status)}
                </Text>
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
      <Text
        style={{
          fontSize: 13,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        MPV 能力矩阵
      </Text>
      {entries().length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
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
                  borderWidth: 1,
                  borderColor: theme().colors.outlineVariant,
                  flexShrink: 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    color: resolveProbeStatusColor(item.status, theme().colors),
                    flexShrink: 1,
                  }}
                >
                  {`${item.label}：${formatProbeStatusLabel(item.status)}`}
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
  const hasLines = () => lines().length > 0;

  return (
    <View testID={props.testID ?? "ptilo_video_log_section"} style={{ rowGap: 8 }}>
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
            fontSize: 13,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          诊断日志
        </Text>
        {props.onClear ? (
          <Button
            variant="text"
            size="extraSmall"
            disabled={!hasLines()}
            accessibilityLabel="清空日志"
            accessibilityState={{ disabled: !hasLines() }}
            onPress={() => props.onClear?.()}
          >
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
        {!hasLines() ? (
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            暂无日志输出
          </Text>
        ) : (
          <Each items={lines()} key={(line, idx) => `diag_log_${idx}_${line.slice(0, 8)}`}>
            {(line) => (
              <Text style={{ fontSize: 11, color: theme().colors.onSurface, flexShrink: 1 }}>
                {line}
              </Text>
            )}
          </Each>
        )}
      </View>
    </View>
  );
}
