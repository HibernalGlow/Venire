/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_network_settings_proxy_part.dart`.
 *
 * Proxy endpoint and Booru image mirror configuration section.
 */

import { Text, TextInput, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

/** Proxy and Booru routing section inside network settings. */
export function Tree__PtiloNetworkSettingsProxyPart__buildProxyAndBooruSection(
  props: {
    readonly proxyHost?: string;
    readonly proxyPort?: string;
    readonly onChangeProxyHost?: (next: string) => void;
    readonly onChangeProxyPort?: (next: string) => void;
    readonly onSave?: () => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_network_proxy_booru_section"}
      style={{
        padding: 14,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
        代理与图源通道
      </Text>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          value={props.proxyHost ?? ""}
          placeholder="代理主机（如 127.0.0.1）"
          accessibilityLabel="代理主机地址"
          onChange={(val) => props.onChangeProxyHost?.(val)}
          style={{
            flexGrow: 2,
            height: 38,
            paddingHorizontal: 10,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
            backgroundColor: theme().colors.surfaceContainerLowest,
            color: theme().colors.onSurface,
            fontSize: 13,
          }}
        />
        <TextInput
          value={props.proxyPort ?? ""}
          placeholder="端口"
          accessibilityLabel="代理端口"
          onChange={(val) => props.onChangeProxyPort?.(val)}
          style={{
            flexGrow: 1,
            height: 38,
            paddingHorizontal: 10,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
            backgroundColor: theme().colors.surfaceContainerLowest,
            color: theme().colors.onSurface,
            fontSize: 13,
          }}
        />
      </View>

      {props.onSave ? (
        <View style={{ alignItems: "flex-end" }}>
          <Button
            variant="filled"
            size="extraSmall"
            shape="round"
            accessibilityLabel="保存代理设置"
            onPress={() => props.onSave?.()}
          >
            保存代理
          </Button>
        </View>
      ) : null}
    </View>
  );
}
