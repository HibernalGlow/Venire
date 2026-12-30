/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_network_settings_proxy_part.dart`.
 *
 * Proxy endpoint and Booru image mirror configuration section.
 */

import { Text, TextInput, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

function isValidProxyPort(rawPort: string): boolean {
  const trimmed = rawPort.trim();
  if (!trimmed) return true;
  if (!/^\d+$/.test(trimmed)) return false;
  const parsed = Number(trimmed);
  return parsed >= 1 && parsed <= 65535;
}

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
  const portInvalid = () => !isValidProxyPort(props.proxyPort ?? "");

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
      <Text
        style={{
          flexShrink: 1,
          fontSize: 14,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      >
        代理与图源通道
      </Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
        <TextInput
          value={props.proxyHost ?? ""}
          placeholder="代理主机（如 127.0.0.1）"
          accessibilityLabel="代理主机地址"
          onChange={(val) => props.onChangeProxyHost?.(val)}
          style={{
            flexGrow: 2,
            flexShrink: 1,
            minWidth: 140,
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
            flexShrink: 1,
            minWidth: 72,
            height: 38,
            paddingHorizontal: 10,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: portInvalid()
              ? theme().colors.error
              : theme().colors.outlineVariant,
            backgroundColor: theme().colors.surfaceContainerLowest,
            color: theme().colors.onSurface,
            fontSize: 13,
          }}
        />
      </View>

      {portInvalid() ? (
        <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.error }}>
          端口格式有误，请输入 1 到 65535 之间的数字
        </Text>
      ) : null}

      {props.onSave ? (
        <View style={{ alignItems: "flex-end" }}>
          <Button
            variant="filled"
            size="extraSmall"
            shape="round"
            disabled={portInvalid()}
            accessibilityLabel={
              portInvalid() ? "保存代理设置（端口格式有误，暂不可保存）" : "保存代理设置"
            }
            accessibilityState={{ disabled: portInvalid() }}
            onPress={() => {
              if (!portInvalid()) props.onSave?.();
            }}
          >
            保存代理
          </Button>
        </View>
      ) : null}
    </View>
  );
}
