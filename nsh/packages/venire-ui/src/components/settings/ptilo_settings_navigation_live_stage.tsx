/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_navigation_live_stage.dart`.
 *
 * Navigation & Dock live preview stage reusing mini wireframe glyphs from
 * `ptilo_settings_navigation_glyphs`.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__MiniBubblePlacementGlyph_build,
  Tree__MiniDockMorphGlyph_build,
  Tree__MiniStageStyleGlyph_build,
  Tree__MiniWorkspaceEntryGlyph_build,
  type PtiloDockStyleMode,
  type PtiloMobileBubblePlacementMode,
  type PtiloStageStyleMode,
  type PtiloWorkspaceEntryPlacementMode,
} from "./ptilo_settings_navigation_glyphs";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export function Tree__PtiloNavigationLiveStageState__buildWorkspaceEntryOptions(props: {
  readonly scope?: Scope;
  readonly mobile?: boolean;
  readonly selected?: PtiloWorkspaceEntryPlacementMode;
  readonly onSelect?: (placement: PtiloWorkspaceEntryPlacementMode) => void;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const current = signal<PtiloWorkspaceEntryPlacementMode>(props.selected ?? "both");
  const isMobile = props.mobile ?? false;
  const options: ReadonlyArray<readonly [PtiloWorkspaceEntryPlacementMode, string]> = [
    ["headerOnly", isMobile ? "左上标签" : "侧栏头部"],
    ["dockOnly", isMobile ? "底栏右侧" : "右下角"],
    ["both", "两者"],
  ];

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {options.map(([mode, label]) => {
        const selected = current() === mode;
        return (
          <View
            key={mode}
            role="button"
            accessibilityLabel={`工作空间入口摆位：${label}`}
            accessibilityState={{ selected }}
            onPress={() => {
              current.set(mode);
              props.onSelect?.(mode);
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 12,
              backgroundColor: selected
                ? theme().colors.primaryContainer
                : theme().colors.surfaceContainer,
              borderWidth: 1,
              borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
            }}
          >
            <Tree__MiniWorkspaceEntryGlyph_build placement={mode} selected={selected} />
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                flexShrink: 1,
                color: selected ? theme().colors.onPrimaryContainer : theme().colors.onSurface,
              }}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function Tree__PtiloNavigationLiveStageState__buildStage(props: {
  readonly scope?: Scope;
  readonly dockStyle?: PtiloDockStyleMode;
  readonly bubblePlacement?: PtiloMobileBubblePlacementMode;
  readonly stageStyle?: PtiloStageStyleMode;
  readonly quickReviewInBubble?: boolean;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const dockStyle = props.dockStyle ?? "floatingBottom";
  const isSideRail = dockStyle === "sideRail";
  const isDocked = dockStyle === "dockedBottom";

  return (
    <View
      accessibilityLabel="导航布局实时预览画布"
      style={{
        height: 128,
        padding: 10,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainer,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        flexDirection: isSideRail ? "row" : "column",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      {isSideRail ? (
        <View
          style={{
            width: 52,
            flexShrink: 0,
            borderRadius: 12,
            backgroundColor: theme().colors.surfaceContainerHigh,
            alignItems: "center",
            justifyContent: "space-evenly",
            paddingVertical: 6,
            paddingHorizontal: 4,
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: "700", color: theme().colors.primary, flexShrink: 1 }}>推荐</Text>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>发现</Text>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>关注</Text>
        </View>
      ) : null}

      <View style={{ flex: 1, minWidth: 0, flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0, borderRadius: 12, backgroundColor: theme().colors.primaryContainer }} />
        <View style={{ flex: 1, minWidth: 0, borderRadius: 12, backgroundColor: theme().colors.secondaryContainer }} />
      </View>

      {!isSideRail ? (
        <View
          style={{
            alignSelf: isDocked ? "stretch" : "center",
            maxWidth: "100%",
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            paddingHorizontal: 14,
            paddingVertical: 6,
            borderRadius: isDocked ? 10 : 999,
            backgroundColor: theme().colors.surfaceContainerHigh,
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: "800", color: theme().colors.primary, flexShrink: 1 }}>推荐</Text>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>发现</Text>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>关注</Text>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>我</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Tree__PtiloNavigationLiveStageState_build(props: {
  readonly scope?: Scope;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const dockStyle = signal<PtiloDockStyleMode>("floatingBottom");
  const bubblePlacement = signal<PtiloMobileBubblePlacementMode>("floatingAboveDock");
  const stageStyle = signal<PtiloStageStyleMode>("floating");
  const compactTopBar = signal(false);
  const predictiveBack = signal(true);

  return (
    <View
      testID={props.testID ?? "ptilo_settings_navigation_live_stage"}
      accessibilityLabel="导航与 Dock 实时预览舞台"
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
        <SettingsGlyph name="dock" size={16} color={theme().colors.primary} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
            导航与 Dock 实时舞台
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            切换 Dock 形态、工作区入口摆位与气泡风格
          </Text>
        </View>
      </View>

      <Tree__PtiloNavigationLiveStageState__buildStage
        dockStyle={dockStyle()}
        bubblePlacement={bubblePlacement()}
        stageStyle={stageStyle()}
      />

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          Dock 与侧栏形态
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {([
            ["floatingBottom", "悬浮胶囊"],
            ["dockedBottom", "底部通栏"],
            ["sideRail", "侧边栏"],
          ] as const).map(([mode, label]) => {
            const selected = dockStyle() === mode;
            return (
              <View
                key={mode}
                role="button"
                accessibilityLabel={`切换 Dock 形态：${label}`}
                accessibilityState={{ selected }}
                onPress={() => dockStyle.set(mode)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: selected ? theme().colors.primaryContainer : theme().colors.surfaceContainer,
                  borderWidth: 1,
                  borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
                }}
              >
                <Tree__MiniDockMorphGlyph_build style={mode} selected={selected} />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    flexShrink: 1,
                    color: selected ? theme().colors.onPrimaryContainer : theme().colors.onSurface,
                  }}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          气泡位置与舞台风格
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          {([
            ["inTopBar", "顶栏"],
            ["inBottomDock", "底栏"],
            ["floatingAboveDock", "悬浮"],
          ] as const).map(([mode, label]) => {
            const selected = bubblePlacement() === mode;
            return (
              <Button
                key={mode}
                variant={selected ? "tonal" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel={`切换气泡位置：${label}`}
                accessibilityState={{ selected }}
                onPress={() => bubblePlacement.set(mode)}
              >
                {label}
              </Button>
            );
          })}
          <Tree__MiniBubblePlacementGlyph_build placement={bubblePlacement()} selected />
          <Tree__MiniStageStyleGlyph_build mode={stageStyle()} selected />
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          工作空间入口摆位（桌面端）
        </Text>
        <Tree__PtiloNavigationLiveStageState__buildWorkspaceEntryOptions />
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
          紧凑顶栏
        </Text>
        <Switch
          checked={compactTopBar()}
          accessibilityLabel="切换紧凑顶栏"
          accessibilityState={{ checked: compactTopBar() }}
          onChange={(v: boolean) => compactTopBar.set(v)}
        />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
          预测性返回
        </Text>
        <Switch
          checked={predictiveBack()}
          accessibilityLabel="切换预测性返回"
          accessibilityState={{ checked: predictiveBack() }}
          onChange={(v: boolean) => predictiveBack.set(v)}
        />
      </View>
    </View>
  );
}
