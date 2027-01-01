/**
 * Extracted cohesive UI sections and constants for `PtiloSearchBoardView`.
 * Replicates Flutter Ptilo Search Super Board 1:1 with dynamic M3E theme tokens,
 * flexible content-hugging widget bands, zero double-card nesting, and zero mock data.
 */

import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Button, Card, Icon } from "nsh-m3";
import { AUTO_AWESOME, REFRESH, SEARCH, SETTINGS, STAR } from "nsh-m3/icons/rounded";
import type { PtiloTopBarZoneConfig } from "../../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  TopBarConfiguredActions,
  type TopBarConfiguredActionSpec,
} from "./topBarZoneAdapter";
import {
  SiteChrome,
  SiteTitleWorkspaceAnchor,
  createSiteTopBarSyncActionSpec,
} from "./MobileSiteChrome";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../../packages/venire-ui/src/components/cards";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { DEFAULT_SEARCH_WIDGET_PLACEMENTS } from "../../packages/venire-ui/src/components/widget_board";
import {
  resolveBackendUnavailableMessage,
  type AutocompleteTagItem,
  type GroupMode,
  type HistoryGroup,
  type PresetGroup,
  type SearchCategoryTab,
  type SearchFilterState,
  type SearchHeaderMode,
  type SearchMediaPill,
  type SearchSource,
} from "../search/searchBackend";
import { SearchIcon } from "../search/SearchIcons";
import { FreyaWidgetBoard, type FreyaWidgetShellMeta } from "./FreyaWidgetBoard";
import {
  CATEGORY_TABS,
  INPUT_MODES,
  SearchBarWidget,
  SearchHistoryWidget,
  SearchPresetsWidget,
  SearchTagsWidget,
} from "./PtiloSearchBoardWidgets";

export { CATEGORY_TABS, INPUT_MODES };

export const MEDIA_PILLS: readonly { id: SearchMediaPill; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "illust", label: "插画" },
  { id: "manga", label: "漫画" },
  { id: "ugoira", label: "动图" },
  { id: "novel", label: "小说" },
];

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
  customizing?: boolean;
  zoneConfig?: () => PtiloTopBarZoneConfig | null | undefined;
  topBarBubble?: () => JSX.Element | null;
  onOpenSettings?: () => void;
  onOpenTopBarCustomizer?: () => void;
  onToggleCustomizing?: () => void;
  onPressBack: () => void;
  onToggleTheme: () => void;
  onRefreshBoard?: () => void;
  onSwitchHeaderMode: (mode: SearchHeaderMode) => void;
  onToggleFilter: () => void;
  onOpenFilter: () => void;
  onCycleSource: () => void;
  onSelectMediaPill: (id: SearchMediaPill) => void;
}

export function SearchBoardHeader(props: SearchBoardHeaderProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const chrome = SiteChrome();
  const moreMenuOpen = signal(false);

  const renderCompactBrandTopBarActions = () => {
    const actions: TopBarConfiguredActionSpec[] = [];
    if (props.topBarBubble) {
      actions.push({
        id: "bubble",
        label: "工作区气泡",
        defaultPlacement: "visible",
        renderIcon: () => null,
        renderSlot: () => props.topBarBubble?.() ?? null,
      });
    }
    const syncAct = chrome?.syncAction();
    if (syncAct) {
      actions.push(createSiteTopBarSyncActionSpec(syncAct, { iconSize: 16 }));
    }
    if (props.onOpenSettings) {
      actions.push({
        id: "settings",
        testID: "search-top-settings-btn",
        label: "设置",
        defaultPlacement: "visible",
        onPress: props.onOpenSettings,
        renderIcon: () => <Icon source={SETTINGS} size={15} color={c().onSurface} />,
      });
    }
    if (props.onRefreshBoard) {
      actions.push({
        id: "refresh",
        label: "刷新看板",
        defaultPlacement: "hidden",
        onPress: props.onRefreshBoard,
        renderIcon: () => <Icon source={REFRESH} size={15} color={c().onSurface} />,
      });
    }
    if (actions.length === 0) return null;
    return (
      <TopBarConfiguredActions
        testID="search-compact-action-group"
        zoneConfig={props.zoneConfig}
        ruleSource="topBarActions"
        size={() => 32}
        spacing={2}
        showCustomizeInOverflow={false}
        actions={actions}
      />
    );
  };

  const modeToggle = () => (
    <View
      class="flex-row items-center rounded-full p-[3px] gap-[2px]"
      style={{ backgroundColor: c().surfaceContainerHigh }}
    >
      <View
        role="button"
        testID="search-mode-online"
        accessibilityLabel="在线搜索"
        onPress={() => props.onSwitchHeaderMode("search")}
        class="h-[30px] px-[14px] rounded-full flex-row items-center justify-center"
        style={{
          backgroundColor:
            props.headerMode === "search" ? c().secondaryContainer : "transparent",
        }}
      >
        <SearchIcon
          kind="search"
          size={15}
          color={
            props.headerMode === "search"
              ? c().onSecondaryContainer
              : c().onSurfaceVariant
          }
        />
      </View>
      <View
        role="button"
        testID="search-mode-local"
        accessibilityLabel="本地采集"
        onPress={() => props.onSwitchHeaderMode("local")}
        class="h-[30px] px-[14px] rounded-full flex-row items-center justify-center"
        style={{
          backgroundColor:
            props.headerMode === "local" ? c().secondaryContainer : "transparent",
        }}
      >
        <SearchIcon
          kind="listLocal"
          size={15}
          color={
            props.headerMode === "local"
              ? c().onSecondaryContainer
              : c().onSurfaceVariant
          }
        />
      </View>
    </View>
  );

  const rightActions = () => (
    <View class="flex-row items-center gap-[6px]">
      <View
        role="button"
        testID="search-header-filter"
        accessibilityLabel={`筛选 · ${props.sortLabel}`}
        onPress={props.onToggleFilter}
        class="h-[32px] px-[11px] rounded-full flex-row items-center gap-[5px]"
        style={{
          backgroundColor:
            props.filterOpen || (props.activeFilterCount ?? 0) > 0
              ? c().secondaryContainer
              : c().surfaceContainerHigh,
        }}
      >
        <SearchIcon
          kind="sliders"
          size={14}
          color={
            props.filterOpen || (props.activeFilterCount ?? 0) > 0
              ? c().onSecondaryContainer
              : c().onSurfaceVariant
          }
        />
        {props.activeFilterCount && props.activeFilterCount > 0 ? (
          <Text
            class="text-[11.5px] font-bold"
            style={{ color: c().onSecondaryContainer }}
          >
            {props.activeFilterCount}
          </Text>
        ) : null}
      </View>

      <View
        role="button"
        testID="search-header-more"
        accessibilityLabel="更多搜索选项"
        onPress={() => moreMenuOpen.update((v) => !v)}
        class="w-[32px] h-[32px] rounded-full items-center justify-center"
        style={{
          backgroundColor: moreMenuOpen() || props.customizing
            ? c().secondaryContainer
            : c().surfaceContainerHigh,
        }}
      >
        <SearchIcon
          kind="moreH"
          size={15}
          color={moreMenuOpen() || props.customizing ? c().onSecondaryContainer : c().onSurfaceVariant}
        />
      </View>
    </View>
  );

  return (
    <View
      class={
        props.compact
          ? "px-[14px] pb-[6px] gap-[8px]"
          : "px-[18px] pt-[10px] pb-[8px] gap-[8px]"
      }
      style={{ paddingTop: props.compact ? 42 : 10, backgroundColor: props.rootBg }}
    >
      {props.compact ? (
        <>
          <View class="flex-row items-center justify-between gap-[8px]">
            <View class="flex-row items-center gap-[10px]" style={{ flex: 1, minWidth: 0 }}>
              <View
                role="button"
                accessibilityLabel="返回"
                onPress={props.onPressBack}
                class="w-[32px] h-[32px] rounded-full items-center justify-center"
                style={{ backgroundColor: c().surfaceContainerHigh, flexShrink: 0 }}
              >
                <SearchIcon kind="back" color={c().onSurface} size={15} />
              </View>
              <SiteTitleWorkspaceAnchor class="flex-row items-center" style={{ minWidth: 0, flexShrink: 1 }}>
                <Text
                  class="text-[20px] leading-[24px] font-extrabold truncate"
                  style={{ color: props.textPrimary }}
                >
                  搜索
                </Text>
              </SiteTitleWorkspaceAnchor>
            </View>
            <View class="flex-row items-center gap-[6px]" style={{ flexShrink: 0 }}>
              {renderCompactBrandTopBarActions()}
            </View>
          </View>
          <View class="flex-row items-center justify-between gap-[8px]">
            {modeToggle()}
            {rightActions()}
          </View>
        </>
      ) : (
        <View class="flex-row items-center justify-between gap-[10px]">
          <View class="flex-row items-center gap-[12px]">
            <View class="flex-row items-center gap-[8px]">
              <SearchIcon kind="clover" color={props.accentGreen} size={22} />
              <Text
                class="text-[20px] leading-[24px] font-extrabold"
                style={{ color: props.textPrimary }}
              >
                搜索
              </Text>
            </View>
            {modeToggle()}
          </View>
          {rightActions()}
        </View>
      )}

      {/* Inline More Menu (topbar customizer + refresh + theme) */}
      {moreMenuOpen() ? (
        <View
          class="flex-row items-center flex-wrap gap-[6px] px-[10px] py-[8px] rounded-[14px]"
          style={{
            backgroundColor: c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: c().outlineVariant,
          }}
        >
          {props.onToggleCustomizing ? (
            <Button
              testID="search-board-customize-btn"
              variant={props.customizing ? "filled" : "tonal"}
              size="extraSmall"
              label={props.customizing ? "完成布局编辑" : "定制布局"}
              onPress={() => {
                moreMenuOpen.set(false);
                props.onToggleCustomizing?.();
              }}
            />
          ) : null}
          {props.onOpenTopBarCustomizer ? (
            <Button
              variant="tonal"
              size="extraSmall"
              label="顶部功能区"
              onPress={() => {
                moreMenuOpen.set(false);
                props.onOpenTopBarCustomizer?.();
              }}
            />
          ) : null}
          {props.onRefreshBoard ? (
            <Button
              variant="tonal"
              size="extraSmall"
              label="刷新看板"
              onPress={() => {
                moreMenuOpen.set(false);
                props.onRefreshBoard?.();
              }}
            />
          ) : null}
          <Button
            variant="tonal"
            size="extraSmall"
            label={props.isDark ? "切换浅色" : "切换深色"}
            onPress={() => {
              moreMenuOpen.set(false);
              props.onToggleTheme();
            }}
          />
        </View>
      ) : null}

      {/* Row 3: Single-row Source + Media Lens Strip */}
      <Scroll horizontal={true}>
        <View class="flex-row items-center gap-[6px]">
          <View
            role="button"
            onPress={props.onOpenFilter}
            class="h-[32px] px-[11px] rounded-full flex-row items-center gap-[5px]"
            style={{
              backgroundColor: c().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: c().outlineVariant,
            }}
          >
            <SearchIcon kind="sliders" size={13} color={c().onSurfaceVariant} />
            <Text class="text-[12px] font-semibold" style={{ color: c().onSurface }}>
              图源
            </Text>
          </View>

          <View
            role="button"
            onPress={props.onCycleSource}
            class="h-[32px] px-[12px] rounded-full flex-row items-center gap-[5px]"
            style={{ backgroundColor: c().secondaryContainer }}
          >
            <Text
              class="text-[12px] font-bold"
              style={{ color: c().onSecondaryContainer }}
            >
              {props.source}
            </Text>
            <SearchIcon kind="chevron" size={12} color={c().onSecondaryContainer} />
          </View>

          {MEDIA_PILLS.map((item) => {
            const active = props.mediaPill === item.id;
            return (
              <View
                role="button"
                onPress={() => props.onSelectMediaPill(item.id)}
                class="h-[32px] px-[12px] rounded-full items-center justify-center"
                style={{
                  backgroundColor: active
                    ? c().secondaryContainer
                    : c().surfaceContainerLow,
                  borderWidth: active ? 0 : 1,
                  borderColor: c().outlineVariant,
                }}
              >
                <Text
                  class="text-[12px]"
                  style={{
                    fontWeight: active ? "700" : "500",
                    color: active ? c().onSecondaryContainer : c().onSurfaceVariant,
                  }}
                >
                  {item.label}
                </Text>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}

export interface SearchBoardMainContentProps {
  compact: boolean;
  customizing: boolean;
  backendStatus: { ok: boolean; error?: string };
  categoryTab: SearchCategoryTab;
  queryDraft: string;
  inputModeIdx: number;
  currentSource: SearchSource;
  filters: SearchFilterState;
  activeFilterCount: number;
  autocompleteItems: readonly AutocompleteTagItem[];
  presetGroupMode: GroupMode;
  presetsLoading: boolean;
  presetsError: string | null;
  presetGroups: readonly PresetGroup[];
  activePresetId: string | null;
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
  onResetFilters: () => void;
  onOpenFilter: () => void;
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
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const pinnedHistoryCount = (): number => {
    let count = 0;
    for (const g of props.historyGroups) {
      for (const item of g.items) {
        if (item.pinned) count += 1;
      }
    }
    return count;
  };

  const resolveShellMeta = (id: string): FreyaWidgetShellMeta | undefined => {
    switch (id) {
      case "search_bar":
        return { title: "搜索框", accentRole: "primary", padding: 14 };
      case "search_preset_bar":
        return { title: "搜索预设", accentRole: "secondary", padding: 4 };
      case "search_history_pinned": {
        const pinned = pinnedHistoryCount();
        return {
          title: "搜索历史与置顶",
          icon: SEARCH,
          accentRole: "tertiary",
          badgeText: pinned > 0 ? `${pinned} 置顶` : undefined,
          padding: 14,
        };
      }
      case "search_favorite_tags":
        return { title: "收藏标签", icon: STAR, accentRole: "secondary", padding: 4 };
      case "search_trending_tags":
        return { title: "热门标签", icon: AUTO_AWESOME, accentRole: "primary", padding: 4 };
      default:
        return undefined;
    }
  };

  return (
    <View class="flex-col gap-[10px]">
      {!props.backendStatus.ok ? (
        <Card
          variant="outlined"
          testID="search-board-offline-banner"
          style={{
            backgroundColor: c().surfaceContainer,
            borderColor: c().outlineVariant,
            borderRadius: 16,
            padding: 14,
            rowGap: 8,
          }}
        >
          <View class="flex-row items-center justify-between gap-[10px]">
            <View class="flex-col gap-[2px]" style={{ flex: 1, minWidth: 0 }}>
              <Text class="text-[13px] font-bold" style={{ color: c().onSurface }}>
                离线降级提示 · Rust 后端暂不可用
              </Text>
              <Text class="text-[11.5px]" style={{ color: c().onSurfaceVariant }}>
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

      <FreyaWidgetBoard
        boardKey="search"
        title="搜索小组件看板"
        defaults={DEFAULT_SEARCH_WIDGET_PLACEMENTS}
        editing={() => props.customizing}
        toggleEditing={props.onToggleCustomizing}
        flexibleHeight={true}
        hideHeader={!props.customizing}
        shellMeta={(scope) => resolveShellMeta(scope.id)}
        render={(scope) => {
          switch (scope.id) {
            case "search_bar":
              return (
                <SearchBarWidget
                  compact={props.compact}
                  categoryTab={props.categoryTab}
                  queryDraft={props.queryDraft}
                  inputModeIdx={props.inputModeIdx}
                  filters={props.filters}
                  activeFilterCount={props.activeFilterCount}
                  autocompleteItems={props.autocompleteItems}
                  onSelectCategoryTab={props.onSelectCategoryTab}
                  onQueryDraftChange={props.onQueryDraftChange}
                  onRunSearch={props.onRunSearch}
                  onSelectInputMode={props.onSelectInputMode}
                  onSaveCurrentPreset={props.onSaveCurrentPreset}
                  onResetFilters={props.onResetFilters}
                  onOpenFilter={props.onOpenFilter}
                />
              );
            case "search_preset_bar":
              return (
                <SearchPresetsWidget
                  presetGroupMode={props.presetGroupMode}
                  presetsLoading={props.presetsLoading}
                  presetsError={props.presetsError}
                  presetGroups={props.presetGroups}
                  activePresetId={props.activePresetId}
                  onTogglePresetGroupMode={props.onTogglePresetGroupMode}
                  onRefreshPresets={props.onRefreshPresets}
                  onDeletePreset={props.onDeletePreset}
                  onSelectPreset={props.onSelectPreset}
                />
              );
            case "search_history_pinned":
              return (
                <SearchHistoryWidget
                  currentSource={props.currentSource}
                  queryDraft={props.queryDraft}
                  historyGroupMode={props.historyGroupMode}
                  historyHidden={props.historyHidden}
                  historyLoading={props.historyLoading}
                  historyError={props.historyError}
                  historyGroups={props.historyGroups}
                  onRunSearch={props.onRunSearch}
                  onToggleHistoryGroupMode={props.onToggleHistoryGroupMode}
                  onToggleHistoryHidden={props.onToggleHistoryHidden}
                  onClearHistory={props.onClearHistory}
                  onRefreshHistory={props.onRefreshHistory}
                  onRemoveHistoryTerm={props.onRemoveHistoryTerm}
                  onTogglePinHistoryTerm={props.onTogglePinHistoryTerm}
                />
              );
            case "search_favorite_tags":
            case "search_trending_tags":
              return <SearchTagsWidget id={scope.id} run={props.onRunSearch} />;
            default:
              return null;
          }
        }}
      />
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
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const collapsed = signal(false);
  const art = props.artwork;

  if (collapsed() && !art) {
    return (
      <View
        class="items-center justify-center py-[12px] pr-[10px]"
        style={{ width: 32, flexShrink: 0 }}
      >
        <View
          role="button"
          accessibilityLabel="展开预览侧栏"
          onPress={() => collapsed.set(false)}
          class="w-[22px] h-[64px] rounded-full items-center justify-center"
          style={{
            backgroundColor: c().surfaceContainerLow,
            borderWidth: 1,
            borderColor: c().outlineVariant,
          }}
        >
          <View
            style={{
              width: 4,
              height: 28,
              borderRadius: 999,
              backgroundColor: c().outlineVariant,
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View
      class="py-[12px] pr-[12px] pl-[4px] flex-row"
      style={{ width: 308, flexShrink: 0 }}
    >
      <View
        class="flex-1 rounded-[24px] flex-row items-center relative overflow-hidden"
        style={{
          backgroundColor: c().surfaceContainerLow,
          borderWidth: 1,
          borderColor: c().outlineVariant,
        }}
      >
        <View
          role="button"
          accessibilityLabel="收起预览侧栏"
          onPress={() => collapsed.set(true)}
          class="w-[18px] h-full items-center justify-center"
        >
          <View
            style={{
              width: 4,
              height: 44,
              borderRadius: 999,
              backgroundColor: c().outlineVariant,
            }}
          />
        </View>

        <View
          class="flex-1 h-full pr-[18px] pl-[6px] py-[18px] flex-col items-center justify-center gap-[12px]"
          style={{ minWidth: 0 }}
        >
          {art ? (
            <View class="w-full flex-col gap-[12px] items-center">
              <PtiloOverlayArtworkCard
                artwork={art}
                width={236}
                height={296}
                isDark={props.isDark}
                bookmarked={() => props.bookmarkedIds().includes(art.id)}
                onToggleBookmark={() => props.onToggleBookmark(art.id)}
                activePage={props.activePage}
                onPageChange={(page) => props.onPreview(art.id, page)}
                onOpenDetail={(page = props.activePage) =>
                  props.onOpenDetail(art.id, page)
                }
              />
              <Button
                variant="filled"
                label="打开作品详情"
                onPress={() => props.onOpenDetail(art.id, props.activePage)}
              />
            </View>
          ) : (
            <View class="w-full items-center gap-[10px] px-[8px]">
              <View
                class="w-[48px] h-[48px] rounded-full items-center justify-center"
                style={{ backgroundColor: c().surfaceContainerHigh }}
              >
                <SearchIcon kind="panel" color={c().onSurfaceVariant} size={22} />
              </View>
              <Text
                class="text-[14px] font-bold text-center"
                style={{ color: c().onSurface }}
              >
                尚未选择作品
              </Text>
              <Text
                class="text-[12px] leading-[18px] text-center"
                style={{ color: c().onSurfaceVariant }}
              >
                点击任意插画，就在这里查看标题、画师、标签与评论。
              </Text>
              <View
                role="button"
                onPress={() => collapsed.set(true)}
                class="mt-[4px] px-[12px] py-[6px] rounded-full"
                style={{ backgroundColor: c().surfaceContainerHigh }}
              >
                <Text
                  class="text-[11px] font-semibold"
                  style={{ color: c().onSurfaceVariant }}
                >
                  轻点握把收起预览
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
