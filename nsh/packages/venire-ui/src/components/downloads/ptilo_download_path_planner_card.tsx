// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_path_planner_card.dart

import { Show, signal, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import {
  K_PTILO_DEFAULT_PATH_TEMPLATE,
  Tree__PtiloDownloadPathPlannerCardState__buildComposerCanvas,
  Tree__PtiloDownloadPathPlannerCardState__buildFooterActions,
  Tree__PtiloDownloadPathPlannerCardState__buildHeader,
  Tree__PtiloDownloadPathPlannerCardState__buildLivePreviewPanel,
  Tree__PtiloDownloadPathPlannerCardState__buildPresetStrip,
  Tree__PtiloDownloadPathPlannerCardState__buildRawTemplateEditor,
  Tree__PtiloDownloadPathPlannerCardState__buildSelectedActionBar,
  Tree__PtiloDownloadPathPlannerCardState__buildSeparatorPalette,
  Tree__PtiloDownloadPathPlannerCardState__buildVariablePalette,
  Tree__PtiloDownloadPathPlannerCardState__showCustomTextDialog,
  buildPtiloPathPreview,
  type PtiloPathPreviewParts,
} from "./ptilo_download_path_planner_card_parts";
import type { PtiloPathToken, PtiloPathTokenKind } from "./ptilo_download_path_planner_widgets";

export {
  K_PTILO_DEFAULT_PATH_TEMPLATE,
  Tree__PtiloDownloadPathPlannerCardState__buildComposerCanvas,
  Tree__PtiloDownloadPathPlannerCardState__buildFooterActions,
  Tree__PtiloDownloadPathPlannerCardState__buildHeader,
  Tree__PtiloDownloadPathPlannerCardState__buildLivePreviewPanel,
  Tree__PtiloDownloadPathPlannerCardState__buildPresetStrip,
  Tree__PtiloDownloadPathPlannerCardState__buildRawTemplateEditor,
  Tree__PtiloDownloadPathPlannerCardState__buildSelectedActionBar,
  Tree__PtiloDownloadPathPlannerCardState__buildSeparatorPalette,
  Tree__PtiloDownloadPathPlannerCardState__buildVariablePalette,
  Tree__PtiloDownloadPathPlannerCardState__showCustomTextDialog,
  buildPtiloPathPreview,
  type PtiloPathPreviewParts,
};

export function parsePtiloPathTemplate(template: string, nextId: () => string): PtiloPathToken[] {
  const out: PtiloPathToken[] = [];
  const regex = /(\{[^}]+\}|\/|[_.\-])/g;
  let cursor = 0;
  let match: RegExpExecArray | null = null;
  while ((match = regex.exec(template)) !== null) {
    if (match.index > cursor) {
      out.push({ id: nextId(), kind: "literal", raw: template.slice(cursor, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith("{") && raw.endsWith("}")) {
      out.push({ id: nextId(), kind: "variable", raw });
    } else if (raw === "/") {
      out.push({ id: nextId(), kind: "folder", raw });
    } else {
      out.push({ id: nextId(), kind: "separator", raw });
    }
    cursor = regex.lastIndex;
  }
  if (cursor < template.length) {
    out.push({ id: nextId(), kind: "literal", raw: template.slice(cursor) });
  }
  return out;
}

export function serializePtiloPathTokens(tokens: readonly PtiloPathToken[]): string {
  return tokens.map((t) => t.raw).join("");
}

export interface PtiloDownloadPathPlannerCardProps {
  readonly template?: string;
  readonly previousTemplate?: string | null;
  readonly isPhone?: boolean;
  readonly onApply?: (template: string) => void;
  readonly onRollback?: () => void;
}

export function PtiloDownloadPathPlannerCard(props: PtiloDownloadPathPlannerCardProps) {
  let uid = 0;
  const nextId = () => `tok_${++uid}`;
  const initialTemplate = props.template ?? K_PTILO_DEFAULT_PATH_TEMPLATE;

  const tokens = signal<PtiloPathToken[]>(parsePtiloPathTemplate(initialTemplate, nextId));
  const selectedIndex = signal<number | null>(null);
  const showRawEditor = signal(false);
  const showCustomDialog = signal(false);
  const customEditIndex = signal<number | null>(null);
  const customTextDraft = signal("");
  const rawDraft = signal(initialTemplate);

  const draftTemplate = () => serializePtiloPathTokens(tokens());
  const hasUnsavedChanges = () =>
    draftTemplate().trim() !== (props.template ?? K_PTILO_DEFAULT_PATH_TEMPLATE).trim();

  const syncFromTemplate = (tpl: string) => {
    tokens.set(parsePtiloPathTemplate(tpl, nextId));
    rawDraft.set(tpl);
    selectedIndex.set(null);
  };

  const insertToken = (kind: PtiloPathTokenKind, raw: string) => {
    const list = tokens();
    const sel = selectedIndex();
    const newTok: PtiloPathToken = { id: nextId(), kind, raw };
    let insertAt = list.length;
    if (sel !== null && sel >= 0 && sel < list.length) {
      insertAt = sel + 1;
    } else if (
      raw !== "{ext}" &&
      raw !== "." &&
      list.length >= 2 &&
      list[list.length - 2].raw === "." &&
      list[list.length - 1].raw === "{ext}"
    ) {
      insertAt = list.length - 2;
    }
    const next = [...list.slice(0, insertAt), newTok, ...list.slice(insertAt)];
    tokens.set(next);
    rawDraft.set(serializePtiloPathTokens(next));
    selectedIndex.set(insertAt);
  };

  const moveSelected = (delta: number) => {
    const idx = selectedIndex();
    if (idx === null) return;
    const list = [...tokens()];
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    tokens.set(list);
    rawDraft.set(serializePtiloPathTokens(list));
    selectedIndex.set(target);
  };

  const deleteAt = (idx: number) => {
    const list = tokens();
    if (idx < 0 || idx >= list.length) return;
    const next = list.filter((_, i) => i !== idx);
    tokens.set(next);
    rawDraft.set(serializePtiloPathTokens(next));
    selectedIndex.set(next.length === 0 ? null : idx < next.length ? idx : next.length - 1);
  };

  const openCustomDialog = (editIdx: number | null) => {
    customEditIndex.set(editIdx);
    customTextDraft.set(editIdx !== null ? (tokens()[editIdx]?.raw ?? "") : "");
    showCustomDialog.set(true);
  };

  const commitCustomText = () => {
    const val = customTextDraft();
    showCustomDialog.set(false);
    if (!val) return;
    const editIdx = customEditIndex();
    if (editIdx !== null && editIdx < tokens().length) {
      const next = tokens().map((tok, i) => (i === editIdx ? { ...tok, raw: val } : tok));
      tokens.set(next);
      rawDraft.set(serializePtiloPathTokens(next));
      selectedIndex.set(editIdx);
    } else {
      insertToken("literal", val);
    }
  };

  const applyDraft = () => {
    const trimmed = draftTemplate().trim();
    if (!trimmed) return;
    props.onApply?.(trimmed);
    selectedIndex.set(null);
  };

  return (
    <Tree__PtiloDownloadPathPlannerCardState__buildCard
      isPhone={props.isPhone}
      hasUnsavedChanges={hasUnsavedChanges}
      showRawEditor={showRawEditor}
      draftTemplate={draftTemplate}
      tokens={tokens}
      selectedIndex={selectedIndex}
      rawDraft={rawDraft}
      previousTemplate={props.previousTemplate}
      showCustomDialog={showCustomDialog}
      customEditIndex={customEditIndex}
      customTextDraft={customTextDraft}
      onToggleRaw={() => showRawEditor.set(!showRawEditor())}
      onSelectPreset={syncFromTemplate}
      onSelectToken={(i) => selectedIndex.set(selectedIndex() === i ? null : i)}
      onDeleteToken={deleteAt}
      onMoveLeft={() => moveSelected(-1)}
      onMoveRight={() => moveSelected(1)}
      onInsertFolderBefore={() => {
        const idx = selectedIndex();
        if (idx === null) {
          insertToken("folder", "/");
          return;
        }
        const list = tokens();
        const tok: PtiloPathToken = { id: nextId(), kind: "folder", raw: "/" };
        const next = [...list.slice(0, idx), tok, ...list.slice(idx)];
        tokens.set(next);
        rawDraft.set(serializePtiloPathTokens(next));
        selectedIndex.set(idx + 1);
      }}
      onEditLiteral={() => openCustomDialog(selectedIndex())}
      onClearSelection={() => selectedIndex.set(null)}
      onInsertVariable={(raw) => insertToken("variable", raw)}
      onInsertSeparator={(kind, raw) => insertToken(kind, raw)}
      onOpenCustomText={() => openCustomDialog(null)}
      onRawChanged={(val) => {
        rawDraft.set(val);
        tokens.set(parsePtiloPathTemplate(val, nextId));
        selectedIndex.set(null);
      }}
      onApply={applyDraft}
      onRollback={props.onRollback}
      onResetDefault={() => syncFromTemplate(K_PTILO_DEFAULT_PATH_TEMPLATE)}
      onCustomTextChanged={(v) => customTextDraft.set(v)}
      onCustomTextCancel={() => showCustomDialog.set(false)}
      onCustomTextConfirm={commitCustomText}
    />
  );
}

export function Tree__PtiloDownloadPathPlannerCardState__buildCard(props: {
  readonly isPhone?: boolean;
  readonly hasUnsavedChanges?: boolean | (() => boolean);
  readonly showRawEditor?: boolean | (() => boolean);
  readonly draftTemplate?: string | (() => string);
  readonly tokens?: readonly PtiloPathToken[] | (() => readonly PtiloPathToken[]);
  readonly selectedIndex?: number | null | (() => number | null);
  readonly rawDraft?: string | (() => string);
  readonly previousTemplate?: string | null;
  readonly showCustomDialog?: boolean | (() => boolean);
  readonly customEditIndex?: number | null | (() => number | null);
  readonly customTextDraft?: string | (() => string);
  readonly onToggleRaw?: () => void;
  readonly onSelectPreset?: (template: string) => void;
  readonly onSelectToken?: (index: number) => void;
  readonly onDeleteToken?: (index: number) => void;
  readonly onMoveLeft?: () => void;
  readonly onMoveRight?: () => void;
  readonly onInsertFolderBefore?: () => void;
  readonly onEditLiteral?: () => void;
  readonly onClearSelection?: () => void;
  readonly onInsertVariable?: (raw: string) => void;
  readonly onInsertSeparator?: (kind: PtiloPathTokenKind, raw: string) => void;
  readonly onOpenCustomText?: () => void;
  readonly onRawChanged?: (val: string) => void;
  readonly onApply?: () => void;
  readonly onRollback?: () => void;
  readonly onResetDefault?: () => void;
  readonly onCustomTextChanged?: (v: string) => void;
  readonly onCustomTextCancel?: () => void;
  readonly onCustomTextConfirm?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const list = () => (typeof props.tokens === "function" ? props.tokens() : (props.tokens ?? []));
  const sel = () => (typeof props.selectedIndex === "function" ? props.selectedIndex() : (props.selectedIndex ?? null));
  const rawOpen = () => (typeof props.showRawEditor === "function" ? props.showRawEditor() : Boolean(props.showRawEditor));
  const customOpen = () => (typeof props.showCustomDialog === "function" ? props.showCustomDialog() : Boolean(props.showCustomDialog));
  const draft = () => (typeof props.draftTemplate === "function" ? props.draftTemplate() : (props.draftTemplate ?? K_PTILO_DEFAULT_PATH_TEMPLATE));

  return (
    <Card variant="filled" radius={24} containerColor={theme().scheme.surfaceContainerLow}>
      <View style={{ padding: props.isPhone ? 14 : 18, flexDirection: "column", gap: 12 }}>
        <Tree__PtiloDownloadPathPlannerCardState__buildHeader isPhone={props.isPhone} hasUnsavedChanges={props.hasUnsavedChanges} showRawEditor={props.showRawEditor} onToggleRaw={props.onToggleRaw} />
        <Tree__PtiloDownloadPathPlannerCardState__buildLivePreviewPanel template={props.draftTemplate} />
        <Tree__PtiloDownloadPathPlannerCardState__buildPresetStrip currentTemplate={props.draftTemplate} onSelectPreset={props.onSelectPreset} />
        <Tree__PtiloDownloadPathPlannerCardState__buildComposerCanvas tokens={props.tokens} selectedIndex={props.selectedIndex} onSelectToken={props.onSelectToken} onDeleteToken={props.onDeleteToken} />
        <Show when={() => sel() !== null}>
          <Tree__PtiloDownloadPathPlannerCardState__buildSelectedActionBar
            canMoveLeft={(sel() ?? 0) > 0}
            canMoveRight={(sel() ?? 0) < list().length - 1}
            isLiteral={list()[sel() ?? 0]?.kind === "literal"}
            onMoveLeft={props.onMoveLeft}
            onMoveRight={props.onMoveRight}
            onInsertFolderBefore={props.onInsertFolderBefore}
            onEditLiteral={props.onEditLiteral}
            onDelete={() => {
              const idx = sel();
              if (idx !== null) props.onDeleteToken?.(idx);
            }}
            onDone={props.onClearSelection}
          />
        </Show>
        <Tree__PtiloDownloadPathPlannerCardState__buildVariablePalette compact={props.isPhone} onInsertVariable={props.onInsertVariable} />
        <Tree__PtiloDownloadPathPlannerCardState__buildSeparatorPalette onInsertSeparator={props.onInsertSeparator} onOpenCustomText={props.onOpenCustomText} />
        <Show when={rawOpen}>
          <Tree__PtiloDownloadPathPlannerCardState__buildRawTemplateEditor value={props.rawDraft} onChange={props.onRawChanged} />
        </Show>
        <Show when={customOpen}>
          <Tree__PtiloDownloadPathPlannerCardState__showCustomTextDialog
            isEdit={(typeof props.customEditIndex === "function" ? props.customEditIndex() : props.customEditIndex) !== null}
            value={props.customTextDraft}
            onChange={props.onCustomTextChanged}
            onCancel={props.onCustomTextCancel}
            onConfirm={props.onCustomTextConfirm}
          />
        </Show>
        <Tree__PtiloDownloadPathPlannerCardState__buildFooterActions
          hasUnsavedChanges={props.hasUnsavedChanges}
          isDefault={() => draft().trim() === K_PTILO_DEFAULT_PATH_TEMPLATE}
          hasRollback={Boolean(props.previousTemplate)}
          onApply={props.onApply}
          onRollback={props.onRollback}
          onResetDefault={props.onResetDefault}
        />
      </View>
    </Card>
  );
}

export function Tree__PtiloDownloadPathPlannerCardState_build(props: PtiloDownloadPathPlannerCardProps) {
  return <PtiloDownloadPathPlannerCard {...props} />;
}
