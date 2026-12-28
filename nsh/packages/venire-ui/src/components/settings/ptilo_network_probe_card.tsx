/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_network_probe_card.dart`.
 *
 * Network probe diagnostic card displaying endpoint latency, status, and run button.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloNetworkProbeItem {
  readonly id: string;
  readonly label: string;
  readonly status: string;
  readonly latencyMs?: number | null;
}

/** Network probe status card. */
export function Tree__PtiloNetworkProbeCardState_build(
  props: {
    readonly title?: string;
    readonly items?: readonly PtiloNetworkProbeItem[];
    readonly running?: boolean;
    readonly onRunProbe?: () => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const items = () => props.items ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_network_probe_card"}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title ?? "网络连通性探针"}
        </Text>
        {props.onRunProbe ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            disabled={Boolean(props.running)}
            accessibilityLabel="运行网络探针"
            onPress={() => props.onRunProbe?.()}
          >
            {props.running ? "检测中…" : "检测"}
          </Button>
        ) : null}
      </View>

      {items().length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          点击“检测”以测量各端点连通性
        </Text>
      ) : (
        <View style={{ rowGap: 6 }}>
          <Each items={items()} key={(item, idx) => `net_probe_${item.id}_${idx}`}>
            {(item) => (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 13, color: theme().colors.onSurface }}>
                  {item.label}
                </Text>
                <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.primary }}>
                  {item.latencyMs != null ? `${item.latencyMs} ms` : item.status}
                </Text>
              </View>
            )}
          </Each>
        </View>
      )}
    </View>
  );
}
