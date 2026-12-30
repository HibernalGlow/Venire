/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_cards_live_stage.dart`.
 *
 * Interactive cards live stage showing artwork feed card orientation,
 * spotlight floating toolbar, reaction wheel preview strip, and recommended
 * artist strip.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloCardsLiveStageProps {
  readonly scope?: Scope;
  readonly horizontalMode?: boolean;
  readonly spotlightDefault?: boolean;
  readonly spotlightDock?: "LEFT" | "ABOVE_RESTORE" | "RIGHT";
  readonly showReactionLabels?: boolean;
  readonly artistPreviewCount?: number;
  readonly onToggleHorizontal?: (next: boolean) => void;
  readonly onToggleSpotlight?: (next: boolean) => void;
  readonly testID?: string;
}

export function Tree__PtiloCardsLiveStageState__buildMainFeedStage(
  props: PtiloCardsLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const horizontal = signal(props.horizontalMode ?? false);
  const spotlight = signal(props.spotlightDefault ?? false);
  const activeReactions = signal<string[]>(["heart", "style"]);
  const artistCount = props.artistPreviewCount ?? 6;
  const dock = props.spotlightDock ?? "ABOVE_RESTORE";
  const dockAlign =
    dock === "LEFT" ? "flex-start" : dock === "RIGHT" ? "flex-end" : "center";

  const toggleReaction = (id: string) => {
    const cur = activeReactions();
    activeReactions.set(
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );
  };

  return (
    <View style={{ flexDirection: "column", alignItems: "stretch", rowGap: 8 }}>
      <View
        style={{
          flexDirection: horizontal() ? "row" : "column",
          alignItems: horizontal() ? "flex-start" : "center",
          gap: 8,
          padding: 8,
          borderRadius: 16,
          backgroundColor: theme().colors.surfaceContainerHigh,
          minWidth: 0,
        }}
      >
        <View
          style={{
            width: horizontal() ? 180 : 220,
            maxWidth: "100%",
            flexShrink: 1,
            height: 132,
            borderRadius: 14,
            padding: 10,
            backgroundColor: theme().colors.primaryContainer,
            justifyContent: "flex-end",
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onPrimaryContainer, flexShrink: 1 }}>
            主作品预览卡
          </Text>
          <Text style={{ fontSize: 10, color: theme().colors.onPrimaryContainer, opacity: 0.8, flexShrink: 1 }}>
            {horizontal() ? "横向滑动带模式" : "标准瀑布流单卡"}
          </Text>
        </View>
        {horizontal() ? (
          <View
            style={{
              width: 100,
              maxWidth: "100%",
              flexShrink: 1,
              height: 132,
              borderRadius: 14,
              padding: 8,
              backgroundColor: theme().colors.surfaceContainerHighest,
              justifyContent: "flex-end",
              opacity: 0.8,
            }}
          >
            <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
              下一张
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 }}>
        <View style={{ flex: 1, minWidth: 0, alignItems: dockAlign }}>
          <View
            accessibilityLabel="聚光灯浮动工具条预览"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: spotlight()
                ? theme().colors.inverseSurface
                : theme().colors.surfaceContainerHigh,
            }}
          >
            <SettingsGlyph
              name="favorite"
              size={13}
              color={spotlight() ? theme().colors.onInverseSurface : theme().colors.onSurfaceVariant}
            />
            <SettingsGlyph
              name="download"
              size={13}
              color={spotlight() ? theme().colors.onInverseSurface : theme().colors.onSurfaceVariant}
            />
            <SettingsGlyph
              name="fullscreen_exit"
              size={13}
              color={spotlight() ? theme().colors.onInverseSurface : theme().colors.onSurfaceVariant}
            />
          </View>
        </View>
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 10,
            backgroundColor: theme().colors.surfaceContainerHighest,
            flexShrink: 0,
          }}
        >
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
            {spotlight() ? "侧栏收窄" : "详情侧栏"}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
        <Button
          variant={activeReactions().includes("heart") ? "filled" : "tonal"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="切换喜爱反应预览"
          accessibilityState={{ selected: activeReactions().includes("heart") }}
          onPress={() => toggleReaction("heart")}
        >
          {props.showReactionLabels === false ? "♥" : "♥ 喜爱"}
        </Button>
        <Button
          variant={activeReactions().includes("style") ? "filled" : "tonal"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="切换风格反应预览"
          accessibilityState={{ selected: activeReactions().includes("style") }}
          onPress={() => toggleReaction("style")}
        >
          {props.showReactionLabels === false ? "★" : "★ 风格"}
        </Button>
        <View style={{ flex: 1, minWidth: 8 }} />
        <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          {props.showReactionLabels === false ? "纯图标" : "含含义"}
        </Text>
      </View>

      <View
        style={{
          padding: 10,
          borderRadius: 14,
          backgroundColor: theme().colors.surfaceContainer,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          rowGap: 6,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minWidth: 0 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
            推荐画师预览
          </Text>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            {`展示 ${Math.max(1, Math.min(12, artistCount))} 件代表作`}
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
          {Array.from({ length: Math.max(1, Math.min(6, artistCount)) }).map((_, i) => (
            <View
              style={{
                width: 34,
                height: 28,
                borderRadius: 8,
                backgroundColor: i % 2 === 0 ? theme().colors.secondaryContainer : theme().colors.tertiaryContainer,
              }}
            />
          ))}
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Button
          variant={horizontal() ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="切换横向滑动带模式"
          accessibilityState={{ checked: horizontal() }}
          onPress={() => {
            const next = !horizontal();
            horizontal.set(next);
            props.onToggleHorizontal?.(next);
          }}
        >
          {horizontal() ? "横向带：开" : "横向带：关"}
        </Button>
        <Button
          variant={spotlight() ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="切换聚光灯工具条"
          accessibilityState={{ checked: spotlight() }}
          onPress={() => {
            const next = !spotlight();
            spotlight.set(next);
            props.onToggleSpotlight?.(next);
          }}
        >
          {spotlight() ? "聚光灯：开" : "聚光灯：关"}
        </Button>
      </View>
    </View>
  );
}

export function Tree__PtiloCardsLiveStageState_build(
  props: PtiloCardsLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      testID={props.testID ?? "ptilo_settings_cards_live_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 }}>
        <SettingsGlyph name="grid_view" size={16} color={theme().colors.primary} />
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
            插画卡片实时预览台
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            实时预览卡片方向、聚光灯工具条、评价轮盘与推荐画师条
          </Text>
        </View>
      </View>
      <Tree__PtiloCardsLiveStageState__buildMainFeedStage {...props} />
    </View>
  );
}
