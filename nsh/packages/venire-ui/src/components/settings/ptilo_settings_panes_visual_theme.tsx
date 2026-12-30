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
    readonly isLoading?: boolean;
    readonly errorText?: string;
    readonly emptyText?: string;
    readonly children?: JSX.Element;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const title = props.title ?? "主题配色";
  const subtitle = props.subtitle ?? "色板预设、明暗模式与动态强调色";
  const errorText = props.errorText?.trim() ?? "";
  const isLoading = Boolean(props.isLoading);

  return (
    <View
      accessibilityLabel={`${title}，${subtitle}`}
      accessibilityState={{ busy: isLoading }}
      style={{
        width: "100%",
        minWidth: 0,
        flexShrink: 1,
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: errorText ? theme().colors.error : theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      <Text
        style={{
          flexShrink: 1,
          fontSize: 15,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          flexShrink: 1,
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {subtitle}
      </Text>
      {isLoading ? (
        <Text
          accessibilityLabel="正在加载主题配色设置"
          style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}
        >
          正在加载设置项…
        </Text>
      ) : errorText ? (
        <Text
          accessibilityLabel={`加载失败：${errorText}`}
          style={{ flexShrink: 1, fontSize: 12, color: theme().colors.error }}
        >
          {errorText}
        </Text>
      ) : (
        props.children ??
        (props.emptyText ? (
          <Text
            accessibilityLabel={props.emptyText}
            style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}
          >
            {props.emptyText}
          </Text>
        ) : null)
      )}
    </View>
  );
}
