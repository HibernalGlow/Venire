/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_window_chrome.dart`.
 *
 * Desktop window chrome (titlebar style) selector: native, transparent, inset.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloWindowChromeMode = "native" | "transparent" | "inset";

export interface PtiloWindowChromeSettingsProps {
  readonly mode?: PtiloWindowChromeMode;
  readonly onChangeMode?: (mode: PtiloWindowChromeMode) => void;
  readonly testID?: string;
}

export function Tree__buildTile(
  props: {
    readonly title?: string;
    readonly subtitle?: string;
    readonly selected?: boolean;
    readonly onPress?: () => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: props.selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: props.selected ? theme().colors.primary : theme().colors.outlineVariant,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <View style={{ flexShrink: 1, rowGap: 2 }}>
        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: props.selected
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurface,
          }}
        >
          {props.title ?? "标题栏样式"}
        </Text>
        {props.subtitle ? (
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      <Button
        variant={props.selected ? "filled" : "outlined"}
        size="extraSmall"
        shape="round"
        onPress={() => props.onPress?.()}
      >
        {props.selected ? "当前" : "选用"}
      </Button>
    </View>
  );
}

export function Tree_buildPtiloWindowChromeSettings(
  props: PtiloWindowChromeSettingsProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const mode = signal<PtiloWindowChromeMode>(props.mode ?? "inset");

  const select = (next: PtiloWindowChromeMode) => {
    mode.set(next);
    props.onChangeMode?.(next);
  };

  return (
    <View
      testID={props.testID ?? "ptilo_settings_window_chrome"}
      style={{ rowGap: 8 }}
    >
      <View style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
          桌面窗口标题栏
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          控制 macOS / Windows / Linux 窗口顶部那条栏的画法
        </Text>
      </View>
      <Tree__buildTile
        title="原生标题栏"
        subtitle="系统默认：占一行、有底色，内容从栏下方开始"
        selected={mode() === "native"}
        onPress={() => select("native")}
      />
      <Tree__buildTile
        title="透明标题栏"
        subtitle="不画底色，内容背景透上来，栏仍占一行"
        selected={mode() === "transparent"}
        onPress={() => select("transparent")}
      />
      <Tree__buildTile
        title="内嵌标题栏"
        subtitle="内容顶到窗口最上方，红绿灯浮在内容之上"
        selected={mode() === "inset"}
        onPress={() => select("inset")}
      />
    </View>
  );
}
