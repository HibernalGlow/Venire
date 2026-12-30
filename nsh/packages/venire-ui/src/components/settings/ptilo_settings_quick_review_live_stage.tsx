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
  const isAutoNext = props.autoNext !== false;
  const modeText = props.modeLabel ?? "快速回顾实时预览";
  const autoNextText = isAutoNext ? "自动下一批" : "手动翻批";

  return (
    <View
      accessibilityLabel={`${modeText}，${autoNextText}`}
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
            minWidth: 0,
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
            minWidth: 0,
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
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 12,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        <Text
          style={{
            flex: 1,
            minWidth: 0,
            flexShrink: 1,
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurface,
          }}
        >
          {modeText}
        </Text>
        <View
          style={{
            flexShrink: 0,
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: isAutoNext
              ? theme().colors.primaryContainer
              : theme().colors.surfaceContainerHighest,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: isAutoNext
                ? theme().colors.onPrimaryContainer
                : theme().colors.onSurfaceVariant,
            }}
          >
            {autoNextText}
          </Text>
        </View>
      </View>
    </View>
  );
}
