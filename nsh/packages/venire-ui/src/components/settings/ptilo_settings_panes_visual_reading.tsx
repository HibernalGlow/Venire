/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_visual_reading.dart`.
 *
 * Pulse hub, reader, and browse pane slots for Ptilo visual settings.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloVisualSettingsReadingPanes__buildPulseHubPane(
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
        {props.title ?? "通知与脉搏中枢"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? "微胶囊提示、轮播间隔与通知堆叠位置"}
      </Text>
      {props.children ?? null}
    </View>
  );
}

export function Tree__PtiloVisualSettingsReadingPanes__buildReaderPane(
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
        {props.title ?? "阅读器与操作"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? "翻页模式、阅读方向、九宫格与小说排版"}
      </Text>
      {props.children ?? null}
    </View>
  );
}

export function Tree__PtiloVisualSettingsReadingPanes__buildBrowsePane(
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
        {props.title ?? "浏览与过滤"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? "足迹历史、筛选记忆与瀑布流偏好"}
      </Text>
      {props.children ?? null}
    </View>
  );
}
