/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_spotlight_nav_stage.dart`.
 *
 * Spotlight toolbar preview stage and navigation chrome mini-dock preview stage.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

const SPOTLIGHT_PILL_LABELS: Record<"search" | "filter" | "sort", string> = {
  search: "搜索",
  filter: "筛选",
  sort: "排序",
};

const MINI_DOCK_LABELS: Record<"home" | "discover" | "me", string> = {
  home: "首页",
  discover: "发现",
  me: "我的",
};

export function Tree__PtiloSpotlightPreviewStageState_build_buildToolbarPill(
  props: { readonly label?: string; readonly active?: boolean; readonly onPress?: () => void } = {},
): JSX.Element {
  const label = props.label ?? "工具栏";
  return (
    <Button
      variant={props.active ? "filled" : "tonal"}
      size="extraSmall"
      shape="round"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(props.active) }}
      onPress={() => props.onPress?.()}
    >
      {label}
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
      accessibilityLabel="聚焦工具栏预览"
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <Text
          style={{
            fontSize: 15,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          聚焦工具栏预览
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          {`当前：${SPOTLIGHT_PILL_LABELS[activePill()]}`}
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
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
  const label = props.label ?? "导航";
  const selected = Boolean(props.selected);

  return (
    <View
      style={{
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
      }}
    >
      <Button
        variant={selected ? "tonal" : "text"}
        size="extraSmall"
        shape="round"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        onPress={() => props.onPress?.()}
      >
        {label}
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
      accessibilityLabel="导航栏与悬浮底栏预览"
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <Text
          style={{
            fontSize: 15,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          导航栏与悬浮底栏预览
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          {`当前：${MINI_DOCK_LABELS[activeTab()]}`}
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around", gap: 6 }}>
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
