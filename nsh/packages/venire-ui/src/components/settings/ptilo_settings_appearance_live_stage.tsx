/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_appearance_live_stage.dart`.
 *
 * Appearance & Detail live preview stage covering interface language, motion
 * tier, performance profile, desktop window title bar style, detail layout, and
 * danmaku spam filter toggles.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PtiloMiniBadgePill } from "./PtiloMiniBadgePill";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export type PtiloTitleBarStyleMode = "native" | "transparent" | "fused";
export type PtiloMotionTierMode = "off" | "reduced" | "standard" | "rich";
export type PtiloLanguageCode = "zh" | "en" | "ja";

export function Tree__PtiloAppearanceLiveStageState__buildTrafficLights(
  props: { readonly scope?: Scope } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: theme().colors.error }} />
      <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: theme().colors.tertiary }} />
      <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: theme().colors.primary }} />
    </View>
  );
}

export function Tree__PtiloAppearanceLiveStageState_build(props: {
  readonly scope?: Scope;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const lang = signal<PtiloLanguageCode>("zh");
  const motion = signal<PtiloMotionTierMode>("rich");
  const titleBar = signal<PtiloTitleBarStyleMode>("native");
  const efficient = signal(false);
  const shapeMorph = signal(true);
  const spamFilter = signal(true);

  const langLabel = () =>
    lang() === "en" ? "English" : lang() === "ja" ? "日本語" : "简体中文";
  const motionLabel = () =>
    motion() === "off"
      ? "关闭"
      : motion() === "reduced"
        ? "精简"
        : motion() === "standard"
          ? "标准"
          : "丰富";

  return (
    <View
      testID={props.testID ?? "ptilo_settings_appearance_live_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <SettingsGlyph name="tune" size={16} color={theme().colors.primary} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
            外观与详情实时舞台
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            语言、动效分级、帧率、桌面窗框与弹幕过滤联动预览
          </Text>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 14,
          backgroundColor: theme().colors.surface,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 11, fontWeight: "800", color: theme().colors.primary, flexShrink: 1 }}>
            {langLabel()}
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            {`动效：${motionLabel()}`}
          </Text>
        </View>
        <PtiloMiniBadgePill
          text={() => (efficient() ? "60 Hz" : "120 Hz")}
          bg={() => (efficient() ? theme().colors.secondaryContainer : theme().colors.primaryContainer)}
          fg={() => (efficient() ? theme().colors.onSecondaryContainer : theme().colors.onPrimaryContainer)}
        />
      </View>

      <View
        style={{
          borderRadius: 14,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: 24,
            paddingHorizontal: 8,
            backgroundColor:
              titleBar() === "native"
                ? theme().colors.surfaceContainerHighest
                : titleBar() === "transparent"
                  ? theme().colors.surfaceContainer
                  : theme().colors.primaryContainer,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Tree__PtiloAppearanceLiveStageState__buildTrafficLights />
          <Text
            style={{
              flex: 1,
              minWidth: 0,
              flexShrink: 1,
              fontSize: 10,
              fontWeight: "700",
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {titleBar() === "native" ? "原生标题栏" : titleBar() === "transparent" ? "透明标题栏" : "内嵌融合"}
          </Text>
        </View>
        <View style={{ padding: 10, backgroundColor: theme().colors.surfaceContainer, rowGap: 6 }}>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: theme().colors.surface,
              alignSelf: "flex-start",
              maxWidth: "100%",
            }}
          >
            <Text style={{ fontSize: 10, color: theme().colors.onSurface, flexShrink: 1 }}>
              {spamFilter() ? "弹幕流 · 已过滤水军" : "弹幕流 · 全部评论"}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {([
          ["zh", "简体中文"],
          ["en", "English"],
          ["ja", "日本語"],
        ] as const).map(([code, label]) => (
          <Button
            variant={lang() === code ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`界面语言：${label}`}
            accessibilityState={{ selected: lang() === code }}
            onPress={() => lang.set(code)}
          >
            {label}
          </Button>
        ))}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {([
          ["off", "关闭"],
          ["reduced", "精简"],
          ["standard", "标准"],
          ["rich", "丰富"],
        ] as const).map(([tier, label]) => (
          <Button
            variant={motion() === tier ? "tonal" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`动效分级：${label}`}
            accessibilityState={{ selected: motion() === tier }}
            onPress={() => motion.set(tier)}
          >
            {label}
          </Button>
        ))}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {([
          ["native", "原生"],
          ["transparent", "透明"],
          ["fused", "内嵌"],
        ] as const).map(([mode, label]) => (
          <Button
            variant={titleBar() === mode ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`桌面标题栏样式：${label}`}
            accessibilityState={{ selected: titleBar() === mode }}
            onPress={() => titleBar.set(mode)}
          >
            {label}
          </Button>
        ))}
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
          MD3E 形状形变动效
        </Text>
        <Switch
          checked={shapeMorph()}
          accessibilityLabel="MD3E 形状形变动效"
          accessibilityState={{ checked: shapeMorph() }}
          onChange={(v: boolean) => shapeMorph.set(v)}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
          过滤水军弹幕
        </Text>
        <Switch
          checked={spamFilter()}
          accessibilityLabel="过滤水军弹幕"
          accessibilityState={{ checked: spamFilter() }}
          onChange={(v: boolean) => spamFilter.set(v)}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
          省电模式（60 Hz）
        </Text>
        <Switch
          checked={efficient()}
          accessibilityLabel="省电模式（60 Hz）"
          accessibilityState={{ checked: efficient() }}
          onChange={(v: boolean) => efficient.set(v)}
        />
      </View>
    </View>
  );
}
