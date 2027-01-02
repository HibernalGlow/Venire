/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_ai_translate_live_stage.dart`.
 *
 * Translation & AI live preview stage uniting cloud engine, bilingual display
 * mode, AI filtering toggle, model download mirror, offline models, and tag
 * dictionary quick chips.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree_PtiloAiTranslateStageCanvas_build } from "./ptilo_settings_ai_translate_stage_canvas";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface StagePresetQuickChipProps {
  readonly scope?: Scope;
  readonly label?: string;
  readonly installed?: boolean;
  readonly hasUpdate?: boolean;
  readonly syncing?: boolean;
  readonly onPress?: () => void;
}

export function Tree__StagePresetQuickChip_build(
  props: StagePresetQuickChipProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const hasUpdate = props.hasUpdate ?? false;
  const installed = props.installed ?? false;
  const syncing = props.syncing ?? false;
  const chipLabel = props.label ?? "Pixiv 中文";
  const bg = hasUpdate
    ? theme().colors.tertiaryContainer
    : installed
      ? theme().colors.primaryContainer
      : theme().colors.surfaceContainerHigh;
  const fg = hasUpdate
    ? theme().colors.onTertiaryContainer
    : installed
      ? theme().colors.onPrimaryContainer
      : theme().colors.onSurfaceVariant;
  const statusText = syncing ? "同步中" : hasUpdate ? "可更新" : installed ? "已安装" : "未安装";

  return (
    <View
      role="button"
      accessibilityLabel={`${chipLabel}，${statusText}`}
      accessibilityState={{ selected: installed, busy: syncing }}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 9,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: bg,
        flexShrink: 1,
      }}
    >
      <SettingsGlyph
        name={syncing ? "downloading" : hasUpdate ? "upgrade" : installed ? "check_circle" : "download"}
        size={13}
        color={fg}
      />
      <Text style={{ fontSize: 11, fontWeight: "700", color: fg, flexShrink: 1 }}>
        {chipLabel}
      </Text>
    </View>
  );
}

export function Tree__PtiloAiTranslateLiveStageState__openDictionaryWorkbench(props: {
  readonly scope?: Scope;
  readonly onClose?: () => void;
  readonly children?: JSX.Element;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surface,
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
        }}
      >
        <Text
          style={{
            flex: 1,
            minWidth: 0,
            flexShrink: 1,
            fontSize: 15,
            fontWeight: "800",
            color: theme().colors.onSurface,
          }}
        >
          多站点标签词典工作台
        </Text>
        {props.onClose ? (
          <Button
            variant="text"
            size="extraSmall"
            shape="round"
            accessibilityLabel="关闭多站点标签词典工作台"
            onPress={props.onClose}
          >
            关闭
          </Button>
        ) : null}
      </View>
      {props.children ?? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          管理 Pixiv、Danbooru、Wiki 跨站与别名词典同步。
        </Text>
      )}
    </View>
  );
}

export type StageModelMirror = "DIRECT" | "GH_PROXY" | "GHFAST";
export type StageDisplayMode = "translatedOnly" | "originalOnly" | "translatedAbove" | "translatedBelow";

export function Tree__PtiloAiTranslateLiveStageState_build(props: {
  readonly scope?: Scope;
  readonly onOpenWorkbench?: () => void;
  readonly onOpenRouteEditor?: () => void;
  readonly displayMode?: StageDisplayMode;
  readonly onDisplayModeChange?: (mode: StageDisplayMode) => void;
  readonly excludeAi?: boolean;
  readonly onExcludeAiChange?: (exclude: boolean) => void;
  readonly modelMirror?: StageModelMirror;
  readonly onModelMirrorChange?: (mirror: StageModelMirror) => void;
  readonly dictChipLabel?: string;
  readonly totalPresets?: number;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const localMirror = signal<StageModelMirror>("DIRECT");
  const localHideAi = signal(false);
  const localDisplayMode = signal<StageDisplayMode>("translatedBelow");
  const showWorkbench = signal(false);

  const mirror = () => props.modelMirror ?? localMirror();
  const hideAi = () => props.excludeAi ?? localHideAi();
  const displayMode = () => props.displayMode ?? localDisplayMode();
  const setMirror = (value: StageModelMirror) => {
    if (props.onModelMirrorChange) props.onModelMirrorChange(value);
    else localMirror.set(value);
  };
  const setHideAi = (value: boolean) => {
    if (props.onExcludeAiChange) props.onExcludeAiChange(value);
    else localHideAi.set(value);
  };
  const setDisplayMode = (value: StageDisplayMode) => {
    if (props.onDisplayModeChange) props.onDisplayModeChange(value);
    else localDisplayMode.set(value);
  };

  return (
    <View
      testID={props.testID ?? "ptilo_settings_ai_translate_live_stage"}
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
        <SettingsGlyph name="auto_awesome" size={16} color={theme().colors.primary} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
            翻译与 AI 实时舞台
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            云端引擎、双语译文、离线模型与多站点标签词典联动预览
          </Text>
        </View>
      </View>

      <Tree_PtiloAiTranslateStageCanvas_build
        modelMirror={mirror()}
        excludeAi={hideAi()}
        transEnabled={displayMode() !== "originalOnly"}
        bilingualMode={displayMode()}
        dictChipLabel={props.dictChipLabel ?? "词典 2/4"}
        totalPresets={props.totalPresets ?? 4}
      />

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
          双语显示方式
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {([
            ["translatedBelow", "原文上译文下"],
            ["translatedAbove", "译文上原文下"],
            ["translatedOnly", "仅译文"],
            ["originalOnly", "仅原文"],
          ] as const).map(([value, label]) => (
            <Button
              variant={displayMode() === value ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={`双语显示方式：${label}`}
              accessibilityState={{ selected: displayMode() === value }}
              onPress={() => setDisplayMode(value)}
            >
              {label}
            </Button>
          ))}
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          style={{
            flex: 1,
            minWidth: 0,
            flexShrink: 1,
            fontSize: 13,
            fontWeight: "600",
            color: theme().colors.onSurface,
          }}
        >
          原地过滤 AI 生成作品
        </Text>
        <Switch
          checked={hideAi()}
          accessibilityLabel="原地过滤 AI 生成作品"
          accessibilityState={{ checked: hideAi() }}
          onChange={(v: boolean) => setHideAi(v)}
        />
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
          模型下载加速线路
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {([
            ["DIRECT", "直连"],
            ["GH_PROXY", "gh-proxy"],
            ["GHFAST", "ghfast"],
          ] as const).map(([value, label]) => (
            <Button
              variant={mirror() === value ? "tonal" : "outlined"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={`模型下载加速线路：${label}`}
              accessibilityState={{ selected: mirror() === value }}
              onPress={() => setMirror(value)}
            >
              {label}
            </Button>
          ))}
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
          多站点标签词典
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Tree__StagePresetQuickChip_build label="Pixiv 中文" installed />
          <Tree__StagePresetQuickChip_build label="Danbooru 中文" installed />
          <Tree__StagePresetQuickChip_build label="Wiki 跨站" />
          <Tree__StagePresetQuickChip_build label="别名词典" hasUpdate />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Button
            variant="filled"
            size="extraSmall"
            shape="round"
            accessibilityLabel={showWorkbench() ? "收起词典工作台" : "打开词典工作台"}
            accessibilityState={{ expanded: showWorkbench() }}
            onPress={() => {
              showWorkbench.set(!showWorkbench());
              props.onOpenWorkbench?.();
            }}
          >
            词典工作台
          </Button>
          {props.onOpenRouteEditor ? (
            <Button
              variant="tonal"
              size="extraSmall"
              shape="round"
              testID="ptilo_settings_ai_translate_open_route_editor"
              accessibilityLabel="配置翻译路由"
              onPress={props.onOpenRouteEditor}
            >
              配置翻译路由
            </Button>
          ) : null}
        </View>
      </View>

      {showWorkbench() ? (
        <Tree__PtiloAiTranslateLiveStageState__openDictionaryWorkbench
          onClose={() => showWorkbench.set(false)}
        />
      ) : null}
    </View>
  );
}
