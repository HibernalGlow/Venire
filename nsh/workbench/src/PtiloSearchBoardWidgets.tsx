/**
 * Search board widget bodies (`search_bar`, `search_preset_bar`,
 * `search_history_pinned`, `search_favorite_tags`, `search_trending_tags`).
 * Replicates Flutter Ptilo search board widgets 1:1 with dynamic M3E tokens.
 */

import { cleanup, signal, Text, View } from "nsh";
import { Input } from "nsh/base";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolvePtiloSmartSuggestions } from "../../packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter";
import { ptiloFormatSearchTimelineTime } from "../../packages/venire-ui/src/components/search_workspace/SearchGroupingAdapters";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  type AutocompleteTagItem,
  type GroupMode,
  type HistoryGroup,
  type HistoryItem,
  type PresetGroup,
  type PresetItem,
  type SearchCategoryTab,
  type SearchFilterState,
  type SearchInputMode,
  type SearchSource,
} from "../search/searchBackend";
import { loadTrendingTags } from "../search/searchBackendHelpers";
import { timelineBucketCore } from "../search/searchWorkspaceCore";
import { SearchIcon, type SearchIconKind } from "../search/SearchIcons";
import { dispatchRpc } from "./ptiloBackend";

export const CATEGORY_TABS: readonly {
  id: SearchCategoryTab;
  label: string;
  icon: SearchIconKind;
}[] = [
  { id: "works", label: "作品", icon: "palette" },
  { id: "artist", label: "画师", icon: "user" },
  { id: "novel", label: "小说", icon: "book" },
];

export const INPUT_MODES: readonly SearchInputMode[] = ["智能", "精确", "画师", "ID"];

export type PresetSiteScope = "全部站点" | "Pixiv" | "Booru";
const PRESET_SITE_SCOPES: readonly PresetSiteScope[] = ["全部站点", "Pixiv", "Booru"];

function bucketTimelineLabel(ts?: number): string {
  const coreBucket = timelineBucketCore(ts, Date.now());
  if (coreBucket) return coreBucket;
  if (!ts || ts <= 0) return "未记录时间";
  const diffMs = Math.max(0, Date.now() - ts);
  const dayMs = 86_400_000;
  if (diffMs < dayMs) return "今天";
  if (diffMs < dayMs * 2) return "昨天";
  if (diffMs < dayMs * 7) return "近 7 天";
  if (diffMs < dayMs * 30) return "本月";
  return "更早";
}

function groupByTimeline<T extends { updatedAt?: number }>(
  items: readonly T[],
): { bucket: string; items: T[] }[] {
  const sorted = [...items].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  const map = new Map<string, T[]>();
  const buckets: { bucket: string; items: T[] }[] = [];
  for (const item of sorted) {
    const bucket = bucketTimelineLabel(item.updatedAt);
    let list = map.get(bucket);
    if (!list) {
      list = [];
      map.set(bucket, list);
      buckets.push({ bucket, items: list });
    }
    list.push(item);
  }
  return buckets;
}

export function SearchBarWidget(props: {
  compact: boolean;
  categoryTab: SearchCategoryTab;
  queryDraft: string;
  inputModeIdx: number;
  filters: SearchFilterState;
  activeFilterCount: number;
  autocompleteItems: readonly AutocompleteTagItem[];
  onSelectCategoryTab: (id: SearchCategoryTab) => void;
  onQueryDraftChange: (value: string) => void;
  onRunSearch: (query: string) => void;
  onSelectInputMode: (idx: number) => void;
  onSaveCurrentPreset: () => void;
  onResetFilters: () => void;
  onOpenFilter: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const smartSuggestions = () => resolvePtiloSmartSuggestions(props.queryDraft);
  const hasDraft = () => props.queryDraft.trim().length > 0;
  const modeLabel = () => INPUT_MODES[props.inputModeIdx] ?? "智能";

  return (
    <View class="flex-col gap-[10px]">
      {/* Row 1: Unified Pill Search Bar ([⚡ 智能 ⌄] + input + clear + [搜索]) */}
      <View
        class="flex-row items-center rounded-full pl-[6px] pr-[6px] gap-[6px]"
        style={{
          height: props.compact ? 46 : 48,
          backgroundColor: c().surfaceContainerHigh,
        }}
      >
        <View
          role="button"
          testID="search-input-mode-pill"
          accessibilityLabel={`切换搜索模式：${modeLabel()}`}
          onPress={() =>
            props.onSelectInputMode((props.inputModeIdx + 1) % INPUT_MODES.length)
          }
          class="h-[32px] px-[10px] rounded-full flex-row items-center gap-[4px]"
          style={{ backgroundColor: c().surfaceContainerHighest }}
        >
          <SearchIcon kind="bolt" size={13} color={c().primary} />
          <Text class="text-[12px] font-bold" style={{ color: c().onSurface }}>
            {modeLabel()}
          </Text>
          <SearchIcon kind="chevron" size={11} color={c().onSurfaceVariant} />
        </View>

        <SearchIcon kind="search" size={15} color={c().onSurfaceVariant} />

        <Input
          testID="search-board-input"
          value={props.queryDraft}
          placeholder={
            props.categoryTab === "artist"
              ? "输入画师昵称或 ID..."
              : props.categoryTab === "novel"
                ? "输入小说标签或标题..."
                : "输入标签、作品名、画师或作品 ID..."
          }
          onChange={(e) => props.onQueryDraftChange(e.value)}
          onSubmit={() => props.onRunSearch(props.queryDraft)}
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 13.5,
            color: c().onSurface,
            placeholderColor: c().onSurfaceVariant,
            paddingVertical: 6,
            backgroundColor: "transparent",
            borderWidth: 0,
          }}
        />

        {hasDraft() ? (
          <View
            role="button"
            accessibilityLabel="清空输入"
            onPress={() => props.onQueryDraftChange("")}
            class="w-[26px] h-[26px] rounded-full items-center justify-center"
            style={{ backgroundColor: c().surfaceContainerHighest }}
          >
            <SearchIcon kind="close" size={12} color={c().onSurfaceVariant} />
          </View>
        ) : null}

        <View
          role="button"
          testID="search-submit-btn"
          onPress={() => props.onRunSearch(props.queryDraft)}
          class="h-[34px] px-[16px] rounded-full items-center justify-center"
          style={{ backgroundColor: c().primary }}
        >
          <Text class="text-[12.5px] font-bold" style={{ color: c().onPrimary }}>
            搜索
          </Text>
        </View>
      </View>

      {/* Live Autocomplete + Smart Suggestions */}
      {hasDraft() &&
      (props.autocompleteItems.length > 0 || smartSuggestions().length > 0) ? (
        <View class="flex-row items-center flex-wrap gap-[6px]">
          {smartSuggestions().map((sug) => (
            <Chip
              variant="suggestion"
              label={sug.label}
              onPress={() => props.onRunSearch(sug.value)}
            />
          ))}
          {props.autocompleteItems.slice(0, 6).map((item) => {
            const display = item.translatedName
              ? `${item.name} · ${item.translatedName}`
              : item.name;
            return (
              <View
                role="button"
                onPress={() => props.onRunSearch(item.name)}
                class="px-[10px] py-[5px] rounded-full"
                style={{ backgroundColor: c().surfaceContainerHigh }}
              >
                <Text class="text-[11.5px]" style={{ color: c().onSurface }}>
                  {display}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Row 2 INSIDE Search Card: Connected Category Tabs ([🎨 作品] [👤 画师] [📖 小说]) */}
      <View class="flex-row items-center justify-between flex-wrap gap-[8px]">
        <View
          class="flex-row items-center rounded-full p-[3px] gap-[2px]"
          style={{ backgroundColor: c().surfaceContainerHigh }}
        >
          {CATEGORY_TABS.map((tab) => {
            const active = props.categoryTab === tab.id;
            return (
              <View
                role="button"
                onPress={() => props.onSelectCategoryTab(tab.id)}
                class="h-[30px] px-[12px] rounded-full flex-row items-center gap-[5px]"
                style={{
                  backgroundColor: active ? c().secondaryContainer : "transparent",
                }}
              >
                <SearchIcon
                  kind={tab.icon}
                  size={13}
                  color={active ? c().onSecondaryContainer : c().onSurfaceVariant}
                />
                <Text
                  class="text-[12px]"
                  style={{
                    fontWeight: active ? "700" : "500",
                    color: active ? c().onSecondaryContainer : c().onSurfaceVariant,
                  }}
                >
                  {tab.label}
                </Text>
              </View>
            );
          })}
        </View>

        {hasDraft() ? (
          <View
            role="button"
            onPress={props.onSaveCurrentPreset}
            class="h-[28px] px-[10px] rounded-full flex-row items-center gap-[4px]"
            style={{ backgroundColor: c().surfaceContainerHigh }}
          >
            <SearchIcon kind="bookmark" size={12} color={c().onPrimaryContainer} />
            <Text
              class="text-[11.5px] font-semibold"
              style={{ color: c().onPrimaryContainer }}
            >
              存为预设
            </Text>
          </View>
        ) : null}
      </View>

      {/* Row 3 INSIDE Search Card: Active Filter Summary Chips */}
      {props.activeFilterCount > 0 ? (
        <View class="flex-row items-center flex-wrap gap-[6px]">
          <View
            role="button"
            onPress={props.onOpenFilter}
            class="px-[10px] py-[4px] rounded-full flex-row items-center gap-[4px]"
            style={{ backgroundColor: c().surfaceContainerHigh }}
          >
            <SearchIcon kind="sliders" size={12} color={c().onSurfaceVariant} />
            <Text class="text-[11.5px] font-semibold" style={{ color: c().onSurface }}>
              {props.filters.sortLabel}
              {props.filters.usersTier !== "不限"
                ? ` · ${props.filters.usersTier}`
                : ""}
              {props.filters.minBookmarks !== "不限"
                ? ` · ≥${props.filters.minBookmarks}`
                : ""}
              {props.filters.aiMode === "hide" ? " · 隐藏AI" : ""}
              {props.filters.r18Mode === "hide" ? " · 仅全年龄" : ""}
            </Text>
          </View>
          <View
            role="button"
            onPress={props.onResetFilters}
            class="px-[9px] py-[4px] rounded-full"
            style={{ backgroundColor: c().surfaceContainerHighest }}
          >
            <Text
              class="text-[11.5px] font-semibold"
              style={{ color: c().onSurfaceVariant }}
            >
              重置筛选
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function SearchPresetsWidget(props: {
  presetGroupMode: GroupMode;
  presetsLoading: boolean;
  presetsError: string | null;
  presetGroups: readonly PresetGroup[];
  activePresetId: string | null;
  onTogglePresetGroupMode: () => void;
  onRefreshPresets: () => void;
  onDeletePreset: (id: string) => void;
  onReorderPreset?: (id: string, direction: "up" | "down") => void;
  onSelectPreset: (id: string, query: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const presetSiteScopeIdx = signal(0);
  const presetMenuId = signal<string | null>(null);

  const presetSiteScope = (): PresetSiteScope =>
    PRESET_SITE_SCOPES[presetSiteScopeIdx()];

  const filteredPresetGroups = (): readonly PresetGroup[] => {
    const scope = presetSiteScope();
    if (scope === "全部站点") return props.presetGroups;
    return props.presetGroups.filter((g) => {
      const lower = g.category.toLowerCase();
      if (scope === "Pixiv") return lower.includes("pixiv");
      return !lower.includes("pixiv");
    });
  };

  const renderPresetChip = (item: PresetItem) => {
    const isActive = props.activePresetId === item.id;
    const menuOpen = presetMenuId() === item.id;
    return (
      <View class="flex-row items-center gap-[4px]">
        <View
          role="button"
          onPress={() => props.onSelectPreset(item.id, item.query)}
          class="h-[34px] pl-[12px] pr-[6px] flex-row items-center gap-[6px]"
          style={{
            borderRadius: isActive ? 18 : 12,
            backgroundColor: isActive ? c().primaryContainer : c().surfaceContainerHigh,
          }}
        >
          <Text
            class="text-[12.5px] font-semibold"
            style={{ color: isActive ? c().onPrimaryContainer : c().onSurface }}
          >
            {item.label}
          </Text>
          {item.count ? (
            <View class="flex-row items-center gap-[3px]">
              <SearchIcon
                kind="book"
                size={11}
                color={isActive ? c().onPrimaryContainer : c().onSurfaceVariant}
              />
              <Text
                class="text-[11px]"
                style={{
                  color: isActive ? c().onPrimaryContainer : c().onSurfaceVariant,
                }}
              >
                {item.count}
              </Text>
            </View>
          ) : null}
          {item.unreadCount && item.unreadCount > 0 ? (
            <View
              class="px-[6px] py-[1px] rounded-full"
              style={{ backgroundColor: c().primary }}
            >
              <Text class="text-[10px] font-bold" style={{ color: c().onPrimary }}>
                +{item.unreadCount}
              </Text>
            </View>
          ) : null}
          <View
            role="button"
            accessibilityLabel={`管理预设 ${item.label}`}
            onPress={() => presetMenuId.set(menuOpen ? null : item.id)}
            class="w-[22px] h-[22px] rounded-full items-center justify-center"
          >
            <SearchIcon
              kind="moreV"
              size={12}
              color={isActive ? c().onPrimaryContainer : c().onSurfaceVariant}
            />
          </View>
        </View>
        {menuOpen ? (
          <View class="flex-row items-center gap-[4px]">
            {props.onReorderPreset ? (
              <View
                role="button"
                accessibilityLabel={`前移预设 ${item.label}`}
                onPress={() => {
                  presetMenuId.set(null);
                  props.onReorderPreset?.(item.id, "up");
                }}
                class="h-[28px] px-[8px] rounded-full items-center justify-center"
                style={{ backgroundColor: c().surfaceContainerHighest }}
              >
                <Text class="text-[11px] font-semibold" style={{ color: c().onSurface }}>
                  前移
                </Text>
              </View>
            ) : null}
            {props.onReorderPreset ? (
              <View
                role="button"
                accessibilityLabel={`后移预设 ${item.label}`}
                onPress={() => {
                  presetMenuId.set(null);
                  props.onReorderPreset?.(item.id, "down");
                }}
                class="h-[28px] px-[8px] rounded-full items-center justify-center"
                style={{ backgroundColor: c().surfaceContainerHighest }}
              >
                <Text class="text-[11px] font-semibold" style={{ color: c().onSurface }}>
                  后移
                </Text>
              </View>
            ) : null}
            <View
              role="button"
              onPress={() => {
                presetMenuId.set(null);
                props.onDeletePreset(item.id);
              }}
              class="h-[28px] px-[9px] rounded-full items-center justify-center"
              style={{ backgroundColor: c().errorContainer }}
            >
              <Text class="text-[11px] font-bold" style={{ color: c().onErrorContainer }}>
                删除
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  const groups = () => filteredPresetGroups();
  const allItems = () =>
    groups().reduce<PresetItem[]>((acc, g) => acc.concat(g.items), []);

  return (
    <View class="flex-col gap-[8px]">
      <View class="flex-row items-center flex-wrap gap-[6px]">
        <Text
          class="text-[12.5px] font-extrabold mr-[2px]"
          style={{ color: c().onSurface }}
        >
          搜索预设
        </Text>

        <View
          role="button"
          onPress={() =>
            presetSiteScopeIdx.update((i) => (i + 1) % PRESET_SITE_SCOPES.length)
          }
          class="h-[28px] px-[9px] rounded-full flex-row items-center gap-[4px]"
          style={{ backgroundColor: c().surfaceContainerHigh }}
        >
          <SearchIcon kind="globe" size={12} color={c().onSurfaceVariant} />
          <Text class="text-[11.5px] font-semibold" style={{ color: c().onSurface }}>
            {presetSiteScope()}
          </Text>
          <SearchIcon kind="chevron" size={10} color={c().onSurfaceVariant} />
        </View>

        <View
          role="button"
          onPress={() => {
            if (props.presetGroupMode !== "grouped") props.onTogglePresetGroupMode();
          }}
          class="h-[28px] px-[9px] rounded-full flex-row items-center gap-[4px]"
          style={{
            backgroundColor:
              props.presetGroupMode === "grouped"
                ? c().secondaryContainer
                : c().surfaceContainerHigh,
          }}
        >
          <SearchIcon
            kind="category"
            size={12}
            color={
              props.presetGroupMode === "grouped"
                ? c().onSecondaryContainer
                : c().onSurfaceVariant
            }
          />
          <Text
            class="text-[11.5px] font-semibold"
            style={{
              color:
                props.presetGroupMode === "grouped"
                  ? c().onSecondaryContainer
                  : c().onSurfaceVariant,
            }}
          >
            {props.presetGroupMode === "grouped" ? "分类中" : "按分类"}
          </Text>
        </View>

        <View
          role="button"
          onPress={() => {
            if (props.presetGroupMode !== "timeline") props.onTogglePresetGroupMode();
          }}
          class="h-[28px] px-[9px] rounded-full flex-row items-center gap-[4px]"
          style={{
            backgroundColor:
              props.presetGroupMode === "timeline"
                ? c().secondaryContainer
                : c().surfaceContainerHigh,
          }}
        >
          <SearchIcon
            kind="timeline"
            size={12}
            color={
              props.presetGroupMode === "timeline"
                ? c().onSecondaryContainer
                : c().onSurfaceVariant
            }
          />
          <Text
            class="text-[11.5px] font-semibold"
            style={{
              color:
                props.presetGroupMode === "timeline"
                  ? c().onSecondaryContainer
                  : c().onSurfaceVariant,
            }}
          >
            时间线
          </Text>
        </View>

        <View
          role="button"
          accessibilityLabel="刷新预设"
          onPress={props.onRefreshPresets}
          class="w-[28px] h-[28px] rounded-full items-center justify-center"
          style={{ backgroundColor: c().surfaceContainerHigh }}
        >
          <SearchIcon kind="refresh" size={12} color={c().onSurfaceVariant} />
        </View>
      </View>

      {props.presetsLoading ? (
        <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
          正在读取本地预设...
        </Text>
      ) : props.presetsError ? (
        <View class="flex-row items-center justify-between gap-[8px]">
          <Text
            class="text-[12px]"
            style={{ color: c().onSurfaceVariant, flex: 1, minWidth: 0 }}
          >
            读取预设失败：{props.presetsError}
          </Text>
          <Button
            variant="text"
            size="extraSmall"
            label="重试"
            onPress={props.onRefreshPresets}
          />
        </View>
      ) : allItems().length === 0 ? (
        <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
          暂无本地保存的搜索预设。
        </Text>
      ) : props.presetGroupMode === "timeline" ? (
        <View class="flex-col gap-[8px]">
          {groupByTimeline(allItems()).map(({ bucket, items }) => (
            <View class="flex-row gap-[8px]">
              <View class="items-center pt-[4px]" style={{ width: 12 }}>
                <View
                  class="w-[8px] h-[8px] rounded-full"
                  style={{ backgroundColor: c().primary }}
                />
                <View
                  style={{
                    width: 2,
                    flex: 1,
                    marginTop: 4,
                    backgroundColor: c().outlineVariant,
                  }}
                />
              </View>
              <View class="flex-1 flex-col gap-[6px]" style={{ minWidth: 0 }}>
                <Text
                  class="text-[11px] font-bold"
                  style={{ color: c().onSurfaceVariant }}
                >
                  {bucket}
                </Text>
                <View class="flex-row flex-wrap gap-[6px]">
                  {items.map((item) => renderPresetChip(item))}
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View class="flex-col gap-[8px]">
          {groups().map((group) => (
            <View class="flex-col gap-[6px]">
              <Text
                class="text-[11.5px] font-bold"
                style={{ color: c().onSurfaceVariant }}
              >
                {group.category} ({group.items.length})
              </Text>
              <View class="flex-row flex-wrap gap-[6px]">
                {group.items.map((item) => renderPresetChip(item))}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function SearchHistoryWidget(props: {
  currentSource: SearchSource;
  queryDraft: string;
  historyGroupMode: GroupMode;
  historyHidden: boolean;
  historyLoading: boolean;
  historyError: string | null;
  historyGroups: readonly HistoryGroup[];
  onRunSearch: (query: string) => void;
  onToggleHistoryGroupMode: () => void;
  onToggleHistoryHidden: () => void;
  onClearHistory: () => void;
  onRefreshHistory: () => void;
  onRemoveHistoryTerm: (label: string) => void;
  onTogglePinHistoryTerm: (label: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const allItems = () =>
    props.historyGroups.reduce<HistoryItem[]>((acc, g) => acc.concat(g.items), []);
  const hasDraft = () => props.queryDraft.trim().length > 0;

  const renderHistoryChip = (item: HistoryItem) => {
    const pinned = Boolean(item.pinned);
    return (
      <View
        class="h-[30px] pl-[10px] pr-[6px] flex-row items-center gap-[5px]"
        style={{
          borderRadius: pinned ? 12 : 999,
          backgroundColor: pinned ? c().primaryContainer : c().surfaceContainerHigh,
        }}
      >
        {pinned ? (
          <View
            role="button"
            accessibilityLabel={`取消置顶 ${item.label}`}
            onPress={() => props.onTogglePinHistoryTerm(item.label)}
            class="items-center justify-center"
          >
            <SearchIcon kind="bookmarkFilled" size={12} color={c().onPrimaryContainer} />
          </View>
        ) : null}

        <View role="button" onPress={() => props.onRunSearch(item.label)}>
          <Text
            class="text-[12px]"
            style={{
              fontWeight: pinned ? "700" : "500",
              color: pinned ? c().onPrimaryContainer : c().onSurface,
            }}
          >
            {item.label}
          </Text>
        </View>

        {!pinned ? (
          <View
            role="button"
            accessibilityLabel={`置顶 ${item.label}`}
            onPress={() => props.onTogglePinHistoryTerm(item.label)}
            class="w-[18px] h-[18px] rounded-full items-center justify-center"
          >
            <SearchIcon kind="bookmark" size={11} color={c().onSurfaceVariant} />
          </View>
        ) : null}

        <View
          role="button"
          accessibilityLabel={`移除历史 ${item.label}`}
          onPress={() => props.onRemoveHistoryTerm(item.label)}
          class="w-[18px] h-[18px] rounded-full items-center justify-center"
        >
          <SearchIcon
            kind="close"
            size={10}
            color={pinned ? c().onPrimaryContainer : c().onSurfaceVariant}
          />
        </View>
      </View>
    );
  };

  return (
    <View class="flex-col gap-[8px]">
      <View class="flex-row items-center flex-wrap gap-[6px]">
        <View
          role="button"
          onPress={() => {
            if (props.historyGroupMode !== "grouped") props.onToggleHistoryGroupMode();
          }}
          class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[4px]"
          style={{
            backgroundColor:
              props.historyGroupMode === "grouped"
                ? c().surface
                : c().surfaceContainerHigh,
          }}
        >
          <SearchIcon kind="category" size={11} color={c().onTertiaryContainer} />
          <Text
            class="text-[11px] font-semibold"
            style={{ color: c().onTertiaryContainer }}
          >
            {props.historyGroupMode === "grouped" ? "分类中" : "按分类"}
          </Text>
        </View>

        <View
          role="button"
          onPress={() => {
            if (props.historyGroupMode !== "timeline") props.onToggleHistoryGroupMode();
          }}
          class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[4px]"
          style={{
            backgroundColor:
              props.historyGroupMode === "timeline"
                ? c().surface
                : c().surfaceContainerHigh,
          }}
        >
          <SearchIcon kind="timeline" size={11} color={c().onTertiaryContainer} />
          <Text
            class="text-[11px] font-semibold"
            style={{ color: c().onTertiaryContainer }}
          >
            时间线
          </Text>
        </View>

        {hasDraft() ? (
          <View
            role="button"
            onPress={() => props.onTogglePinHistoryTerm(props.queryDraft.trim())}
            class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[4px]"
            style={{ backgroundColor: c().surfaceContainerHigh }}
          >
            <SearchIcon kind="bookmark" size={11} color={c().onTertiaryContainer} />
            <Text
              class="text-[11px] font-semibold"
              style={{ color: c().onTertiaryContainer }}
            >
              置顶当前词
            </Text>
          </View>
        ) : null}

        <View
          role="button"
          onPress={props.onToggleHistoryHidden}
          class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[4px]"
          style={{ backgroundColor: c().surfaceContainerHigh }}
        >
          <SearchIcon kind="eyeOff" size={11} color={c().onTertiaryContainer} />
          <Text
            class="text-[11px] font-semibold"
            style={{ color: c().onTertiaryContainer }}
          >
            {props.historyHidden ? "显示" : "隐藏"}
          </Text>
        </View>

        <View
          role="button"
          onPress={props.onClearHistory}
          class="h-[26px] px-[9px] rounded-full items-center justify-center"
          style={{ backgroundColor: c().surfaceContainerHigh }}
        >
          <Text
            class="text-[11px] font-semibold"
            style={{ color: c().onTertiaryContainer }}
          >
            清空
          </Text>
        </View>
      </View>

      {props.historyHidden ? (
        <Text class="text-[12px]" style={{ color: c().onTertiaryContainer }}>
          搜索历史已隐藏。
        </Text>
      ) : props.historyLoading ? (
        <Text class="text-[12px]" style={{ color: c().onTertiaryContainer }}>
          正在读取 {props.currentSource} 搜索历史...
        </Text>
      ) : props.historyError ? (
        <View class="flex-row items-center justify-between gap-[8px]">
          <Text
            class="text-[12px]"
            style={{ color: c().onTertiaryContainer, flex: 1, minWidth: 0 }}
          >
            读取历史失败：{props.historyError}
          </Text>
          <Button
            variant="text"
            size="extraSmall"
            label="重试"
            onPress={props.onRefreshHistory}
          />
        </View>
      ) : allItems().length === 0 ? (
        <Text class="text-[12px]" style={{ color: c().onTertiaryContainer }}>
          {props.currentSource} 暂无搜索历史。
        </Text>
      ) : props.historyGroupMode === "timeline" ? (
        <View class="flex-col gap-[8px]">
          {groupByTimeline(allItems()).map(({ bucket, items }) => (
            <View class="flex-row gap-[8px]">
              <View class="items-center pt-[4px]" style={{ width: 12 }}>
                <View
                  class="w-[8px] h-[8px] rounded-full"
                  style={{ backgroundColor: c().onTertiaryContainer }}
                />
                <View
                  style={{
                    width: 2,
                    flex: 1,
                    marginTop: 4,
                    backgroundColor: c().outlineVariant,
                  }}
                />
              </View>
              <View class="flex-1 flex-col gap-[5px]" style={{ minWidth: 0 }}>
                <Text
                  class="text-[11px] font-bold"
                  style={{ color: c().onTertiaryContainer }}
                >
                  {bucket}
                  {items[0]?.updatedAt
                    ? ` · ${ptiloFormatSearchTimelineTime(items[0].updatedAt)}`
                    : ""}
                </Text>
                <View class="flex-row flex-wrap gap-[6px]">
                  {items.map((item) => renderHistoryChip(item))}
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View class="flex-col gap-[8px]">
          {props.historyGroups.map((group) => (
            <View class="flex-col gap-[5px]">
              <Text
                class="text-[11px] font-bold"
                style={{ color: c().onTertiaryContainer }}
              >
                {group.category} ({group.items.length})
              </Text>
              <View class="flex-row flex-wrap gap-[6px]">
                {group.items.map((item) => renderHistoryChip(item))}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function SearchTagsWidget(props: { id: string; run: (tag: string) => void }) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const tags = signal<readonly string[]>([]);
  const error = signal("");
  const loaded = signal(false);
  let disposed = false;
  cleanup(() => {
    disposed = true;
  });
  const load = async () => {
    error.set("");
    try {
      if (props.id === "search_favorite_tags") {
        const response = await dispatchRpc<{ tags: string[] }>("tags.favorites.list");
        if (!disposed) tags.set(response.tags);
      } else {
        const response = await loadTrendingTags();
        if (response.error) throw new Error(response.error);
        if (!disposed) tags.set(response.items.map((t) => t.name));
      }
    } catch (e) {
      if (!disposed) error.set(String(e));
    } finally {
      if (!disposed) loaded.set(true);
    }
  };
  void load();
  return (
    <View class="flex-col gap-[8px]">
      {error() ? (
        <Button
          variant="text"
          size="extraSmall"
          label={tr("board.retry")}
          onPress={() => void load()}
        />
      ) : null}
      {loaded() && !error() && !tags().length ? (
        <Text class="text-[12px]" style={{ color: c().onSurfaceVariant }}>
          {tr("board.empty")}
        </Text>
      ) : null}
      <View class="flex-row flex-wrap gap-[6px]">
        {tags().map((tag) => (
          <View
            role="button"
            onPress={() => props.run(tag)}
            class="h-[30px] px-[11px] rounded-full flex-row items-center gap-[4px]"
            style={{ backgroundColor: c().surfaceContainerHigh }}
          >
            <SearchIcon kind="hash" size={11} color={c().onSurfaceVariant} />
            <Text class="text-[12px]" style={{ color: c().onSurface }}>
              {tag}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
