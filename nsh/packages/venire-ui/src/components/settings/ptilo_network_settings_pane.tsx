/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_network_settings_pane.dart`.
 *
 * Complete network & proxy settings pane uniting direct connect, DoH DNS,
 * proxy bypass toggle, image timeout summary, and embedded probe slots.
 */

import { Text, View, type JSX } from "nsh";
import { Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree_PtiloNetworkModeSection_build } from "./ptilo_network_mode_settings";
import { Tree_PtiloNetworkProxyBypassTile_build } from "./ptilo_network_proxy_bypass_tile";

export interface PtiloNetworkSettingsPaneProps {
  readonly transportMode?: string;
  readonly useSecureDns?: boolean;
  readonly bypassProxy?: boolean;
  readonly imageTimeoutSeconds?: number;
  readonly onChangeTransportMode?: (mode: string) => void;
  readonly onChangeSecureDns?: (enabled: boolean) => void;
  readonly onChangeBypassProxy?: (enabled: boolean) => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

/** Root network & proxy settings pane. */
export function Tree__PtiloNetworkSettingsPaneState_build(
  props: PtiloNetworkSettingsPaneProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const secureDnsEnabled = () => props.useSecureDns !== false;
  const timeoutSeconds = () =>
    typeof props.imageTimeoutSeconds === "number" &&
    Number.isFinite(props.imageTimeoutSeconds) &&
    props.imageTimeoutSeconds > 0
      ? Math.round(props.imageTimeoutSeconds)
      : 20;

  return (
    <View
      testID={props.testID ?? "ptilo_network_settings_pane"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            flexShrink: 1,
            fontSize: 16,
            fontWeight: "700",
            color: theme().colors.onSurface,
          }}
        >
          网络与代理
        </Text>
        <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {`传输策略、安全 DNS 与超时设置（图片读取超时 ${timeoutSeconds()} 秒）`}
        </Text>
      </View>

      <Divider />

      <Tree_PtiloNetworkModeSection_build
        selectedMode={props.transportMode}
        onChangeMode={props.onChangeTransportMode}
      />

      <Tree_PtiloNetworkProxyBypassTile_build
        checked={props.bypassProxy}
        onChange={props.onChangeBypassProxy}
      />

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 16,
          backgroundColor: theme().colors.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          columnGap: 12,
        }}
      >
        <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              flexShrink: 1,
              fontSize: 14,
              fontWeight: "600",
              color: theme().colors.onSurface,
            }}
          >
            安全 DNS（DoH）
          </Text>
          <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            使用加密 DNS 解析避免污染
          </Text>
        </View>
        <Switch
          checked={secureDnsEnabled()}
          accessibilityLabel="安全 DNS（DoH）"
          accessibilityState={{ checked: secureDnsEnabled(), disabled: false }}
          onChange={(event) => props.onChangeSecureDns?.(event.checked)}
        />
      </View>

      {props.children ?? null}
    </View>
  );
}
