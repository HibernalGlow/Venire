/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_stack_review_live_stage.dart`.
 *
 * Live preview stage for stack review card interactions.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloStackReviewLiveStageProps {
  readonly compact?: boolean;
  readonly onChangeMode?: (compact: boolean) => void;
  readonly testID?: string;
}

export function Tree__PtiloStackReviewLiveStageState_build(
  props: PtiloStackReviewLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const compact = signal(Boolean(props.compact));

  return (
    <View
      testID={props.testID ?? "ptilo_settings_stack_review_live_stage"}
      accessibilityLabel="堆叠审阅预览"
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <Text
          style={{
            fontSize: 15,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          堆叠审阅预览
        </Text>
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          accessibilityLabel={`切换堆叠审阅密度，当前为${compact() ? "紧凑" : "标准"}模式`}
          accessibilityState={{ selected: compact() }}
          onPress={() => {
            const next = !compact();
            compact.set(next);
            props.onChangeMode?.(next);
          }}
        >
          {compact() ? "紧凑" : "标准"}
        </Button>
      </View>

      <View
        accessibilityLabel={compact() ? "左右滑动快速归档，紧凑卡面预览" : "左右滑动快速归档，标准卡面预览"}
        style={{
          minHeight: compact() ? 76 : 108,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 16,
          backgroundColor: theme().colors.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: compact() ? theme().colors.primary : theme().colors.outlineVariant,
          alignItems: "center",
          justifyContent: "center",
          rowGap: 4,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurface,
            textAlign: "center",
            flexShrink: 1,
          }}
        >
          {compact() ? "左右滑动快速归档（紧凑卡面）" : "左右滑动快速归档（标准卡面）"}
        </Text>
        <Text
          style={{
            fontSize: 11,
            color: theme().colors.onSurfaceVariant,
            textAlign: "center",
            flexShrink: 1,
          }}
        >
          {compact() ? "紧凑布局适合高频快速筛选" : "标准布局展示更完整卡片信息"}
        </Text>
      </View>
    </View>
  );
}
