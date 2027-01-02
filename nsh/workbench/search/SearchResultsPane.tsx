/**
 * Real backend search results pane for `PtiloSearchBoardView` (works, artists, novels, pagination).
 * Zero mock items and zero silent fallback to unrelated recommend feeds.
 */

import { List, signal, Text, View } from "nsh";
import { Button, Card, CircularProgressIndicator, Divider, SearchBar, Shape } from "nsh-m3";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../../packages/venire-ui/src/components/cards";
import type { PreviewResolver } from "../../packages/venire-ui/src/components/carousel/PtiloMediaCarousel";
import {
  PTILO_MASONRY_MAX_COLUMNS,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_SPACING_DEFAULT,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  createLoadMoreThrottleGuard,
  formatPaginationEndLabel,
  resolvePaginationFooterMode,
} from "../../packages/venire-ui/src/components/local_ranking";
import { buildEmptySearchGuidance } from "../../packages/venire-ui/src/components/search_workspace/search_filter_helpers";
import {
  classifySearchError,
  type SearchArtistResult,
  type SearchCategoryTab,
  type SearchHeaderMode,
  type SearchNovelResult,
  type SearchSource,
} from "./searchBackend";

export interface SearchResultsPaneProps {
  compact: boolean;
  isDark: () => boolean;
  headerMode: SearchHeaderMode;
  categoryTab: SearchCategoryTab;
  source: SearchSource;
  activeQuery: string;
  queryDraft: string;
  activeLocalPresetId: string | null;
  searchSourceMethod: string;
  searchNote: string | null;
  smartRouteHint: { kind: string; id: string } | null;
  searching: boolean;
  loadingMore: boolean;
  searchError: string | null;
  hasMore: boolean;
  workResults: readonly PtiloOverlayArtworkData[];
  artistResults: readonly SearchArtistResult[];
  novelResults: readonly SearchNovelResult[];
  bookmarkedIds: () => readonly string[];
  mobileCardWidth: () => number;
  mobileCardHeight: () => number;
  cardMinWidthDp?: number;
  gridSpacing?: number;
  densityOffset?: number;
  colors: {
    pillBg: string;
    pillBorder: string;
    activePillBg: string;
    activePillText: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    accentGreen: string;
  };
  onBackToBoard: () => void;
  onRefresh: () => void;
  onDraftChange: (v: string) => void;
  onSubmit: (v: string) => void;
  onClear: () => void;
  onLoadMore: () => void;
  /** Optional cooldown (ms) to throttle rapid load-more presses. */
  loadMoreThrottleMs?: number;
  /** Number of currently active non-default search filters (for empty-state guidance). */
  activeFilterCount?: number;
  onResetFilters?: () => void;
  onOpenArtist?: (id: number, name: string, avatarUrl?: string) => void;
  onOpenNovel?: (workspaceId: string, title: string) => void;
  onOpenDetail: (id: string, page?: number) => void;
  onOpenReader?: (id: string, page?: number) => void;
  onPreview: (id: string, page: number) => void;
  onToggleBookmark: (id: string) => void;
  resolvePreview?: PreviewResolver;
}

export function SearchResultsPane(props: SearchResultsPaneProps) {
  const c = () => props.colors;
  const width = signal(0);
  const spacing = () =>
    resolvePtiloGridSpacing(props.gridSpacing ?? PTILO_WATERFALL_SPACING_DEFAULT);
  const effectiveWidth = () =>
    width() || (props.compact ? Math.max(300, props.mobileCardWidth() * 2 + spacing()) : 1080);
  const columns = () =>
    Math.min(
      PTILO_MASONRY_MAX_COLUMNS,
      resolvePtiloWaterfallColumns({
        width: effectiveWidth(),
        layoutMode: "masonry",
        densityOffset: props.densityOffset ?? 0,
        cardMinWidthDp: props.cardMinWidthDp ?? PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
        spacing: spacing(),
      }),
    );
  const cardWidth = () => {
    if (props.compact && width() <= 0) return props.mobileCardWidth();
    const cols = columns();
    return Math.max(120, Math.floor((effectiveWidth() - spacing() * (cols - 1)) / cols));
  };
  const cardHeight = () =>
    props.compact && width() <= 0
      ? props.mobileCardHeight()
      : Math.max(168, Math.round(cardWidth() * 1.28));
  const loadMoreGuard = createLoadMoreThrottleGuard(props.loadMoreThrottleMs);

  const currentItemCount = () => {
    if (props.categoryTab === "artist" && props.headerMode === "search") {
      return props.artistResults.length;
    }
    if (props.categoryTab === "novel" && props.headerMode === "search") {
      return props.novelResults.length;
    }
    return props.workResults.length;
  };

  const currentItemUnit = () => {
    if (props.categoryTab === "artist" && props.headerMode === "search") {
      return "位";
    }
    if (props.categoryTab === "novel" && props.headerMode === "search") {
      return "篇";
    }
    return "件";
  };

  const paginationMode = () =>
    resolvePaginationFooterMode({
      searching: props.searching,
      hasError: Boolean(props.searchError),
      loadingMore: props.loadingMore,
      hasMore: props.hasMore,
      itemCount: currentItemCount(),
    });

  const handleLoadMore = () => {
    if (props.searching || props.loadingMore || !props.hasMore) return;
    if (!loadMoreGuard.tryAcquire()) return;
    props.onLoadMore();
  };

  const renderEmptyState = (title: string, subtitle: string, canReset = false) => (
    <Card
      testID={canReset ? "search-empty-reset-card" : "search-empty-state-card"}
      variant="outlined"
      style={{
        backgroundColor: c().pillBg,
        borderColor: c().pillBorder,
        borderRadius: 16,
        paddingVertical: 28,
        paddingHorizontal: 20,
        alignItems: "center",
        rowGap: 12,
      }}
    >
      <Shape shape="cookie12Sided" size={44} containerColor="secondaryContainer" />
      <Text
        class="text-[13.5px] font-bold"
        style={{ color: c().textPrimary, textAlign: "center" }}
      >
        {title}
      </Text>
      <Text
        class="text-[12px]"
        style={{ color: c().textSecondary, textAlign: "center", maxWidth: 420 }}
      >
        {subtitle}
      </Text>
      <View class="flex-row flex-wrap items-center justify-center gap-[8px] pt-[6px]">
        {canReset && props.onResetFilters ? (
          <Button
            variant="filled"
            size="extraSmall"
            label="重置筛选"
            accessibilityLabel="一键重置全部筛选条件"
            onPress={props.onResetFilters}
          />
        ) : null}
        <Button
          variant="tonal"
          size="extraSmall"
          label="清空搜索"
          accessibilityLabel="清空搜索条件并返回输入"
          onPress={props.onClear}
        />
        <Button
          variant="text"
          size="extraSmall"
          label="刷新重试"
          accessibilityLabel="刷新并重新检索"
          onPress={props.onRefresh}
        />
      </View>
    </Card>
  );

  return (
    <View class="flex-col gap-[12px]">
      <View class="flex-row items-center justify-between gap-[8px]" style={{ minWidth: 0 }}>
        <View class="flex-row items-center gap-[8px] flex-1" style={{ minWidth: 0 }}>
          <Button
            variant="tonal"
            size="extraSmall"
            label="返回看板"
            accessibilityLabel="返回搜索看板"
            onPress={props.onBackToBoard}
          />
          <Text
            class="text-[13px] font-bold flex-1"
            style={{
              color: c().textPrimary,
              minWidth: 0,
              flexShrink: 1,
              textOverflow: "ellipsis",
            }}
          >
            {props.headerMode === "local"
              ? `本地采集 · ${props.activeLocalPresetId ?? "未选预设"}`
              : `${props.source} · ${props.activeQuery || "热门"}`}
            {props.searchSourceMethod ? ` · ${props.searchSourceMethod}` : ""}
          </Text>
        </View>
        <Button
          variant="text"
          size="extraSmall"
          label="刷新"
          accessibilityLabel="刷新当前搜索结果"
          onPress={props.onRefresh}
        />
      </View>

      <SearchBar
        value={props.queryDraft}
        size="compact"
        placeholder={
          props.headerMode === "local"
            ? "在本地采集作品中按标题/标签过滤..."
            : `搜索 ${props.source} 标签、画师或作品 ID`
        }
        clearable={true}
        onChange={(e) => props.onDraftChange(e.value)}
        onSubmit={(e) => props.onSubmit(e.value)}
        onClear={props.onClear}
      />

      {props.smartRouteHint ? (
        <View
          class="rounded-[12px] px-[12px] py-[8px] flex-row items-center justify-between gap-[8px]"
          style={{ backgroundColor: c().activePillBg, minWidth: 0 }}
        >
          <Text
            class="text-[12px] font-semibold"
            style={{
              color: c().activePillText,
              flexShrink: 1,
              minWidth: 0,
              textOverflow: "ellipsis",
            }}
          >
            识别到直达路由：{props.smartRouteHint.kind} #{props.smartRouteHint.id}
          </Text>
          <Button
            variant="filled"
            size="extraSmall"
            label="打开详情"
            accessibilityLabel={`打开直达详情 ${props.smartRouteHint.id}`}
            onPress={() => {
              if (props.smartRouteHint?.id) {
                props.onOpenDetail(`illust:${props.smartRouteHint.id}`);
              }
            }}
          />
        </View>
      ) : null}

      {props.searchNote ? (
        <Text class="text-[11.5px]" style={{ color: c().textSecondary }}>
          {props.searchNote}
        </Text>
      ) : null}

      <Divider />

      {props.searching ? (
        <View class="py-[36px] items-center justify-center gap-[10px]">
          <CircularProgressIndicator size={32} accessibilityLabel="正在检索" />
          <Text class="text-[12.5px]" style={{ color: c().textSecondary }}>
            正在调用真实后端检索...
          </Text>
        </View>
      ) : props.searchError ? (
        (() => {
          const errInfo = classifySearchError(props.searchError);
          return (
            <Card
              variant="outlined"
              testID={`search-error-card-${errInfo.kind}`}
              style={{
                backgroundColor: c().pillBg,
                borderColor: c().pillBorder,
                borderRadius: 16,
                padding: 16,
                rowGap: 10,
              }}
            >
              <View class="flex-row items-center gap-[12px]">
                <Shape
                  shape={errInfo.isOffline ? "cookie7Sided" : "burst"}
                  size={40}
                  containerColor={errInfo.isOffline ? "secondaryContainer" : "tertiaryContainer"}
                />
                <View class="flex-col gap-[2px]" style={{ flex: 1, minWidth: 0 }}>
                  <Text class="text-[13.5px] font-bold" style={{ color: c().textPrimary }}>
                    {errInfo.title}
                  </Text>
                  <Text class="text-[12px]" style={{ color: c().textSecondary }}>
                    {errInfo.detail}
                  </Text>
                  {errInfo.isOffline ? (
                    <Text class="text-[11px]" style={{ color: c().textMuted }}>
                      当前处于离线/降级提示态，不会展示占位或模拟搜索结果。
                    </Text>
                  ) : null}
                </View>
              </View>
              <View class="flex-row gap-[8px] pt-[2px]">
                <Button
                  variant="tonal"
                  size="extraSmall"
                  label={errInfo.retryLabel}
                  accessibilityLabel={errInfo.retryLabel}
                  onPress={props.onRefresh}
                />
                <Button
                  variant="text"
                  size="extraSmall"
                  label="返回看板"
                  accessibilityLabel="放弃重试并返回看板"
                  onPress={props.onBackToBoard}
                />
              </View>
            </Card>
          );
        })()
      ) : props.categoryTab === "artist" && props.headerMode === "search" ? (
        props.artistResults.length === 0 ? (
          renderEmptyState("暂无匹配画师结果", "尝试缩短关键词、切换图源或清空筛选条件。")
        ) : (
          <List viewport="parent" each={props.artistResults} keyExtractor={row => String(row.id)}
            estimatedItemSize={72} contentClass="gap-[8px]">
            {u => (
              <View role="button" onPress={() => props.onOpenArtist?.(u().id, u().name, u().avatarUrl)}>
              <Card
                variant="outlined"
                style={{
                  backgroundColor: c().pillBg,
                  borderColor: c().pillBorder,
                  borderRadius: 14,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  columnGap: 10,
                }}
              >
                <View class="flex-col gap-[2px]" style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    class="text-[13.5px] font-bold"
                    style={{ color: c().textPrimary, textOverflow: "ellipsis" }}
                  >
                    {u().name || `画师 #${u().id}`}
                  </Text>
                  <Text
                    class="text-[11.5px]"
                    style={{ color: c().textSecondary, textOverflow: "ellipsis" }}
                  >
                    @{u().account || u().id} · ID {u().id}
                  </Text>
                </View>
                <Text
                  class="text-[11.5px] font-semibold"
                  style={{ color: c().accentGreen, flexShrink: 0 }}
                >
                  {u().isFollowed ? "已关注" : "未关注"}
                </Text>
              </Card>
              </View>
            )}
          </List>
        )
      ) : props.categoryTab === "novel" && props.headerMode === "search" ? (
        props.novelResults.length === 0 ? (
          renderEmptyState("暂无匹配小说结果", "尝试调整标签关键词或刷新重新检索。")
        ) : (
          <List viewport="parent" each={props.novelResults} keyExtractor={row => String(row.id)}
            estimatedItemSize={104} contentClass="gap-[8px]">
            {n => (
              <View role="button" onPress={() => props.onOpenNovel?.("novel:" + n().id, n().title)}>
              <Card
                variant="outlined"
                style={{
                  backgroundColor: c().pillBg,
                  borderColor: c().pillBorder,
                  borderRadius: 14,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  rowGap: 4,
                }}
              >
                <Text
                  class="text-[13.5px] font-bold"
                  style={{ color: c().textPrimary, textOverflow: "ellipsis" }}
                >
                  {n().title}
                </Text>
                <Text
                  class="text-[11.5px]"
                  style={{ color: c().textSecondary, textOverflow: "ellipsis" }}
                >
                  {n().authorName} · {n().textLength} 字 · 收藏 {n().totalBookmarks}
                </Text>
                {n().caption ? (
                  <Text class="text-[11.5px]" style={{ color: c().textMuted }}>
                    {n().caption.slice(0, 120)}
                  </Text>
                ) : null}
              </Card>
              </View>
            )}
          </List>
        )
      ) : props.workResults.length === 0 ? (
        (() => {
          const filterCount = props.activeFilterCount ?? 0;
          if (filterCount > 0) {
            const guidance = buildEmptySearchGuidance({
              isLocalMode: props.headerMode === "local",
              query: props.activeQuery,
              activeFilterCount: filterCount,
            });
            return renderEmptyState(
              guidance.title,
              guidance.subtitle,
              guidance.canResetFilters,
            );
          }
          return renderEmptyState(
            props.headerMode === "local" ? "当前本地预设暂无作品" : "暂无匹配作品结果",
            props.headerMode === "local"
              ? "请先执行本地采集或切换其他预设。"
              : "已移除占位作品回退，请调整关键词或稍后重试。",
            false,
          );
        })()
      ) : (
        <List viewport="parent" each={props.workResults} keyExtractor={row => row.id}
          onLayout={e => { if (e.bounds.size.width > 0) width.set(e.bounds.size.width); }}
          numColumns={columns()} contentStyle={{ gap: spacing() }} estimatedItemSize={cardHeight()}>
          {art => (
            <PtiloOverlayArtworkCard
              artwork={art()}
              width={cardWidth()}
              height={cardHeight()}
              isDark={props.isDark}
              resolvePreview={props.resolvePreview}
              previewSource={props.source}
              bookmarked={() => props.bookmarkedIds().includes(art().id)}
              onToggleBookmark={() => props.onToggleBookmark(art().id)}
              onOpenArtist={() => {
                const work = art();
                if ("authorId" in work && typeof work.authorId === "number" && work.authorId > 0) {
                  props.onOpenArtist?.(work.authorId, work.artistName);
                }
              }}
              onOpenDetail={(page = 0) => {
                if (props.compact) props.onOpenDetail(art().id, page);
                else props.onPreview(art().id, page);
              }}
              onOpenReader={props.onOpenReader ? (page = 0) => props.onOpenReader?.(art().id, page) : undefined}
            />
          )}
        </List>
      )}

      {paginationMode() === "load_more" || paginationMode() === "loading_more" ? (
        <View class="items-center py-[10px]">
          <Button
            testID="search-results-load-more-btn"
            variant="tonal"
            label={props.loadingMore ? "加载中..." : "加载更多"}
            accessibilityLabel="加载更多搜索结果"
            disabled={props.loadingMore}
            onPress={handleLoadMore}
          />
        </View>
      ) : paginationMode() === "end" ? (
        <View class="items-center py-[10px]">
          <Text
            testID="search-results-end-hint"
            class="text-[11.5px]"
            style={{ color: c().textMuted }}
          >
            {formatPaginationEndLabel(currentItemCount(), currentItemUnit())}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
