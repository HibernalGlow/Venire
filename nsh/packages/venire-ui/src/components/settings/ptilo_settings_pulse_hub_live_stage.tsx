/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_pulse_hub_live_stage.dart`.
 *
 * Live preview stage for Pulse Hub notification pills and floating toast placement.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloPulseHubLiveStageProps {
  readonly statusLabel?: string;
  readonly toastLabel?: string;
  readonly compact?: boolean;
}

export function Tree__PtiloPulseHubLiveStageState_build(
  props: PtiloPulseHubLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const statusText = props.statusLabel ?? "轮播与微胶囊状态正常";
  const toastText = props.toastLabel ?? "脉搏通知微胶囊预览";

  return (
    <View
      accessibilityLabel="脉搏通知枢纽实时预览舞台"
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View
        style={{
          height: props.compact ? 110 : 148,
          borderRadius: 14,
          backgroundColor: theme().colors.surfaceContainerHigh,
          padding: 10,
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", gap: 8, flex: 1, minWidth: 0 }}>
          <View
            style={{
              flex: 1,
              minWidth: 0,
              borderRadius: 10,
              backgroundColor: theme().colors.surfaceContainerHighest,
            }}
          />
          <View
            style={{
              flex: 1,
              minWidth: 0,
              borderRadius: 10,
              backgroundColor: theme().colors.surfaceContainerHighest,
            }}
          />
        </View>
        <View
          accessibilityLabel={toastText}
          style={{
            marginTop: 8,
            alignSelf: "center",
            maxWidth: "100%",
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().colors.primaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: theme().colors.onPrimaryContainer,
              flexShrink: 1,
            }}
          >
            {toastText}
          </Text>
        </View>
      </View>

      <View
        accessibilityLabel={statusText}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 10,
          paddingVertical: 7,
          borderRadius: 12,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        <View
          style={{
            width: 8,
            height: 8,
            flexShrink: 0,
            borderRadius: 999,
            backgroundColor: theme().colors.primary,
          }}
        />
        <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 12, color: theme().colors.onSurface }}>
          {statusText}
        </Text>
      </View>
    </View>
  );
}
