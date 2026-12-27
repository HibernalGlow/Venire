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
import { DownloadGlyph } from "./DownloadGlyph";
import { getDownloadScheme } from "./ptilo_download_models";

export type PtiloPathTokenKind = "variable" | "folder" | "separator" | "literal";

export interface PtiloPathToken {
  readonly uid: number;
  readonly kind: PtiloPathTokenKind;
  readonly raw: string;
}

export interface PtiloPathVariableSpec {
  readonly raw: string;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly sampleValue: string;
  readonly toneIndex: 0 | 1 | 2;
}

export const K_PTILO_PATH_VARIABLES: readonly PtiloPathVariableSpec[] = [
  { raw: "{source}", labelZh: "来源", labelEn: "Source", sampleValue: "pixiv", toneIndex: 0 },
  { raw: "{artist}", labelZh: "画师", labelEn: "Artist", sampleValue: "白面鸮画师", toneIndex: 1 },
  { raw: "{artist_id}", labelZh: "画师ID", labelEn: "Artist ID", sampleValue: "29371886", toneIndex: 1 },
  { raw: "{id}", labelZh: "作品ID", labelEn: "Work ID", sampleValue: "123456", toneIndex: 2 },
  { raw: "{title}", labelZh: "标题", labelEn: "Title", sampleValue: "夏夜星轨", toneIndex: 0 },
  { raw: "{page}", labelZh: "页码", labelEn: "Page", sampleValue: "1", toneIndex: 2 },
  { raw: "{ext}", labelZh: "后缀", labelEn: "Ext", sampleValue: "png", toneIndex: 1 },
];

export interface PtiloPathPreset {
  readonly id: string;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly template: string;
}

export const K_PTILO_PATH_PRESETS: readonly PtiloPathPreset[] = [
  { id: "source_artist", labelZh: "来源 / 画师", labelEn: "Source / Artist", template: "{source}/{artist}/{id}_{title}_p{page}.{ext}" },
  { id: "artist_folder", labelZh: "画师目录", labelEn: "By Artist", template: "{artist}_{artist_id}/{id}_{title}_p{page}.{ext}" },
  { id: "flat_clean", labelZh: "扁平极简", labelEn: "Flat Clean", template: "{id}_{title}_p{page}.{ext}" },
  { id: "id_only", labelZh: "纯 ID 归档", labelEn: "ID Only", template: "{source}/{id}_p{page}.{ext}" },
];

export const K_PTILO_DEFAULT_PATH_TEMPLATE = "{source}/{artist}/{id}_{title}_p{page}.{ext}";

export function findPtiloPathVariableSpec(raw: string): PtiloPathVariableSpec | null {
  const normalized = raw === "{author}" ? "{artist}" : raw === "{work_id}" ? "{id}" : raw;
  return K_PTILO_PATH_VARIABLES.find((s) => s.raw === normalized) ?? null;
}

/** 1:1 port of `parsePtiloPathTemplate` supporting nested braces like `{?_p=1:_p{page}}`. */
export function parsePtiloPathTemplate(
  template: string,
  nextUid: () => number,
): PtiloPathToken[] {
  const tokens: PtiloPathToken[] = [];
  let buf = "";
  const flush = () => {
    if (buf.length === 0) return;
    tokens.push({ uid: nextUid(), kind: "literal", raw: buf });
    buf = "";
  };

  let i = 0;
  while (i < template.length) {
    const ch = template[i];
    if (ch === "{") {
      let depth = 0;
      let end = -1;
      for (let j = i; j < template.length; j += 1) {
        if (template[j] === "{") depth += 1;
        if (template[j] === "}") {
          depth -= 1;
          if (depth === 0) {
            end = j;
            break;
          }
        }
      }
      if (end > i) {
        flush();
        tokens.push({ uid: nextUid(), kind: "variable", raw: template.slice(i, end + 1) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "/") {
      flush();
      tokens.push({ uid: nextUid(), kind: "folder", raw: "/" });
      i += 1;
      continue;
    }
    if (ch === "_" || ch === "-" || ch === ".") {
      flush();
      tokens.push({ uid: nextUid(), kind: "separator", raw: ch });
      i += 1;
      continue;
    }
    buf += ch;
    i += 1;
  }
  flush();
  return tokens;
}

export function serializePtiloPathTokens(tokens: readonly PtiloPathToken[]): string {
  return tokens.map((t) => t.raw).join("");
}

export interface PtiloPathPreviewOptions {
  readonly pageIndexFrom1?: boolean;
  readonly padPageNumber?: boolean;
  readonly r18DivideSave?: boolean;
  readonly aiDivideSave?: boolean;
  readonly dateGroupingMode?: "NONE" | "YEAR" | "YEAR_MONTH" | "YEAR_MONTH_DAY";
  readonly dateGroupingSource?: "DOWNLOADED" | "CREATED";
  readonly createIllustSubfolder?: boolean;
}

export interface PtiloPathPreviewResult {
  readonly autoPrefixFolders: readonly string[];
  readonly templateFolders: readonly string[];
  readonly fileName: string;
  readonly fullPath: string;
}

/** 1:1 port of `buildPtiloPathPreview`. */
export function buildPtiloPathPreview(
  template: string,
  opts: PtiloPathPreviewOptions = {},
): PtiloPathPreviewResult {
  const pageFrom1 = opts.pageIndexFrom1 ?? true;
  const padZero = opts.padPageNumber ?? false;
  const autoPrefixes: string[] = [];
  if (opts.r18DivideSave) autoPrefixes.push("R18");
  if (opts.aiDivideSave) autoPrefixes.push("AI");
  const dParts = opts.dateGroupingSource === "CREATED" ? ["2026", "11", "28"] : ["2026", "12", "11"];
  if (opts.dateGroupingMode === "YEAR") autoPrefixes.push(dParts[0]);
  else if (opts.dateGroupingMode === "YEAR_MONTH") autoPrefixes.push(dParts[0], dParts[1]);
  else if (opts.dateGroupingMode === "YEAR_MONTH_DAY") autoPrefixes.push(dParts[0], dParts[1], dParts[2]);
  if (opts.createIllustSubfolder) autoPrefixes.push("123456_夏夜星轨");

  const pageNum = pageFrom1 ? 1 : 0;
  const pageStr = padZero ? String(pageNum).padStart(2, "0") : String(pageNum);
  const effective = template.trim().length === 0 ? K_PTILO_DEFAULT_PATH_TEMPLATE : template.trim();

  const resolved = effective
    .replaceAll("{source}", "pixiv")
    .replaceAll("{artist}", "白面鸮画师")
    .replaceAll("{author}", "白面鸮画师")
    .replaceAll("{artist_id}", "29371886")
    .replaceAll("{id}", "123456")
    .replaceAll("{work_id}", "123456")
    .replaceAll("{title}", "夏夜星轨")
    .replaceAll("{page:000}", String(pageNum).padStart(3, "0"))
    .replaceAll("{page}", pageStr)
    .replaceAll("{ext}", "png")
    .replace(/\{\?[^:}]+:([^}]+)\}/g, "$1");

  const segments = resolved.split("/").map((s) => s.trim()).filter((s) => s.length > 0);
  const templateFolders = segments.length > 1 ? segments.slice(0, -1) : [];
  const fileName = segments.length > 0 ? segments[segments.length - 1] : `123456_p${pageStr}.png`;
  const fullPath = [...autoPrefixes, ...templateFolders, fileName].join("/");
  return { autoPrefixFolders: autoPrefixes, templateFolders, fileName, fullPath };
}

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
  const scheme = () => getDownloadScheme(props.isDark());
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

  const applyDraft = () => {
    const trimmed = draftTemplate().trim();
    if (trimmed.length === 0) return;
    props.onApply(trimmed);
    selectedIndex.set(null);
  };

  const tokenStyle = (t: PtiloPathToken, selected: boolean) => {
    const s = scheme();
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

  const separators: readonly { key: string; kind: PtiloPathTokenKind; raw: string; label: string; emphasized?: boolean }[] = [
    { key: "folder", kind: "folder", raw: "/", label: "分目录 /", emphasized: true },
    { key: "underscore", kind: "separator", raw: "_", label: "_" },
    { key: "dash", kind: "separator", raw: "-", label: "-" },
    { key: "dot", kind: "separator", raw: ".", label: "." },
    { key: "p", kind: "literal", raw: "p", label: "p" },
  ];

  return (
    <View
      testID={props.testID ?? "ptilo_download_path_planner_card"}
      style={{
        padding: 16,
        borderRadius: 24,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        rowGap: 12,
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", columnGap: 10 }}>
        <View style={{ flex: 1, rowGap: 3 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "800", color: scheme().onSurface }}>
              下载路径规划器
            </Text>
            <View
              testID="path_planner_status_pill"
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: hasUnsavedChanges() ? scheme().tertiaryContainer : scheme().secondaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "800",
                  color: hasUnsavedChanges() ? scheme().onTertiaryContainer : scheme().onSecondaryContainer,
                }}
              >
                {hasUnsavedChanges() ? "未应用" : "已生效"}
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
            点选变量标签即可拼接目录与文件名，移动端无需手敲花括号
          </Text>
        </View>
        <View
          testID="path_planner_toggle_raw_btn"
          role="button"
          onPress={() => showRawEditor.update((v) => !v)}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: showRawEditor() ? scheme().primaryContainer : scheme().surfaceContainerHigh,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: showRawEditor() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
            }}
          >
            源码
          </Text>
        </View>
      </View>

      {/* Live Preview Panel */}
      <View
        testID="path_planner_live_preview"
        style={{
          padding: 12,
          borderRadius: 18,
          backgroundColor: scheme().surfaceContainerHigh,
          rowGap: 8,
        }}
      >
        <Text style={{ fontSize: 11, fontWeight: "800", color: scheme().primary }}>
          实时落盘路径预览
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 5, rowGap: 5 }}>
          <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: scheme().surfaceContainerHighest }}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurfaceVariant }}>downloads</Text>
          </View>
          <Each of={preview().autoPrefixFolders} key={(f) => `auto-${f}`}>
            {(f) => (
              <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: scheme().tertiaryContainer }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onTertiaryContainer }}>{f()}</Text>
              </View>
            )}
          </Each>
          <Each of={preview().templateFolders} key={(f) => `tpl-${f}`}>
            {(f) => (
              <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: scheme().secondaryContainer }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>{f()}</Text>
              </View>
            )}
          </Each>
          <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: scheme().primaryContainer }}>
            <Text style={{ fontSize: 11, fontWeight: "800", color: scheme().onPrimaryContainer }}>
              {preview().fileName}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Presets */}
      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurfaceVariant }}>快捷预设</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each of={K_PTILO_PATH_PRESETS} key={(p) => p.id}>
            {(preset) => {
              const sel = () => draftTemplate().trim() === preset().template;
              return (
                <View
                  testID={`path_preset_${preset().id}`}
                  role="button"
                  onPress={() => syncFromTemplate(preset().template)}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderRadius: sel() ? 12 : 999,
                    backgroundColor: sel() ? scheme().primaryContainer : scheme().surfaceContainerHigh,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: sel() ? "800" : "600",
                      color: sel() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
                    }}
                  >
                    {preset().labelZh}
                  </Text>
                </View>
              );
            }}
          </Each>
        </View>
      </View>

      {/* Composer Token Canvas */}
      <View
        testID="path_planner_token_canvas"
        style={{
          padding: 12,
          borderRadius: 18,
          backgroundColor: scheme().surfaceContainer,
          rowGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontSize: 12, fontWeight: "800", color: scheme().onSurface }}>路径结构编排</Text>
          <Text style={{ fontSize: 10, color: selectedIndex() !== null ? scheme().primary : scheme().onSurfaceVariant }}>
            {selectedIndex() !== null
              ? `已选中第 ${selectedIndex()! + 1} 项 · 点击下方标签将紧随插入`
              : "点选标签排序或删除"}
          </Text>
        </View>

        {tokens().length === 0 ? (
          <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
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
                    onPress={() => selectedIndex.set(isSel() ? null : idx())}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      columnGap: 4,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: isSel() ? 10 : 999,
                      backgroundColor: st().bg,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "800", color: st().fg }}>{st().title}</Text>
                    {st().sub.length > 0 ? (
                      <Text style={{ fontSize: 10, color: st().fg, opacity: 0.78 }}>{st().sub}</Text>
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
              backgroundColor: scheme().primaryContainer,
            }}
          >
            <View
              testID="path_token_move_left"
              role="button"
              onPress={() => moveSelected(-1)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerLow,
                opacity: (selectedIndex() ?? 0) > 0 ? 1 : 0.45,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>左移</Text>
            </View>
            <View
              testID="path_token_move_right"
              role="button"
              onPress={() => moveSelected(1)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerLow,
                opacity: (selectedIndex() ?? 0) < tokens().length - 1 ? 1 : 0.45,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>右移</Text>
            </View>
            <View
              testID="path_token_insert_slash"
              role="button"
              onPress={insertFolderBeforeSelected}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerLow,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>前插 /</Text>
            </View>
            <View
              testID="path_token_delete"
              role="button"
              onPress={() => {
                if (selectedIndex() !== null) deleteAt(selectedIndex()!);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().errorContainer,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onErrorContainer }}>删除</Text>
            </View>
          </View>
        </If>
      </View>

      {/* Variable Palette */}
      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurfaceVariant }}>点击添加变量标签</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each of={K_PTILO_PATH_VARIABLES} key={(v) => v.raw}>
            {(spec) => (
              <View
                testID={`path_var_${spec().raw}`}
                role="button"
                onPress={() => insertToken("variable", spec().raw)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor:
                    spec().toneIndex === 1
                      ? scheme().secondaryContainer
                      : spec().toneIndex === 2
                        ? scheme().tertiaryContainer
                        : scheme().primaryContainer,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color:
                      spec().toneIndex === 1
                        ? scheme().onSecondaryContainer
                        : spec().toneIndex === 2
                          ? scheme().onTertiaryContainer
                          : scheme().onPrimaryContainer,
                  }}
                >
                  {`+ ${spec().labelZh} ${spec().raw}`}
                </Text>
              </View>
            )}
          </Each>
        </View>
      </View>

      {/* Separators */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Each of={separators} key={(s) => s.key}>
          {(sep) => (
            <View
              testID={`path_sep_${sep().key}`}
              role="button"
              onPress={() => insertToken(sep().kind, sep().raw)}
              style={{
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 12,
                backgroundColor: sep().emphasized ? scheme().tertiaryContainer : scheme().surfaceContainerHigh,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "800",
                  color: sep().emphasized ? scheme().onTertiaryContainer : scheme().onSurface,
                }}
              >
                {sep().label}
              </Text>
            </View>
          )}
        </Each>
      </View>

      {/* Raw Template Editor */}
      <If when={showRawEditor()}>
        <View style={{ rowGap: 5 }}>
          <Text style={{ fontSize: 10, color: scheme().onSurfaceVariant }}>
            模板源码（支持补零 {"{page:000}"} 与条件块）
          </Text>
          <Input
            testID="path_planner_raw_input"
            value={rawText()}
            placeholder={K_PTILO_DEFAULT_PATH_TEMPLATE}
            onChange={(e) => {
              rawText.set(e.value);
              tokens.set(parsePtiloPathTemplate(e.value, nextUid));
              selectedIndex.set(null);
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: scheme().surfaceContainerHigh,
              color: scheme().onSurface,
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
          onPress={applyDraft}
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 5,
            paddingHorizontal: 16,
            paddingVertical: 9,
            borderRadius: 999,
            backgroundColor: scheme().primary,
            opacity: draftTemplate().trim().length === 0 ? 0.45 : 1,
          }}
        >
          <DownloadGlyph name="check" size={14} color={() => scheme().onPrimary} />
          <Text style={{ fontSize: 12, fontWeight: "800", color: scheme().onPrimary }}>
            {hasUnsavedChanges() ? "应用模板" : "已应用当前模板"}
          </Text>
        </View>

        {props.previousTemplate && props.previousTemplate() && props.onRollback ? (
          <View
            testID="path_planner_rollback_btn"
            role="button"
            onPress={props.onRollback}
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 5,
              paddingHorizontal: 13,
              paddingVertical: 9,
              borderRadius: 999,
              backgroundColor: scheme().tertiaryContainer,
            }}
          >
            <DownloadGlyph name="retry" size={14} color={() => scheme().onTertiaryContainer} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onTertiaryContainer }}>
              撤回上一版
            </Text>
          </View>
        ) : null}

        {!isDefault() ? (
          <View
            testID="path_planner_reset_default_btn"
            role="button"
            onPress={() => syncFromTemplate(K_PTILO_DEFAULT_PATH_TEMPLATE)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 999,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>恢复默认</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
