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
    readonly isLoading?: boolean;
    readonly errorText?: string;
    readonly emptyText?: string;
    readonly children?: JSX.Element;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const title = props.title ?? "通知与脉搏中枢";
  const subtitle = props.subtitle ?? "微胶囊提示、轮播间隔与通知堆叠位置";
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
          accessibilityLabel="正在加载通知与脉搏中枢设置"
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

export function Tree__PtiloVisualSettingsReadingPanes__buildReaderPane(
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
  const title = props.title ?? "阅读器与操作";
  const subtitle = props.subtitle ?? "翻页模式、阅读方向、九宫格与小说排版";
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
          accessibilityLabel="正在加载阅读器与操作设置"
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

export function Tree__PtiloVisualSettingsReadingPanes__buildBrowsePane(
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
  const title = props.title ?? "浏览与过滤";
  const subtitle = props.subtitle ?? "足迹历史、筛选记忆与瀑布流偏好";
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
          accessibilityLabel="正在加载浏览与过滤设置"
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
