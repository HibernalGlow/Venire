/**
 * Extracted secondary sections & mirror control card for `PtiloLibraryPage`.
 * Keeps `PtiloLibraryPage.tsx` strictly <= 1,000 lines ([V28-IMPL-NSH9-ME-DECOMPOSE-R43]).
 */

import { Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  CircularProgressIndicator,
  Divider,
  Icon,
  IconButton,
  SearchBar,
} from "nsh-m3";
import {
  APPS as GRID_VIEW,
  AUTO_AWESOME as ADD,
  BOOKMARK as BOX,
  CHECK,
  CHECK as CLOUD_DONE,
  CHEVRON_RIGHT,
  CLOSE,
  FAVORITE,
  LAYERS as CLOUD,
  LAYERS as FOLDER,
  MORE_VERT as MENU,
  PERSON,
  REFRESH,
  SCHEDULE as HISTORY,
  SEARCH,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  resolveMeFallbackGradients,
  truncateMeLabel,
} from "../../packages/venire-ui/src/components/me";
import {
  DEFAULT_GROUPS,
  HISTORY_TIME_FILTERS,
  SORT_LABELS,
  formatVisitedLabel,
} from "./ptilo_library_page_fixtures";
import { formatLibraryMirrorStatusLabel } from "./ptilo_library_page_shared";
import type {
  BookmarkRestrictMode,
  HistoryTimeFilter,
  HistoryViewMode,
  LibraryArtworkItem,
  LibraryCurationFolder,
  LibraryHistoryItem,
  LibraryMirrorStats,
  LibrarySectionId,
  LibrarySortKey,
  LibraryTagEntry,
  PtiloLibraryPageProps,
  SiteTagPanelMode,
} from "./PtiloLibraryPage";

const FOLDER_FILLED = FOLDER;
const BOX_FILLED = BOX;

interface Sig<T> {
  (): T;
  set(v: T): void;
}

export interface LibrarySectionCtx {
  props: PtiloLibraryPageProps;
  theme: () => { colors: any };
  isDark: () => boolean;
  isCompact: () => boolean;
  padH: () => number;
  contentPadBottom: () => number;
  cardRadius: () => number;
  mirrorStats: () => LibraryMirrorStats;
  mirrorStatusText: () => string;
  siteName: () => string;
  activeSection: Sig<LibrarySectionId>;
  useLocalMirror: Sig<boolean>;
  restrictMode: Sig<BookmarkRestrictMode>;
  sortKey: Sig<LibrarySortKey>;
  selectedTag: Sig<string | null>;
  showTagFilterBar: Sig<boolean>;
  selecting: Sig<boolean>;
  selectedIds: Sig<string[]>;
  searchQuery: Sig<string>;
  curationSearch: Sig<string>;
  selectedGroupKey: Sig<string | null>;
  customFolders: Sig<LibraryCurationFolder[]>;
  keepSort: Sig<"recent" | "oldest" | "bookmarks">;
  historySearch: Sig<string>;
  historyTimeFilter: Sig<HistoryTimeFilter>;
  historyViewMode: Sig<HistoryViewMode>;
  localHistory: Sig<LibraryHistoryItem[]>;
  tagPanelMode: Sig<SiteTagPanelMode>;
  tagPanelSite: Sig<string>;
  tagInput: Sig<string>;
  allowRegexMode: Sig<boolean>;
  statusBanner: Sig<string>;
  filteredFolders: () => LibraryCurationFolder[];
  keepWorks: () => LibraryArtworkItem[];
  filteredHistory: () => LibraryHistoryItem[];
  filteredSiteTags: () => LibraryTagEntry[];
  cycleSort: () => void;
  handleAddTag: () => void;
  handleRemoveTag: (entry: LibraryTagEntry) => void;
  renderMasonryGrid: (items: readonly LibraryArtworkItem[], emptyTitle: string, opts?: { allowRemoveKeep?: boolean }) => any;
}

export function createLibraryExtractedSections(ctx: LibrarySectionCtx) {
  const {
    props,
    theme,
    isDark,
    isCompact,
    padH,
    contentPadBottom,
    cardRadius,
    mirrorStats,
    mirrorStatusText,
    siteName,
    activeSection,
    useLocalMirror,
    restrictMode,
    sortKey,
    selectedTag,
    showTagFilterBar,
    selecting,
    selectedIds,
    searchQuery,
    curationSearch,
    selectedGroupKey,
    customFolders,
    keepSort,
    historySearch,
    historyTimeFilter,
    historyViewMode,
    localHistory,
    tagPanelMode,
    tagPanelSite,
    tagInput,
    allowRegexMode,
    statusBanner,
    filteredFolders,
    keepWorks,
    filteredHistory,
    filteredSiteTags,
    cycleSort,
    handleAddTag,
    handleRemoveTag,
    renderMasonryGrid,
  } = ctx;

  const renderMirrorControlCard = () => {
    const compact = isCompact();
    const st = mirrorStats();
    return (
      <Card
        variant="outlined"
        radius={16}
        containerColor="surfaceContainerLow"
        style={{ marginHorizontal: padH(), marginBottom: compact ? 4 : 6 }}
      >
        <View style={{ paddingHorizontal: compact ? 8 : 12, paddingVertical: compact ? 6 : 7, gap: compact ? 3 : 4 }}>
          <View class="flex-row items-center justify-between" style={{ gap: compact ? 6 : 8 }}>
            <View class="flex-row items-center" style={{ gap: compact ? 6 : 8, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  testID="lib-restrict-public"
                  label={compact ? "公开" : "公开收藏"}
                  accessibilityLabel="公开收藏"
                  accessibilityState={{ selected: restrictMode() === "public" }}
                  selected={restrictMode() === "public"}
                  onPress={() => {
                    restrictMode.set("public");
                    selecting.set(false);
                    selectedIds.set([]);
                  }}
                />
                <ButtonGroupItem
                  testID="lib-restrict-private"
                  label={compact ? "私密" : "私密收藏"}
                  accessibilityLabel="私密收藏"
                  accessibilityState={{ selected: restrictMode() === "private" }}
                  selected={restrictMode() === "private"}
                  onPress={() => {
                    restrictMode.set("private");
                    selecting.set(false);
                    selectedIds.set([]);
                  }}
                />
              </ButtonGroup>
              {!compact ? (
                <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurfaceVariant }}>
                  {mirrorStatusText()}
                </Text>
              ) : null}
            </View>

            <View class="flex-row items-center" style={{ gap: 4, flexShrink: 0 }}>
              {compact ? (
                <IconButton
                  testID="lib-toggle-local"
                  accessibilityLabel={useLocalMirror() ? "切换在线列表" : "切换本地镜像"}
                  accessibilityState={{ selected: useLocalMirror() }}
                  variant="text"
                  size="extraSmall"
                  onPress={() => useLocalMirror.set(!useLocalMirror())}
                >
                  <Icon source={useLocalMirror() ? CLOUD_DONE : CLOUD} size={17} />
                </IconButton>
              ) : (
                <Button
                  testID="lib-toggle-local"
                  accessibilityLabel={useLocalMirror() ? "切换在线列表" : "切换本地镜像"}
                  accessibilityState={{ selected: useLocalMirror() }}
                  variant="text"
                  size="extraSmall"
                  label={useLocalMirror() ? "在线列表" : "本地镜像"}
                  onPress={() => useLocalMirror.set(!useLocalMirror())}
                />
              )}
              <IconButton
                testID="lib-refresh-btn"
                accessibilityLabel="刷新书库"
                variant="tonal"
                size="extraSmall"
                onPress={() => props.onRefresh?.(activeSection())}
              >
                <Icon source={REFRESH} size={14} />
              </IconButton>
            </View>
          </View>

          <View style={{ gap: 1 }}>
            {compact ? (
              <Text class="text-[11.5px] font-semibold" style={{ color: theme().colors.onSurfaceVariant }}>
                {mirrorStatusText()}
              </Text>
            ) : null}
            <Text class="text-[10.5px]" style={{ color: theme().colors.onSurfaceVariant }}>
              上次同步 {st.lastSyncedText}
            </Text>
          </View>

          <Divider />

          <View class="flex-row items-center" style={{ gap: compact ? 4 : 6 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <SearchBar
                testID="lib-search-input"
                accessibilityLabel="搜索收藏标题、画师、标签或作品 ID"
                size="compact"
                value={searchQuery()}
                placeholder={compact ? "搜索标题、画师…" : "搜索标题、画师、标签或作品 / 画师 ID"}
                onChange={(e) => searchQuery.set(e.value)}
                onClear={() => searchQuery.set("")}
              />
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button
                testID="lib-sort-pill"
                accessibilityLabel={`切换排序方式，当前为${SORT_LABELS[sortKey()]}`}
                variant="outlined"
                size="extraSmall"
                label={compact ? SORT_LABELS[sortKey()].slice(0, 2) : SORT_LABELS[sortKey()]}
                onPress={cycleSort}
              />
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button
                testID="lib-filter-toggle"
                accessibilityLabel={
                  selectedTag()
                    ? `标签筛选，当前已选 #${selectedTag()}`
                    : "展开或收起标签筛选栏"
                }
                accessibilityState={{
                  expanded: showTagFilterBar(),
                  selected: selectedTag() !== null,
                }}
                variant={showTagFilterBar() ? "filled" : "tonal"}
                size="extraSmall"
                label={selectedTag() ? `#${truncateMeLabel(selectedTag()!, compact ? 8 : 12)}` : "全部"}
                leadingIcon={compact ? undefined : <Icon source={TUNE} size={14} />}
                onPress={() => showTagFilterBar.set(!showTagFilterBar())}
              />
            </View>
          </View>
        </View>
      </Card>
    );
  };

  const renderBackendStateCard = (mode: "loading" | "error") => {
    const isLoading = mode === "loading";
    const onRetry = props.onRetry ?? props.onRefresh;
    return (
      <Card
        testID={isLoading ? "lib-state-loading" : "lib-state-error"}
        variant="outlined"
        radius={20}
        containerColor="surfaceContainerLow"
        accessibilityLabel={isLoading ? "书库数据加载中" : "书库数据加载失败"}
        style={{ marginHorizontal: padH(), marginBottom: contentPadBottom() }}
      >
        <View
          class="items-center justify-center"
          style={{
            paddingHorizontal: isCompact() ? 16 : 24,
            paddingVertical: isCompact() ? 48 : 64,
            gap: 10,
          }}
        >
          {isLoading ? (
            <CircularProgressIndicator size={28} accessibilityLabel="正在加载书库数据" />
          ) : (
            <Icon source={CLOSE} size={32} color={theme().colors.error} />
          )}
          <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
            {isLoading ? "正在加载书库数据..." : "书库数据加载失败"}
          </Text>
          <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {isLoading
              ? "正在从后端同步当前分区内容"
              : (props.errorMessage?.trim() || "无法连接到后端服务，请检查网络或重试")}
          </Text>
          {!isLoading && onRetry ? (
            <View style={{ marginTop: 4, flexShrink: 0 }}>
              <Button
                testID="lib-state-retry-btn"
                variant="filled"
                size="extraSmall"
                label="重试"
                accessibilityLabel="重试加载书库数据"
                leadingIcon={<Icon source={REFRESH} size={14} />}
                onPress={() => onRetry(activeSection())}
              />
            </View>
          ) : null}
        </View>
      </Card>
    );
  };

  const renderCurationSection = () => {
    const groups = props.curationGroups ?? (props.useFixtures === true ? DEFAULT_GROUPS : []);
    const folders = filteredFolders();
    const trimmedSearch = curationSearch().trim();
    const activeGroup = selectedGroupKey();
    const hasCurationFilter = trimmedSearch.length > 0 || activeGroup !== null;
    const activeGroupName =
      activeGroup === ""
        ? "未分组"
        : groups.find((g) => g.groupKey === activeGroup)?.name;
    const handleCreateFolder = () => {
      const name = `新画单 ${customFolders().length + 1}`;
      const nextFolder: LibraryCurationFolder = {
        id: `cf-${customFolders().length + 1}`,
        name,
        groupKey: activeGroup ?? "",
        itemCount: 0,
      };
      customFolders.set([nextFolder, ...customFolders()]);
      props.onCreateFolder?.(name, nextFolder.groupKey);
    };
    return (
      <View style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap: 10 }}>
        <View class="flex-row items-center" style={{ gap: 8 }}>
          <View style={{ flex: 1 }}>
            <SearchBar
              testID="lib-curation-search-input"
              accessibilityLabel={
                trimmedSearch.length > 0
                  ? `搜索策展画单，当前关键词 ${trimmedSearch}`
                  : "搜索策展画单"
              }
              size="compact"
              value={curationSearch()}
              placeholder={isCompact() ? "搜索画单…" : "搜索策展画单名称…"}
              onChange={(e) => curationSearch.set(e.value)}
              onClear={() => curationSearch.set("")}
            />
          </View>
          <Button
            testID="lib-curation-add-btn"
            accessibilityLabel={
              activeGroupName ? `在${activeGroupName}中新建策展画单` : "新建策展画单"
            }
            variant="filled"
            size="small"
            label="新建画单"
            leadingIcon={<Icon source={ADD} size={16} />}
            onPress={handleCreateFolder}
          />
        </View>

        <View class="flex-row flex-wrap" style={{ gap: 6 }}>
          <Chip
            variant="filter"
            label="全部"
            accessibilityLabel="显示全部分组画单"
            accessibilityState={{ selected: activeGroup === null }}
            selected={activeGroup === null}
            onPress={() => selectedGroupKey.set(null)}
          />
          <Chip
            variant="filter"
            label="未分组"
            accessibilityLabel="显示未分组画单"
            accessibilityState={{ selected: activeGroup === "" }}
            selected={activeGroup === ""}
            onPress={() => selectedGroupKey.set("")}
          />
          {groups.map((g) => (
            <Chip
              variant="filter"
              label={`${g.name} (${g.folderCount})`}
              accessibilityLabel={`筛选分组 ${g.name}，共 ${g.folderCount} 个画单`}
              accessibilityState={{ selected: activeGroup === g.groupKey }}
              selected={activeGroup === g.groupKey}
              onPress={() => selectedGroupKey.set(g.groupKey)}
            />
          ))}
        </View>

        {folders.length === 0 ? (
          <Card
            testID="lib-curation-empty-card"
            variant="outlined"
            radius={18}
            containerColor="surfaceContainerLow"
            accessibilityLabel={hasCurationFilter ? "没有匹配的策展画单" : "暂无策展画单"}
          >
            <View
              class="items-center justify-center"
              style={{
                paddingHorizontal: isCompact() ? 16 : 24,
                paddingVertical: isCompact() ? 44 : 52,
                gap: isCompact() ? 10 : 8,
              }}
            >
              <Icon source={FOLDER_FILLED} size={32} color={theme().colors.onSurfaceVariant} />
              <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                {hasCurationFilter ? "没有匹配的策展画单" : "暂无策展画单"}
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {hasCurationFilter
                  ? "可尝试清除搜索关键词或切换分组筛选"
                  : "新建一个画单，将喜欢的作品按主题整理收藏"}
              </Text>
              <View style={{ marginTop: 4, flexShrink: 0 }}>
                {hasCurationFilter ? (
                  <Button
                    testID="lib-curation-empty-reset-btn"
                    variant="tonal"
                    size="extraSmall"
                    label="清除筛选"
                    accessibilityLabel="清除画单搜索与分组筛选"
                    onPress={() => {
                      curationSearch.set("");
                      selectedGroupKey.set(null);
                    }}
                  />
                ) : (
                  <Button
                    testID="lib-curation-empty-add-btn"
                    variant="tonal"
                    size="extraSmall"
                    label="新建画单"
                    accessibilityLabel={
                      activeGroupName ? `在${activeGroupName}中新建策展画单` : "新建首个策展画单"
                    }
                    leadingIcon={<Icon source={ADD} size={14} />}
                    onPress={handleCreateFolder}
                  />
                )}
              </View>
            </View>
          </Card>
        ) : (
          <View class="flex-row flex-wrap" style={{ gap: 8 }}>
            {folders.map((folder, idx) => {
              const tones = resolveMeFallbackGradients(theme().colors);
              const tone = tones[idx % tones.length];
              return (
                <Card
                  variant="outlined"
                  radius={16}
                  containerColor="surfaceContainerLow"
                  accessibilityLabel={`画单 ${folder.name}，${folder.itemCount} 件作品${folder.isPinned ? "，已置顶" : ""}`}
                  style={{ width: isCompact() ? "48.5%" : "24%", overflow: "hidden" }}
                >
                  <View style={{ height: 108, backgroundColor: tone[0], alignItems: "center", justifyContent: "center" }}>
                    <Icon source={FOLDER_FILLED} size={32} color={theme().colors.primary} />
                  </View>
                  <View style={{ padding: 9, gap: 2 }}>
                    <Text class="text-[13.5px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
                      {folder.name}
                    </Text>
                    <Text class="text-[11.5px]" style={{ color: theme().colors.onSurfaceVariant }}>
                      {folder.itemCount} 件作品{folder.isPinned ? " · 置顶" : ""}
                    </Text>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  // Section 3: Keep Vault
  const renderKeepSection = () => {
    const items = keepWorks();
    return (
      <View style={{ gap: 10 }}>
        <Card
          variant="outlined"
          radius={16}
          containerColor="surfaceContainerLow"
          style={{ marginHorizontal: padH() }}
        >
          <View style={{ padding: 12, gap: 8 }}>
            <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Icon source={BOX_FILLED} size={18} color={theme().colors.primary} />
                <Text class="text-[15px] font-bold" style={{ color: theme().colors.onSurface }}>
                  本地留存 Keep ({items.length})
                </Text>
              </View>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  label="最新留存"
                  accessibilityLabel="按最新留存排序"
                  accessibilityState={{ selected: keepSort() === "recent" }}
                  selected={keepSort() === "recent"}
                  onPress={() => keepSort.set("recent")}
                />
                <ButtonGroupItem
                  label="最早留存"
                  accessibilityLabel="按最早留存排序"
                  accessibilityState={{ selected: keepSort() === "oldest" }}
                  selected={keepSort() === "oldest"}
                  onPress={() => keepSort.set("oldest")}
                />
                <ButtonGroupItem
                  label="按热度"
                  accessibilityLabel="按收藏热度排序"
                  accessibilityState={{ selected: keepSort() === "bookmarks" }}
                  selected={keepSort() === "bookmarks"}
                  onPress={() => keepSort.set("bookmarks")}
                />
              </ButtonGroup>
            </View>
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              本地留存独立于云端收藏与收件箱，无评分字段，由本地数据库持久化。
            </Text>
          </View>
        </Card>
        {renderMasonryGrid(items, "暂无本地留存作品，在作品卡片点击 Keep 即可保存", { allowRemoveKeep: true })}
      </View>
    );
  };

  // Section 4: History
  const renderHistorySection = () => {
    const items = filteredHistory();
    const trimmedHistorySearch = historySearch().trim();
    const activeTimeFilter = historyTimeFilter();
    const hasHistoryFilter = activeTimeFilter !== "all" || trimmedHistorySearch.length > 0;
    const isHistoryEmpty = items.length === 0 && !hasHistoryFilter;
    const clearHistoryLabel = isHistoryEmpty
      ? "清空浏览历史（当前暂无记录）"
      : hasHistoryFilter
        ? `清空浏览历史（当前筛选 ${items.length} 条）`
        : `清空全部浏览历史（共 ${items.length} 条）`;
    const emptyHistoryTitle =
      trimmedHistorySearch.length > 0
        ? "没有匹配的浏览历史"
        : activeTimeFilter !== "all"
          ? "当前时间范围内没有浏览历史"
          : "暂无浏览历史";
    const emptyHistoryDesc =
      trimmedHistorySearch.length > 0
        ? "可尝试清除搜索关键词或切换时间筛选"
        : activeTimeFilter !== "all"
          ? "可切换至「全部时间」查看更多浏览记录"
          : "浏览作品后将自动记录在此处";
    const resetHistoryLabel =
      trimmedHistorySearch.length > 0 && activeTimeFilter !== "all"
        ? "清除筛选"
        : trimmedHistorySearch.length > 0
          ? "清除搜索"
          : "查看全部时间";
    return (
      <View style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap: 10 }}>
        <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
          <View style={{ flex: 1, minWidth: 160 }}>
            <SearchBar
              testID="lib-history-search-input"
              accessibilityLabel={
                trimmedHistorySearch.length > 0
                  ? `搜索浏览历史，当前关键词 ${trimmedHistorySearch}`
                  : "搜索浏览历史"
              }
              size="compact"
              value={historySearch()}
              placeholder={isCompact() ? "搜索历史…" : "搜索历史标题或画师…"}
              onChange={(e) => historySearch.set(e.value)}
              onClear={() => historySearch.set("")}
            />
          </View>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              label="画廊"
              accessibilityLabel="画廊视图"
              accessibilityState={{ selected: historyViewMode() === "grid" }}
              selected={historyViewMode() === "grid"}
              leadingIcon={<Icon source={GRID_VIEW} size={14} />}
              onPress={() => historyViewMode.set("grid")}
            />
            <ButtonGroupItem
              label="列表"
              accessibilityLabel="列表视图"
              accessibilityState={{ selected: historyViewMode() === "list" }}
              selected={historyViewMode() === "list"}
              leadingIcon={<Icon source={MENU} size={14} />}
              onPress={() => historyViewMode.set("list")}
            />
          </ButtonGroup>
          <Button
            testID="lib-history-clear-btn"
            variant="tonal"
            size="extraSmall"
            label="清空历史"
            accessibilityLabel={clearHistoryLabel}
            accessibilityState={{ disabled: isHistoryEmpty }}
            onPress={() => {
              localHistory.set([]);
              props.onClearHistory?.();
            }}
          />
        </View>

        <View class="flex-row flex-wrap" style={{ gap: 6 }}>
          {HISTORY_TIME_FILTERS.map((tf) => (
            <Chip
              testID={`lib-history-time-${tf.id}`}
              variant="filter"
              label={tf.label}
              accessibilityLabel={`筛选时间范围：${tf.label}`}
              accessibilityState={{ selected: activeTimeFilter === tf.id }}
              selected={activeTimeFilter === tf.id}
              onPress={() => historyTimeFilter.set(tf.id)}
            />
          ))}
        </View>

        {items.length === 0 ? (
          <Card
            testID="lib-history-empty-card"
            variant="outlined"
            radius={18}
            containerColor="surfaceContainerLow"
            accessibilityLabel={emptyHistoryTitle}
          >
            <View
              class="items-center justify-center"
              style={{
                paddingHorizontal: isCompact() ? 16 : 24,
                paddingVertical: isCompact() ? 44 : 52,
                gap: isCompact() ? 10 : 8,
              }}
            >
              <Icon source={HISTORY} size={32} color={theme().colors.onSurfaceVariant} />
              <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                {emptyHistoryTitle}
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {emptyHistoryDesc}
              </Text>
              {hasHistoryFilter ? (
                <View style={{ marginTop: 4, flexShrink: 0 }}>
                  <Button
                    testID="lib-history-empty-reset-btn"
                    variant="tonal"
                    size="extraSmall"
                    label={resetHistoryLabel}
                    accessibilityLabel="重置历史时间与搜索筛选"
                    onPress={() => {
                      historyTimeFilter.set("all");
                      historySearch.set("");
                    }}
                  />
                </View>
              ) : null}
            </View>
          </Card>
        ) : historyViewMode() === "list" ? (
          <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
            <View>
              {items.map((h, idx) => {
                const tones = resolveMeFallbackGradients(theme().colors);
                const tone = tones[idx % tones.length];
                return (
                  <View
                    accessibilityLabel={`${h.title}，画师 ${h.authorName}，${h.pageCount} 页，${formatVisitedLabel(h.visitedAtMs)}`}
                  >
                    {idx > 0 ? <Divider inset="inset" /> : null}
                    <View class="flex-row items-center justify-between" style={{ padding: 10, gap: 10 }}>
                      <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: tone[0], flexShrink: 0 }} />
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Text class="text-[14px] font-bold truncate" style={{ color: theme().colors.onSurface, minWidth: 0 }}>
                          {h.title}
                        </Text>
                        <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                          {h.authorName} · {h.pageCount}P · {formatVisitedLabel(h.visitedAtMs)}
                        </Text>
                      </View>
                      <Icon source={CHEVRON_RIGHT} size={18} color={theme().colors.onSurfaceVariant} />
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>
        ) : (
          <View class="flex-row flex-wrap" style={{ gap: 8 }}>
            {items.map((h, idx) => {
              const tones = resolveMeFallbackGradients(theme().colors);
              const tone = tones[idx % tones.length];
              return (
                <Card
                  variant="outlined"
                  radius={16}
                  accessibilityLabel={`${h.title}，画师 ${h.authorName}，${formatVisitedLabel(h.visitedAtMs)}`}
                  style={{ width: isCompact() ? "48.5%" : "24%", overflow: "hidden" }}
                >
                  <View style={{ height: 136, backgroundColor: tone[0], padding: 8, justifyContent: "flex-end" }}>
                    <Text class="text-[12.5px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
                      {h.title}
                    </Text>
                    <Text class="text-[10.5px]" style={{ color: theme().colors.onSurfaceVariant }}>
                      {h.authorName} · {formatVisitedLabel(h.visitedAtMs)}
                    </Text>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  // Section 5: Local Cache & Site Tag Panel
  const renderCacheSection = () => {
    const st = mirrorStats();
    const tags = filteredSiteTags();
    const mirrorStatusLabel = formatLibraryMirrorStatusLabel(st.status);
    return (
      <View style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap: 12 }}>
        <View class="flex-row flex-wrap" style={{ gap: 10 }}>
          {[
            { label: "本地镜像索引", value: `${st.totalCount} 件`, sub: `状态：${mirrorStatusLabel}` },
            { label: "跨源本地书签", value: `${st.crossSourceCount} 件`, sub: "Danbooru / Gelbooru" },
            { label: "上次同步时间", value: st.lastSyncedText, sub: "SQLite 持久化" },
          ].map((card) => (
            <Card
              variant="outlined"
              radius={16}
              containerColor="surfaceContainerLow"
              accessibilityLabel={`${card.label}：${card.value}，${card.sub}`}
              style={{ flex: 1, minWidth: isCompact() ? 140 : 180 }}
            >
              <View style={{ padding: 14, gap: 4 }}>
                <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {card.label}
                </Text>
                <Text class="text-[18px] font-bold" style={{ color: theme().colors.onSurface }}>
                  {card.value}
                </Text>
                <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {card.sub}
                </Text>
              </View>
            </Card>
          ))}
        </View>

        <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
          <View style={{ padding: 14, gap: 10 }}>
            <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  label="收藏标签"
                  accessibilityLabel="收藏标签"
                  accessibilityState={{ selected: tagPanelMode() === "favorite" }}
                  selected={tagPanelMode() === "favorite"}
                  onPress={() => tagPanelMode.set("favorite")}
                />
                <ButtonGroupItem
                  label="屏蔽黑名单"
                  accessibilityLabel="屏蔽黑名单"
                  accessibilityState={{ selected: tagPanelMode() === "muted" }}
                  selected={tagPanelMode() === "muted"}
                  onPress={() => tagPanelMode.set("muted")}
                />
                <ButtonGroupItem
                  label="白名单放行"
                  accessibilityLabel="白名单放行"
                  accessibilityState={{ selected: tagPanelMode() === "allowlist" }}
                  selected={tagPanelMode() === "allowlist"}
                  onPress={() => tagPanelMode.set("allowlist")}
                />
              </ButtonGroup>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  label="Pixiv"
                  accessibilityLabel="Pixiv 站点标签"
                  accessibilityState={{ selected: tagPanelSite() === "pixiv" }}
                  selected={tagPanelSite() === "pixiv"}
                  onPress={() => tagPanelSite.set("pixiv")}
                />
                <ButtonGroupItem
                  label="Danbooru"
                  accessibilityLabel="Danbooru 站点标签"
                  accessibilityState={{ selected: tagPanelSite() === "danbooru" }}
                  selected={tagPanelSite() === "danbooru"}
                  onPress={() => tagPanelSite.set("danbooru")}
                />
              </ButtonGroup>
            </View>

            <Divider />

            <View class="flex-row items-center" style={{ gap: 8 }}>
              <View style={{ flex: 1 }}>
                <SearchBar
                  accessibilityLabel={
                    tagPanelMode() === "allowlist"
                      ? allowRegexMode()
                        ? "输入正则白名单规则"
                        : "输入白名单标签"
                      : "搜索或添加标签"
                  }
                  size="compact"
                  value={tagInput()}
                  placeholder={
                    tagPanelMode() === "allowlist"
                      ? allowRegexMode()
                        ? "输入正则白名单规则..."
                        : "输入白名单标签..."
                      : "搜索或添加标签..."
                  }
                  onChange={(e) => tagInput.set(e.value)}
                  onClear={() => tagInput.set("")}
                />
              </View>
              {tagPanelMode() === "allowlist" ? (
                <Chip
                  variant="filter"
                  label=".*"
                  accessibilityLabel="切换正则表达式模式"
                  accessibilityState={{ selected: allowRegexMode() }}
                  selected={allowRegexMode()}
                  onPress={() => allowRegexMode.set(!allowRegexMode())}
                />
              ) : null}
              <Button
                variant="filled"
                size="small"
                label="添加"
                accessibilityLabel="添加当前输入的标签规则"
                onPress={handleAddTag}
              />
            </View>

            <View class="flex-row flex-wrap" style={{ gap: 6 }}>
              {tags.length === 0 ? (
                <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  当前分类暂无标签记录
                </Text>
              ) : (
                tags.map((entry) => (
                  <Chip
                    variant="input"
                    label={entry.isRegex ? `/${entry.tag}/` : entry.tag}
                    accessibilityLabel={entry.isRegex ? `正则标签规则 ${entry.tag}，可移除` : `标签 ${entry.tag}，可移除`}
                    closeable
                    onClose={() => handleRemoveTag(entry)}
                  />
                ))
              )}
            </View>
          </View>
        </Card>
      </View>
    );
  };

  return {
    renderBackendStateCard,
    renderMirrorControlCard,
    renderCurationSection,
    renderKeepSection,
    renderHistorySection,
    renderCacheSection,
  };
}
