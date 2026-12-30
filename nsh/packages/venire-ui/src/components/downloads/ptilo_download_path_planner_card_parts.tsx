// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_path_planner_card.dart

import { Each, Input, Pressable, Show, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  ActionPill,
  ComposerTokenChip,
  K_PTILO_PATH_PRESETS,
  K_PTILO_PATH_VARIABLES,
  PresetPillButton,
  PreviewSegmentPill,
  SeparatorPaletteChip,
  VariablePaletteChip,
  type PtiloPathToken,
  type PtiloPathTokenKind,
} from "./ptilo_download_path_planner_widgets";

export const K_PTILO_DEFAULT_PATH_TEMPLATE = "{source}/{artist}/{id}_{page}.{ext}";

export interface PtiloPathPreviewParts {
  readonly folders: readonly string[];
  readonly fileName: string;
}

export function buildPtiloPathPreview(template: string): PtiloPathPreviewParts {
  const sample = template
    .replaceAll("{source}", "pixiv")
    .replaceAll("{artist}", "artist_name")
    .replaceAll("{title}", "sample_work")
    .replaceAll("{id}", "12345678")
    .replaceAll("{page}", "0")
    .replaceAll("{date}", "2026-12-28")
    .replaceAll("{ext}", "png");
  const segments = sample.split("/").filter((s) => s.length > 0);
  if (segments.length === 0) return { folders: [], fileName: "12345678_0.png" };
  return { folders: segments.slice(0, -1), fileName: segments[segments.length - 1] ?? "12345678_0.png" };
}

export function Tree__PtiloDownloadPathPlannerCardState__showCustomTextDialog(props: {
  readonly isEdit?: boolean;
  readonly value?: string | (() => string);
  readonly onChange?: (value: string) => void;
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const val = () => (typeof props.value === "function" ? props.value() : (props.value ?? ""));
  return (
    <Card variant="filled" radius={20} containerColor={theme().scheme.surfaceContainerHigh}>
      <View style={{ padding: 14, flexDirection: "column", gap: 10 }}>
        <Text style={() => ({ fontSize: 14, fontWeight: "800", flexShrink: 1, color: theme().scheme.onSurface })}>
          {props.isEdit ? "编辑固定文本" : "插入固定文本"}
        </Text>
        <View style={() => ({ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: theme().scheme.surfaceContainerLowest })}>
          <Input
            value={val}
            placeholder="例如：p、[Pixiv]、_原图"
            accessibilityLabel={props.isEdit ? "编辑固定文本内容" : "输入固定文本内容"}
            onChange={(next) => props.onChange?.(next)}
          />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 }}>
          <Pressable
            role="button"
            accessibilityLabel="取消"
            accessibilityState={{ disabled: false }}
            onPress={() => props.onCancel?.()}
            style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}
          >
            <Text style={() => ({ fontSize: 12, fontWeight: "700", flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>取消</Text>
          </Pressable>
          <Pressable
            role="button"
            accessibilityLabel={props.isEdit ? "确认保存固定文本" : "确认插入固定文本"}
            accessibilityState={{ disabled: false }}
            onPress={() => props.onConfirm?.()}
            style={() => ({ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: theme().scheme.primary })}
          >
            <Text style={() => ({ fontSize: 12, fontWeight: "700", flexShrink: 1, color: theme().scheme.onPrimary })}>确定</Text>
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildHeader(props: {
  readonly isPhone?: boolean;
  readonly hasUnsavedChanges?: boolean | (() => boolean);
  readonly showRawEditor?: boolean | (() => boolean);
  readonly onToggleRaw?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const dirty = () => (typeof props.hasUnsavedChanges === "function" ? props.hasUnsavedChanges() : Boolean(props.hasUnsavedChanges));
  const rawOpen = () => (typeof props.showRawEditor === "function" ? props.showRawEditor() : Boolean(props.showRawEditor));
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
      <View
        style={() => ({
          width: props.isPhone ? 36 : 40,
          height: props.isPhone ? 36 : 40,
          borderRadius: 14,
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().scheme.primaryContainer,
        })}
      >
        <DownloadGlyph name="sliders" size={18} color={() => theme().scheme.onPrimaryContainer} />
      </View>
      <View style={{ flex: 1, minWidth: 0, flexDirection: "column", gap: 3 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <Text style={() => ({ fontSize: 16, fontWeight: "800", flexShrink: 1, color: theme().scheme.onSurface })}>下载路径规划器</Text>
          <Badge
            inline
            label={() => (dirty() ? "未应用" : "已生效")}
            containerColor={dirty() ? theme().scheme.tertiaryContainer : theme().scheme.secondaryContainer}
            contentColor={dirty() ? theme().scheme.onTertiaryContainer : theme().scheme.onSecondaryContainer}
          />
        </View>
        <Text style={() => ({ fontSize: 12, flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>
          点选变量标签即可拼接目录与文件名，移动端无需手敲花括号
        </Text>
      </View>
      <Pressable
        role="button"
        accessibilityLabel={() => (rawOpen() ? "收起模板源码编辑" : "展开模板源码编辑")}
        accessibilityState={() => ({ expanded: rawOpen(), selected: rawOpen() })}
        onPress={() => props.onToggleRaw?.()}
        style={() => ({
          flexShrink: 0,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: rawOpen() ? theme().scheme.primaryContainer : theme().scheme.surfaceContainerHigh,
        })}
      >
        <Text style={() => ({ fontSize: 11, fontWeight: "700", flexShrink: 1, color: rawOpen() ? theme().scheme.onPrimaryContainer : theme().scheme.onSurfaceVariant })}>
          源码
        </Text>
      </Pressable>
    </View>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildLivePreviewPanel(props: {
  readonly template?: string | (() => string);
}) {
  const theme = useVenireExpressiveTheme();
  const tpl = () => (typeof props.template === "function" ? props.template() : (props.template ?? K_PTILO_DEFAULT_PATH_TEMPLATE));
  const preview = () => buildPtiloPathPreview(tpl());
  return (
    <View style={() => ({ padding: 12, borderRadius: 18, backgroundColor: theme().scheme.surfaceContainerHigh, flexDirection: "column", gap: 8 })}>
      <Text style={() => ({ fontSize: 11, fontWeight: "800", flexShrink: 1, color: theme().scheme.primary })}>实时落盘路径预览</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 5 }}>
        <PreviewSegmentPill
          icon="storage"
          label="下载目录"
          backgroundColor={() => theme().scheme.surfaceContainerHighest}
          color={() => theme().scheme.onSurfaceVariant}
        />
        <Each of={() => preview().folders} key={(folder, idx) => `${idx}:${folder}`}>
          {(folder) => (
            <PreviewSegmentPill
              icon="layers"
              label={folder}
              backgroundColor={() => theme().scheme.secondaryContainer}
              color={() => theme().scheme.onSecondaryContainer}
            />
          )}
        </Each>
        <PreviewSegmentPill
          icon="image"
          label={preview().fileName}
          backgroundColor={() => theme().scheme.primaryContainer}
          color={() => theme().scheme.onPrimaryContainer}
          bold
        />
      </View>
    </View>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildPresetStrip(props: {
  readonly currentTemplate?: string | (() => string);
  readonly onSelectPreset?: (template: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const current = () => (typeof props.currentTemplate === "function" ? props.currentTemplate() : (props.currentTemplate ?? "")).trim();
  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <Text style={() => ({ fontSize: 11, fontWeight: "700", flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>快捷预设</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each of={K_PTILO_PATH_PRESETS} key={(preset) => preset.id}>
          {(preset) => (
            <PresetPillButton preset={preset} selected={() => current() === preset.template} onPress={() => props.onSelectPreset?.(preset.template)} />
          )}
        </Each>
      </View>
    </View>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildComposerCanvas(props: {
  readonly tokens?: readonly PtiloPathToken[] | (() => readonly PtiloPathToken[]);
  readonly selectedIndex?: number | null | (() => number | null);
  readonly onSelectToken?: (index: number) => void;
  readonly onDeleteToken?: (index: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const list = () => (typeof props.tokens === "function" ? props.tokens() : (props.tokens ?? []));
  const sel = () => (typeof props.selectedIndex === "function" ? props.selectedIndex() : (props.selectedIndex ?? null));
  return (
    <View style={() => ({ padding: 12, borderRadius: 18, backgroundColor: theme().scheme.surfaceContainerLowest, flexDirection: "column", gap: 8 })}>
      <Text style={() => ({ fontSize: 12, fontWeight: "800", flexShrink: 1, color: theme().scheme.onSurface })}>路径结构编排</Text>
      <Show
        when={() => list().length > 0}
        fallback={
          <Text style={() => ({ fontSize: 12, flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>
            暂无路径标签，请点击下方变量或快捷预设开始组合
          </Text>
        }
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={list} key={(tok) => tok.id}>
            {(tok, idx) => (
              <ComposerTokenChip
                token={tok}
                selected={() => sel() === idx()}
                onPress={() => props.onSelectToken?.(idx())}
                onDelete={() => props.onDeleteToken?.(idx())}
              />
            )}
          </Each>
        </View>
      </Show>
    </View>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildSelectedActionBar(props: {
  readonly canMoveLeft?: boolean;
  readonly canMoveRight?: boolean;
  readonly isLiteral?: boolean;
  readonly onMoveLeft?: () => void;
  readonly onMoveRight?: () => void;
  readonly onInsertFolderBefore?: () => void;
  readonly onEditLiteral?: () => void;
  readonly onDelete?: () => void;
  readonly onDone?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={() => ({ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 16, backgroundColor: theme().scheme.primaryContainer, flexDirection: "row", flexWrap: "wrap", gap: 6 })}>
      <ActionPill icon="sliders" label="左移" enabled={props.canMoveLeft} onPress={props.onMoveLeft} />
      <ActionPill icon="sliders" label="右移" enabled={props.canMoveRight} onPress={props.onMoveRight} />
      <ActionPill icon="storage" label="前插 /" onPress={props.onInsertFolderBefore} />
      <Show when={() => Boolean(props.isLiteral)}>
        <ActionPill icon="sliders" label="编辑" onPress={props.onEditLiteral} />
      </Show>
      <ActionPill icon="trash" label="删除" destructive onPress={props.onDelete} />
      <ActionPill icon="check" label="完成" onPress={props.onDone} />
    </View>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildVariablePalette(props: {
  readonly compact?: boolean;
  readonly onInsertVariable?: (raw: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <Text style={() => ({ fontSize: 11, fontWeight: "700", flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>点击添加变量标签</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each of={K_PTILO_PATH_VARIABLES} key={(spec) => spec.raw}>
          {(spec) => (
            <VariablePaletteChip spec={spec} compact={props.compact} onPress={() => props.onInsertVariable?.(spec.raw)} />
          )}
        </Each>
      </View>
    </View>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildSeparatorPalette(props: {
  readonly onInsertSeparator?: (kind: PtiloPathTokenKind, raw: string) => void;
  readonly onOpenCustomText?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <Text style={() => ({ fontSize: 11, fontWeight: "700", flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>目录层级与连接符</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <SeparatorPaletteChip icon="storage" label="分目录 /" emphasized onPress={() => props.onInsertSeparator?.("folder", "/")} />
        <SeparatorPaletteChip label="_" onPress={() => props.onInsertSeparator?.("separator", "_")} />
        <SeparatorPaletteChip label="-" onPress={() => props.onInsertSeparator?.("separator", "-")} />
        <SeparatorPaletteChip label="." onPress={() => props.onInsertSeparator?.("separator", ".")} />
        <SeparatorPaletteChip label="p" onPress={() => props.onInsertSeparator?.("literal", "p")} />
        <SeparatorPaletteChip icon="sliders" label="自定义文本" onPress={() => props.onOpenCustomText?.()} />
      </View>
    </View>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildRawTemplateEditor(props: {
  readonly value?: string | (() => string);
  readonly onChange?: (value: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const val = () => (typeof props.value === "function" ? props.value() : (props.value ?? ""));
  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <Text style={() => ({ fontSize: 11, flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>
        模板源码（高级：支持补零 {"{page:000}"} 与条件块）
      </Text>
      <View style={() => ({ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: theme().scheme.surfaceContainerHigh })}>
        <Input
          value={val}
          placeholder={K_PTILO_DEFAULT_PATH_TEMPLATE}
          accessibilityLabel="下载路径模板源码"
          onChange={(next) => props.onChange?.(next)}
        />
      </View>
    </View>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildFooterActions(props: {
  readonly hasUnsavedChanges?: boolean | (() => boolean);
  readonly isDefault?: boolean | (() => boolean);
  readonly hasRollback?: boolean;
  readonly onApply?: () => void;
  readonly onRollback?: () => void;
  readonly onResetDefault?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const dirty = () => (typeof props.hasUnsavedChanges === "function" ? props.hasUnsavedChanges() : Boolean(props.hasUnsavedChanges));
  const isDefault = () => (typeof props.isDefault === "function" ? props.isDefault() : Boolean(props.isDefault));
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Pressable
        role="button"
        accessibilityLabel={() => (dirty() ? "应用下载路径模板" : "当前模板已应用")}
        accessibilityState={() => ({ selected: !dirty() })}
        onPress={() => props.onApply?.()}
        style={() => ({ flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "100%", paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: theme().scheme.primary })}
      >
        <DownloadGlyph name="check" size={15} color={() => theme().scheme.onPrimary} />
        <Text style={() => ({ fontSize: 13, fontWeight: "700", flexShrink: 1, color: theme().scheme.onPrimary })}>
          {dirty() ? "应用模板" : "已应用当前模板"}
        </Text>
      </Pressable>
      <Show when={() => Boolean(props.hasRollback && props.onRollback)}>
        <Pressable
          role="button"
          accessibilityLabel="撤回上一版下载路径模板"
          accessibilityState={{ disabled: false }}
          onPress={() => props.onRollback?.()}
          style={() => ({ flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "100%", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: theme().scheme.tertiaryContainer })}
        >
          <DownloadGlyph name="retry" size={15} color={() => theme().scheme.onTertiaryContainer} />
          <Text style={() => ({ fontSize: 13, fontWeight: "700", flexShrink: 1, color: theme().scheme.onTertiaryContainer })}>撤回上一版</Text>
        </Pressable>
      </Show>
      <Show when={() => !isDefault()}>
        <Pressable
          role="button"
          accessibilityLabel="恢复默认下载路径模板"
          accessibilityState={{ disabled: false }}
          onPress={() => props.onResetDefault?.()}
          style={{ flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "100%", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999 }}
        >
          <DownloadGlyph name="retry" size={15} color={() => theme().scheme.onSurfaceVariant} />
          <Text style={() => ({ fontSize: 13, fontWeight: "700", flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>恢复默认</Text>
        </Pressable>
      </Show>
    </View>
  );
}
