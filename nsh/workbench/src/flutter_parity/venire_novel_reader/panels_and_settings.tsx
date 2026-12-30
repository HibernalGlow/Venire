/**
 * 1:1 Flutter -> NSH parity port for `venire_novel_reader` panels & settings:
 * - `flutter/packages/venire_novel_reader/lib/src/novel_reader_panels.dart`
 * - `flutter/packages/venire_novel_reader/lib/src/novel_reader_settings_widgets.dart`
 * - `flutter/packages/venire_novel_reader/lib/src/novel_reader_preview_toggles.dart`
 */

import { Scroll, Text, View, signal, type JSX, type ViewStyle } from "nsh";
import { Button, Card, Chip, IconButton, Slider, Switch, Tooltip } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  type VenireResolvedColors,
} from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import type { NovelColorScheme } from "./models_and_typography";
import {
  AppFont,
  NOVEL_PAPER_PRESET_META,
  NOVEL_READING_MODE_LABELS,
  NovelPaperPreset,
  NovelReaderTypographyPreferences,
  NovelReadingMode,
  ReaderPageTurnSpeed,
  resolvePaperPresetColor,
  resolvePaperPresetInk,
} from "./novel_typography_prefs";

function hexToArgb(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length === 6) return (0xff000000 | Number.parseInt(clean, 16)) >>> 0;
  if (clean.length === 8) return Number.parseInt(clean, 16) >>> 0;
  return 0xff1b1d24;
}

const argbToHex = (argb: number): string => `#${(argb & 0xffffff).toString(16).padStart(6, "0")}`;

function toNovelScheme(colors: VenireResolvedColors, isDark: boolean): NovelColorScheme {
  return {
    brightness: isDark ? "dark" : "light",
    primary: hexToArgb(colors.primary),
    surface: hexToArgb(colors.surface),
    onSurface: hexToArgb(colors.onSurface),
    onSurfaceVariant: hexToArgb(colors.onSurfaceVariant),
    surfaceContainerHigh: hexToArgb(colors.surfaceContainerHigh),
    surfaceContainerLow: hexToArgb(colors.surfaceContainerLow),
  };
}

function usePrefsTick(prefs: NovelReaderTypographyPreferences): () => number {
  const tick = signal<number>(0);
  prefs.addListener(() => tick.set(tick() + 1));
  return () => tick();
}

const FONT_VALUES: readonly AppFont[] = [AppFont.system, AppFont.serif, AppFont.sans, AppFont.mono];
const MODE_VALUES: readonly NovelReadingMode[] = [NovelReadingMode.scroll, NovelReadingMode.paginated, NovelReadingMode.dualPage];
const SPEED_VALUES: readonly ReaderPageTurnSpeed[] = [ReaderPageTurnSpeed.fast, ReaderPageTurnSpeed.normal, ReaderPageTurnSpeed.slow];
const PRESET_VALUES: readonly NovelPaperPreset[] = [
  NovelPaperPreset.followTheme, NovelPaperPreset.sepia, NovelPaperPreset.kraft, NovelPaperPreset.warmPaper,
  NovelPaperPreset.pureWhite, NovelPaperPreset.eyeGreen, NovelPaperPreset.softNight, NovelPaperPreset.inkBlack,
];

const fontLabel = (font: AppFont): string =>
  font === AppFont.serif ? "思源宋体" : font === AppFont.sans ? "霞鹜文楷" : font === AppFont.mono ? "等宽字体" : "系统字体";

const turnSpeedLabel = (speed: ReaderPageTurnSpeed): string =>
  speed === ReaderPageTurnSpeed.fast ? "快" : speed === ReaderPageTurnSpeed.slow ? "慢" : "标准";

// --- novel_reader_settings_widgets.dart ---

/** 九宫格区域名称（按行优先 0..8）。 */
export const kNovelTapZoneNames: readonly string[] = ["左上", "中上", "右上", "左中", "正中", "右中", "左下", "中下", "右下"];

export type NovelTapActionKey =
  | "menu" | "nextPage" | "prevPage" | "nextChapter" | "prevChapter"
  | "toggleTts" | "openChapters" | "toggleAutoPage" | "toggleDayNight";

const TAP_ACTION_ORDER: readonly { readonly key: NovelTapActionKey; readonly code: number }[] = [
  { key: "menu", code: 1 }, { key: "nextPage", code: 2 }, { key: "prevPage", code: 3 },
  { key: "nextChapter", code: 2 }, { key: "prevChapter", code: 3 }, { key: "toggleTts", code: 0 },
  { key: "openChapters", code: 1 }, { key: "toggleAutoPage", code: 2 }, { key: "toggleDayNight", code: 0 },
];

const normalizeTapAction = (action: NovelTapActionKey | number): NovelTapActionKey =>
  typeof action === "string" ? action : action === 2 ? "nextPage" : action === 3 ? "prevPage" : "menu";

/** 九宫格动作的简体中文展示名。 */
export function novelTapActionLabel(action: NovelTapActionKey | number): string {
  const k = normalizeTapAction(action);
  const map: Record<NovelTapActionKey, string> = {
    menu: "唤起菜单", nextPage: "下一页", prevPage: "上一页", nextChapter: "下一章", prevChapter: "上一章",
    toggleTts: "朗读", openChapters: "目录", toggleAutoPage: "自动翻页", toggleDayNight: "日夜切换",
  };
  return map[k];
}

/** 九宫格动作对应的 VenireGlyph 图标名。 */
export function novelTapActionIcon(action: NovelTapActionKey | number): VenireGlyphName {
  const k = normalizeTapAction(action);
  const map: Record<NovelTapActionKey, VenireGlyphName> = {
    menu: "sliders", nextPage: "arrowForward", prevPage: "arrowBack", nextChapter: "skipNext", prevChapter: "skipPrevious",
    toggleTts: "equalizer", openChapters: "layoutList", toggleAutoPage: "openBook", toggleDayNight: "contrast",
  };
  return map[k];
}

export interface NovelExpressiveSliderCardProps {
  readonly label: string; readonly valueText: string; readonly value: number;
  readonly min: number; readonly max: number; readonly divisions?: number;
  readonly trailing?: JSX.Element; readonly onChanged: (value: number) => void;
}

/** 1:1 对齐 Flutter `NovelExpressiveSliderCard`。 */
export function NovelExpressiveSliderCard(props: NovelExpressiveSliderCardProps) {
  const colors = useVenireExpressiveTheme()().colors;
  const clamped = Math.max(props.min, Math.min(props.max, props.value));
  const step = props.divisions && props.divisions > 0 ? (props.max - props.min) / props.divisions : undefined;
  const cardStyle: ViewStyle = { backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingLeft: 14, paddingRight: 14, paddingTop: 10, paddingBottom: 8, gap: 6 };
  return (
    <Card variant="filled" style={cardStyle}>
      <View class="flex-row items-center gap-2">
        <Text class="flex-1 text-sm font-semibold" style={{ color: colors.onSurface }}>{props.label}</Text>
        <Text class="text-xs font-bold" style={{ color: colors.primary }}>{props.valueText}</Text>
        {props.trailing ?? null}
      </View>
      <Slider value={clamped} min={props.min} max={props.max} step={step} accessibilityLabel={`${props.label}，当前 ${props.valueText}`} onChange={(e) => props.onChanged(typeof e.value === "number" ? e.value : e.value[0])} />
    </Card>
  );
}

export interface NovelExpressiveOptionCardProps<T> {
  readonly label: string; readonly selected: T;
  readonly options: readonly (readonly [T, string])[];
  readonly onSelected: (value: T) => void;
  readonly optionIconBuilder?: (value: T) => JSX.Element;
  readonly displayMode?: "expanded" | "compact";
}

/** 1:1 对齐 Flutter `NovelExpressiveOptionCard`。 */
export function NovelExpressiveOptionCard<T>(props: NovelExpressiveOptionCardProps<T>) {
  const colors = useVenireExpressiveTheme()().colors;
  const cardStyle: ViewStyle = { backgroundColor: colors.surfaceContainer, borderRadius: 16, padding: 12, gap: 8 };
  return (
    <Card variant="filled" style={cardStyle}>
      <Text class="text-sm font-semibold" style={{ color: colors.onSurface }}>{props.label}</Text>
      <View class="flex-row flex-wrap gap-1.5">
        {props.options.map(([value, label], idx) => {
          const active = value === props.selected;
          const isFirst = idx === 0;
          const isLast = idx === props.options.length - 1;
          const btnStyle: ViewStyle = {
            flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5,
            paddingHorizontal: props.displayMode === "compact" ? 10 : 12, paddingVertical: 8,
            flexGrow: props.displayMode === "compact" ? 0 : 1,
            backgroundColor: active ? colors.secondaryContainer : colors.surfaceContainerHigh,
            borderTopLeftRadius: active || isFirst ? 999 : 8, borderBottomLeftRadius: active || isFirst ? 999 : 8,
            borderTopRightRadius: active || isLast ? 999 : 8, borderBottomRightRadius: active || isLast ? 999 : 8,
          };
          return (
            <View role="button" accessibilityLabel={`${props.label}：${label}`} accessibilityState={{ selected: active }} onPress={() => props.onSelected(value)} style={btnStyle}>
              {props.optionIconBuilder ? props.optionIconBuilder(value) : null}
              <Text class={active ? "text-xs font-bold" : "text-xs font-medium"} style={{ color: active ? colors.onSecondaryContainer : colors.onSurface }}>{label}</Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

export interface NovelTapActionGridCardProps { readonly preferences: NovelReaderTypographyPreferences; }

/** 1:1 对齐 Flutter `NovelTapActionGridCard`。 */
export function NovelTapActionGridCard(props: NovelTapActionGridCardProps) {
  const colors = useVenireExpressiveTheme()().colors;
  const tick = usePrefsTick(props.preferences);
  const pickerZone = signal<number | null>(null);
  void tick();
  const actions = props.preferences.clickActions;
  const activeZone = pickerZone();
  return (
    <Card variant="filled" style={{ backgroundColor: colors.surfaceContainer, borderRadius: 16, padding: 14, gap: 10 }}>
      <View class="flex-row items-center gap-2">
        <View class="flex-col flex-1 gap-0.5">
          <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>点击区域（九宫格）</Text>
          <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>点击格子自定义手势，支持翻页、目录、朗读与日夜切换</Text>
        </View>
        {!props.preferences.isClickActionsDefault ? (
          <Button testID="novel_tap_grid_reset_btn" variant="tonal" label="重置" accessibilityLabel="重置点击区域" onPress={() => props.preferences.resetClickActions()} />
        ) : null}
      </View>
      <View class="flex-col gap-1.5">
        {[0, 1, 2].map((r) => (
          <View class="flex-row gap-1.5">
            {[0, 1, 2].map((c) => {
              const idx = r * 3 + c;
              const code = actions[idx] ?? 1;
              const key = normalizeTapAction(code);
              const isCustom = code !== 1;
              const fg = isCustom ? colors.onSecondaryContainer : colors.onSurface;
              const tileStyle: ViewStyle = {
                flex: 1, minHeight: 58, borderRadius: 12, paddingHorizontal: 6, paddingVertical: 8,
                alignItems: "center", justifyContent: "center", gap: 3, borderWidth: 1, borderColor: colors.outlineVariant,
                backgroundColor: isCustom ? colors.secondaryContainer : colors.surfaceContainerHigh,
              };
              return (
                <View testID={`novel_tap_zone_${idx}`} role="button" accessibilityLabel={`点击区域${kNovelTapZoneNames[idx]}：${novelTapActionLabel(key)}`} onPress={() => pickerZone.set(idx)} style={tileStyle}>
                  <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{kNovelTapZoneNames[idx]}</Text>
                  <View class="flex-row items-center gap-1">
                    <VenireGlyph name={novelTapActionIcon(key)} size={13} color={() => fg} />
                    <Text class="text-xs font-bold" style={{ color: fg }}>{novelTapActionLabel(key)}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </View>
      {activeZone !== null ? (
        <View style={{ backgroundColor: colors.surfaceContainerLow, borderRadius: 14, padding: 10, gap: 6 }}>
          <View class="flex-row items-center justify-between">
            <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`点击区域 · ${kNovelTapZoneNames[activeZone]}`}</Text>
            <Button variant="text" label="取消" accessibilityLabel="取消选择动作" onPress={() => pickerZone.set(null)} />
          </View>
          <View class="flex-row flex-wrap gap-1.5">
            {TAP_ACTION_ORDER.map((item) => (
              <Chip
                variant="filter" label={novelTapActionLabel(item.key)}
                selected={actions[activeZone] === item.code && normalizeTapAction(item.code) === item.key}
                onPress={() => { props.preferences.setClickAction(activeZone, item.code); pickerZone.set(null); }}
              />
            ))}
          </View>
        </View>
      ) : null}
    </Card>
  );
}

// --- novel_reader_preview_toggles.dart ---

export interface NovelTypographyToggleStageProps { readonly preferences: NovelReaderTypographyPreferences; }
const SAMPLE_TITLE = "第一章 归处";
const SAMPLE_BODY = "家里的女人们向来都是坚持等他回来后才吃晚饭，无非是吃得简单一点。可今天大概是因为事关重大，他竟把这事儿忘了。";

/** 1:1 对齐 Flutter `NovelTypographyToggleStage`。 */
export function NovelTypographyToggleStage(props: NovelTypographyToggleStageProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const tick = usePrefsTick(props.preferences);
  void tick();
  const prefs = props.preferences;
  const scheme = toNovelScheme(colors, theme().isDark);
  const paper = argbToHex(prefs.resolvePaper(scheme));
  const ink = argbToHex(prefs.resolveInk(scheme));
  const bar = (pct: `${number}%`) => <View style={{ width: pct, height: 4, borderRadius: 2, backgroundColor: colors.onSurfaceVariant }} />;

  const renderPair = (pairLabel: string, selected: boolean, offLabel: string, onLabel: string, onSelect: (v: boolean) => void, preview: (v: boolean) => JSX.Element) => (
    <View class="flex-row gap-2">
      {[false, true].map((val) => {
        const active = selected === val;
        const lbl = val ? onLabel : offLabel;
        const st: ViewStyle = {
          flex: 1, borderRadius: 12, padding: 8, gap: 6, borderWidth: active ? 2 : 1,
          backgroundColor: active ? colors.secondaryContainer : colors.surfaceContainerHigh,
          borderColor: active ? colors.primary : colors.outlineVariant,
        };
        return (
          <View role="button" accessibilityLabel={`${pairLabel}：${lbl}`} accessibilityState={{ selected: active }} onPress={() => onSelect(val)} style={st}>
            <View style={{ height: 34, justifyContent: "center" }}>{preview(val)}</View>
            <Text class={active ? "text-xs font-bold" : "text-xs font-medium"} style={{ color: active ? colors.onSecondaryContainer : colors.onSurface, textAlign: "center" }}>{lbl}</Text>
          </View>
        );
      })}
    </View>
  );

  return (
    <Card variant="filled" style={{ backgroundColor: colors.surfaceContainer, borderRadius: 16, padding: 12, gap: 10 }}>
      <View class="flex-col gap-0.5">
        <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>正文与标题样式</Text>
        <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>点选下方卡片，预览即时反映</Text>
      </View>
      <View style={{ backgroundColor: paper, borderRadius: 12, padding: 12, gap: 8, alignItems: prefs.titleCenter ? "center" : "flex-start", borderWidth: 1, borderColor: colors.outlineVariant }}>
        <Text style={{ color: ink, fontSize: 16, fontWeight: prefs.titleBold ? "800" : "400" }}>{SAMPLE_TITLE}</Text>
        <Text style={{ color: ink, fontSize: 14, lineHeight: Math.round(14 * Math.max(1.2, Math.min(2.2, prefs.lineHeight))), letterSpacing: prefs.letterSpacing, fontWeight: prefs.bodyBold ? "700" : "400", textAlign: prefs.justifyText ? "justify" : "left" }}>
          {`${"　".repeat(prefs.indentChars)}${SAMPLE_BODY}`}
        </Text>
      </View>
      {renderPair("对齐方式", prefs.justifyText, "左对齐", "两端对齐", (v) => prefs.setJustifyText(v), (v) => <View class="flex-col gap-1">{bar("100%")}{bar(v ? "100%" : "78%")}{bar(v ? "100%" : "90%")}{bar("50%")}</View>)}
      {renderPair("正文字重", prefs.bodyBold, "正文常规", "正文加粗", (v) => prefs.setBodyBold(v), (v) => <Text style={{ fontSize: 18, fontWeight: v ? "900" : "300", color: colors.onSurface, textAlign: "center" }}>文</Text>)}
      {renderPair("标题字重", prefs.titleBold, "标题常规", "标题加粗", (v) => prefs.setTitleBold(v), (v) => <Text style={{ fontSize: 18, fontWeight: v ? "900" : "300", color: colors.onSurface, textAlign: "center" }}>题</Text>)}
      {renderPair("标题对齐", prefs.titleCenter, "标题居左", "标题居中", (v) => prefs.setTitleCenter(v), (v) => <View class="flex-col gap-1" style={{ alignItems: v ? "center" : "flex-start" }}>{bar("42%")}{bar("100%")}{bar("100%")}</View>)}
    </Card>
  );
}

// --- novel_reader_panels.dart ---

export interface NovelExpressiveSheetProps {
  readonly title: string; readonly isWide: boolean; readonly onClose: () => void; readonly child: JSX.Element;
}

/** 1:1 对齐 Flutter `NovelExpressiveSheet`。 */
export function NovelExpressiveSheet(props: NovelExpressiveSheetProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const backdropStyle: ViewStyle = {
    position: "absolute", top: 0, right: 0, bottom: 0, left: 0,
    backgroundColor: props.isWide ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.45)",
    alignItems: props.isWide ? "flex-end" : "center", justifyContent: props.isWide ? "center" : "flex-end", padding: props.isWide ? 18 : 0,
  };
  const cardStyle: ViewStyle = props.isWide
    ? { width: 380, maxHeight: "88%", backgroundColor: colors.surfaceContainerLow, borderRadius: 28, padding: 16, gap: 12, borderWidth: 1, borderColor: colors.outlineVariant }
    : { width: "100%", maxWidth: 680, maxHeight: "74%", backgroundColor: colors.surfaceContainerLow, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 16, gap: 12 };
  return (
    <View testID="novel_expressive_sheet" style={backdropStyle}>
      <View role="button" accessibilityLabel="关闭设置面板" onPress={props.onClose} style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }} />
      <View style={cardStyle}>
        {!props.isWide ? <View class="items-center"><View style={{ width: 40, height: 4, borderRadius: 999, backgroundColor: colors.onSurfaceVariant, opacity: 0.34 }} /></View> : null}
        <View class="flex-row items-center gap-2">
          <Text class="flex-1 text-lg font-bold" style={{ color: colors.onSurface }}>{props.title}</Text>
          <Tooltip text="关闭" placement="bottom">
            <IconButton testID="novel_reader_sheet_close_btn" accessibilityLabel="关闭" variant="tonal" size={34} onPress={props.onClose}>
              <VenireGlyph name="close" size={18} color={() => theme().colors.onSecondaryContainer} />
            </IconButton>
          </Tooltip>
        </View>
        <View class="flex-1 min-h-0">{props.child}</View>
      </View>
    </View>
  );
}

export interface NovelExpressiveSegmentedTabsProps {
  readonly labels: readonly string[]; readonly selectedIndex: number; readonly onSelect: (index: number) => void;
  readonly glyphs?: readonly VenireGlyphName[]; readonly displayMode?: "expanded" | "compact";
}

/** 1:1 对齐 Flutter `NovelExpressiveSegmentedTabs`。 */
export function NovelExpressiveSegmentedTabs(props: NovelExpressiveSegmentedTabsProps) {
  const colors = useVenireExpressiveTheme()().colors;
  return (
    <View class="flex-row gap-1.5">
      {props.labels.map((label, idx) => {
        const active = idx === props.selectedIndex;
        const g = props.glyphs?.[idx];
        const tabStyle: ViewStyle = {
          flex: props.displayMode === "compact" ? 0 : 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
          gap: 5, paddingHorizontal: 10, paddingVertical: 8, borderRadius: active ? 999 : 12,
          backgroundColor: active ? colors.primaryContainer : colors.surfaceContainerHigh,
        };
        return (
          <View role="button" accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={() => props.onSelect(idx)} style={tabStyle}>
            {g ? <VenireGlyph name={g} size={15} color={() => (active ? colors.onPrimaryContainer : colors.onSurfaceVariant)} /> : null}
            <Text class={active ? "text-xs font-bold" : "text-xs font-medium"} style={{ color: active ? colors.onPrimaryContainer : colors.onSurface }}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export interface NovelTypographySettingsPanelProps {
  readonly preferences: NovelReaderTypographyPreferences; readonly initialSection?: number;
  readonly compact?: boolean; readonly nightSettings?: JSX.Element | null;
  readonly onOpenFullSettings?: () => void; readonly onOpenTtsPanel?: () => void;
}

/** 1:1 对齐 Flutter `NovelTypographySettingsPanel`。 */
export function NovelTypographySettingsPanel(props: NovelTypographySettingsPanelProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const tick = usePrefsTick(props.preferences);
  const pageCount = props.nightSettings ? 4 : 3;
  const section = signal<number>(Math.max(0, Math.min(pageCount - 1, props.initialSection ?? 0)));
  void tick();
  const prefs = props.preferences;
  const scheme = toNovelScheme(colors, theme().isDark);
  const tabLabels = props.nightSettings ? ["外观主题", "排版参数", "朗读与辅助", "进阶"] : ["外观主题", "排版参数", "朗读与辅助"];
  const tabGlyphs: readonly VenireGlyphName[] = props.nightSettings ? ["palette", "textShort", "volume", "sliders"] : ["palette", "textShort", "volume"];
  const active = Math.min(section(), pageCount - 1);

  const toggleRow = (title: string, desc: string | undefined, value: boolean, disabled: boolean, onChange: (v: boolean) => void) => (
    <View style={{ backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10, opacity: disabled ? 0.56 : 1 }}>
      <View class="flex-col flex-1 gap-0.5">
        <Text class="text-sm font-semibold" style={{ color: colors.onSurface }}>{title}</Text>
        {desc ? <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{desc}</Text> : null}
      </View>
      <Switch checked={value} disabled={disabled} accessibilityLabel={title} onChange={(e) => { if (!disabled) onChange(e.checked); }} />
    </View>
  );

  return (
    <View testID="novel_typography_settings_panel" class="flex-1 gap-2.5">
      <NovelExpressiveSegmentedTabs labels={tabLabels} glyphs={tabGlyphs} selectedIndex={active} onSelect={(i) => section.set(i)} />
      <Scroll class="flex-1" contentClass="gap-2.5 pb-4">
        {active === 0 ? (
          <>
            <Card variant="filled" style={{ backgroundColor: colors.surfaceContainer, borderRadius: 16, padding: 12, gap: 8 }}>
              <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`纸张与夜间主题 · ${NOVEL_PAPER_PRESET_META[prefs.themePreset].label}`}</Text>
              <View class="flex-row flex-wrap gap-2">
                {PRESET_VALUES.map((preset) => {
                  const selected = prefs.themePreset === preset;
                  const paper = argbToHex(resolvePaperPresetColor(preset, scheme));
                  const ink = argbToHex(resolvePaperPresetInk(preset, scheme));
                  return (
                    <View role="button" accessibilityLabel={`纸张主题：${NOVEL_PAPER_PRESET_META[preset].label}`} accessibilityState={{ selected }} onPress={() => prefs.setThemePreset(preset)} style={{ alignItems: "center", gap: 4, padding: 4 }}>
                      <View style={{ width: 42, height: 42, borderRadius: 999, backgroundColor: paper, alignItems: "center", justifyContent: "center", borderWidth: selected ? 2.5 : 1, borderColor: selected ? colors.primary : colors.outlineVariant }}>
                        <Text style={{ color: ink, fontSize: 13, fontWeight: "700" }}>{selected ? "✓" : "文"}</Text>
                      </View>
                      <Text class="text-xs" style={{ color: selected ? colors.primary : colors.onSurfaceVariant, fontWeight: selected ? "700" : "400" }}>{NOVEL_PAPER_PRESET_META[preset].label}</Text>
                    </View>
                  );
                })}
              </View>
            </Card>
            <NovelExpressiveSliderCard label="夜间压暗" valueText={`${Math.round(prefs.dimLevel * 100)}%`} value={prefs.dimLevel} min={0} max={0.65} onChanged={(v) => prefs.setDimLevel(v)} />
            <NovelExpressiveOptionCard label="翻页与版面模式" selected={prefs.readingMode} options={MODE_VALUES.map((m) => [m, NOVEL_READING_MODE_LABELS[m]] as const)} onSelected={(m) => prefs.setReadingMode(m)} />
            <NovelExpressiveOptionCard label="正文字体" selected={prefs.readerFont} options={FONT_VALUES.map((f) => [f, fontLabel(f)] as const)} onSelected={(f) => prefs.setReaderFont(f)} />
            <NovelExpressiveOptionCard label="繁简转换" selected={prefs.chineseConvert} options={[[0, "原文"], [1, "简转繁"], [2, "繁转简"]] as const} onSelected={(v) => prefs.setChineseConvert(v)} />
            {toggleRow("显示章节插图", "关闭后隐藏正文中的内嵌插图，仅保留文字", prefs.showIllustrations, false, (v) => prefs.setShowIllustrations(v))}
            {toggleRow("双击段落弹出原文/翻译", undefined, prefs.tapToTranslateEnabled, false, (v) => prefs.setTapToTranslateEnabled(v))}
          </>
        ) : active === 1 ? (
          <>
            <Card variant="filled" style={{ backgroundColor: colors.surfaceContainer, borderRadius: 16, padding: 12, gap: 8 }}>
              <View class="flex-row items-center justify-between gap-2">
                <Text class="text-sm font-semibold" style={{ color: colors.onSurface }}>字号</Text>
                <View class="flex-row items-center gap-1.5">
                  <Button variant="tonal" label="A-" accessibilityLabel="减小字号" onPress={() => prefs.setFontSize(prefs.fontSize - 1)} />
                  <Button variant="filled" label={`${Math.round(prefs.fontSize)} sp`} accessibilityLabel="恢复默认字号" onPress={() => prefs.setFontSize(18)} />
                  <Button variant="tonal" label="A+" accessibilityLabel="增大字号" onPress={() => prefs.setFontSize(prefs.fontSize + 1)} />
                </View>
              </View>
              <Slider value={Math.max(12, Math.min(40, prefs.fontSize))} min={12} max={40} accessibilityLabel="正文字号滑块" onChange={(e) => prefs.setFontSize(Math.round(typeof e.value === "number" ? e.value : e.value[0]))} />
            </Card>
            <NovelExpressiveSliderCard label="标题字号" valueText={`${Math.round(prefs.titleFontSize)} sp`} value={prefs.titleFontSize} min={14} max={48} onChanged={(v) => prefs.setTitleFontSize(Math.round(v))} />
            <NovelExpressiveSliderCard label="行距" valueText={`${prefs.lineHeight.toFixed(2)}x`} value={prefs.lineHeight} min={NovelReaderTypographyPreferences.minLineHeight} max={NovelReaderTypographyPreferences.maxLineHeight} onChanged={(v) => prefs.setLineHeight(v)} />
            <NovelExpressiveSliderCard label="段距" valueText={prefs.paragraphSpacing.toFixed(2)} value={prefs.paragraphSpacing} min={0} max={2} onChanged={(v) => prefs.setParagraphSpacing(v)} />
            <NovelExpressiveSliderCard label="字距" valueText={`${prefs.letterSpacing.toFixed(1)} sp`} value={prefs.letterSpacing} min={-1} max={4} onChanged={(v) => prefs.setLetterSpacing(v)} />
            <NovelExpressiveSliderCard label="标题下距" valueText={`${prefs.titleSpacing.toFixed(1)} 行`} value={prefs.titleSpacing} min={0} max={3} divisions={30} onChanged={(v) => prefs.setTitleSpacing(v)} />
            <NovelExpressiveSliderCard label="章节间距" valueText={`${prefs.chapterSpacing.toFixed(1)} 行`} value={prefs.chapterSpacing} min={0} max={5} divisions={50} onChanged={(v) => prefs.setChapterSpacing(v)} />
            <NovelExpressiveSliderCard label="首行缩进" valueText={`${prefs.indentChars} 字`} value={prefs.indentChars} min={0} max={4} divisions={4} onChanged={(v) => prefs.setIndentChars(Math.round(v))} />
            <NovelExpressiveSliderCard label="每行字数上限" valueText={prefs.lineChars >= NovelReaderTypographyPreferences.maxLineChars ? "不限" : `${prefs.lineChars} 字`} value={prefs.lineChars} min={10} max={60} divisions={50} onChanged={(v) => prefs.setLineChars(Math.round(v))} />
            <NovelExpressiveSliderCard label="左右边距" valueText={`${Math.round(prefs.horizontalPadding)} dp`} value={prefs.horizontalPadding} min={0} max={96} onChanged={(v) => prefs.setHorizontalPadding(v)} />
            <NovelExpressiveSliderCard label="正文最大宽度" valueText={`${Math.round(prefs.maxContentWidth)} dp`} value={prefs.maxContentWidth} min={420} max={1200} onChanged={(v) => prefs.setMaxContentWidth(v)} />
            <NovelTypographyToggleStage preferences={prefs} />
          </>
        ) : active === 2 ? (
          <>
            <NovelTapActionGridCard preferences={prefs} />
            <NovelExpressiveOptionCard label="翻页动画速度" selected={prefs.pageTurnSpeed} options={SPEED_VALUES.map((s) => [s, turnSpeedLabel(s)] as const)} onSelected={(s) => prefs.setPageTurnSpeed(s)} />
            <NovelExpressiveSliderCard label="翻页保留行数" valueText={`${prefs.pageTurnOverlap} 行`} value={prefs.pageTurnOverlap} min={0} max={3} divisions={3} onChanged={(v) => prefs.setPageTurnOverlap(Math.round(v))} />
            {toggleRow("音量键翻页", "阅读时使用实体音量键上下翻页", prefs.volumeKeyPage, false, (v) => prefs.setVolumeKeyPage(v))}
            {toggleRow("反转音量键方向", "音量上改为下一页、音量下改为上一页", prefs.volumeKeyReversed, !prefs.volumeKeyPage, (v) => prefs.setVolumeKeyReversed(v))}
            <NovelExpressiveSliderCard label="朗读语速" valueText={`${prefs.ttsSpeed.toFixed(2)}x`} value={prefs.ttsSpeed} min={0.5} max={2.5} onChanged={(v) => prefs.setTtsSpeed(v)} />
            {props.onOpenTtsPanel ? <Button variant="tonal" label="语音引擎、音色与定时" accessibilityLabel="语音引擎、音色与定时" onPress={props.onOpenTtsPanel} /> : null}
            <NovelExpressiveSliderCard label="自动滚动速度" valueText={`${Math.round(prefs.autoScrollSpeed)} dp/s`} value={prefs.autoScrollSpeed} min={16} max={180} onChanged={(v) => prefs.setAutoScrollSpeed(v)} />
            <NovelExpressiveSliderCard label="护眼休息提醒" valueText={prefs.eyeCareMinutes === 0 ? "已关闭" : `${prefs.eyeCareMinutes} 分钟`} value={prefs.eyeCareMinutes} min={0} max={120} divisions={12} onChanged={(v) => prefs.setEyeCareMinutes(Math.round(v))} />
            <Button variant="outlined" label="恢复默认阅读设置" accessibilityLabel="恢复默认阅读设置" onPress={() => prefs.resetDefaults()} />
          </>
        ) : (props.nightSettings ?? null)}
      </Scroll>
    </View>
  );
}

export interface NovelReaderSettingsLauncherCardProps { readonly preferences: NovelReaderTypographyPreferences; readonly isWide?: boolean; }

/** 1:1 对齐 Flutter `NovelReaderSettingsLauncherCard`。 */
export function NovelReaderSettingsLauncherCard(props: NovelReaderSettingsLauncherCardProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const tick = usePrefsTick(props.preferences);
  const openSection = signal<number | null>(null);
  void tick();
  const prefs = props.preferences;
  const scheme = toNovelScheme(colors, theme().isDark);
  const paper = argbToHex(resolvePaperPresetColor(prefs.themePreset, scheme));
  const ink = argbToHex(resolvePaperPresetInk(prefs.themePreset, scheme));

  return (
    <View testID="novel_reader_settings_launcher_card" class="gap-2">
      <Card variant="filled" style={{ backgroundColor: colors.surfaceContainerLow, borderRadius: 16, padding: 14, gap: 10, borderWidth: 1, borderColor: colors.outlineVariant }}>
        <View class="flex-row items-center gap-2">
          <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: paper, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.outlineVariant }}>
            <Text style={{ color: ink, fontSize: 12, fontWeight: "800" }}>文</Text>
          </View>
          <View class="flex-col flex-1 min-w-0">
            <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>Night 电子书阅读器</Text>
            <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>
              {`${NOVEL_PAPER_PRESET_META[prefs.themePreset].label} · ${NOVEL_READING_MODE_LABELS[prefs.readingMode]} · ${Math.round(prefs.fontSize)}sp · ${prefs.lineHeight.toFixed(1)}x`}
            </Text>
          </View>
        </View>
        <View style={{ backgroundColor: paper, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: colors.outlineVariant }}>
          <Text style={{ color: ink, fontSize: Math.max(11, Math.min(16, prefs.fontSize * 0.72)), lineHeight: Math.round(14 * Math.max(1.25, Math.min(2.0, prefs.lineHeight))) }}>
            夜风拂过画廊长廊，纸页质感与字距实时同步至 Night 阅读器。
          </Text>
        </View>
        <View class="flex-row flex-wrap gap-1.5">
          {PRESET_VALUES.map((preset) => {
            const active = prefs.themePreset === preset;
            return (
              <View role="button" accessibilityLabel={`切换纸张预设：${NOVEL_PAPER_PRESET_META[preset].label}`} accessibilityState={{ selected: active }} onPress={() => prefs.setThemePreset(preset)} style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: active ? 12 : 999, backgroundColor: active ? colors.primaryContainer : colors.surfaceContainerHighest, borderWidth: 1, borderColor: active ? colors.primary : colors.outlineVariant }}>
                <View style={{ width: 11, height: 11, borderRadius: 999, backgroundColor: argbToHex(resolvePaperPresetColor(preset, scheme)), borderWidth: 1, borderColor: colors.outlineVariant }} />
                <Text class="text-xs" style={{ color: active ? colors.onPrimaryContainer : colors.onSurface, fontWeight: active ? "700" : "500" }}>{NOVEL_PAPER_PRESET_META[preset].label}</Text>
              </View>
            );
          })}
        </View>
        <View class="flex-row flex-wrap gap-2">
          <Button testID="night_embedded_open_reader_settings" variant="tonal" label="打开 Night 阅读器设置" accessibilityLabel="打开 Night 阅读器设置" onPress={() => openSection.set(0)} />
          <Button testID="night_embedded_open_tts_settings" variant="outlined" label="朗读与翻页手势" accessibilityLabel="朗读与翻页手势" onPress={() => openSection.set(2)} />
        </View>
      </Card>
      {openSection() !== null ? (
        <NovelExpressiveSheet title="Night 小说阅读器设置" isWide={props.isWide ?? true} onClose={() => openSection.set(null)} child={<NovelTypographySettingsPanel preferences={prefs} initialSection={openSection() ?? 0} />} />
      ) : null}
    </View>
  );
}
