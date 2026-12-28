/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_performance_settings.dart`.
 *
 * Performance tuning section: target refresh rate, hardware decode, and reduced motion toggles.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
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
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
            目标刷新率
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {`当前 ${hz()} Hz`}
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Button
            variant={hz() === 60 ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="60 Hz"
            onPress={() => props.onChangeTargetHz?.(60)}
          >
            60 Hz
          </Button>
          <Button
            variant={hz() === 120 ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="120 Hz"
            onPress={() => props.onChangeTargetHz?.(120)}
          >
            120 Hz
          </Button>
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
          硬件加速解码
        </Text>
        <Switch
          checked={props.hardwareDecode !== false}
          accessibilityLabel="硬件加速解码"
          onChange={(event) => props.onChangeHardwareDecode?.(event.checked)}
        />
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
          减少动态效果
        </Text>
        <Switch
          checked={Boolean(props.reducedMotion)}
          accessibilityLabel="减少动态效果"
          onChange={(event) => props.onChangeReducedMotion?.(event.checked)}
        />
      </View>
    </View>
  );
}
