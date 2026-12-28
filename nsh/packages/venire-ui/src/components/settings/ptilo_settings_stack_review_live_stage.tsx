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
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          堆叠审阅预览
        </Text>
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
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
        style={{
          height: compact() ? 76 : 108,
          borderRadius: 16,
          backgroundColor: theme().colors.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {compact() ? "左右滑动快速归档（紧凑卡面）" : "左右滑动快速归档（标准卡面）"}
        </Text>
      </View>
    </View>
  );
}
