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
            <View class="flex-row items-center" style={{ gap: compact ? 6 : 8, flexWrap: "wrap", flex: 1 }}>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  testID="lib-restrict-public"
                  label={compact ? "公开" : "公开收藏"}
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

            <View class="flex-row items-center" style={{ gap: 4 }}>
              {compact ? (
                <IconButton
                  testID="lib-toggle-local"
                  accessibilityLabel={useLocalMirror() ? "切换在线列表" : "切换本地镜像"}
                  variant="text"
                  size="extraSmall"
                  onPress={() => useLocalMirror.set(!useLocalMirror())}
                >
                  <Icon source={useLocalMirror() ? CLOUD_DONE : CLOUD} size={17} />
                </IconButton>
              ) : (
                <Button
                  testID="lib-toggle-local"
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
                variant="outlined"
                size="extraSmall"
                label={compact ? SORT_LABELS[sortKey()].slice(0, 2) : SORT_LABELS[sortKey()]}
                onPress={cycleSort}
              />
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button
                testID="lib-filter-toggle"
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
    return (
      <View style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap: 10 }}>
        <View class="flex-row items-center" style={{ gap: 8 }}>
          <View style={{ flex: 1 }}>
            <SearchBar
              size="compact"
              value={curationSearch()}
              placeholder="搜索画单…"
              onChange={(e) => curationSearch.set(e.value)}
              onClear={() => curationSearch.set("")}
            />
          </View>
          <Button
            testID="lib-curation-add-btn"
            variant="filled"
            size="small"
            label="新建画单"
            leadingIcon={<Icon source={ADD} size={16} />}
            onPress={() => {
              const name = `新画单 ${customFolders().length + 1}`;
              const nextFolder: LibraryCurationFolder = {
                id: `cf-${customFolders().length + 1}`,
                name,
                groupKey: selectedGroupKey() ?? "",
                itemCount: 0,
              };
              customFolders.set([nextFolder, ...customFolders()]);
              props.onCreateFolder?.(name, nextFolder.groupKey);
            }}
          />
        </View>

        <View class="flex-row flex-wrap" style={{ gap: 6 }}>
          <Chip variant="filter" label="全部" selected={selectedGroupKey() === null} onPress={() => selectedGroupKey.set(null)} />
          <Chip variant="filter" label="未分组" selected={selectedGroupKey() === ""} onPress={() => selectedGroupKey.set("")} />
          {groups.map((g) => (
            <Chip
              variant="filter"
              label={`${g.name} (${g.folderCount})`}
              selected={selectedGroupKey() === g.groupKey}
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
            accessibilityLabel="无策展画单空态卡片"
          >
            <View
              class="items-center justify-center"
              style={{
                paddingHorizontal: isCompact() ? 16 : 24,
                paddingVertical: isCompact() ? 44 : 52,
                gap: 8,
              }}
            >
              <Icon source={FOLDER_FILLED} size={32} color={theme().colors.onSurfaceVariant} />
              <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                {curationSearch().trim().length > 0 || selectedGroupKey() !== null ? "没有匹配的策展画单" : "暂无策展画单"}
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {curationSearch().trim().length > 0 || selectedGroupKey() !== null
                  ? "可尝试清除搜索或切换分组筛选"
                  : "点击右上角「新建画单」开始整理收藏"}
              </Text>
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
                <ButtonGroupItem label="最新留存" selected={keepSort() === "recent"} onPress={() => keepSort.set("recent")} />
                <ButtonGroupItem label="最早留存" selected={keepSort() === "oldest"} onPress={() => keepSort.set("oldest")} />
                <ButtonGroupItem label="按热度" selected={keepSort() === "bookmarks"} onPress={() => keepSort.set("bookmarks")} />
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
    return (
      <View style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap: 10 }}>
        <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
          <View style={{ flex: 1, minWidth: 160 }}>
            <SearchBar
              size="compact"
              value={historySearch()}
              placeholder="搜索历史..."
              onChange={(e) => historySearch.set(e.value)}
              onClear={() => historySearch.set("")}
            />
          </View>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              label="画廊"
              selected={historyViewMode() === "grid"}
              leadingIcon={<Icon source={GRID_VIEW} size={14} />}
              onPress={() => historyViewMode.set("grid")}
            />
            <ButtonGroupItem
              label="列表"
              selected={historyViewMode() === "list"}
              leadingIcon={<Icon source={MENU} size={14} />}
              onPress={() => historyViewMode.set("list")}
            />
          </ButtonGroup>
          <Button
            variant="tonal"
            size="extraSmall"
            label="清空历史"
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
              selected={historyTimeFilter() === tf.id}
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
            accessibilityLabel="无浏览历史空态卡片"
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
                当前时间范围内没有浏览历史
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                浏览作品后将自动记录在此处，或切换时间筛选查看
              </Text>
              {historyTimeFilter() !== "all" || historySearch().trim().length > 0 ? (
                <View style={{ marginTop: 4, flexShrink: 0 }}>
                  <Button
                    testID="lib-history-empty-reset-btn"
                    variant="tonal"
                    size="extraSmall"
                    label="查看全部时间"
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
                  <View>
                    {idx > 0 ? <Divider inset="inset" /> : null}
                    <View class="flex-row items-center justify-between" style={{ padding: 10, gap: 10 }}>
                      <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: tone[0] }} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text class="text-[14px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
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
                  style={{ width: isCompact() ? "48.5%" : "24%", overflow: "hidden" }}
                >
                  <View style={{ height: 136, backgroundColor: tone[0], padding: 8, justifyContent: "flex-end" }}>
                    <Text class="text-[12.5px] font-bold truncate" style={{ color: "rgba(255,255,255,0.95)" }}>
                      {h.title}
                    </Text>
                    <Text class="text-[10.5px]" style={{ color: "rgba(255,255,255,0.82)" }}>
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
    return (
      <View style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap: 12 }}>
        <View class="flex-row flex-wrap" style={{ gap: 10 }}>
          {[
            { label: "本地镜像索引", value: `${st.totalCount} 件`, sub: `状态：${st.status}` },
            { label: "跨源本地书签", value: `${st.crossSourceCount} 件`, sub: "Danbooru / Gelbooru" },
            { label: "上次同步时间", value: st.lastSyncedText, sub: "SQLite 持久化" },
          ].map((card) => (
            <Card
              variant="outlined"
              radius={16}
              containerColor="surfaceContainerLow"
              style={{ flex: 1, minWidth: isCompact() ? 150 : 200 }}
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
                <ButtonGroupItem label="收藏标签" selected={tagPanelMode() === "favorite"} onPress={() => tagPanelMode.set("favorite")} />
                <ButtonGroupItem label="屏蔽黑名单" selected={tagPanelMode() === "muted"} onPress={() => tagPanelMode.set("muted")} />
                <ButtonGroupItem label="白名单放行" selected={tagPanelMode() === "allowlist"} onPress={() => tagPanelMode.set("allowlist")} />
              </ButtonGroup>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem label="PIXIV" selected={tagPanelSite() === "pixiv"} onPress={() => tagPanelSite.set("pixiv")} />
                <ButtonGroupItem label="DANBOORU" selected={tagPanelSite() === "danbooru"} onPress={() => tagPanelSite.set("danbooru")} />
              </ButtonGroup>
            </View>

            <Divider />

            <View class="flex-row items-center" style={{ gap: 8 }}>
              <View style={{ flex: 1 }}>
                <SearchBar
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
                  selected={allowRegexMode()}
                  onPress={() => allowRegexMode.set(!allowRegexMode())}
                />
              ) : null}
              <Button variant="filled" size="small" label="添加" onPress={handleAddTag} />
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
