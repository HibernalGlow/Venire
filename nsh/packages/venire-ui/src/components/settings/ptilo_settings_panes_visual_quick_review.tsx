/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_visual_quick_review.dart`.
 *
 * Quick review and stack review pane slots for Ptilo visual settings.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloVisualSettingsQuickReviewPanes__buildQuickReviewPane(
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
        {props.title ?? "快速回顾"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? "完成后自动下一批与批次节奏配置"}
      </Text>
      {props.children ?? null}
    </View>
  );
}

export function Tree__PtiloVisualSettingsQuickReviewPanes__buildStackReviewPane(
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
        {props.title ?? "卡片栈回顾"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? "空间堆叠、倾斜角度与弹簧阻尼预览"}
      </Text>
      {props.children ?? null}
    </View>
  );
}
