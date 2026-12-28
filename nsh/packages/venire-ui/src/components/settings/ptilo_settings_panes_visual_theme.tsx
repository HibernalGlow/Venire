/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_visual_theme.dart`.
 *
 * Theme pane slot for Ptilo visual settings.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloVisualSettingsThemeAppearancePanes__buildThemePane(
  props: {
    readonly title?: string;
    readonly subtitle?: string;
    readonly children?: JSX.Element;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "主题配色"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? "色板预设、明暗模式与动态强调色"}
      </Text>
      {props.children ?? null}
    </View>
  );
}
