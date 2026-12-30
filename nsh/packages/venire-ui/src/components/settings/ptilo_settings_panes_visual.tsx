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
    readonly isLoading?: boolean;
    readonly errorText?: string;
    readonly emptyText?: string;
    readonly children?: JSX.Element;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const title = props.title ?? "视觉与交互设置";
  const subtitle = props.subtitle ?? "导航、主题、卡片与阅读器实时预览舞台";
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
        rowGap: 12,
      }}
    >
      <View style={{ minWidth: 0, flexShrink: 1, rowGap: 2 }}>
        <Text
          style={{
            flexShrink: 1,
            fontSize: 16,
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
      </View>
      <Divider />
      {isLoading ? (
        <Text
          accessibilityLabel="正在加载设置项"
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

export function Tree__PtiloVisualSettingsDetailPaneState__buildCardsPane(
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
  const title = props.title ?? "画框与卡片";
  const subtitle = props.subtitle ?? "圆角、信息栏、阴影与瀑布流密度预览";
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
        rowGap: 6,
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
          accessibilityLabel="正在加载画框与卡片设置"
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
