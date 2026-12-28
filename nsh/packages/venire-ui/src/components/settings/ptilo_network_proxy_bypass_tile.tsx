/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_network_proxy_bypass_tile.dart`.
 *
 * Toggle tile for bypassing proxy on domestic or local network hosts.
 */

import { Text, View, type JSX } from "nsh";
import { Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloNetworkProxyBypassTileProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly checked?: boolean;
  readonly disabled?: boolean;
  readonly onChange?: (checked: boolean) => void;
  readonly testID?: string;
}

/** Setting tile controlling proxy bypass behavior. */
export function Tree_PtiloNetworkProxyBypassTile_build(
  props: PtiloNetworkProxyBypassTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_network_proxy_bypass_tile"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        columnGap: 12,
      }}
    >
      <View style={{ flexShrink: 1, rowGap: 2 }}>
        <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
          {props.title ?? "直连绕过代理"}
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.subtitle ?? "本地与直连域名不走代理通道"}
        </Text>
      </View>
      <Switch
        checked={Boolean(props.checked)}
        disabled={Boolean(props.disabled)}
        accessibilityLabel={props.title ?? "直连绕过代理"}
        onChange={(event) => props.onChange?.(event.checked)}
      />
    </View>
  );
}
