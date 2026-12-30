/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_visual_appearance.dart`.
 *
 * Appearance pane slot for Ptilo visual settings.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloVisualSettingsAppearancePane__buildAppearancePane(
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
  const title = props.title ?? "外观与详情";
  const subtitle = props.subtitle ?? "界面语言、动效等级、标题栏模式与形状形变";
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
          accessibilityLabel="正在加载外观与详情设置"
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
