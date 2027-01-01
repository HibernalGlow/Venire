/**
 * Flutter -> NSH 1:1 parity for `venire_novel_reader` chrome & overlays:
 * - `flutter/packages/venire_novel_reader/lib/src/novel_reader_chrome.dart`
 * - `flutter/packages/venire_novel_reader/lib/src/novel_reader_overlays.dart`
 * - `flutter/packages/venire_novel_reader/lib/src/novel_reader_models.dart` (referenced types)
 */

import { Scroll, Text, View, computed, signal, type ViewStyle } from "nsh";
import { Button, Chip, Divider, IconButton, LoadingIndicator, TextField, Tooltip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";

export interface NovelOutlineEntry {
  readonly title: string;
  readonly offset: number;
  readonly subtitle?: string;
}

export interface NovelMarkItem {
  readonly id: string; readonly offset: number; readonly endOffset?: number;
  readonly quote: string; readonly note?: string; readonly isHighlight?: boolean;
  readonly colorValue?: number; readonly createdAt: Date | string | number;
}

export interface NovelSearchHit {
  readonly start: number; readonly end: number; readonly snippet: string;
}

function clampTab(index: number): number {
  return index < 0 ? 0 : index > 2 ? 2 : Math.trunc(index);
}

function joinSubtitle(authorName?: string | null, seriesTitle?: string | null): string {
  const parts: string[] = [];
  const a = (authorName ?? "").trim();
  const s = (seriesTitle ?? "").trim();
  if (a.length > 0) parts.push(a);
  if (s.length > 0) parts.push(s);
  return parts.join(" · ");
}

export interface NovelFloatingHeaderPillProps {
  readonly visible: boolean;
  readonly title: string;
  readonly authorName?: string | null;
  readonly seriesTitle?: string | null;
  readonly reserveTopTrailingSpace: boolean;
  readonly canPop: boolean;
  readonly onBack: () => void;
  readonly onOpenAuthor?: () => void;
  readonly onOpenSeriesToc?: () => void;
  readonly onOpenInBubble?: () => void;
  readonly trailing?: unknown;
}

/** 1:1 对齐 Flutter `NovelFloatingHeaderPill`。 */
export function NovelFloatingHeaderPill(props: NovelFloatingHeaderPillProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const subtitle = joinSubtitle(props.authorName, props.seriesTitle);
  const endInset = props.reserveTopTrailingSpace ? 156 : 16;
  const headerTap = props.onOpenSeriesToc ?? props.onOpenAuthor;
  const titleText = props.title.length > 0 ? props.title : "小说阅读";
  const pillBody = (
    <>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 12,
          backgroundColor: colors().secondaryContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <VenireGlyph name="openBook" fill={1} size={16} color={() => theme().colors.onSecondaryContainer} />
      </View>
      <View class="flex-col flex-1 min-w-0">
        <Text class="text-sm font-bold" style={{ color: colors().onSurface }}>{titleText}</Text>
        {subtitle.length > 0 ? <Text class="text-xs" style={{ color: colors().onSurfaceVariant }}>{subtitle}</Text> : null}
      </View>
    </>
  );

  return (
    <View
      testID="novel_floating_header_pill"
      style={{
        opacity: props.visible ? 1 : 0,
        paddingLeft: 16,
        paddingRight: endInset,
        paddingTop: 12,
        pointerEvents: props.visible ? "auto" : "none",
      }}
    >
      <View class="flex-row items-center justify-between gap-2">
        <View class="flex-row items-center gap-2 flex-1 min-w-0">
        {!props.reserveTopTrailingSpace && props.canPop ? (
          <Tooltip text="返回" placement="bottom">
            <IconButton testID="novel_reader_back_btn" accessibilityLabel="返回" variant="filled" size={46} onPress={props.onBack}>
              <VenireGlyph name="arrowBack" size={20} color={() => theme().colors.onPrimary} />
            </IconButton>
          </Tooltip>
        ) : null}
        {headerTap ? (
          <View
            role="button"
            accessibilityLabel={subtitle.length > 0 ? `${titleText}，${subtitle}` : titleText}
            onPress={headerTap}
            style={{
              backgroundColor: colors().surfaceContainerHigh,
              borderRadius: 999,
              maxWidth: 360,
              paddingLeft: 10,
              paddingRight: 16,
              paddingTop: 6,
              paddingBottom: 6,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            {pillBody}
          </View>
        ) : (
          <View
            style={{
              backgroundColor: colors().surfaceContainerHigh,
              borderRadius: 999,
              maxWidth: 360,
              paddingLeft: 10,
              paddingRight: 16,
              paddingTop: 6,
              paddingBottom: 6,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            {pillBody}
          </View>
        )}
        {props.onOpenInBubble ? (
          <Tooltip text="收起到气泡栏" placement="bottom">
            <IconButton accessibilityLabel="收起到气泡栏" variant="tonal" size={40} onPress={props.onOpenInBubble}>
              <VenireGlyph name="apps" size={18} color={() => theme().colors.onSecondaryContainer} />
            </IconButton>
          </Tooltip>
        ) : null}
        </View>
        {props.trailing ? (
          <View class="flex-row items-center gap-2" style={{ flexShrink: 0 }}>
            {props.trailing as any}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export interface NovelFloatingSideRailProps {
  readonly visible: boolean; readonly isDarkPaper: boolean; readonly bookmarked: boolean;
  readonly kept: boolean; readonly watchLater: boolean; readonly marksCount: number;
  readonly ttsActive: boolean; readonly hasSeries: boolean;
  readonly onOpenToc: () => void; readonly onOpenSearch: () => void; readonly onOpenMarks: () => void;
  readonly onToggleTts: () => void; readonly onToggleDayNight: () => void;
  readonly onOpenTypography: () => void; readonly onOpenMore: () => void;
  readonly onToggleBookmark?: () => void; readonly onToggleKeep?: () => void;
  readonly onToggleWatchLater?: () => void; readonly onOpenSeriesToc?: () => void;
}

/** 1:1 对齐 Flutter `NovelFloatingSideRail`。 */
export function NovelFloatingSideRail(props: NovelFloatingSideRailProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const hasAccount = Boolean(props.onToggleBookmark || props.onToggleKeep || props.onToggleWatchLater);
  const marksLabel = props.marksCount > 0 ? `书签与批注 (${props.marksCount})` : "书签与批注";
  const ttsLabel = props.ttsActive ? "停止朗读" : "听书朗读";
  const dayNightLabel = props.isDarkPaper ? "切换日间主题" : "切换夜间主题";
  const railStyle: ViewStyle = {
    opacity: props.visible ? 1 : 0, paddingRight: 16, paddingTop: 16, paddingBottom: 16,
    alignItems: "center", gap: 10, pointerEvents: props.visible ? "auto" : "none",
  };
  const islandStyle: ViewStyle = {
    backgroundColor: colors.surfaceContainerHigh, borderRadius: 28,
    paddingHorizontal: 6, paddingVertical: 8, alignItems: "center", gap: 4,
  };

  return (
    <View testID="novel_floating_side_rail" style={railStyle}>
      {hasAccount ? (
        <View style={islandStyle}>
          {props.onToggleBookmark ? (
            <Tooltip text={props.bookmarked ? "取消收藏" : "收藏"} placement="left">
              <IconButton accessibilityLabel={props.bookmarked ? "取消收藏" : "收藏"} variant="tonal" selected={props.bookmarked} size={40} onPress={props.onToggleBookmark}>
                <VenireGlyph name="heart" fill={props.bookmarked ? 1 : 0} size={18} color={() => theme().colors.onSecondaryContainer} />
              </IconButton>
            </Tooltip>
          ) : null}
          {props.onToggleKeep ? (
            <Tooltip text={props.kept ? "已留存 Keep" : "留存 Keep"} placement="left">
              <IconButton accessibilityLabel={props.kept ? "已留存 Keep" : "留存 Keep"} variant="tonal" selected={props.kept} size={40} onPress={props.onToggleKeep}>
                <VenireGlyph name={props.kept ? "bookmark" : "bookmarkAdd"} fill={props.kept ? 1 : 0} size={18} color={() => theme().colors.onSecondaryContainer} />
              </IconButton>
            </Tooltip>
          ) : null}
          {props.onToggleWatchLater ? (
            <Tooltip text={props.watchLater ? "移出稍后再看" : "加入稍后再看"} placement="left">
              <IconButton accessibilityLabel={props.watchLater ? "移出稍后再看" : "加入稍后再看"} variant="tonal" selected={props.watchLater} size={40} onPress={props.onToggleWatchLater}>
                <VenireGlyph name="clock" fill={props.watchLater ? 1 : 0} size={18} color={() => theme().colors.onSecondaryContainer} />
              </IconButton>
            </Tooltip>
          ) : null}
        </View>
      ) : null}

      <View style={islandStyle}>
        <Tooltip text="目录" placement="left">
          <IconButton testID="novel_reader_toc_btn" accessibilityLabel="目录" variant="text" size={40} onPress={props.onOpenToc}>
            <VenireGlyph name="layoutList" size={18} color={() => theme().colors.onSurface} />
          </IconButton>
        </Tooltip>
        {props.hasSeries && props.onOpenSeriesToc ? (
          <Tooltip text="系列目录" placement="left">
            <IconButton accessibilityLabel="系列目录" variant="text" size={40} onPress={props.onOpenSeriesToc}>
              <VenireGlyph name="book" size={18} color={() => theme().colors.onSurface} />
            </IconButton>
          </Tooltip>
        ) : null}
        <Tooltip text="搜索正文" placement="left">
          <IconButton testID="novel_reader_search_btn" accessibilityLabel="搜索正文" variant="text" size={40} onPress={props.onOpenSearch}>
            <VenireGlyph name="search" size={18} color={() => theme().colors.onSurface} />
          </IconButton>
        </Tooltip>
        <Tooltip text={marksLabel} placement="left">
          <IconButton accessibilityLabel={marksLabel} variant={props.marksCount > 0 ? "tonal" : "text"} size={40} onPress={props.onOpenMarks}>
            <VenireGlyph name="sell" size={18} color={() => (props.marksCount > 0 ? theme().colors.onSecondaryContainer : theme().colors.onSurface)} />
          </IconButton>
        </Tooltip>
        <Tooltip text={ttsLabel} placement="left">
          <IconButton testID="novel_reader_tts_btn" accessibilityLabel={ttsLabel} variant={props.ttsActive ? "tonal" : "text"} selected={props.ttsActive} size={40} onPress={props.onToggleTts}>
            <VenireGlyph name="equalizer" size={18} color={() => (props.ttsActive ? theme().colors.onSecondaryContainer : theme().colors.onSurface)} />
          </IconButton>
        </Tooltip>
        <Tooltip text={dayNightLabel} placement="left">
          <IconButton accessibilityLabel={dayNightLabel} variant="text" size={40} onPress={props.onToggleDayNight}>
            <VenireGlyph name={props.isDarkPaper ? "sun" : "moon"} size={18} color={() => theme().colors.onSurface} />
          </IconButton>
        </Tooltip>
        <Tooltip text="更多操作" placement="left">
          <IconButton testID="novel_reader_more_btn" accessibilityLabel="更多操作" variant="text" size={40} onPress={props.onOpenMore}>
            <VenireGlyph name="moreCircle" size={18} color={() => theme().colors.onSurface} />
          </IconButton>
        </Tooltip>
      </View>

      <Tooltip text="排版与主题" placement="left">
        <IconButton testID="novel_reader_typography_btn" accessibilityLabel="排版与主题" variant="filled" size={56} onPress={props.onOpenTypography}>
          <VenireGlyph name="palette" size={22} color={() => theme().colors.onPrimary} />
        </IconButton>
      </Tooltip>
    </View>
  );
}

export interface NovelCompactFloatingToolbarProps {
  readonly isDarkPaper: boolean; readonly bookmarked: boolean; readonly ttsActive: boolean;
  readonly onOpenToc: () => void; readonly onOpenSearch: () => void;
  readonly onToggleTts: () => void; readonly onToggleDayNight: () => void;
  readonly onOpenMore: () => void; readonly onOpenTypography: () => void;
  readonly onToggleBookmark?: () => void;
}

/** 1:1 对齐 Flutter `NovelCompactFloatingToolbar`。 */
export function NovelCompactFloatingToolbar(props: NovelCompactFloatingToolbarProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View testID="novel_compact_floating_toolbar" class="flex-row items-center gap-2.5 px-3.5 py-1">
      <View
        style={{
          backgroundColor: theme().colors.surfaceContainerHigh,
          borderRadius: 999,
          padding: 6,
          flexDirection: "row",
          alignItems: "center",
          gap: 3,
        }}
      >
        <IconButton testID="novel_reader_toc_btn" accessibilityLabel="目录" variant="tonal" size={40} onPress={props.onOpenToc}>
          <VenireGlyph name="layoutList" size={18} color={() => theme().colors.onSecondaryContainer} />
        </IconButton>
        <IconButton testID="novel_reader_search_btn" accessibilityLabel="搜索" variant="tonal" size={40} onPress={props.onOpenSearch}>
          <VenireGlyph name="search" size={18} color={() => theme().colors.onSecondaryContainer} />
        </IconButton>
        <IconButton testID="novel_reader_tts_btn" accessibilityLabel={props.ttsActive ? "停止朗读" : "听书朗读"} variant="tonal" selected={props.ttsActive} size={40} onPress={props.onToggleTts}>
          <VenireGlyph name="equalizer" size={18} color={() => theme().colors.onSecondaryContainer} />
        </IconButton>
        {props.onToggleBookmark ? (
          <IconButton accessibilityLabel={props.bookmarked ? "取消收藏" : "收藏"} variant="tonal" selected={props.bookmarked} size={40} onPress={props.onToggleBookmark}>
            <VenireGlyph name="heart" fill={props.bookmarked ? 1 : 0} size={18} color={() => theme().colors.onSecondaryContainer} />
          </IconButton>
        ) : null}
        <IconButton accessibilityLabel={props.isDarkPaper ? "切换日间主题" : "切换夜间主题"} variant="tonal" size={40} onPress={props.onToggleDayNight}>
          <VenireGlyph name={props.isDarkPaper ? "sun" : "moon"} size={18} color={() => theme().colors.onSecondaryContainer} />
        </IconButton>
        <IconButton testID="novel_reader_more_btn" accessibilityLabel="更多" variant="tonal" size={40} onPress={props.onOpenMore}>
          <VenireGlyph name="moreCircle" size={18} color={() => theme().colors.onSecondaryContainer} />
        </IconButton>
      </View>
      <IconButton testID="novel_reader_typography_btn" accessibilityLabel="排版与主题" variant="filled" size={48} onPress={props.onOpenTypography}>
        <VenireGlyph name="palette" size={20} color={() => theme().colors.onPrimary} />
      </IconButton>
    </View>
  );
}

export interface NovelReaderAmbientBarProps {
  readonly leftText: string;
  readonly rightText: string;
  readonly inkColor: string;
  readonly isTop: boolean;
  readonly onTap: () => void;
}

/** 1:1 对齐 Flutter `NovelReaderAmbientBar`。 */
export function NovelReaderAmbientBar(props: NovelReaderAmbientBarProps) {
  const rowStyle: ViewStyle = {
    flexDirection: "row", alignItems: "center", paddingLeft: 18, paddingRight: 18,
    paddingTop: props.isTop ? 6 : 4, paddingBottom: props.isTop ? 4 : 6, gap: 12, opacity: 0.5,
  };
  return (
    <View testID="novel_reader_ambient_bar" role="button" accessibilityLabel={`${props.leftText} ${props.rightText}`} onPress={props.onTap} style={rowStyle}>
      <Text class="flex-1 text-xs" style={{ color: props.inkColor }}>{props.leftText}</Text>
      <Text class="text-xs" style={{ color: props.inkColor }}>{props.rightText}</Text>
    </View>
  );
}

export interface NovelTocMarksSheetProps {
  readonly outline: readonly NovelOutlineEntry[];
  readonly marks: readonly NovelMarkItem[];
  readonly currentOffset: number;
  readonly onJumpOffset: (offset: number) => void;
  readonly onAddBookmark: () => void;
  readonly onAddHighlightNote: () => void;
  readonly onDeleteMark: (id: string) => void;
  readonly onClose: () => void;
  readonly initialTab?: number;
  readonly seriesTitle?: string | null;
  readonly onOpenSeriesToc?: () => void;
}

/** 1:1 对齐 Flutter `NovelTocMarksSheet`。 */
export function NovelTocMarksSheet(props: NovelTocMarksSheetProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const tab = signal<number>(clampTab(props.initialTab ?? 0));
  const bookmarks = computed(() => props.marks.filter((m) => !m.isHighlight));
  const highlights = computed(() => props.marks.filter((m) => Boolean(m.isHighlight)));
  const seriesLabel = (props.seriesTitle ?? "").length > 0 ? `系列目录：${props.seriesTitle}` : "查看完整系列目录";

  const renderMarksList = (items: readonly NovelMarkItem[], emptyText: string, actionLabel: string, onAction: () => void) => (
    <View class="flex-1 gap-2.5">
      <Button variant="filled" label={actionLabel} accessibilityLabel={actionLabel} onPress={onAction} />
      {items.length === 0 ? (
        <View class="flex-1 items-center justify-center py-6"><Text class="text-sm" style={{ color: colors().onSurfaceVariant }}>{emptyText}</Text></View>
      ) : (
        <Scroll class="flex-1" contentClass="gap-2 pb-2">
          {items.map((m) => {
            const label = (m.note ?? "").length > 0 ? (m.note as string) : m.quote.length > 0 ? m.quote : `位置 ${m.offset}`;
            return (
              <View style={{ backgroundColor: colors().surfaceContainer, borderRadius: 16, padding: 12, gap: 8 }}>
                <Text class="text-sm" style={{ color: colors().onSurface }}>{label}</Text>
                <View class="flex-row items-center gap-2">
                  <Button variant="tonal" label="跳转" accessibilityLabel="跳转到该位置" onPress={() => { props.onClose(); props.onJumpOffset(m.offset); }} />
                  <Button variant="text" label="删除" accessibilityLabel="删除该记录" onPress={() => props.onDeleteMark(m.id)} />
                </View>
              </View>
            );
          })}
        </Scroll>
      )}
    </View>
  );

  return (
    <View testID="novel_toc_marks_sheet" class="flex-1 gap-2.5">
      {props.onOpenSeriesToc ? (
        <View role="button" accessibilityLabel={seriesLabel} onPress={() => { props.onClose(); props.onOpenSeriesToc?.(); }} style={{ backgroundColor: colors().secondaryContainer, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 }}>
          <VenireGlyph name="book" fill={1} size={18} color={() => theme().colors().onSecondaryContainer} />
          <Text class="flex-1 text-sm font-medium" style={{ color: colors().onSecondaryContainer }}>{seriesLabel}</Text>
          <VenireGlyph name="chevronForward" size={18} color={() => theme().colors().onSecondaryContainer} />
        </View>
      ) : null}
      <View class="flex-row flex-wrap gap-2">
        <Chip variant="filter" label={`目录 (${props.outline.length})`} selected={tab() === 0} onPress={() => tab.set(0)} />
        <Chip variant="filter" label={`书签 (${bookmarks().length})`} selected={tab() === 1} onPress={() => tab.set(1)} />
        <Chip variant="filter" label={`标注 (${highlights().length})`} selected={tab() === 2} onPress={() => tab.set(2)} />
      </View>
      {tab() === 0 ? (
        props.outline.length === 0 ? (
          <View class="flex-1 items-center justify-center py-6"><Text class="text-sm" style={{ color: colors().onSurfaceVariant }}>本文无分节目录</Text></View>
        ) : (
          <Scroll class="flex-1" contentClass="gap-1.5 pb-2">
            {props.outline.map((entry, i) => {
              const nextOffset = i + 1 < props.outline.length ? props.outline[i + 1].offset : Number.MAX_SAFE_INTEGER;
              const active = props.currentOffset >= entry.offset && props.currentOffset < nextOffset;
              return (
                <View role="button" accessibilityLabel={`章节 ${i + 1}：${entry.title}`} onPress={() => { props.onClose(); props.onJumpOffset(entry.offset); }} style={{ backgroundColor: active ? colors().primaryContainer : colors().surfaceContainer, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: active ? colors().primary : colors().surfaceContainerHighest }}>
                    <Text class="text-xs font-bold" style={{ color: active ? colors().onPrimary : colors().onSurfaceVariant }}>{String(i + 1)}</Text>
                  </View>
                  <Text class={active ? "flex-1 text-sm font-bold" : "flex-1 text-sm"} style={{ color: active ? colors().onPrimaryContainer : colors().onSurface }}>{entry.title}</Text>
                </View>
              );
            })}
          </Scroll>
        )
      ) : tab() === 1 ? (
        renderMarksList(bookmarks(), "还没有本地书签", "添加当前位置书签", () => { props.onAddBookmark(); props.onClose(); })
      ) : (
        renderMarksList(highlights(), "还没有高亮或批注", "为当前段落添加批注", () => { props.onClose(); props.onAddHighlightNote(); })
      )}
    </View>
  );
}

export interface NovelSearchSheetProps {
  readonly onSearch: (query: string, options: { regex: boolean; caseSensitive: boolean }) => Promise<readonly NovelSearchHit[]>;
  readonly onJumpOffset: (offset: number) => void;
  readonly onClose: () => void;
}

/** 1:1 对齐 Flutter `NovelSearchSheet`。 */
export function NovelSearchSheet(props: NovelSearchSheetProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const query = signal<string>("");
  const regex = signal<boolean>(false);
  const caseSensitive = signal<boolean>(false);
  const searching = signal<boolean>(false);
  const hits = signal<readonly NovelSearchHit[]>([]);

  const runSearch = async () => {
    const q = query();
    if (q.length === 0) { hits.set([]); return; }
    searching.set(true);
    try { hits.set(await props.onSearch(q, { regex: regex(), caseSensitive: caseSensitive() })); }
    finally { searching.set(false); }
  };

  return (
    <View testID="novel_search_sheet" class="flex-1 gap-2.5">
      <View class="flex-row items-center gap-2">
        <View class="flex-1">
          <TextField testID="novel_reader_search" variant="filled" shape="large" value={query()} placeholder="搜索正文关键词" onChange={(e) => query.set(e.value)} />
        </View>
        <IconButton accessibilityLabel="执行搜索" variant="tonal" size={40} onPress={() => { void runSearch(); }}>
          <VenireGlyph name="arrowForward" size={18} color={() => theme().colors().onSecondaryContainer} />
        </IconButton>
      </View>
      <View class="flex-row items-center gap-2">
        <Chip variant="filter" label="正则" selected={regex()} onPress={() => { regex.set(!regex()); void runSearch(); }} />
        <Chip variant="filter" label="区分大小写" selected={caseSensitive()} onPress={() => { caseSensitive.set(!caseSensitive()); void runSearch(); }} />
        <View class="flex-1" />
        {searching() ? <LoadingIndicator size={20} /> : hits().length > 0 ? (
          <View style={{ backgroundColor: colors().secondaryContainer, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text class="text-xs font-bold" style={{ color: colors().onSecondaryContainer }}>{`${hits().length} 处命中`}</Text>
          </View>
        ) : null}
      </View>
      {hits().length === 0 ? (
        <View class="flex-1 items-center justify-center py-6"><Text class="text-sm" style={{ color: colors().onSurfaceVariant }}>输入关键词搜索正文</Text></View>
      ) : (
        <Scroll class="flex-1" contentClass="gap-1.5 pb-2">
          {hits().map((hit, i) => (
            <View role="button" accessibilityLabel={`跳转到搜索结果 ${i + 1}`} onPress={() => { props.onClose(); props.onJumpOffset(hit.start); }} style={{ backgroundColor: colors().surfaceContainer, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 }}>
              <Text class="text-sm" style={{ color: colors().onSurface }}>{hit.snippet}</Text>
            </View>
          ))}
        </Scroll>
      )}
    </View>
  );
}

export interface NovelMorePanelProps {
  readonly authorName?: string | null; readonly seriesTitle?: string | null; readonly description?: string | null;
  readonly tags?: readonly string[]; readonly onOpenTag?: (tag: string) => void;
  readonly autoScrolling: boolean; readonly ttsActive: boolean; readonly bookmarked: boolean;
  readonly kept: boolean; readonly watchLater: boolean;
  readonly onToggleAutoScroll: () => void; readonly onStopTts: () => void; readonly onAddBookmark: () => void;
  readonly onTranslateParagraph?: () => void; readonly onCopyTxt: () => void; readonly onCopyMarkdown: () => void;
  readonly onClose: () => void; readonly onOpenSeriesToc?: () => void;
  readonly onPrevChapter?: () => void; readonly onNextChapter?: () => void;
  readonly onToggleBookmark?: () => void; readonly onToggleKeep?: () => void; readonly onToggleWatchLater?: () => void;
  readonly onOpenInBubble?: () => void; readonly onExportTxt?: () => void;
  readonly onOpenMergeStudio?: () => void; readonly onOpenAuthor?: () => void;
}

/** 1:1 对齐 Flutter `NovelMorePanel`。 */
export function NovelMorePanel(props: NovelMorePanelProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const tags = props.tags ?? [];
  const hasSync = Boolean(props.onToggleBookmark || props.onToggleKeep || props.onToggleWatchLater || props.onOpenInBubble || props.onOpenAuthor);

  return (
    <Scroll class="flex-1" contentClass="gap-2.5 pb-3">
      {(props.description ?? "").trim().length > 0 ? <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{props.description}</Text> : null}
      {tags.length > 0 ? (
        <View class="flex-row flex-wrap gap-1.5">
          {tags.map((tag) => <Chip variant="assist" label={`#${tag}`} onPress={props.onOpenTag ? () => props.onOpenTag?.(tag) : undefined} />)}
        </View>
      ) : null}
      {(props.authorName ?? "").trim().length > 0 ? <Text class="text-sm font-semibold" style={{ color: colors.onSurfaceVariant }}>{`作者：${(props.authorName ?? "").trim()}`}</Text> : null}
      <View class="flex-row flex-wrap gap-2">
        <Button variant="tonal" label={props.autoScrolling ? "停止自动滚动" : "自动滚动"} accessibilityLabel={props.autoScrolling ? "停止自动滚动" : "自动滚动"} onPress={() => { props.onClose(); props.onToggleAutoScroll(); }} />
        {props.ttsActive ? <Button variant="tonal" label="停止朗读" accessibilityLabel="停止朗读" onPress={() => { props.onClose(); props.onStopTts(); }} /> : null}
        <Button variant="tonal" label="在此处添加书签" accessibilityLabel="在此处添加书签" onPress={() => { props.onClose(); props.onAddBookmark(); }} />
        {props.onTranslateParagraph ? <Button variant="tonal" label="翻译当前段" accessibilityLabel="翻译当前段" onPress={() => { props.onClose(); props.onTranslateParagraph?.(); }} /> : null}
        {props.onOpenSeriesToc ? <Button variant="tonal" label={(props.seriesTitle ?? "").length > 0 ? (props.seriesTitle as string) : "系列目录"} accessibilityLabel="打开系列目录" onPress={() => { props.onClose(); props.onOpenSeriesToc?.(); }} /> : null}
        {props.onPrevChapter ? <Button variant="tonal" label="上一篇" accessibilityLabel="上一篇" onPress={() => { props.onClose(); props.onPrevChapter?.(); }} /> : null}
        {props.onNextChapter ? <Button variant="tonal" label="下一篇" accessibilityLabel="下一篇" onPress={() => { props.onClose(); props.onNextChapter?.(); }} /> : null}
      </View>
      {hasSync ? (
        <View class="gap-2">
          <Divider />
          <Text class="text-sm font-semibold" style={{ color: colors.onSurfaceVariant }}>同步与工作区</Text>
          <View class="flex-row flex-wrap gap-2">
            {props.onToggleBookmark ? <Button variant="tonal" label={props.bookmarked ? "取消收藏" : "收藏小说"} accessibilityLabel={props.bookmarked ? "取消收藏" : "收藏小说"} onPress={props.onToggleBookmark} /> : null}
            {props.onToggleKeep ? <Button variant="tonal" label={props.kept ? "已留存 Keep" : "留存 Keep"} accessibilityLabel={props.kept ? "已留存 Keep" : "留存 Keep"} onPress={props.onToggleKeep} /> : null}
            {props.onToggleWatchLater ? <Button variant="text" label={props.watchLater ? "移出稍后再看" : "加入稍后再看"} accessibilityLabel={props.watchLater ? "移出稍后再看" : "加入稍后再看"} onPress={props.onToggleWatchLater} /> : null}
            {props.onOpenInBubble ? <Button variant="text" label="在气泡中打开" accessibilityLabel="在气泡中打开" onPress={() => { props.onClose(); props.onOpenInBubble?.(); }} /> : null}
            {props.onOpenAuthor ? <Button variant="text" label="打开作者主页" accessibilityLabel="打开作者主页" onPress={() => { props.onClose(); props.onOpenAuthor?.(); }} /> : null}
          </View>
        </View>
      ) : null}
      <Divider />
      <Text class="text-sm font-semibold" style={{ color: colors.onSurfaceVariant }}>导出与复制</Text>
      <View class="flex-row flex-wrap gap-2">
        {props.onExportTxt ? <Button variant="tonal" label="导出 TXT" accessibilityLabel="导出 TXT" onPress={() => { props.onClose(); props.onExportTxt?.(); }} /> : null}
        {props.onOpenMergeStudio ? <Button variant="tonal" label="批量合并工坊" accessibilityLabel="批量合并工坊" onPress={() => { props.onClose(); props.onOpenMergeStudio?.(); }} /> : null}
        <Button variant="text" label="复制纯文本" accessibilityLabel="复制纯文本" onPress={() => { props.onClose(); props.onCopyTxt(); }} />
        <Button variant="text" label="复制 Markdown" accessibilityLabel="复制 Markdown" onPress={() => { props.onClose(); props.onCopyMarkdown(); }} />
      </View>
    </Scroll>
  );
}

export interface NovelTtsFloatingPillProps {
  readonly playing: boolean;
  readonly sentenceIndex?: number | null;
  readonly sentenceCount?: number | null;
  readonly previewText: string;
  readonly speed: number;
  readonly onPrev?: () => void;
  readonly onPlayPause: () => void;
  readonly onNext?: () => void;
  readonly onCycleSpeed: () => void;
  readonly onOpenVoiceSettings: () => void;
  readonly onClose: () => void;
}

/** 1:1 对齐 Flutter `NovelTtsFloatingPill`。 */
export function NovelTtsFloatingPill(props: NovelTtsFloatingPillProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const statusTitle = props.sentenceIndex != null && props.sentenceCount != null
    ? `朗读 · 第 ${props.sentenceIndex + 1}/${props.sentenceCount} 句`
    : props.playing ? "正在朗读" : "朗读已暂停";
  const pillStyle: ViewStyle = {
    backgroundColor: colors.tertiaryContainer, borderRadius: 999, maxWidth: 560,
    paddingHorizontal: 10, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 6,
  };
  const speedStyle: ViewStyle = { backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 };

  return (
    <View testID="novel_tts_floating_pill" class="px-3.5">
      <View style={pillStyle}>
        <VenireGlyph name="equalizer" size={18} color={() => theme().colors.onTertiaryContainer} />
        <View class="flex-col flex-1 min-w-0">
          <Text class="text-xs font-bold" style={{ color: colors.onTertiaryContainer }}>{statusTitle}</Text>
          <Text class="text-xs" style={{ color: colors.onTertiaryContainer }}>{props.previewText}</Text>
        </View>
        <IconButton accessibilityLabel="上一句" variant="tonal" size={34} disabled={!props.onPrev} onPress={props.onPrev}>
          <VenireGlyph name="skipPrevious" size={16} color={() => theme().colors.onSecondaryContainer} />
        </IconButton>
        <Button variant="filled" label={props.playing ? "暂停" : "继续"} accessibilityLabel={props.playing ? "暂停朗读" : "继续朗读"} onPress={props.onPlayPause} />
        <IconButton accessibilityLabel="下一句" variant="tonal" size={34} disabled={!props.onNext} onPress={props.onNext}>
          <VenireGlyph name="skipNext" size={16} color={() => theme().colors.onSecondaryContainer} />
        </IconButton>
        <View role="button" accessibilityLabel={`切换朗读语速，当前 ${props.speed.toFixed(2)} 倍`} onPress={props.onCycleSpeed} style={speedStyle}>
          <Text class="text-xs font-bold" style={{ color: colors.onSurface }}>{`${props.speed.toFixed(2)}x`}</Text>
        </View>
        <IconButton accessibilityLabel="语速与设置" variant="text" size={34} onPress={props.onOpenVoiceSettings}>
          <VenireGlyph name="sliders" size={18} color={() => theme().colors.onTertiaryContainer} />
        </IconButton>
        <IconButton accessibilityLabel="关闭朗读" variant="text" size={34} onPress={props.onClose}>
          <VenireGlyph name="stopCircle" fill={1} size={18} color={() => theme().colors.onTertiaryContainer} />
        </IconButton>
      </View>
    </View>
  );
}
