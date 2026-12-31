import { cleanup, signal } from "nsh";
import { FreyaWidgetBoard } from "./FreyaWidgetBoard";
import { DEFAULT_SEARCH_WIDGET_PLACEMENTS } from "../../packages/venire-ui/src/components/widget_board";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { loadTrendingTags } from "../search/searchBackendHelpers";
import { dispatchRpc } from "./ptiloBackend";
/**
 * Extracted cohesive UI sections and constants for `PtiloSearchBoardView`.
 * Uses locked `nsh-m3@0.3.3` components; zero mock data and zero undefined theme tokens.
 */

import { Scroll, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, SearchBar } from "nsh-m3";
import type { PtiloTopBarZoneConfig } from "../../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../../packages/venire-ui/src/components/cards";
import { resolvePtiloSmartSuggestions } from "../../packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter";
import { ptiloFormatSearchTimelineTime } from "../../packages/venire-ui/src/components/search_workspace/SearchGroupingAdapters";
import {
  resolveBackendUnavailableMessage,
  type GroupMode,
  type HistoryGroup,
  type HistoryItem,
  type PresetGroup,
  type PresetItem,
  type SearchCategoryTab,
  type SearchHeaderMode,
  type SearchInputMode,
  type SearchMediaPill,
  type SearchSource,
} from "../search/searchBackend";
import { SearchIcon } from "../search/SearchIcons";

export const MEDIA_PILLS: readonly { id: SearchMediaPill; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "illust", label: "插画" },
  { id: "manga", label: "漫画" },
  { id: "ugoira", label: "动图" },
  { id: "novel", label: "小说" },
];

export const CATEGORY_TABS: readonly { id: SearchCategoryTab; label: string }[] = [
  { id: "works", label: "作品" },
  { id: "artist", label: "画师" },
  { id: "novel", label: "小说" },
];

export const INPUT_MODES: readonly SearchInputMode[] = ["智能", "精确", "画师", "ID"];

export interface SearchBoardPalette {
  pillBg: string;
  pillBorder: string;
  activePillBg: string;
  activePillText: string;
  searchCardBg: string;
  historyCardBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentGreen: string;
  catTeal: string;
}

export interface SearchBoardHeaderProps {
  compact: boolean;
  isDark: boolean;
  headerMode: SearchHeaderMode;
  source: SearchSource;
  mediaPill: SearchMediaPill;
  sortLabel: string;
  activeFilterCount?: number;
  filterOpen: boolean;
  rootBg: string;
  activePillBg: string;
  activePillText: string;
  textPrimary: string;
  accentGreen: string;
  zoneConfig?: () => PtiloTopBarZoneConfig | null | undefined;
  onOpenTopBarCustomizer?: () => void;
  onPressBack: () => void;
  onToggleTheme: () => void;
  onSwitchHeaderMode: (mode: SearchHeaderMode) => void;
  onToggleFilter: () => void;
  onOpenFilter: () => void;
  onCycleSource: () => void;
  onSelectMediaPill: (id: SearchMediaPill) => void;
}

export function SearchBoardHeader(props: SearchBoardHeaderProps) {
  return (
    <View
      class={
        props.compact
          ? "px-[14px] pb-[8px] gap-[10px]"
          : "px-[18px] pt-[12px] pb-[10px] gap-[10px]"
      }
      style={{ paddingTop: props.compact ? 42 : 12, backgroundColor: props.rootBg }}
    >
      {/* Row 1: Title + Mobile controls */}
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-row items-center gap-[10px]">
          {props.compact ? (
            <View
              role="button"
              accessibilityLabel="返回"
              onPress={props.onPressBack}
              class="w-[32px] h-[32px] rounded-full items-center justify-center"
              style={{ backgroundColor: props.activePillBg }}
            >
              <SearchIcon kind="back" color={props.activePillText} size={15} />
            </View>
          ) : (
            <SearchIcon kind="clover" color={props.accentGreen} size={22} />
          )}
          <Text
            class="text-[20px] leading-[24px] font-extrabold"
            style={{ color: props.textPrimary }}
          >
            搜索
          </Text>
        </View>

        <View class="flex-row items-center gap-[6px]">
          {props.onOpenTopBarCustomizer ? (
            <Button
              variant="text"
              size="extraSmall"
              label="顶部功能区"
              onPress={props.onOpenTopBarCustomizer}
            />
          ) : null}
          {props.compact ? (
            <Button
              variant="tonal"
              size="extraSmall"
              label={props.isDark ? "浅色" : "深色"}
              onPress={props.onToggleTheme}
            />
          ) : null}
        </View>
      </View>

      {/* Row 2: Mode Segmented (`搜索`/`本地`) + Filter Button */}
      <View class="flex-row items-center justify-between flex-wrap gap-[8px]">
        <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
          <ButtonGroupItem
            label="在线搜索"
            selected={props.headerMode === "search"}
            onPress={() => props.onSwitchHeaderMode("search")}
          />
          <ButtonGroupItem
            label="本地采集"
            selected={props.headerMode === "local"}
            onPress={() => props.onSwitchHeaderMode("local")}
          />
        </ButtonGroup>

        <View class="flex-row items-center gap-[8px]">
          <Chip
            variant="assist"
            label={
              props.activeFilterCount && props.activeFilterCount > 0
                ? `筛选 · ${props.sortLabel} · ${props.activeFilterCount}`
                : `筛选 · ${props.sortLabel}`
            }
            selected={props.filterOpen}
            onPress={props.onToggleFilter}
          />
        </View>
      </View>

      {/* Row 3: Single-row Source + Media Lens Strip */}
      <Scroll horizontal={true}>
        <View class="flex-row items-center gap-[8px]">
          <Chip
            variant="assist"
            label="图源"
            onPress={props.onOpenFilter}
          />
          <Chip
            variant="filter"
            label={props.source}
            selected={true}
            onPress={props.onCycleSource}
          />
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {MEDIA_PILLS.map((item) => (
              <ButtonGroupItem
                label={item.label}
                selected={props.mediaPill === item.id}
                onPress={() => props.onSelectMediaPill(item.id)}
              />
            ))}
          </ButtonGroup>
        </View>
      </Scroll>
    </View>
  );
}

export interface SearchBoardMainContentProps {
  customizing: boolean;
  backendStatus: { ok: boolean; error?: string };
  categoryTab: SearchCategoryTab;
  queryDraft: string;
  inputModeIdx: number;
  currentSource: SearchSource;
  presetGroupMode: GroupMode;
  presetsLoading: boolean;
  presetsError: string | null;
  presetGroups: readonly PresetGroup[];
  historyGroupMode: GroupMode;
  historyHidden: boolean;
  historyLoading: boolean;
  historyError: string | null;
  historyGroups: readonly HistoryGroup[];
  colors: SearchBoardPalette;
  onToggleCustomizing: () => void;
  onRecheckBackend: () => void;
  onSelectCategoryTab: (id: SearchCategoryTab) => void;
  onQueryDraftChange: (value: string) => void;
  onRunSearch: (query: string) => void;
  onSelectInputMode: (idx: number) => void;
  onTogglePresetGroupMode: () => void;
  onRefreshPresets: () => void;
  onSaveCurrentPreset: () => void;
  onDeletePreset: (id: string) => void;
  onSelectPreset: (id: string, query: string) => void;
  onToggleHistoryGroupMode: () => void;
  onToggleHistoryHidden: () => void;
  onClearHistory: () => void;
  onRefreshHistory: () => void;
  onRemoveHistoryTerm: (label: string) => void;
  onTogglePinHistoryTerm: (label: string) => void;
}

export function SearchBoardMainContent(props: SearchBoardMainContentProps) {
  const c = () => props.colors;

  return (
    <View class="flex-col gap-[14px]">
      <View class="flex-row items-center justify-between">
        <Text
          class="text-[15px] leading-[20px] font-extrabold"
          style={{ color: c().textPrimary }}
        >
          搜索小组件看板
        </Text>
        <Button
          variant="text"
          size="extraSmall"
          label={props.customizing ? "完成布局" : "定制布局"}
          onPress={props.onToggleCustomizing}
        />
      </View>

      {!props.backendStatus.ok ? (
        <Card
          variant="outlined"
          testID="search-board-offline-banner"
          style={{
            backgroundColor: c().pillBg,
            borderColor: c().pillBorder,
            borderRadius: 16,
            padding: 14,
            rowGap: 8,
          }}
        >
          <View class="flex-row items-center justify-between gap-[10px]">
            <View class="flex-col gap-[2px]" style={{ flex: 1, minWidth: 0 }}>
              <Text class="text-[13px] font-bold" style={{ color: c().textPrimary }}>
                离线降级提示 · Rust 后端暂不可用
              </Text>
              <Text class="text-[11.5px]" style={{ color: c().textSecondary }}>
                {resolveBackendUnavailableMessage(props.backendStatus.error)}
              </Text>
            </View>
            <Button
              variant="tonal"
              size="extraSmall"
              label="重新检测后端"
              accessibilityLabel="重新检测 Rust 后端连接状态"
              onPress={props.onRecheckBackend}
            />
          </View>
        </Card>
      ) : null}

      {/* Category Tabs (`作品` / `画师` / `小说`) */}
      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
        {CATEGORY_TABS.map((tab) => (
          <ButtonGroupItem
            label={tab.label}
            selected={props.categoryTab === tab.id}
            onPress={() => props.onSelectCategoryTab(tab.id)}
          />
        ))}
      </ButtonGroup>

      <FreyaWidgetBoard boardKey="search" defaults={DEFAULT_SEARCH_WIDGET_PLACEMENTS}
        editing={() => props.customizing} toggleEditing={props.onToggleCustomizing} cellHeight={182}
        render={scope => {
          switch (scope.id) {
            case "search_bar": return <Scroll class="flex-1"><View
        class="rounded-[20px] p-[14px] gap-[10px]"
        style={{ backgroundColor: c().searchCardBg }}
      >
        <SearchBar
          value={props.queryDraft}
          placeholder={
            props.categoryTab === "artist"
              ? "输入画师昵称或 ID..."
              : props.categoryTab === "novel"
                ? "输入小说标签或标题..."
                : "输入标签、作品名、画师或作品 ID..."
          }
          clearable={true}
          onChange={(e) => props.onQueryDraftChange(e.value)}
          onSubmit={(e) => props.onRunSearch(e.value)}
          onClear={() => props.onQueryDraftChange("")}
        />
        {(() => {
          const suggestions = resolvePtiloSmartSuggestions(props.queryDraft);
          if (suggestions.length === 0) return null;
          return (
            <View class="flex-row items-center flex-wrap gap-[8px]">
              {suggestions.map((sug) => (
                <Chip
                  variant="suggestion"
                  label={sug.label}
                  onPress={() => props.onRunSearch(sug.value)}
                />
              ))}
            </View>
          );
        })()}
        <View class="flex-row items-center justify-between flex-wrap gap-[8px]">
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {INPUT_MODES.map((m, idx) => (
              <ButtonGroupItem
                label={m}
                selected={props.inputModeIdx === idx}
                onPress={() => props.onSelectInputMode(idx)}
              />
            ))}
          </ButtonGroup>
          <Button
            variant="filled"
            size="small"
            label="搜索"
            onPress={() => props.onRunSearch(props.queryDraft)}
          />
        </View>
      </View></Scroll>;
            case "search_preset_bar": return <Scroll class="flex-1"><View
        class="rounded-[18px] p-[14px] gap-[10px]"
        style={{
          backgroundColor: c().pillBg,
          borderWidth: 1,
          borderColor: c().pillBorder,
        }}
      >
        <View class="flex-row items-center justify-between">
          <Text class="text-[13.5px] font-extrabold" style={{ color: c().textPrimary }}>
            搜索预设
          </Text>
          <View class="flex-row items-center gap-[6px]">
            <Button
              variant="text"
              size="extraSmall"
              label="保存"
              onPress={props.onSaveCurrentPreset}
            />
            <Button
              variant="text"
              size="extraSmall"
              label={props.presetGroupMode === "grouped" ? "分组" : "时间线"}
              onPress={props.onTogglePresetGroupMode}
            />
            <Button
              variant="text"
              size="extraSmall"
              label="刷新"
              onPress={props.onRefreshPresets}
            />
          </View>
        </View>

        {props.presetsLoading ? (
          <Text class="text-[12px]" style={{ color: c().textSecondary }}>
            正在读取本地预设...
          </Text>
        ) : props.presetsError ? (
          <View class="flex-row items-center justify-between gap-[8px]">
            <Text class="text-[12px]" style={{ color: c().textSecondary, flex: 1, minWidth: 0 }}>
              读取预设失败：{props.presetsError}
            </Text>
            <Button
              variant="text"
              size="extraSmall"
              label="重试"
              accessibilityLabel="重试读取搜索预设"
              onPress={props.onRefreshPresets}
            />
          </View>
        ) : props.presetGroups.length === 0 ? (
          <Text class="text-[12px]" style={{ color: c().textMuted }}>
            暂无本地保存的搜索预设（已移除硬编码占位预设）。
          </Text>
        ) : props.presetGroupMode === "timeline" ? (
          <View class="flex-col gap-[6px]">
            {props.presetGroups
              .reduce<PresetItem[]>((acc, g) => acc.concat(g.items), [])
              .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
              .map((item) => {
                const timeLabel = item.updatedAt
                  ? ptiloFormatSearchTimelineTime(item.updatedAt)
                  : "";
                const unread = item.unreadCount && item.unreadCount > 0
                  ? ` · +${item.unreadCount}`
                  : "";
                const suffix = timeLabel ? ` · ${timeLabel}` : "";
                return (
                  <View class="flex-row items-center justify-between gap-[6px]">
                    <Chip
                      variant="suggestion"
                      label={`${item.label} · ${item.count}${unread}${suffix}`}
                      onPress={() => props.onSelectPreset(item.id, item.query)}
                    />
                    <Button
                      variant="text"
                      size="extraSmall"
                      label="删除"
                      onPress={() => props.onDeletePreset(item.id)}
                    />
                  </View>
                );
              })}
          </View>
        ) : (
          props.presetGroups.map((group) => (
            <View class="flex-col gap-[6px]">
              <Text class="text-[11.5px] font-bold" style={{ color: c().textSecondary }}>
                {group.category} ({group.items.length})
              </Text>
              <View class="flex-row flex-wrap gap-[8px]">
                {group.items.map((item) => {
                  const unread = item.unreadCount && item.unreadCount > 0
                    ? ` · +${item.unreadCount}`
                    : "";
                  return (
                    <Chip
                      variant="input"
                      label={`${item.label} · ${item.count}${unread}`}
                      closeable={true}
                      onPress={() => props.onSelectPreset(item.id, item.query)}
                      onClose={() => props.onDeletePreset(item.id)}
                    />
                  );
                })}
              </View>
            </View>
          ))
        )}
      </View></Scroll>;
            case "search_history_pinned": return <Scroll class="flex-1"><View
        class="rounded-[18px] p-[14px] gap-[10px]"
        style={{ backgroundColor: c().historyCardBg }}
      >
        <View class="flex-row items-center justify-between">
          <Text class="text-[13.5px] font-extrabold" style={{ color: c().catTeal }}>
            搜索历史与置顶
          </Text>
          <View class="flex-row items-center gap-[6px]">
            <Button
              variant="text"
              size="extraSmall"
              label={props.historyGroupMode === "grouped" ? "分组" : "时间线"}
              onPress={props.onToggleHistoryGroupMode}
            />
            <Button
              variant="text"
              size="extraSmall"
              label={props.historyHidden ? "显示" : "隐藏"}
              onPress={props.onToggleHistoryHidden}
            />
            <Button
              variant="text"
              size="extraSmall"
              label="清空"
              onPress={props.onClearHistory}
            />
          </View>
        </View>

        {props.historyHidden ? (
          <Text class="text-[12px]" style={{ color: c().textMuted }}>
            搜索历史已隐藏。
          </Text>
        ) : props.historyLoading ? (
          <Text class="text-[12px]" style={{ color: c().textSecondary }}>
            正在读取 {props.currentSource} 搜索历史...
          </Text>
        ) : props.historyError ? (
          <View class="flex-row items-center justify-between gap-[8px]">
            <Text class="text-[12px]" style={{ color: c().textSecondary, flex: 1, minWidth: 0 }}>
              读取历史失败：{props.historyError}
            </Text>
            <Button
              variant="text"
              size="extraSmall"
              label="重试"
              accessibilityLabel="重试读取搜索历史"
              onPress={props.onRefreshHistory}
            />
          </View>
        ) : props.historyGroups.length === 0 ? (
          <Text class="text-[12px]" style={{ color: c().textMuted }}>
            {props.currentSource} 暂无搜索历史（已移除硬编码占位历史）。
          </Text>
        ) : props.historyGroupMode === "timeline" ? (
          <View class="flex-col gap-[6px]">
            {props.historyGroups
              .reduce<HistoryItem[]>((acc, g) => acc.concat(g.items), [])
              .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
              .map((item) => {
                const timeLabel = item.updatedAt
                  ? ptiloFormatSearchTimelineTime(item.updatedAt)
                  : "";
                const prefix = item.pinned ? "★ " : "";
                const suffix = timeLabel ? ` · ${timeLabel}` : "";
                return (
                  <View class="flex-row items-center justify-between gap-[6px]">
                    <Chip
                      variant="input"
                      label={`${prefix}${item.label}${suffix}`}
                      selected={Boolean(item.pinned)}
                      closeable={!item.pinned}
                      onPress={() => props.onRunSearch(item.label)}
                      onClose={() => props.onRemoveHistoryTerm(item.label)}
                    />
                    <Button
                      variant="text"
                      size="extraSmall"
                      label={item.pinned ? "取消" : "置顶"}
                      onPress={() => props.onTogglePinHistoryTerm(item.label)}
                    />
                  </View>
                );
              })}
          </View>
        ) : (
          props.historyGroups.map((group) => (
            <View class="flex-col gap-[6px]">
              <Text class="text-[11.5px] font-bold" style={{ color: c().textSecondary }}>
                {group.category} ({group.items.length})
              </Text>
              <View class="flex-row flex-wrap gap-[8px]">
                {group.items.map((item) => (
                  <View class="flex-row items-center gap-[4px]">
                    <Chip
                      variant="input"
                      label={item.pinned ? `★ ${item.label}` : item.label}
                      selected={Boolean(item.pinned)}
                      closeable={!item.pinned}
                      onPress={() => props.onRunSearch(item.label)}
                      onClose={() => props.onRemoveHistoryTerm(item.label)}
                    />
                    <Button
                      variant="text"
                      size="extraSmall"
                      label={item.pinned ? "取消" : "置顶"}
                      onPress={() => props.onTogglePinHistoryTerm(item.label)}
                    />
                  </View>
                ))}
              </View>
            </View>
          ))
        )}
      </View></Scroll>;
            case "search_favorite_tags":
            case "search_trending_tags":
              return <SearchTags id={scope.id} run={props.onRunSearch} color={c().textPrimary} />;
            default: return null;
          }
        }} />
    </View>
  );
}

export interface SearchBoardPreviewPaneProps {
  artwork: PtiloOverlayArtworkData | null;
  activePage: number;
  onPreview: (id: string, page: number) => void;
  isDark: () => boolean;
  bookmarkedIds: () => readonly string[];
  sidePaneBg: string;
  pillBorder: string;
  textPrimary: string;
  textMuted: string;
  onToggleBookmark: (id: string) => void;
  onOpenDetail: (id: string, page: number) => void;
}

export function SearchBoardPreviewPane(props: SearchBoardPreviewPaneProps) {
  const art = props.artwork;
  return (
    <View
      class="w-[290px] p-[18px] flex-col items-center justify-center gap-[12px]"
      style={{
        backgroundColor: props.sidePaneBg,
        borderLeftWidth: 1,
        borderLeftColor: props.pillBorder,
      }}
    >
      {art ? (
        <View class="w-full flex-col gap-[12px] items-center">
          <PtiloOverlayArtworkCard
            artwork={art}
            width={240}
            height={300}
            isDark={props.isDark}
            bookmarked={() => props.bookmarkedIds().includes(art.id)}
            onToggleBookmark={() => props.onToggleBookmark(art.id)}
            activePage={props.activePage}
            onPageChange={page => props.onPreview(art.id, page)}
            onOpenDetail={(page = props.activePage) => props.onOpenDetail(art.id, page)}
          />
          <Button
            variant="filled"
            label="打开作品详情"
            onPress={() => props.onOpenDetail(art.id, props.activePage)}
          />
        </View>
      ) : (
        <View class="items-center gap-[10px]">
          <SearchIcon kind="panel" color={props.textMuted} size={28} />
          <Text class="text-[13.5px] font-bold" style={{ color: props.textPrimary }}>
            尚未选择作品
          </Text>
          <Text class="text-[11.5px] text-center" style={{ color: props.textMuted }}>
            发起真实搜索并点击结果卡片后，可在此快速预览与打开详情。
          </Text>
        </View>
      )}
    </View>
  );
}

function SearchTags(props: { id: string; run: (tag: string) => void; color: string }) {
  const tags = signal<readonly string[]>([]);
  const error = signal("");
  const loaded = signal(false);
  let disposed = false;
  cleanup(() => { disposed = true; });
  const load = async () => {
    error.set("");
    try {
      if (props.id === "search_favorite_tags") {
        const response = await dispatchRpc<{ tags: string[] }>("tags.favorites.list");
        if (!disposed) tags.set(response.tags);
      } else {
        const response = await loadTrendingTags();
        if (response.error) throw new Error(response.error);
        if (!disposed) tags.set(response.items.map(t => t.name));
      }
    } catch (e) { if (!disposed) error.set(String(e)); }
    finally { if (!disposed) loaded.set(true); }
  };
  void load();
  return <Scroll class="flex-1"><View class="p-[12px] gap-[8px]">
    <Text style={{ color: props.color }}>{tr("board." + props.id)}</Text>
    {error() ? <Button label={tr("board.retry")} onPress={() => void load()} /> : null}
    {loaded() && !error() && !tags().length ? <Text style={{ color: props.color }}>{tr("board.empty")}</Text> : null}
    <View class="flex-row flex-wrap gap-[6px]">
      {tags().map(tag => <Chip variant="suggestion" label={tag} onPress={() => props.run(tag)} />)}
    </View>
  </View></Scroll>;
}
