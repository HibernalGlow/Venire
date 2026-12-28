/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_refresh_stage.dart`.
 *
 * Pull-to-refresh style preview stage.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloRefreshStyleMode = "m3e" | "minimal" | "bouncy";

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
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
        下拉刷新动效样式
      </Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Button
          variant={mode() === "m3e" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          onPress={() => select("m3e")}
        >
          M3E 形状
        </Button>
        <Button
          variant={mode() === "minimal" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          onPress={() => select("minimal")}
        >
          极简
        </Button>
        <Button
          variant={mode() === "bouncy" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          onPress={() => select("bouncy")}
        >
          弹性
        </Button>
      </View>
    </View>
  );
}
