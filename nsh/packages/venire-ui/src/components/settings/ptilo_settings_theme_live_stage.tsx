/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_theme_live_stage.dart`.
 *
 * Live theme preview stage with color swatch dots and mode selector.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloThemeLiveStageProps {
  readonly presetName?: string;
  readonly isDark?: boolean;
  readonly swatches?: readonly string[];
  readonly onToggleDark?: (isDark: boolean) => void;
  readonly testID?: string;
}

export function Tree__PtiloThemeLiveStageState_build_swatchDot(
  props: { readonly color?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 999,
        backgroundColor: props.color ?? theme().colors.primary,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    />
  );
}

export function Tree__PtiloThemeLiveStageState_build(
  props: PtiloThemeLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const dark = signal(props.isDark !== false);
  const swatches = props.swatches ?? [
    theme().colors.primary,
    theme().colors.secondary,
    theme().colors.tertiary,
    theme().colors.primaryContainer,
  ];

  return (
    <View
      testID={props.testID ?? "ptilo_settings_theme_live_stage"}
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
        <View style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            {props.presetName ?? "主题实时预览"}
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {dark() ? "深色模式" : "浅色模式"}
          </Text>
        </View>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          onPress={() => {
            const next = !dark();
            dark.set(next);
            props.onToggleDark?.(next);
          }}
        >
          {dark() ? "切到浅色" : "切到深色"}
        </Button>
      </View>

      <View style={{ flexDirection: "row", gap: 8 }}>
        {swatches.map((color) => (
          <Tree__PtiloThemeLiveStageState_build_swatchDot color={color} />
        ))}
      </View>
    </View>
  );
}
