/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_network_proxy_bypass_tile.dart`.
 *
 * Toggle tile for bypassing proxy on domestic or local network hosts.
 */

import { Text, View, type JSX } from "nsh";
import { Switch } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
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
  const checked = () => Boolean(props.checked);
  const disabled = () => Boolean(props.disabled);
  const label = () => props.title ?? tr("settings.proxy_bypass_title");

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
      <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            flexShrink: 1,
            fontSize: 14,
            fontWeight: "600",
            color: disabled()
              ? theme().colors.onSurfaceVariant
              : theme().colors.onSurface,
          }}
        >
          {label()}
        </Text>
        <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.subtitle ?? tr("settings.proxy_bypass_subtitle")}
        </Text>
      </View>
      <Switch
        checked={checked()}
        disabled={disabled()}
        accessibilityLabel={label()}
        accessibilityState={{ checked: checked(), disabled: disabled() }}
        onChange={(event) => props.onChange?.(event.checked)}
      />
    </View>
  );
}
