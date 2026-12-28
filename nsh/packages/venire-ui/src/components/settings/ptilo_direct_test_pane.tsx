/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_direct_test_pane.dart`.
 *
 * Direct-connect probe test pane with target selection list, run/stop actions,
 * and result summary.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloDirectTestTargetSummary {
  readonly id: string;
  readonly label: string;
  readonly host: string;
  readonly statusText?: string;
  readonly latencyMs?: number | null;
}

export interface PtiloDirectTestPaneProps {
  readonly title?: string;
  readonly targets?: readonly PtiloDirectTestTargetSummary[];
  readonly running?: boolean;
  readonly summaryText?: string;
  readonly onRunTests?: () => void;
  readonly onReset?: () => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

/** Direct-connect connectivity test pane. */
export function Tree__PtiloDirectTestPaneState_build(
  props: PtiloDirectTestPaneProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const targets = () => props.targets ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_direct_test_pane"}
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
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
            {props.title ?? "直连连通性测试"}
          </Text>
          {props.summaryText ? (
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {props.summaryText}
            </Text>
          ) : null}
        </View>

        <View style={{ flexDirection: "row", gap: 6 }}>
          {props.onReset ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="重置测试结果"
              onPress={() => props.onReset?.()}
            >
              重置
            </Button>
          ) : null}
          {props.onRunTests ? (
            <Button
              variant="filled"
              size="extraSmall"
              shape="round"
              disabled={Boolean(props.running)}
              accessibilityLabel="开始直连测试"
              onPress={() => props.onRunTests?.()}
            >
              {props.running ? "测试中…" : "开始测试"}
            </Button>
          ) : null}
        </View>
      </View>

      <Divider />

      {targets().length > 0 ? (
        <View style={{ rowGap: 6 }}>
          <Each items={targets()} key={(target, idx) => `dt_target_${target.id}_${idx}`}>
            {(target) => (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: theme().colors.surfaceContainerHigh,
                }}
              >
                <View style={{ rowGap: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
                    {target.label}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                    {target.host}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.primary }}>
                  {target.latencyMs != null
                    ? `${target.latencyMs} ms`
                    : (target.statusText ?? "待测试")}
                </Text>
              </View>
            )}
          </Each>
        </View>
      ) : (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无待测目标
        </Text>
      )}

      {props.children ?? null}
    </View>
  );
}
