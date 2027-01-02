// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_control_widgets.dart
import { signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { Tree_PtiloMeWidgetCardShell_build } from "./ptilo_me_widgets";

const MOTION_CATEGORIES = [
  "形变",
  "容器",
  "手势",
  "转场",
  "自适应",
  "微交互",
  "规范",
] as const;

export function Tree_MeCardStyleWidget_build(props: {
  readonly layout?: () => "masonry" | "grid" | "list";
  readonly onLayoutChange?: (next: "masonry" | "grid" | "list") => void;
}) {
  const local = signal<"masonry" | "grid" | "list">("masonry");
  const cur = () => (props.layout ? props.layout() : local());
  const set = (v: "masonry" | "grid" | "list") => {
    local.set(v);
    props.onLayoutChange?.(v);
  };

  return (
    <Tree_PtiloMeWidgetCardShell_build title={() => "卡片与布局"}>
      <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="卡片与布局切换">
        <ButtonGroupItem label="瀑布流" selected={cur() === "masonry"} onPress={() => set("masonry")} />
        <ButtonGroupItem label="网格" selected={cur() === "grid"} onPress={() => set("grid")} />
        <ButtonGroupItem label="列表" selected={cur() === "list"} onPress={() => set("list")} />
      </ButtonGroup>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

export function Tree_MeAppearanceWidget_build(props: {
  readonly themeMode?: () => VenireThemeMode;
  readonly isDark?: () => boolean;
  readonly onThemeModeChange?: (mode: VenireThemeMode) => void;
  readonly onToggleDark?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const mode = () => (props.themeMode ? props.themeMode() : theme().mode);
  const dark = () => (props.isDark ? props.isDark() : theme().isDark);

  return (
    <Tree_PtiloMeWidgetCardShell_build title={() => "外观主题"}>
      <View class="flex-row flex-wrap items-center gap-[8px]">
        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="外观主题切换">
          <ButtonGroupItem
            label="能量主题"
            selected={mode() === "energy"}
            onPress={() => props.onThemeModeChange?.("energy")}
          />
          <ButtonGroupItem
            label="柔和主题"
            selected={mode() === "calm_m3e"}
            onPress={() => props.onThemeModeChange?.("calm_m3e")}
          />
          <ButtonGroupItem
            label="余韵"
            selected={mode() === "yoin"}
            onPress={() => props.onThemeModeChange?.("yoin")}
          />
        </ButtonGroup>
        <Button
          variant="tonal"
          size="sm"
          label={dark() ? "切换浅色" : "切换深色"}
          onPress={props.onToggleDark}
        />
      </View>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

export function Tree_MeDockNavWidget_build(props: {
  readonly sidebarExpanded?: () => boolean;
  readonly labelMode?: () => "always" | "selected" | "icon";
  readonly onToggleSidebar?: () => void;
  readonly onLabelModeChange?: (mode: "always" | "selected" | "icon") => void;
}) {
  const expanded = () => (props.sidebarExpanded ? props.sidebarExpanded() : true);
  const local = signal<"always" | "selected" | "icon">("always");
  const cur = () => (props.labelMode ? props.labelMode() : local());
  const set = (v: "always" | "selected" | "icon") => {
    local.set(v);
    props.onLabelModeChange?.(v);
  };

  return (
    <Tree_PtiloMeWidgetCardShell_build
      title={() => `Venire 侧栏 · ${expanded() ? "展开" : "收起"}`}
      trailing={
        <Button
          variant="text"
          size="sm"
          label={expanded() ? "收起" : "展开"}
          onPress={props.onToggleSidebar}
        />
      }
    >
      <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="导航标签显示模式">
        <ButtonGroupItem label="始终显示" selected={cur() === "always"} onPress={() => set("always")} />
        <ButtonGroupItem label="仅选中" selected={cur() === "selected"} onPress={() => set("selected")} />
        <ButtonGroupItem label="纯图标" selected={cur() === "icon"} onPress={() => set("icon")} />
      </ButtonGroup>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

export function Tree_MeSystemQuickWidget_build(props: {
  readonly onOpenSettings?: () => void;
  readonly onClearCache?: () => void;
}) {
  return (
    <Tree_PtiloMeWidgetCardShell_build title={() => "系统快捷操作"}>
      <View class="flex-row flex-wrap gap-[8px]">
        <Button variant="tonal" size="sm" label="打开设置" onPress={props.onOpenSettings} />
        <Button variant="outlined" size="sm" label="清理缓存" onPress={props.onClearCache} />
      </View>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

export function Tree__PtiloMotionShowcaseViewState__buildDemoBody(props: {
  readonly activeCategory: () => string;
  readonly replayTick: () => number;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      class="rounded-[16px] p-[14px]"
      style={{ backgroundColor: colors().surfaceContainerHigh }}
    >
      <Text class="text-[14px] font-semibold" style={{ color: colors().onSurface }}>
        {`${props.activeCategory()} 动效演示`}
      </Text>
      <Text class="text-[12px] mt-[4px]" style={{ color: colors().onSurfaceVariant }}>
        {`重播计数：${props.replayTick()}`}
      </Text>
    </View>
  );
}

export function Tree__PtiloMotionShowcaseViewState_build(props: {
  readonly onReplay?: () => void;
}) {
  const active = signal<string>(MOTION_CATEGORIES[0]);
  const replayTick = signal(0);

  return (
    <Tree_PtiloMeWidgetCardShell_build
      title={() => "动效展示"}
      trailing={
        <Button
          variant="tonal"
          size="sm"
          label="重播"
          onPress={() => {
            replayTick.set(replayTick() + 1);
            props.onReplay?.();
          }}
        />
      }
    >
      <View class="flex-col gap-[10px]">
        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="动效分类切换">
          {MOTION_CATEGORIES.map((cat) => (
            <ButtonGroupItem
              label={cat}
              selected={active() === cat}
              onPress={() => active.set(cat)}
            />
          ))}
        </ButtonGroup>
        <Tree__PtiloMotionShowcaseViewState__buildDemoBody
          activeCategory={active}
          replayTick={replayTick}
        />
      </View>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

export function Tree_PtiloDownloadTaskCard_build(props: {
  readonly title: () => string;
  readonly progress: () => number;
  readonly statusText?: () => string;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const pct = () => Math.max(0, Math.min(1, props.progress()));

  return (
    <View
      role="button"
      accessibilityLabel={props.title()}
      accessibilityState={{ disabled: !props.onPress }}
      onPress={props.onPress}
      class="w-full rounded-[16px] p-[12px]"
      style={{
        backgroundColor: colors().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between gap-[8px]">
        <Text class="flex-1 min-w-0 text-[13px] font-semibold truncate" style={{ color: colors().onSurface }}>
          {props.title()}
        </Text>
        <Text class="text-[11px] shrink-0" style={{ color: colors().onSurfaceVariant }}>
          {props.statusText ? props.statusText() : `${Math.round(pct() * 100)}%`}
        </Text>
      </View>
      <View
        class="w-full h-[4px] rounded-full mt-[8px] overflow-hidden"
        style={{ backgroundColor: colors().surfaceContainerHighest }}
      >
        <View
          class="h-full rounded-full"
          style={{
            width: `${Math.round(pct() * 100)}%`,
            backgroundColor: colors().primary,
          }}
        />
      </View>
    </View>
  );
}
