/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_visual.dart`.
 *
 * Visual settings detail pane and cards pane wrappers.
 */

import { Text, View, type JSX } from "nsh";
import { Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloVisualSettingsDetailPaneState_build(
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
        rowGap: 12,
      }}
    >
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title ?? "视觉与交互设置"}
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.subtitle ?? "导航、主题、卡片与阅读器实时预览舞台"}
        </Text>
      </View>
      <Divider />
      {props.children ?? null}
    </View>
  );
}

export function Tree__PtiloVisualSettingsDetailPaneState__buildCardsPane(
  props: {
    readonly title?: string;
    readonly subtitle?: string;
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
        rowGap: 6,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "画框与卡片"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? "圆角、信息栏、阴影与瀑布流密度预览"}
      </Text>
    </View>
  );
}
