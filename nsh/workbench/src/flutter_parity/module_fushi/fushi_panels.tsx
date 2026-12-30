/**
 * 1:1 Flutter -> NSH parity port for `module_fushi`:
 * - `flutter/modules/module_fushi/lib/src/fushi_novel_reader_panels.dart`
 * - `flutter/modules/module_fushi/lib/src/fushi_novel_reader_settings_panel.dart`
 *
 * Re-exports all classes/types from `fushi_reader_preferences.ts` and strictly
 * reuses `nsh-m3` (0.3.3), `useVenireExpressiveTheme`, and `VenireGlyph`.
 */

import { Scroll, Text, View, signal, type JSX } from "nsh";
import { Button, Card, Chip, Divider, IconButton, Slider, Switch, TextField, Tooltip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import type { OpenNovelRequest } from "../venire_contracts";
import {
  FushiNovelBookmarkEntry,
  FushiNovelOutlineEntry,
  FushiNovelPaperTheme,
  FushiNovelReaderPreferences,
  FushiNovelThemePreset,
  alphaHex,
  clamp,
  copyToClipboard,
  type FushiNovelThemePresetName,
  type FushiNovelThemePresetSpec,
} from "./fushi_reader_preferences";

export {
  FushiNovelBookmarkEntry,
  FushiNovelOutlineEntry,
  FushiNovelPaperTheme,
  FushiNovelReaderPreferences,
  FushiNovelThemePreset,
  type FushiNovelThemePresetName,
  type FushiNovelThemePresetSpec,
};

// ---------------------------------------------------------------------------
// FushiReaderExpressiveSheet
// ---------------------------------------------------------------------------

export interface FushiReaderExpressiveSheetProps {
  readonly title: string;
  readonly isWide: boolean;
  readonly onClose: () => void;
  readonly children?: JSX.Element;
}

/** 自适应 Expressive 面板容器：宽屏右侧悬浮侧卡，窄屏底部圆顶抽屉。 */
export function FushiReaderExpressiveSheet(props: FushiReaderExpressiveSheetProps) {
  const c = useVenireExpressiveTheme()().colors;
  const isWide = props.isWide;
  return (
    <View
      testID="fushi_reader_expressive_sheet_backdrop"
      class="absolute inset-0"
      style={{
        backgroundColor: isWide ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.42)",
        alignItems: isWide ? "flex-end" : "center",
        justifyContent: isWide ? "center" : "flex-end",
        padding: isWide ? 16 : 0,
      }}
    >
      <View role="button" accessibilityLabel="关闭面板遮罩" onPress={props.onClose} class="absolute inset-0" />
      <Card
        testID="fushi_reader_expressive_sheet"
        variant="elevated"
        containerColor="surfaceContainerLow"
        style={{
          width: "100%",
          maxWidth: isWide ? 368 : 640,
          maxHeight: isWide ? "86%" : "72%",
          borderRadius: 28,
          borderBottomLeftRadius: isWide ? 28 : 0,
          borderBottomRightRadius: isWide ? 28 : 0,
          overflow: "hidden",
        }}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 18, rowGap: 12 }}>
          {!isWide ? (
            <View style={{ alignItems: "center" }}>
              <View style={{ width: 40, height: 4, borderRadius: 99, backgroundColor: alphaHex(c.onSurfaceVariant, 0.34) }} />
            </View>
          ) : null}
          <View class="flex-row items-center gap-2">
            <Text class="flex-1 text-xl font-bold" role="header" style={{ color: c.onSurface }}>{props.title}</Text>
            <Tooltip text="关闭" placement="bottom">
              <IconButton testID="fushi_reader_sheet_close" variant="tonal" size={34} accessibilityLabel="关闭" onPress={props.onClose}>
                <VenireGlyph name="close" size={18} color={() => c.onSurface} />
              </IconButton>
            </Tooltip>
          </View>
          <View style={{ flexShrink: 1, minHeight: 0 }}>{props.children}</View>
        </View>
      </Card>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Shared slider row & FushiNovelSettingsSheetContent
// ---------------------------------------------------------------------------

interface SliderSettingRowProps {
  readonly label: string;
  readonly valueLabel: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChanged: (value: number) => void;
}

function SliderSettingRow(props: SliderSettingRowProps) {
  const c = useVenireExpressiveTheme()().colors;
  return (
    <View style={{ rowGap: 2 }}>
      <View class="flex-row items-center justify-between">
        <Text class="text-sm" style={{ color: c.onSurface }}>{props.label}</Text>
        <Text class="text-xs font-semibold" style={{ color: c.primary }}>{props.valueLabel}</Text>
      </View>
      <Slider
        value={props.value}
        min={props.min}
        max={props.max}
        onChange={(e) => {
          const next = Array.isArray(e.value) ? e.value[0] : e.value;
          props.onChanged(clamp(Math.round(next / props.step) * props.step, props.min, props.max));
        }}
      />
    </View>
  );
}

export interface FushiNovelSettingsSheetContentProps {
  readonly preferences: FushiNovelReaderPreferences;
}

/** 排版与主题设置内容（内嵌于 Expressive 面板，改动即时生效）。 */
export function FushiNovelSettingsSheetContent(props: FushiNovelSettingsSheetContentProps) {
  const c = useVenireExpressiveTheme()().colors;
  const prefs = props.preferences;
  return (
    <Scroll contentClass="gap-3">
      <Text class="text-sm font-semibold" style={{ color: c.onSurfaceVariant }}>纸张主题</Text>
      <View class="flex-row flex-wrap gap-2">
        {FushiNovelPaperTheme.values.map((theme) => (
          <View class="flex-row items-center gap-1">
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: theme.resolvePaper(c.surface),
                borderWidth: 1,
                borderColor: alphaHex(c.outlineVariant, 0.7),
              }}
            />
            <Chip
              testID={`fushi_theme_${theme.name}`}
              variant="filter"
              label={theme.label}
              selected={prefs.paperTheme.name === theme.name}
              accessibilityLabel={`切换纸张主题为${theme.label}`}
              onPress={() => prefs.setPaperTheme(theme)}
            />
          </View>
        ))}
      </View>
      <SliderSettingRow label="正文字号" valueLabel={`${Math.round(prefs.fontSize)}sp`} value={prefs.fontSize} min={13} max={28} step={1} onChanged={(v) => prefs.setFontSize(v)} />
      <SliderSettingRow label="行间距" valueLabel={prefs.lineHeight.toFixed(2)} value={prefs.lineHeight} min={1.4} max={2.4} step={0.1} onChanged={(v) => prefs.setLineHeight(v)} />
      <SliderSettingRow label="段落间距" valueLabel={`${Math.round(prefs.paragraphSpacing)}dp`} value={prefs.paragraphSpacing} min={6} max={28} step={2} onChanged={(v) => prefs.setParagraphSpacing(v)} />
      <SliderSettingRow label="页边距" valueLabel={`${Math.round(prefs.horizontalPadding)}dp`} value={prefs.horizontalPadding} min={12} max={48} step={3} onChanged={(v) => prefs.setHorizontalPadding(v)} />
      <View class="flex-row items-center justify-between gap-3 pt-1">
        <Text class="flex-1 text-sm" style={{ color: c.onSurface }}>每次静默自动恢复上次阅读进度</Text>
        <Switch checked={prefs.autoRestoreProgress} accessibilityLabel="每次静默自动恢复上次阅读进度" onChange={(e) => prefs.setAutoRestoreProgress(e.checked)} />
      </View>
    </Scroll>
  );
}

// ---------------------------------------------------------------------------
// FushiNovelOutlinePanel
// ---------------------------------------------------------------------------

export interface FushiNovelOutlinePanelProps {
  readonly entries: readonly FushiNovelOutlineEntry[];
  readonly onSelect: (entry: FushiNovelOutlineEntry) => void;
}

/** 目录面板。 */
export function FushiNovelOutlinePanel(props: FushiNovelOutlinePanelProps) {
  const c = useVenireExpressiveTheme()().colors;
  if (props.entries.length === 0) {
    return (
      <View style={{ paddingVertical: 16 }}>
        <Text class="text-sm" style={{ color: c.onSurfaceVariant }}>当前文本未检测到章节标题或分页标记。</Text>
      </View>
    );
  }
  return (
    <Scroll contentClass="gap-1.5">
      {props.entries.map((entry) => (
        <View
          role="button"
          accessibilityLabel={`跳转到章节：${entry.title}`}
          onPress={() => props.onSelect(entry)}
          class="flex-row items-center gap-2"
          style={{ paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, backgroundColor: c.surfaceContainer }}
        >
          <Text class="flex-1 text-sm" style={{ color: c.onSurface }}>{entry.title}</Text>
          <VenireGlyph name="chevronForward" size={18} color={() => c.onSurfaceVariant} />
        </View>
      ))}
    </Scroll>
  );
}

// ---------------------------------------------------------------------------
// FushiNovelSearchPanel
// ---------------------------------------------------------------------------

export interface FushiNovelSearchPanelProps {
  readonly paragraphs: readonly string[];
  readonly initialQuery: string;
  readonly onQueryChanged: (query: string) => void;
  readonly onJumpToParagraph: (paragraphIndex: number) => void;
}

/** 正文搜索面板（大小写不敏感子串检索，最多返回 60 处匹配）。 */
export function FushiNovelSearchPanel(props: FushiNovelSearchPanelProps) {
  const c = useVenireExpressiveTheme()().colors;
  const querySignal = signal<string>(props.initialQuery);
  const query = querySignal().trim();
  const hits: Array<{ readonly index: number; readonly text: string }> = [];
  if (query.length > 0) {
    const lower = query.toLowerCase();
    for (let i = 0; i < props.paragraphs.length; i++) {
      const p = props.paragraphs[i];
      if (p.toLowerCase().includes(lower)) {
        hits.push({ index: i, text: p });
        if (hits.length >= 60) break;
      }
    }
  }
  return (
    <View style={{ rowGap: 10 }}>
      <View class="flex-row items-center gap-2">
        <View class="flex-1">
          <TextField
            testID="fushi_novel_search_field"
            variant="filled"
            value={querySignal()}
            placeholder="搜索正文关键词"
            accessibilityLabel="搜索正文关键词"
            onChange={(e) => { querySignal.set(e.value); props.onQueryChanged(e.value); }}
          />
        </View>
        {query.length > 0 ? (
          <IconButton variant="text" size={34} accessibilityLabel="清空搜索词" onPress={() => { querySignal.set(""); props.onQueryChanged(""); }}>
            <VenireGlyph name="close" size={18} color={() => c.onSurfaceVariant} />
          </IconButton>
        ) : null}
      </View>
      {query.length > 0 && hits.length === 0 ? (
        <Text class="text-sm" style={{ color: c.onSurfaceVariant }}>没有匹配的正文段落</Text>
      ) : hits.length > 0 ? (
        <View style={{ rowGap: 8 }}>
          <Text class="text-xs font-semibold" style={{ color: c.primary }}>{`找到 ${hits.length} 处匹配`}</Text>
          <Scroll style={{ maxHeight: 280 }} contentClass="gap-1.5">
            {hits.map((hit) => (
              <View
                role="button"
                accessibilityLabel={`跳转到匹配段落 ${hit.index + 1}`}
                onPress={() => props.onJumpToParagraph(hit.index)}
                style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: c.surfaceContainer }}
              >
                <Text class="text-xs" style={{ color: c.onSurface }}>{hit.text}</Text>
              </View>
            ))}
          </Scroll>
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// FushiNovelMorePanel
// ---------------------------------------------------------------------------

export interface FushiNovelMorePanelProps {
  readonly request: OpenNovelRequest;
  readonly preferences: FushiNovelReaderPreferences;
  readonly autoScrollEnabled: boolean;
  readonly bookmarks: readonly FushiNovelBookmarkEntry[];
  readonly onToggleAutoScroll: () => void;
  readonly onAddBookmark: () => void;
  readonly onJumpBookmark: (entry: FushiNovelBookmarkEntry) => void;
  readonly onDeleteBookmark: (id: string) => void;
  readonly onOpenTranslateNow: () => void;
  readonly onClose: () => void;
}

/** 「更多操作」面板：集中收纳窗口翻译、自动滚动、本地书签、标签与复制全文。 */
export function FushiNovelMorePanel(props: FushiNovelMorePanelProps) {
  const c = useVenireExpressiveTheme()().colors;
  const copiedToast = signal<boolean>(false);
  const delegate = props.request.sessionDelegate;
  const metaParts: string[] = [];
  if (props.request.authorName?.trim()) metaParts.push(`作者：${props.request.authorName.trim()}`);
  if (props.request.seriesTitle?.trim()) metaParts.push(`系列：${props.request.seriesTitle.trim()}`);

  return (
    <Scroll contentClass="gap-3">
      {metaParts.length > 0 ? <Text class="text-xs font-medium" style={{ color: c.onSurfaceVariant }}>{metaParts.join(" · ")}</Text> : null}
      <Card variant="filled" containerColor="surfaceContainer" radius={18}>
        <View style={{ paddingHorizontal: 12, paddingVertical: 8, rowGap: 8 }}>
          <View class="flex-row items-center gap-2.5">
            <VenireGlyph name="translate" size={20} color={() => c.onSurfaceVariant} />
            <View class="flex-1 gap-0.5">
              <Text class="text-sm font-medium" style={{ color: c.onSurface }}>点击段落触发窗口翻译</Text>
              <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>开启后轻点任意段落呼出悬浮译文窗；平时也可划词触发</Text>
            </View>
            <Switch testID="fushi_more_tap_translate_switch" checked={props.preferences.tapToTranslateEnabled} accessibilityLabel="点击段落触发窗口翻译" onChange={(e) => props.preferences.setTapToTranslateEnabled(e.checked)} />
          </View>
          <Divider />
          <View class="flex-row items-center gap-2.5">
            <VenireGlyph name="speed" size={20} color={() => c.onSurfaceVariant} />
            <View class="flex-1 gap-0.5">
              <Text class="text-sm font-medium" style={{ color: c.onSurface }}>自动滚动阅读</Text>
              <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>以柔和匀速自动向下推进正文</Text>
            </View>
            <Switch testID="fushi_more_auto_scroll_switch" checked={props.autoScrollEnabled} accessibilityLabel="自动滚动阅读" onChange={() => props.onToggleAutoScroll()} />
          </View>
        </View>
      </Card>
      <View class="flex-row flex-wrap gap-2">
        <Button testID="fushi_more_open_translate_btn" variant="tonal" label="打开窗口翻译" accessibilityLabel="打开窗口翻译" onPress={() => { props.onClose(); props.onOpenTranslateNow(); }} />
        <Button variant="tonal" label="添加当前书签" accessibilityLabel="添加当前书签" onPress={props.onAddBookmark} />
        <Button variant="tonal" label={copiedToast() ? "已复制全文" : "复制全文"} accessibilityLabel="复制全文到剪贴板" onPress={() => { if (copyToClipboard(props.request.contentText)) copiedToast.set(true); }} />
        {delegate?.onOpenAuthor ? (
          <Button variant="tonal" label="打开作者页" accessibilityLabel="打开作者页" onPress={() => { props.onClose(); delegate.onOpenAuthor?.(); }} />
        ) : null}
      </View>
      {props.bookmarks.length > 0 ? (
        <View style={{ rowGap: 6 }}>
          <Text class="text-xs font-semibold" style={{ color: c.onSurfaceVariant }}>{`本地书签（${props.bookmarks.length}）`}</Text>
          {props.bookmarks.map((mark) => (
            <View class="flex-row items-center gap-2" style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: c.surfaceContainer }}>
              <View role="button" accessibilityLabel={`跳转到书签：${mark.label}`} onPress={() => { props.onJumpBookmark(mark); props.onClose(); }} class="flex-1 gap-0.5">
                <Text class="text-sm" style={{ color: c.onSurface }}>{mark.excerpt}</Text>
                <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>{`${mark.label} · ${Math.round(mark.progress * 100)}%`}</Text>
              </View>
              <IconButton variant="text" size={32} accessibilityLabel={`删除书签：${mark.label}`} onPress={() => props.onDeleteBookmark(mark.id)}>
                <VenireGlyph name="delete" size={18} color={() => c.onSurfaceVariant} />
              </IconButton>
            </View>
          ))}
        </View>
      ) : null}
      {props.request.tags.length > 0 ? (
        <View style={{ rowGap: 6 }}>
          <Text class="text-xs font-semibold" style={{ color: c.onSurfaceVariant }}>作品标签</Text>
          <View class="flex-row flex-wrap gap-1.5">
            {props.request.tags.slice(0, 16).map((tag) => (
              <Chip variant="assist" label={`#${tag}`} disabled={!delegate?.onOpenTag} accessibilityLabel={`搜索标签：${tag}`} onPress={() => { props.onClose(); delegate?.onOpenTag?.(tag); }} />
            ))}
          </View>
        </View>
      ) : null}
    </Scroll>
  );
}

// ---------------------------------------------------------------------------
// FushiNovelTranslateCard
// ---------------------------------------------------------------------------

export interface FushiNovelTranslateCardProps {
  readonly sourceText: string;
  readonly onClose: () => void;
}

/** 轻量悬浮翻译/查词窗口（按需出现）。 */
export function FushiNovelTranslateCard(props: FushiNovelTranslateCardProps) {
  const c = useVenireExpressiveTheme()().colors;
  const copied = signal<boolean>(false);
  const trimmed = props.sourceText.trim();
  return (
    <Card testID="fushi_novel_translate_popup" variant="elevated" containerColor="surfaceContainerHigh" radius={24} style={{ maxWidth: 460 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, rowGap: 8 }}>
        <View class="flex-row items-center gap-2">
          <VenireGlyph name="translate" size={18} color={() => c.primary} />
          <Text class="flex-1 text-sm font-bold" style={{ color: c.onSurface }}>窗口翻译</Text>
          <Tooltip text="复制原文" placement="top">
            <IconButton variant="text" size={32} accessibilityLabel="复制原文" onPress={() => { if (copyToClipboard(trimmed)) copied.set(true); }}>
              <VenireGlyph name={copied() ? "check" : "copy"} size={18} color={() => c.onSurfaceVariant} />
            </IconButton>
          </Tooltip>
          <Tooltip text="关闭窗口翻译" placement="top">
            <IconButton variant="text" size={32} accessibilityLabel="关闭窗口翻译" onPress={props.onClose}>
              <VenireGlyph name="close" size={18} color={() => c.onSurfaceVariant} />
            </IconButton>
          </Tooltip>
        </View>
        <View style={{ padding: 10, borderRadius: 14, backgroundColor: c.surfaceContainer }}>
          <Text class="text-sm" style={{ color: c.onSurface }}>{trimmed.length === 0 ? "请轻点段落或划选正文片段进行翻译。" : trimmed}</Text>
        </View>
        <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>提示：翻译引擎已按需挂载于此窗口，平时收起不占阅读区。</Text>
      </View>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// FushiEmbeddedNovelReaderSettingsPanel (fushi_novel_reader_settings_panel.dart)
// ---------------------------------------------------------------------------

export interface FushiEmbeddedNovelReaderSettingsPanelProps {
  readonly preferences: FushiNovelReaderPreferences;
}

/** Fushi 原地嵌入式小说阅读器设置面板（供 Ptilo 设置页与阅读器底栏共用）。 */
export function FushiEmbeddedNovelReaderSettingsPanel(props: FushiEmbeddedNovelReaderSettingsPanelProps) {
  const c = useVenireExpressiveTheme()().colors;
  const prefs = props.preferences;
  return (
    <Card variant="filled" containerColor="surfaceContainerLow" radius={20}>
      <View style={{ padding: 16, rowGap: 10 }}>
        <View class="flex-row items-center gap-2">
          <VenireGlyph name="openBook" fill={1} size={20} color={() => c.primary} />
          <Text class="flex-1 text-base font-bold" style={{ color: c.onSurface }}>Fushi 小说阅读器排版与朗读（统一配置源）</Text>
          <Chip variant="assist" label="Fushi 直连" accessibilityLabel="Fushi 直连" />
        </View>
        <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>字号、行距、护眼配色、页边距、TTS 语速与断点恢复实时同步至嵌入式小说阅读器。</Text>
        <View class="flex-row flex-wrap gap-2">
          {FushiNovelThemePreset.values.map((preset) => (
            <Chip
              testID={`fushi_novel_theme_${preset.name}`}
              variant="filter"
              label={preset.label}
              selected={prefs.themePreset.name === preset.name}
              accessibilityLabel={`选择配色预设：${preset.label}`}
              onPress={() => prefs.setThemePreset(preset)}
            />
          ))}
        </View>
        <SliderSettingRow label="正文字号" valueLabel={`${Math.round(prefs.fontSize)}sp`} value={prefs.fontSize} min={13} max={28} step={1} onChanged={(v) => prefs.setFontSize(v)} />
        <SliderSettingRow label="行间距" valueLabel={prefs.lineHeight.toFixed(2)} value={prefs.lineHeight} min={1.4} max={2.4} step={0.1} onChanged={(v) => prefs.setLineHeight(v)} />
        <SliderSettingRow label="左右页距" valueLabel={`${Math.round(prefs.horizontalPadding)}dp`} value={prefs.horizontalPadding} min={14} max={56} step={3} onChanged={(v) => prefs.setHorizontalPadding(v)} />
        <SliderSettingRow label="朗读语速" valueLabel={`${prefs.ttsSpeed.toFixed(2)}x`} value={prefs.ttsSpeed} min={0.75} max={2.0} step={0.25} onChanged={(v) => prefs.setTtsSpeed(v)} />
        <View class="flex-row items-center justify-between gap-3 pt-1">
          <Text class="flex-1 text-sm" style={{ color: c.onSurface }}>每次静默自动恢复上次阅读进度</Text>
          <Switch checked={prefs.autoRestoreProgress} accessibilityLabel="每次静默自动恢复上次阅读进度" onChange={(e) => prefs.setAutoRestoreProgress(e.checked)} />
        </View>
      </View>
    </Card>
  );
}
