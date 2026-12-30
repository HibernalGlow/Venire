/**
 * Extracted models, template helpers, and cohesive sub-panels for
 * `PtiloDownloadPathPlannerCardAdapter` to keep the main adapter concise.
 */

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";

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
  { raw: "{artist_id}", labelZh: "画师 ID", labelEn: "Artist ID", sampleValue: "29371886", toneIndex: 1 },
  { raw: "{id}", labelZh: "作品 ID", labelEn: "Work ID", sampleValue: "123456", toneIndex: 2 },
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

export interface PtiloPathSeparatorSpec {
  readonly key: string;
  readonly kind: PtiloPathTokenKind;
  readonly raw: string;
  readonly label: string;
  readonly emphasized?: boolean;
}

export const K_PTILO_PATH_SEPARATORS: readonly PtiloPathSeparatorSpec[] = [
  { key: "folder", kind: "folder", raw: "/", label: "分目录 /", emphasized: true },
  { key: "underscore", kind: "separator", raw: "_", label: "_" },
  { key: "dash", kind: "separator", raw: "-", label: "-" },
  { key: "dot", kind: "separator", raw: ".", label: "." },
  { key: "p", kind: "literal", raw: "p", label: "p" },
];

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

export function PathPlannerLivePreviewPanel(props: {
  readonly preview: () => PtiloPathPreviewResult;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <View
      testID="path_planner_live_preview"
      style={{
        width: "100%",
        minWidth: 0,
        padding: 12,
        borderRadius: 18,
        backgroundColor: c().surfaceContainerHigh,
        rowGap: 8,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "800", color: c().primary }}>
        实时落盘路径预览
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 5, rowGap: 5 }}>
        <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: c().surfaceContainerHighest, flexShrink: 1 }}>
          <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurfaceVariant, flexShrink: 1 }}>下载目录</Text>
        </View>
        <Each of={props.preview().autoPrefixFolders} key={(f) => `auto-${f}`}>
          {(f) => (
            <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: c().tertiaryContainer, flexShrink: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: c().onTertiaryContainer, flexShrink: 1 }}>{f()}</Text>
            </View>
          )}
        </Each>
        <Each of={props.preview().templateFolders} key={(f) => `tpl-${f}`}>
          {(f) => (
            <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: c().secondaryContainer, flexShrink: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSecondaryContainer, flexShrink: 1 }}>{f()}</Text>
            </View>
          )}
        </Each>
        <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: c().primaryContainer, flexShrink: 1 }}>
          <Text style={{ fontSize: 11, fontWeight: "800", color: c().onPrimaryContainer, flexShrink: 1 }}>
            {props.preview().fileName}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function PathPlannerPresetsSection(props: {
  readonly draftTemplate: () => string;
  readonly onSelectPreset: (template: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <View style={{ rowGap: 6 }}>
      <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurfaceVariant }}>快捷预设</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Each of={K_PTILO_PATH_PRESETS} key={(p) => p.id}>
          {(preset) => {
            const sel = () => props.draftTemplate().trim() === preset().template;
            return (
              <View
                testID={`path_preset_${preset().id}`}
                role="button"
                accessibilityLabel={`应用预设 ${preset().labelZh}`}
                accessibilityState={{ selected: sel() }}
                onPress={() => props.onSelectPreset(preset().template)}
                style={{
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: sel() ? 12 : 999,
                  backgroundColor: sel() ? c().primaryContainer : c().surfaceContainerHigh,
                  flexShrink: 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: sel() ? "800" : "600",
                    color: sel() ? c().onPrimaryContainer : c().onSurfaceVariant,
                    flexShrink: 1,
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
  );
}

export function PathPlannerPaletteSection(props: {
  readonly onInsertToken: (kind: PtiloPathTokenKind, raw: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <>
      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurfaceVariant }}>点击添加变量标签</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each of={K_PTILO_PATH_VARIABLES} key={(v) => v.raw}>
            {(spec) => (
              <View
                testID={`path_var_${spec().raw}`}
                role="button"
                accessibilityLabel={`插入变量 ${spec().labelZh}`}
                onPress={() => props.onInsertToken("variable", spec().raw)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor:
                    spec().toneIndex === 1
                      ? c().secondaryContainer
                      : spec().toneIndex === 2
                        ? c().tertiaryContainer
                        : c().primaryContainer,
                  flexShrink: 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color:
                      spec().toneIndex === 1
                        ? c().onSecondaryContainer
                        : spec().toneIndex === 2
                          ? c().onTertiaryContainer
                          : c().onPrimaryContainer,
                    flexShrink: 1,
                  }}
                >
                  {`+ ${spec().labelZh} ${spec().raw}`}
                </Text>
              </View>
            )}
          </Each>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Each of={K_PTILO_PATH_SEPARATORS} key={(s) => s.key}>
          {(sep) => (
            <View
              testID={`path_sep_${sep().key}`}
              role="button"
              accessibilityLabel={`插入分隔符 ${sep().label}`}
              onPress={() => props.onInsertToken(sep().kind, sep().raw)}
              style={{
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 12,
                backgroundColor: sep().emphasized ? c().tertiaryContainer : c().surfaceContainerHigh,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "800",
                  color: sep().emphasized ? c().onTertiaryContainer : c().onSurface,
                }}
              >
                {sep().label}
              </Text>
            </View>
          )}
        </Each>
      </View>
    </>
  );
}
