/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_refresh_stage.dart`.
 *
 * Pull-to-refresh style preview stage.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloRefreshStyleMode = "m3e" | "minimal" | "bouncy";

const REFRESH_MODE_SUMMARY: Record<PtiloRefreshStyleMode, string> = {
  m3e: "当前预览：动效多边形缩放刷新",
  minimal: "当前预览：极简圆环下拉刷新",
  bouncy: "当前预览：高弹性回弹刷新",
};

export function Tree__PtiloRefreshStyleStageState_build(
  props: {
    readonly mode?: PtiloRefreshStyleMode;
    readonly onChangeMode?: (mode: PtiloRefreshStyleMode) => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const mode = signal<PtiloRefreshStyleMode>(props.mode ?? "m3e");

  const select = (next: PtiloRefreshStyleMode) => {
    mode.set(next);
    props.onChangeMode?.(next);
  };

  return (
    <View
      testID={props.testID ?? "ptilo_settings_refresh_stage"}
      accessibilityLabel="下拉刷新动效样式预览"
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
        下拉刷新动效样式
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Button
          variant={mode() === "m3e" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="选择动效形状刷新样式"
          accessibilityState={{ selected: mode() === "m3e" }}
          onPress={() => select("m3e")}
        >
          动效形状
        </Button>
        <Button
          variant={mode() === "minimal" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="选择极简刷新样式"
          accessibilityState={{ selected: mode() === "minimal" }}
          onPress={() => select("minimal")}
        >
          极简
        </Button>
        <Button
          variant={mode() === "bouncy" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="选择弹性刷新样式"
          accessibilityState={{ selected: mode() === "bouncy" }}
          onPress={() => select("bouncy")}
        >
          弹性
        </Button>
      </View>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        {REFRESH_MODE_SUMMARY[mode()]}
      </Text>
    </View>
  );
}
