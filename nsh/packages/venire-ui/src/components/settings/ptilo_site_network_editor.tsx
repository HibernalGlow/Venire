/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_site_network_editor.dart`.
 *
 * Per-site network profile editor dialog, form body, and benchmark result card.
 */

import { Text, TextInput, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSiteNetworkEditorProps {
  readonly siteName?: string;
  readonly hostOverride?: string;
  readonly proxyUrl?: string;
  readonly latencyMs?: number | null;
  readonly benchmarkStatus?: string;
  readonly onSave?: (draft: { hostOverride: string; proxyUrl: string }) => void;
  readonly onBenchmark?: () => void;
  readonly onReset?: () => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

export function Tree_showPtiloSiteNetworkEditorDialog(
  props: PtiloSiteNetworkEditorProps = {},
): JSX.Element {
  return Tree__PtiloSiteNetworkEditorState_build(props);
}

export function Tree__PtiloSiteNetworkEditorState__buildBenchmarkResult(
  props: { readonly latencyMs?: number | null; readonly benchmarkStatus?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const label = () => {
    if (props.benchmarkStatus) return props.benchmarkStatus;
    if (props.latencyMs != null) return `测速延迟：${props.latencyMs} ms`;
    return "尚未执行连通性测速";
  };

  return (
    <View
      testID="ptilo_site_network_benchmark_result"
      accessibilityLabel={label()}
      style={{
        padding: 10,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerHighest,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {label()}
      </Text>
    </View>
  );
}

export function Tree__PtiloSiteNetworkEditorState_build(
  props: PtiloSiteNetworkEditorProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const hostOverride = signal(props.hostOverride ?? "");
  const proxyUrl = signal(props.proxyUrl ?? "");

  return (
    <View
      testID={props.testID ?? "ptilo_site_network_editor"}
      accessibilityLabel={`${props.siteName ?? "站点"} 网络配置对话框`}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {`${props.siteName ?? "站点"} 网络配置`}
      </Text>
      <TextInput
        value={hostOverride()}
        placeholder="自定义域名 / SNI 覆写（可选）"
        accessibilityLabel="域名覆写"
        onChangeText={(text) => hostOverride.set(text)}
      />
      <TextInput
        value={proxyUrl()}
        placeholder="代理地址（可选）"
        accessibilityLabel="代理地址"
        onChangeText={(text) => proxyUrl.set(text)}
      />

      <Tree__PtiloSiteNetworkEditorState__buildBenchmarkResult
        latencyMs={props.latencyMs}
        benchmarkStatus={props.benchmarkStatus}
      />

      <Divider />

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          <Button
            variant="outlined"
            size="extraSmall"
            shape="round"
            accessibilityLabel={`测试 ${props.siteName ?? "站点"} 连通性`}
            onPress={() => props.onBenchmark?.()}
          >
            测速
          </Button>
          <Button
            variant="text"
            size="extraSmall"
            shape="round"
            accessibilityLabel={`重置 ${props.siteName ?? "站点"} 网络配置`}
            onPress={() => props.onReset?.()}
          >
            重置
          </Button>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          {props.onClose ? (
            <Button
              variant="text"
              size="extraSmall"
              shape="round"
              accessibilityLabel="取消网络配置"
              onPress={() => props.onClose?.()}
            >
              取消
            </Button>
          ) : null}
          <Button
            variant="filled"
            size="extraSmall"
            shape="round"
            accessibilityLabel={`保存 ${props.siteName ?? "站点"} 网络配置`}
            onPress={() =>
              props.onSave?.({ hostOverride: hostOverride(), proxyUrl: proxyUrl() })
            }
          >
            保存
          </Button>
        </View>
      </View>
    </View>
  );
}
