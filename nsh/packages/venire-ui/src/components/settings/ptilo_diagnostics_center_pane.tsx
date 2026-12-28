/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_diagnostics_center_pane.dart`.
 *
 * Diagnostics center pane container uniting log inspection, telemetry, and performance actions.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloDiagnosticsCenterPaneProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly statusText?: string;
  readonly onExportLogs?: () => void;
  readonly onRunSelfCheck?: () => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

/** Root container for the unified diagnostics & performance center pane. */
export function Tree__PtiloDiagnosticsCenterPaneState_build(
  props: PtiloDiagnosticsCenterPaneProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_diagnostics_center_pane"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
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
        <View style={{ flexShrink: 1, rowGap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
            {props.title ?? "调试与性能中心"}
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {props.subtitle ?? props.statusText ?? "查看运行日志、探针诊断与性能指标"}
          </Text>
        </View>

        <View style={{ flexDirection: "row", gap: 6 }}>
          {props.onRunSelfCheck ? (
            <Button
              variant="tonal"
              size="extraSmall"
              shape="round"
              accessibilityLabel="运行自检"
              onPress={() => props.onRunSelfCheck?.()}
            >
              运行自检
            </Button>
          ) : null}
          {props.onExportLogs ? (
            <Button
              variant="outlined"
              size="extraSmall"
              shape="round"
              accessibilityLabel="导出日志"
              onPress={() => props.onExportLogs?.()}
            >
              导出日志
            </Button>
          ) : null}
        </View>
      </View>

      <Divider />
      {props.children ?? null}
    </View>
  );
}
