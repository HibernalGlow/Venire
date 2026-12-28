/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_quick_review_live_stage.dart`.
 *
 * Live preview stage for Quick Review card stack and side-by-side comparison.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloQuickReviewLiveStageProps {
  readonly modeLabel?: string;
  readonly autoNext?: boolean;
}

export function Tree__PtiloQuickReviewLiveStageState_build(
  props: PtiloQuickReviewLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View
          style={{
            flex: 1,
            height: 112,
            borderRadius: 14,
            backgroundColor: theme().colors.surfaceContainerHigh,
            borderWidth: 1,
            borderColor: theme().colors.primary,
          }}
        />
        <View
          style={{
            flex: 1,
            height: 112,
            borderRadius: 14,
            backgroundColor: theme().colors.surfaceContainerHighest,
            opacity: 0.72,
          }}
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 12,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
          {props.modeLabel ?? "快速回顾实时预览"}
        </Text>
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          {props.autoNext === false ? "手动翻批" : "自动下一批"}
        </Text>
      </View>
    </View>
  );
}
