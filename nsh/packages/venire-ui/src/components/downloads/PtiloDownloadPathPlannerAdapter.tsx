/**
 * Atomic 1:1 adapter for `PtiloDownloadPathPlannerCard` and its token/preview widgets:
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_path_planner_card.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_path_planner_widgets.dart`
 * - `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_path_planner_models.dart`
 *
 * Visually aligned with `nsh/migration/screenshots/flutter_latest/ptilo/desktop/downloads-editor.png`.
 */

import { effect, signal, Text, View } from "nsh";
import { Input } from "nsh/base";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  buildPtiloPathPreview,
  findPtiloPathVariableSpec,
  K_PTILO_DEFAULT_PATH_TEMPLATE,
  K_PTILO_PATH_PRESETS,
  K_PTILO_PATH_VARIABLES,
  parsePtiloPathTemplate,
  PathPlannerLivePreviewPanel,
  PathPlannerPaletteSection,
  PathPlannerPresetsSection,
  serializePtiloPathTokens,
  type PtiloPathPreset,
  type PtiloPathPreviewOptions,
  type PtiloPathPreviewResult,
  type PtiloPathToken,
  type PtiloPathTokenKind,
  type PtiloPathVariableSpec,
} from "./PtiloDownloadPathPlannerAdapterParts";

export type {
  PtiloPathPreset,
  PtiloPathPreviewOptions,
  PtiloPathPreviewResult,
  PtiloPathToken,
  PtiloPathTokenKind,
  PtiloPathVariableSpec,
};

export {
  buildPtiloPathPreview,
  findPtiloPathVariableSpec,
  K_PTILO_DEFAULT_PATH_TEMPLATE,
  K_PTILO_PATH_PRESETS,
  K_PTILO_PATH_VARIABLES,
  parsePtiloPathTemplate,
  serializePtiloPathTokens,
};

export interface PtiloDownloadPathPlannerCardProps {
  readonly template: () => string;
  readonly previousTemplate?: () => string | null;
  readonly previewOptions?: () => PtiloPathPreviewOptions;
  readonly isDark: () => boolean;
  readonly compact?: () => boolean;
  readonly onApply: (template: string) => void;
  readonly onRollback?: () => void;
  readonly testID?: string;
}

export function PtiloDownloadPathPlannerCardAdapter(props: PtiloDownloadPathPlannerCardProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  let uidCounter = 0;
  const nextUid = () => ++uidCounter;

  const tokens = signal<PtiloPathToken[]>(parsePtiloPathTemplate(props.template(), nextUid));
  const rawText = signal(props.template());
  const selectedIndex = signal<number | null>(null);
  const showRawEditor = signal(false);

  let lastExternalTemplate = props.template();
  effect(() => {
    const ext = props.template();
    if (ext !== lastExternalTemplate) {
      lastExternalTemplate = ext;
      if (ext !== serializePtiloPathTokens(tokens())) {
        tokens.set(parsePtiloPathTemplate(ext, nextUid));
        rawText.set(ext);
        selectedIndex.set(null);
      }
    }
  });

  const draftTemplate = () => serializePtiloPathTokens(tokens());
  const hasUnsavedChanges = () => draftTemplate().trim() !== props.template().trim();
  const isDefault = () => draftTemplate().trim() === K_PTILO_DEFAULT_PATH_TEMPLATE;
  const preview = () => buildPtiloPathPreview(draftTemplate(), props.previewOptions?.());

  const syncFromTemplate = (tpl: string) => {
    tokens.set(parsePtiloPathTemplate(tpl, nextUid));
    rawText.set(tpl);
    selectedIndex.set(null);
  };

  const commitTokens = (next: PtiloPathToken[], nextSel: number | null) => {
    tokens.set(next);
    rawText.set(serializePtiloPathTokens(next));
    if (nextSel !== null && next.length > 0) {
      selectedIndex.set(Math.max(0, Math.min(next.length - 1, nextSel)));
    } else {
      selectedIndex.set(null);
    }
  };

  const insertToken = (kind: PtiloPathTokenKind, raw: string) => {
    const cur = tokens();
    const sel = selectedIndex();
    let insertAt: number;
    if (sel !== null && sel >= 0 && sel < cur.length) {
      insertAt = sel + 1;
    } else if (
      raw !== "{ext}" &&
      raw !== "." &&
      cur.length >= 2 &&
      cur[cur.length - 2].raw === "." &&
      cur[cur.length - 1].raw === "{ext}"
    ) {
      insertAt = cur.length - 2;
    } else {
      insertAt = cur.length;
    }
    const next = [...cur.slice(0, insertAt), { uid: nextUid(), kind, raw }, ...cur.slice(insertAt)];
    commitTokens(next, insertAt);
  };

  const moveSelected = (delta: number) => {
    const idx = selectedIndex();
    const cur = tokens();
    if (idx === null) return;
    const target = idx + delta;
    if (target < 0 || target >= cur.length) return;
    const copy = [...cur];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    commitTokens(copy, target);
  };

  const deleteAt = (idx: number) => {
    const cur = tokens();
    if (idx < 0 || idx >= cur.length) return;
    const copy = [...cur];
    copy.splice(idx, 1);
    const nextSel = copy.length === 0 ? null : Math.min(idx, copy.length - 1);
    commitTokens(copy, nextSel);
  };

  const insertFolderBeforeSelected = () => {
    const idx = selectedIndex();
    if (idx === null) {
      insertToken("folder", "/");
      return;
    }
    const cur = tokens();
    const next = [...cur.slice(0, idx), { uid: nextUid(), kind: "folder" as const, raw: "/" }, ...cur.slice(idx)];
    commitTokens(next, idx + 1);
  };

  const tokenStyle = (t: PtiloPathToken, selected: boolean) => {
    const s = c();
    if (t.kind === "variable") {
      const spec = findPtiloPathVariableSpec(t.raw);
      if (selected) return { bg: s.primary, fg: s.onPrimary, title: spec?.labelZh ?? t.raw, sub: spec ? t.raw : "" };
      if (spec?.toneIndex === 1) return { bg: s.secondaryContainer, fg: s.onSecondaryContainer, title: spec.labelZh, sub: t.raw };
      if (spec?.toneIndex === 2) return { bg: s.tertiaryContainer, fg: s.onTertiaryContainer, title: spec.labelZh, sub: t.raw };
      return { bg: s.primaryContainer, fg: s.onPrimaryContainer, title: spec?.labelZh ?? t.raw, sub: spec ? t.raw : "" };
    }
    if (t.kind === "folder") {
      return {
        bg: selected ? s.primary : s.tertiaryContainer,
        fg: selected ? s.onPrimary : s.onTertiaryContainer,
        title: "/",
        sub: "",
      };
    }
    if (t.kind === "separator") {
      return {
        bg: selected ? s.primary : s.surfaceContainerHigh,
        fg: selected ? s.onPrimary : s.onSurface,
        title: t.raw,
        sub: "",
      };
    }
    return {
      bg: selected ? s.primary : s.surfaceContainerHighest,
      fg: selected ? s.onPrimary : s.onSurface,
      title: t.raw,
      sub: "",
    };
  };

  const applyDraft = () => {
    const trimmed = draftTemplate().trim();
    if (trimmed.length === 0) return;
    props.onApply(trimmed);
    selectedIndex.set(null);
  };

  return (
    <View
      testID={props.testID ?? "ptilo_download_path_planner_card"}
      style={{
        width: "100%",
        minWidth: 0,
        padding: 16,
        borderRadius: 24,
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        rowGap: 12,
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", columnGap: 10 }}>
        <View style={{ flex: 1, minWidth: 0, rowGap: 3 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 4 }}>
            <Text style={{ fontSize: 15, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
              下载路径规划器
            </Text>
            <View
              testID="path_planner_status_pill"
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                flexShrink: 0,
                backgroundColor: hasUnsavedChanges() ? c().tertiaryContainer : c().secondaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "800",
                  color: hasUnsavedChanges() ? c().onTertiaryContainer : c().onSecondaryContainer,
                }}
              >
                {hasUnsavedChanges() ? "未应用" : "已生效"}
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant, flexShrink: 1 }}>
            点选变量标签即可拼接目录与文件名，移动端无需手敲花括号
          </Text>
        </View>
        <View
          testID="path_planner_toggle_raw_btn"
          role="button"
          accessibilityLabel={showRawEditor() ? "收起模板源码编辑" : "展开模板源码编辑"}
          accessibilityState={{ expanded: showRawEditor(), selected: showRawEditor() }}
          onPress={() => showRawEditor.update((v) => !v)}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            flexShrink: 0,
            backgroundColor: showRawEditor() ? c().primaryContainer : c().surfaceContainerHigh,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: showRawEditor() ? c().onPrimaryContainer : c().onSurfaceVariant,
            }}
          >
            源码
          </Text>
        </View>
      </View>

      <PathPlannerLivePreviewPanel preview={preview} />
      <PathPlannerPresetsSection draftTemplate={draftTemplate} onSelectPreset={syncFromTemplate} />

      {/* Composer Token Canvas */}
      <View
        testID="path_planner_token_canvas"
        style={{
          width: "100%",
          minWidth: 0,
          padding: 12,
          borderRadius: 18,
          backgroundColor: c().surfaceContainer,
          rowGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", columnGap: 8, rowGap: 4 }}>
          <Text style={{ fontSize: 12, fontWeight: "800", color: c().onSurface }}>路径结构编排</Text>
          <Text style={{ fontSize: 10, color: selectedIndex() !== null ? c().primary : c().onSurfaceVariant, flexShrink: 1 }}>
            {selectedIndex() !== null
              ? `已选中第 ${selectedIndex()! + 1} 项 · 点击下方标签将紧随插入`
              : "点选标签排序或删除"}
          </Text>
        </View>

        {tokens().length === 0 ? (
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
            还没有路径标签，点击下方变量或快捷预设开始组合
          </Text>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Each of={tokens()} key={(t) => String(t.uid)}>
              {(tok, idx) => {
                const isSel = () => selectedIndex() === idx();
                const st = () => tokenStyle(tok(), isSel());
                return (
                  <View
                    testID={`path_token_idx_${idx()}`}
                    role="button"
                    accessibilityLabel={`路径标签 ${st().title}`}
                    accessibilityState={{ selected: isSel() }}
                    onPress={() => selectedIndex.set(isSel() ? null : idx())}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      columnGap: 4,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: isSel() ? 10 : 999,
                      backgroundColor: st().bg,
                      flexShrink: 1,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "800", color: st().fg, flexShrink: 1 }}>{st().title}</Text>
                    {st().sub.length > 0 ? (
                      <Text style={{ fontSize: 10, color: st().fg, opacity: 0.78, flexShrink: 1 }}>{st().sub}</Text>
                    ) : null}
                  </View>
                );
              }}
            </Each>
          </View>
        )}

        <If when={selectedIndex() !== null && selectedIndex()! < tokens().length}>
          <View
            testID="path_planner_selected_actions"
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: 6,
              rowGap: 6,
              padding: 8,
              borderRadius: 14,
              backgroundColor: c().primaryContainer,
            }}
          >
            <View
              testID="path_token_move_left"
              role="button"
              accessibilityLabel="向左移动选中标签"
              accessibilityState={{ disabled: (selectedIndex() ?? 0) <= 0 }}
              onPress={() => moveSelected(-1)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: c().surfaceContainerLow,
                opacity: (selectedIndex() ?? 0) > 0 ? 1 : 0.45,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface }}>左移</Text>
            </View>
            <View
              testID="path_token_move_right"
              role="button"
              accessibilityLabel="向右移动选中标签"
              accessibilityState={{ disabled: (selectedIndex() ?? 0) >= tokens().length - 1 }}
              onPress={() => moveSelected(1)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: c().surfaceContainerLow,
                opacity: (selectedIndex() ?? 0) < tokens().length - 1 ? 1 : 0.45,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface }}>右移</Text>
            </View>
            <View
              testID="path_token_insert_slash"
              role="button"
              accessibilityLabel="在选中标签前插入目录分隔符"
              onPress={insertFolderBeforeSelected}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: c().surfaceContainerLow,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface }}>前插 /</Text>
            </View>
            <View
              testID="path_token_delete"
              role="button"
              accessibilityLabel="删除选中标签"
              onPress={() => {
                if (selectedIndex() !== null) deleteAt(selectedIndex()!);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: c().error,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: c().onError }}>删除</Text>
            </View>
          </View>
        </If>
      </View>

      <PathPlannerPaletteSection onInsertToken={insertToken} />

      {/* Raw Template Editor */}
      <If when={showRawEditor()}>
        <View style={{ width: "100%", minWidth: 0, rowGap: 5 }}>
          <Text style={{ fontSize: 10, color: c().onSurfaceVariant }}>
            模板源码（支持补零 {"{page:000}"} 与条件块）
          </Text>
          <Input
            testID="path_planner_raw_input"
            accessibilityLabel="路径模板源码输入"
            value={rawText()}
            placeholder={K_PTILO_DEFAULT_PATH_TEMPLATE}
            onChange={(e) => {
              rawText.set(e.value);
              tokens.set(parsePtiloPathTemplate(e.value, nextUid));
              selectedIndex.set(null);
            }}
            style={{
              width: "100%",
              minWidth: 0,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: c().surfaceContainerHigh,
              color: c().onSurface,
              fontSize: 12,
            }}
          />
        </View>
      </If>

      {/* Footer */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 8 }}>
        <View
          testID="path_planner_apply_btn"
          role="button"
          accessibilityLabel={hasUnsavedChanges() ? "应用路径模板" : "当前路径模板已应用"}
          accessibilityState={{ disabled: draftTemplate().trim().length === 0 }}
          onPress={applyDraft}
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 5,
            paddingHorizontal: 16,
            paddingVertical: 9,
            borderRadius: 999,
            backgroundColor: c().primary,
            opacity: draftTemplate().trim().length === 0 ? 0.45 : 1,
          }}
        >
          <DownloadGlyph name="check" size={14} color={() => c().onPrimary} />
          <Text style={{ fontSize: 12, fontWeight: "800", color: c().onPrimary }}>
            {hasUnsavedChanges() ? "应用模板" : "已应用当前模板"}
          </Text>
        </View>

        {props.previousTemplate && props.previousTemplate() && props.onRollback ? (
          <View
            testID="path_planner_rollback_btn"
            role="button"
            accessibilityLabel="撤回上一版路径模板"
            onPress={props.onRollback}
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 5,
              paddingHorizontal: 13,
              paddingVertical: 9,
              borderRadius: 999,
              backgroundColor: c().tertiaryContainer,
            }}
          >
            <DownloadGlyph name="retry" size={14} color={() => c().onTertiaryContainer} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onTertiaryContainer }}>
              撤回上一版
            </Text>
          </View>
        ) : null}

        {!isDefault() ? (
          <View
            testID="path_planner_reset_default_btn"
            role="button"
            accessibilityLabel="恢复默认路径模板"
            onPress={() => syncFromTemplate(K_PTILO_DEFAULT_PATH_TEMPLATE)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 999,
              backgroundColor: c().surfaceContainerHigh,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>恢复默认</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
