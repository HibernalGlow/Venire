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
        <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: theme().colors.onSurface,
                flexShrink: 1,
              }}
            >
              {props.title ?? "调试与性能中心"}
            </Text>
            {props.statusText ? (
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: theme().colors.secondaryContainer,
                  flexShrink: 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    color: theme().colors.onSecondaryContainer,
                    flexShrink: 1,
                  }}
                >
                  {props.statusText}
                </Text>
              </View>
            ) : null}
          </View>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {props.subtitle ?? "查看运行日志、探针诊断与性能指标"}
          </Text>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {props.onRunSelfCheck ? (
            <Button
              variant="tonal"
              size="extraSmall"
              shape="round"
              accessibilityLabel="运行自检"
              accessibilityState={{ disabled: false }}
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
              accessibilityState={{ disabled: false }}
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
