/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_spotlight_nav_stage.dart`.
 *
 * Spotlight toolbar preview stage and navigation chrome mini-dock preview stage.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function Tree__PtiloSpotlightPreviewStageState_build_buildToolbarPill(
  props: { readonly label?: string; readonly active?: boolean; readonly onPress?: () => void } = {},
): JSX.Element {
  return (
    <Button
      variant={props.active ? "filled" : "tonal"}
      size="extraSmall"
      shape="round"
      onPress={() => props.onPress?.()}
    >
      {props.label ?? "工具栏"}
    </Button>
  );
}

export function Tree__PtiloSpotlightPreviewStageState_build(
  props: { readonly testID?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const activePill = signal<"search" | "filter" | "sort">("search");

  return (
    <View
      testID={props.testID ?? "ptilo_settings_spotlight_preview_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
        聚焦工具栏预览
      </Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Tree__PtiloSpotlightPreviewStageState_build_buildToolbarPill
          label="搜索"
          active={activePill() === "search"}
          onPress={() => activePill.set("search")}
        />
        <Tree__PtiloSpotlightPreviewStageState_build_buildToolbarPill
          label="筛选"
          active={activePill() === "filter"}
          onPress={() => activePill.set("filter")}
        />
        <Tree__PtiloSpotlightPreviewStageState_build_buildToolbarPill
          label="排序"
          active={activePill() === "sort"}
          onPress={() => activePill.set("sort")}
        />
      </View>
    </View>
  );
}

export function Tree__PtiloNavigationChromeStageState__miniDockItem(
  props: { readonly label?: string; readonly selected?: boolean; readonly onPress?: () => void } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: props.selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHigh,
      }}
    >
      <Button
        variant={props.selected ? "filled" : "text"}
        size="extraSmall"
        shape="round"
        onPress={() => props.onPress?.()}
      >
        {props.label ?? "导航"}
      </Button>
    </View>
  );
}

export function Tree__PtiloNavigationChromeStageState_build(
  props: { readonly testID?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const activeTab = signal<"home" | "discover" | "me">("home");

  return (
    <View
      testID={props.testID ?? "ptilo_settings_navigation_chrome_stage"}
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
        导航栏与悬浮底栏预览
      </Text>
      <View style={{ flexDirection: "row", justifyContent: "space-around", gap: 6 }}>
        <Tree__PtiloNavigationChromeStageState__miniDockItem
          label="首页"
          selected={activeTab() === "home"}
          onPress={() => activeTab.set("home")}
        />
        <Tree__PtiloNavigationChromeStageState__miniDockItem
          label="发现"
          selected={activeTab() === "discover"}
          onPress={() => activeTab.set("discover")}
        />
        <Tree__PtiloNavigationChromeStageState__miniDockItem
          label="我的"
          selected={activeTab() === "me"}
          onPress={() => activeTab.set("me")}
        />
      </View>
    </View>
  );
}
