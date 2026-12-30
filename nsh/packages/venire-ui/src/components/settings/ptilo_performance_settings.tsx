/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_performance_settings.dart`.
 *
 * Performance tuning section: target refresh rate, hardware decode, and reduced motion toggles.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloPerformanceSettingsProps {
  readonly targetHz?: number;
  readonly hardwareDecode?: boolean;
  readonly reducedMotion?: boolean;
  readonly onChangeTargetHz?: (hz: number) => void;
  readonly onChangeHardwareDecode?: (enabled: boolean) => void;
  readonly onChangeReducedMotion?: (enabled: boolean) => void;
  readonly testID?: string;
}

/** Performance settings section. */
export function Tree__PtiloPerformanceSettingsState_build(
  props: PtiloPerformanceSettingsProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const hz = () => props.targetHz ?? 60;
  const hwDecodeEnabled = () => props.hardwareDecode !== false;
  const reducedMotionEnabled = () => Boolean(props.reducedMotion);

  return (
    <View
      testID={props.testID ?? "ptilo_performance_settings"}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            目标刷新率
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {`当前 ${hz()} Hz`}
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Button
            variant={hz() === 60 ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="目标刷新率 60 Hz"
            accessibilityState={{ selected: hz() === 60 }}
            onPress={() => props.onChangeTargetHz?.(60)}
          >
            60 Hz
          </Button>
          <Button
            variant={hz() === 120 ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="目标刷新率 120 Hz"
            accessibilityState={{ selected: hz() === 120 }}
            onPress={() => props.onChangeTargetHz?.(120)}
          >
            120 Hz
          </Button>
        </View>
      </View>

      <Divider />

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            硬件加速解码
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            优先使用 GPU 硬解以降低功耗与发热
          </Text>
        </View>
        <Switch
          checked={hwDecodeEnabled()}
          accessibilityLabel="硬件加速解码"
          accessibilityState={{ checked: hwDecodeEnabled() }}
          onChange={(event) => props.onChangeHardwareDecode?.(event.checked)}
        />
      </View>

      <Divider />

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            减少动态效果
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            简化页面切换与弹性过渡动画
          </Text>
        </View>
        <Switch
          checked={reducedMotionEnabled()}
          accessibilityLabel="减少动态效果"
          accessibilityState={{ checked: reducedMotionEnabled() }}
          onChange={(event) => props.onChangeReducedMotion?.(event.checked)}
        />
      </View>
    </View>
  );
}
