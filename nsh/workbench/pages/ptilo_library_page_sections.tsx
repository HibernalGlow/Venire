/**
 * Extracted secondary sections & mirror control card for `PtiloLibraryPage`.
 * Keeps `PtiloLibraryPage.tsx` strictly <= 1,000 lines ([V28-IMPL-NSH9-ME-DECOMPOSE-R43]).
 * History & Cache/Site Tag panel extracted to `ptilo_library_page_sections_parts.tsx`
 * ([V29-R176-HEL-SPLIT-LIB-SEC]) to keep both modules well below 600 lines.
 */

import { Text, View } from "nsh";
import {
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
  AUTO_AWESOME as ADD,
  BOOKMARK as BOX,
  CHECK as CLOUD_DONE,
  CLOSE,
  LAYERS as CLOUD,
  LAYERS as FOLDER,
  REFRESH,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  resolveMeFallbackGradients,
  truncateMeLabel,
} from "../../packages/venire-ui/src/components/me";
import {
  DEFAULT_GROUPS,
  SORT_LABELS,
} from "./ptilo_library_page_fixtures";
import type { LibraryCurationFolder } from "./PtiloLibraryPage";
import {
  createLibrarySecondarySectionParts,
  type LibrarySectionCtx,
} from "./ptilo_library_page_sections_parts";

export type { LibrarySectionCtx } from "./ptilo_library_page_sections_parts";
export { createLibrarySecondarySectionParts } from "./ptilo_library_page_sections_parts";

const FOLDER_FILLED = FOLDER;
const BOX_FILLED = BOX;

export function createLibraryExtractedSections(ctx: LibrarySectionCtx) {
  const {
    props,
    theme,
    isCompact,
    padH,
    contentPadBottom,
    mirrorStats,
    mirrorStatusText,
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
    filteredFolders,
    keepWorks,
    cycleSort,
    renderMasonryGrid,
  } = ctx;

  const { renderHistorySection, renderCacheSection } =
    createLibrarySecondarySectionParts(ctx);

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

  return {
    renderBackendStateCard,
    renderMirrorControlCard,
    renderCurationSection,
    renderKeepSection,
    renderHistorySection,
    renderCacheSection,
  };
}
