/**
 * PtiloLibraryPage — standalone NSH 0.11 page component for Ptilo's
 * 「收藏 / 书库（library）」tab, migrated onto `nsh-m3@0.3.3` Material 3
 * Expressive primitives per `nsh-m3-flutter-design-system-ast-mapping.md`.
 *
 * Domain sources (`vendor/ptilo/flutter/lib/features/library/`):
 * - `ptilo_library_sections.dart`
 * - `ptilo_library_bookmarks.dart`
 * - `ptilo_library_filter_and_grid.dart`
 * - `ptilo_curation_folders_view.dart`
 * - `ptilo_keep_view.dart` / `ptilo_library_keep_section.dart`
 * - `ptilo_library_history_filter.dart`
 * - `ptilo_site_tag_panel.dart`
 *
 * Shared types, constants, and pure helpers live in `./ptilo_library_page_shared.tsx`.
 * Fixtures and extracted secondary sections live in `./ptilo_library_page_fixtures.tsx`
 * and `./ptilo_library_page_sections.tsx`.
 */

import { Scroll, signal, Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
  Shape,
} from "nsh-m3";
import {
  APPS,
  ARROW_BACK as CHEVRON_LEFT,
  AUTO_AWESOME,
  BOOKMARK,
  CHECK,
  CHEVRON_RIGHT as KEYBOARD_ARROW_DOWN,
  EXPLORE as LEFT_PANEL_OPEN,
  SETTINGS,
  TUNE as SORT,
  TUNE,
  TUNE as FILTER_LIST,
} from "nsh-m3/icons/rounded";
// `nsh-m3/icons/rounded-filled` is avoided to keep icon imports consistent
// with `nsh-m3/icons/rounded` across all workbench pages and prevent TS2307.
const AUTO_AWESOME_FILLED = AUTO_AWESOME;
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  chunkMeIntoColumns,
  resolveMeGridColumns,
  resolveMeSafeAreaTop,
} from "../../packages/venire-ui/src/components/me";
// Fixture-only defaults: gated strictly by props.useFixtures === true; production falls back to empty state.
import {
  DEFAULT_BOOKMARKS,
  DEFAULT_FOLDERS,
  DEFAULT_HISTORY,
  DEFAULT_MIRROR_STATS,
  DEFAULT_PRIVATE_BOOKMARKS,
  DEFAULT_SITE_TAGS,
  EMPTY_MIRROR_STATS,
  LibraryArtworkCard,
  SECTION_META,
  SORT_LABELS,
} from "./ptilo_library_page_fixtures";
import { createLibraryExtractedSections } from "./ptilo_library_page_sections";
import {
  collectLibraryTags,
  DEFAULT_LOCAL_KEPT_FIXTURE_IDS,
  filterAndSortLibraryBookmarks,
  filterAndSortLibraryKeepWorks,
  filterLibraryFolders,
  filterLibraryHistory,
  filterLibrarySiteTags,
  formatLibraryMirrorStatusText,
  hasLibraryThemeOverride,
  LIBRARY_RAIL_ITEMS,
  mergeUniqueIds,
  nextLibrarySortKey,
  removeMatchingLibraryTag,
  resolveLibraryActiveMeta,
  toggleAllIdsInList,
  toggleIdInList,
  type BookmarkRestrictMode,
  type HistoryTimeFilter,
  type HistoryViewMode,
  type LibraryArtworkItem,
  type LibraryCurationFolder,
  type LibraryHistoryItem,
  type LibrarySectionId,
  type LibrarySortKey,
  type LibraryTagEntry,
  type PtiloLibraryPageProps,
  type SiteTagPanelMode,
} from "./ptilo_library_page_shared";

export type {
  BookmarkRestrictMode,
  HistoryTimeFilter,
  HistoryViewMode,
  LibraryArtworkItem,
  LibraryCurationFolder,
  LibraryCurationGroup,
  LibraryHistoryItem,
  LibraryLoadState,
  LibraryMirrorStats,
  LibrarySectionId,
  LibrarySharedStoreLike,
  LibrarySortKey,
  LibraryTagEntry,
  PtiloLibraryPageProps,
  SiteTagPanelMode,
} from "./ptilo_library_page_shared";

// ---------------------------------------------------------------------------
// Main Component: PtiloLibraryPage
// ---------------------------------------------------------------------------

function PtiloLibraryPageInner(props: PtiloLibraryPageProps) {
  const theme = useVenireExpressiveTheme();
  const isDark = () => theme().isDark;
  const width = () => props.viewportWidth ?? 1280;
  const isCompact = () => props.isCompact ?? width() < 760;
  const contentPadTop = () => (isCompact() ? resolveMeSafeAreaTop(props.safeAreaTop, 6, 4) : 6);
  const contentPadBottom = () =>
    isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom, { base: 24, fallback: 48 }) : 40;
  const cardRadius = () => (props.sharedStore ? props.sharedStore.cardCornerRadiusDp() : 8);
  const gridGap = () => (props.sharedStore ? Math.max(4, props.sharedStore.cardGridSpacingDp()) : 12);
  const siteName = () => props.activeSiteName ?? "Pixiv";
  // 合法空态兜底开关：默认 false（生产不静默注入 DEFAULT_BOOKMARKS 等样例数据），仅测试/Harness 显式启用
  const useFixtures = () => props.useFixtures === true;
  const mirrorStats = () =>
    props.mirrorStats ?? (useFixtures() ? DEFAULT_MIRROR_STATS : EMPTY_MIRROR_STATS);

  // Domain state signals
  const activeSection = signal<LibrarySectionId>(props.initialSection ?? "bookmarks");
  const restrictMode = signal<BookmarkRestrictMode>(props.initialRestrict ?? "public");
  const useLocalMirror = signal<boolean>(true);
  const lockToActiveSite = signal<boolean>(true);
  const searchQuery = signal<string>("");
  const sortKey = signal<LibrarySortKey>("recent");
  const selectedTag = signal<string | null>(null);
  const showTagFilterBar = signal<boolean>(false);
  const showOrganizeDrawer = signal<boolean>(false);
  const selecting = signal<boolean>(false);
  const selectedIds = signal<string[]>([]);
  const highlightedId = signal<string | null>(
    props.initialHighlightedId ?? (useFixtures() ? DEFAULT_BOOKMARKS[3].id : null), // 默认 null
  );
  const localRemovedBookmarkIds = signal<string[]>([]);
  const localKeptIds = signal<string[]>(
    useFixtures() ? [...DEFAULT_LOCAL_KEPT_FIXTURE_IDS] : [],
  );
  const statusBanner = signal<string>("");

  // Curation / Keep / History / Cache state
  const selectedGroupKey = signal<string | null>(null);
  const curationSearch = signal<string>("");
  const customFolders = signal<LibraryCurationFolder[]>([
    ...(props.curationFolders ?? (useFixtures() ? DEFAULT_FOLDERS : [])),
  ]);
  const keepSort = signal<"recent" | "oldest" | "bookmarks">("recent");
  const historySearch = signal<string>("");
  const historyTimeFilter = signal<HistoryTimeFilter>("all");
  const historyViewMode = signal<HistoryViewMode>("grid");
  const localHistory = signal<LibraryHistoryItem[]>([
    ...(props.historyItems ?? (useFixtures() ? DEFAULT_HISTORY : [])),
  ]);
  const tagPanelMode = signal<SiteTagPanelMode>("favorite");
  const tagPanelSite = signal<string>("pixiv");
  const tagInput = signal<string>("");
  const allowRegexMode = signal<boolean>(false);
  const localSiteTags = signal<LibraryTagEntry[]>([
    ...(props.siteTags ?? (useFixtures() ? DEFAULT_SITE_TAGS : [])),
  ]);

  // Derived collections (delegated to pure helpers)
  const sourceBookmarks = () => {
    const removed = new Set(localRemovedBookmarkIds());
    const base =
      restrictMode() === "public"
        ? (props.bookmarks ?? (useFixtures() ? DEFAULT_BOOKMARKS : [])) // 合法空态兜底：默认 []
        : (props.privateBookmarks ?? (useFixtures() ? DEFAULT_PRIVATE_BOOKMARKS : []));
    return base.filter((a) => !removed.has(a.id));
  };
  const allTags = () => collectLibraryTags(sourceBookmarks());
  const filteredBookmarks = () =>
    filterAndSortLibraryBookmarks(sourceBookmarks(), searchQuery(), selectedTag(), sortKey());
  const keepWorks = () => {
    const keptSet = new Set(localKeptIds());
    const base =
      props.keepItems ??
      (props.bookmarks ?? (useFixtures() ? DEFAULT_BOOKMARKS : [])).filter((a) => keptSet.has(a.id)); // 合法空态兜底：默认 []
    return filterAndSortLibraryKeepWorks(base, searchQuery(), keepSort());
  };
  const filteredFolders = () =>
    filterLibraryFolders(customFolders(), selectedGroupKey(), curationSearch());
  const filteredHistory = () =>
    filterLibraryHistory(localHistory(), historySearch(), historyTimeFilter());
  const filteredSiteTags = () =>
    filterLibrarySiteTags(localSiteTags(), tagPanelMode(), tagPanelSite(), tagInput());

  // Actions
  const clearSelection = () => {
    selecting.set(false);
    selectedIds.set([]);
  };
  const switchSection = (next: LibrarySectionId) => {
    activeSection.set(next);
    clearSelection();
    statusBanner.set("");
  };
  const cycleSort = () => sortKey.set(nextLibrarySortKey(sortKey()));
  const toggleSelectId = (id: string) => selectedIds.set(toggleIdInList(selectedIds(), id));
  const toggleSelectAll = () =>
    selectedIds.set(toggleAllIdsInList(filteredBookmarks().map((a) => a.id), selectedIds()));
  const toggleBookmarkItem = (art: LibraryArtworkItem) => {
    props.onToggleBookmark?.(art);
    localRemovedBookmarkIds.set(toggleIdInList(localRemovedBookmarkIds(), art.id));
  };
  const toggleKeepItem = (art: LibraryArtworkItem) => {
    props.onToggleKeep?.(art);
    localKeptIds.set(toggleIdInList(localKeptIds(), art.id));
  };
  const handleBatchKeep = () => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    localKeptIds.set(mergeUniqueIds(localKeptIds(), ids));
    statusBanner.set(`已将 ${ids.length} 件作品加入本地 Keep`);
  };
  const handleBatchMove = (folderId: string) => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    props.onBatchMoveToFolder?.(ids, folderId);
    const target = customFolders().find((f) => f.id === folderId);
    statusBanner.set(`已将 ${ids.length} 件作品移入「${target?.name ?? "策展夹"}」`);
    clearSelection();
  };
  const handleBatchRemoveBookmarks = () => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    localRemovedBookmarkIds.set(mergeUniqueIds(localRemovedBookmarkIds(), ids));
    statusBanner.set(`已移除 ${ids.length} 件收藏`);
    clearSelection();
  };
  const handleAddTag = () => {
    const trimmed = tagInput().trim();
    if (!trimmed) return;
    const entry: LibraryTagEntry = {
      sourceId: tagPanelSite(),
      tag: trimmed,
      mode: tagPanelMode(),
      isRegex: tagPanelMode() === "allowlist" && allowRegexMode(),
      enabled: true,
    };
    localSiteTags.set([entry, ...localSiteTags()]);
    props.onAddSiteTag?.(entry);
    tagInput.set("");
  };
  const handleRemoveTag = (entry: LibraryTagEntry) => {
    localSiteTags.set(removeMatchingLibraryTag(localSiteTags(), entry));
    props.onRemoveSiteTag?.(entry);
  };

  const activeMeta = () => resolveLibraryActiveMeta(activeSection());
  const padH = () => (isCompact() ? 10 : 12);
  const cols = () =>
    resolveMeGridColumns(width() - (props.showStandaloneShell && !isCompact() ? 64 : 0), isCompact());
  const mirrorStatusText = () => formatLibraryMirrorStatusText(mirrorStats(), useLocalMirror());

  const handleOpenSettings = () => props.onOpenSettings?.() ?? props.onNavigateTab?.("settings");
  const canOpenSettings = Boolean(props.onOpenSettings || props.onNavigateTab);
  const canOpenQuickSettings = Boolean(props.onOpenQuickSettings || canOpenSettings);
  const handleQuickSettings =
    props.onOpenQuickSettings ?? (canOpenSettings ? handleOpenSettings : undefined);

  // Standalone collapsed left rail using `nsh-m3` IconButton + Icon
  const renderLeftRail = () => (
    <View style={{ width: 64, backgroundColor: theme().colors.surfaceContainerLow, borderRightWidth: 1, borderRightColor: theme().colors.outlineVariant, paddingTop: 12, paddingBottom: 12, alignItems: "center", justifyContent: "space-between" }}>
      <View style={{ alignItems: "center", gap: 8 }}>
        <Shape shape="square" size={38} containerColor="primaryContainer" contentColor="onPrimaryContainer">
          <Text class="text-[20px] font-bold">p</Text>
        </Shape>
        {LIBRARY_RAIL_ITEMS.map((it) => {
          const onPress =
            it.id === "settings"
              ? (canOpenSettings ? handleOpenSettings : undefined)
              : props.onNavigateTab
                ? () => props.onNavigateTab?.(it.id)
                : undefined;
          return (
            <IconButton testID={`lib-rail-${it.id}`} accessibilityLabel={it.label} accessibilityState={{ disabled: !onPress }} variant="text" size="small" disabled={!onPress} onPress={onPress}>
              <Icon source={it.icon} size={20} />
            </IconButton>
          );
        })}
      </View>
      <View style={{ alignItems: "center", gap: 8 }}>
        <Shape shape="circle" size={34} containerColor="secondaryContainer" contentColor="onSecondaryContainer">
          <Text class="text-[12px] font-bold">P</Text>
        </Shape>
        <IconButton testID="lib-rail-quick-settings" accessibilityLabel="快捷设置" accessibilityState={{ disabled: !canOpenQuickSettings }} variant="text" size="extraSmall" disabled={!canOpenQuickSettings} onPress={handleQuickSettings}>
          <Icon source={TUNE} size={18} />
        </IconButton>
        <IconButton testID="lib-rail-expand-sidebar" accessibilityLabel="展开侧栏" accessibilityState={{ disabled: !props.onToggleSidebarExpanded }} variant="text" size="extraSmall" disabled={!props.onToggleSidebarExpanded} onPress={props.onToggleSidebarExpanded}>
          <Icon source={LEFT_PANEL_OPEN} size={18} />
        </IconButton>
      </View>
    </View>
  );

  // Connected 5-section switcher using `nsh-m3` ButtonGroup + ButtonGroupItem
  const renderSectionSwitcher = (compact: boolean) => (
    <View
      accessibilityLabel="书库分区切换栏"
      style={{
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderRadius: 999,
        padding: 2,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <ButtonGroup variant="connected" size="extraSmall">
        {SECTION_META.map((sec) => {
          const isSel = activeSection() === sec.id;
          return (
            <ButtonGroupItem
              testID={`lib-sec-${sec.id}`}
              label={sec.shortLabel}
              accessibilityLabel={`${sec.shortLabel}分区${isSel ? "（当前选中）" : ""}`}
              accessibilityState={{ selected: isSel }}
              selected={isSel}
              leadingIcon={
                <Icon
                  source={isSel ? sec.iconFilled : sec.icon}
                  size={compact ? 13 : 15}
                  color={isSel ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant}
                />
              }
              onPress={() => switchSection(sec.id)}
            />
          );
        })}
      </ButtonGroup>
    </View>
  );

  // Top Header Row (Desktop single-row / Mobile 2-row)
  const renderHeader = () => {
    const meta = activeMeta();
    if (isCompact()) {
      return (
        <View style={{ paddingHorizontal: padH(), paddingTop: contentPadTop(), paddingBottom: 4, gap: 4 }}>
          <View class="flex-row items-center justify-between">
            <View class="flex-row items-center" style={{ gap: 6 }}>
              <IconButton accessibilityLabel="返回" variant="tonal" size="extraSmall" onPress={props.onBack}>
                <Icon source={CHEVRON_LEFT} size={15} />
              </IconButton>
              <Text class="text-[17px] font-bold" style={{ color: theme().colors.onSurface }}>收藏</Text>
            </View>
            <View class="flex-row items-center" style={{ gap: 4, flexShrink: 0 }}>
              <Shape shape="circle" size={28} containerColor="secondaryContainer" contentColor="onSecondaryContainer">
                <Text class="text-[11px] font-bold">P</Text>
              </Shape>
              <IconButton testID="lib-header-settings-btn" accessibilityLabel="设置" accessibilityState={{ disabled: !canOpenSettings }} variant="tonal" size="extraSmall" disabled={!canOpenSettings} onPress={canOpenSettings ? handleOpenSettings : undefined}>
                <Icon source={SETTINGS} size={15} />
              </IconButton>
              <IconButton testID="lib-header-multiwindow-btn" accessibilityLabel="多窗口" accessibilityState={{ disabled: !props.onOpenMultiWindow }} variant="tonal" size="extraSmall" disabled={!props.onOpenMultiWindow} onPress={props.onOpenMultiWindow}>
                <Icon source={APPS} size={15} />
              </IconButton>
            </View>
          </View>
          <View class="flex-row items-center justify-between" style={{ gap: 6 }}>
            <View class="flex-row items-center" style={{ gap: 5, flexShrink: 1, minWidth: 0, overflow: "hidden" }}>
              <View style={{ flexShrink: 0 }}>
                <Shape shape={meta.badgeShape} size={26} containerColor="tertiaryContainer" contentColor="onTertiaryContainer">
                  <Icon source={meta.iconFilled} size={13} />
                </Shape>
              </View>
              <Text class="text-[13.5px] font-bold truncate" style={{ color: theme().colors.onSurface, flexShrink: 1, minWidth: 0 }}>{meta.headerTitle}</Text>
            </View>
            <Scroll horizontal style={{ maxWidth: "68%", flexShrink: 0 }}>{renderSectionSwitcher(true)}</Scroll>
          </View>
        </View>
      );
    }
    return (
      <View class="flex-row items-center justify-between" style={{ paddingHorizontal: padH(), paddingTop: 6, paddingBottom: 4, gap: 8 }}>
        <View class="flex-row items-center" style={{ gap: 8, flexShrink: 1, minWidth: 0 }}>
          <IconButton accessibilityLabel="返回" variant="tonal" size="extraSmall" onPress={props.onBack}>
            <Icon source={CHEVRON_LEFT} size={15} />
          </IconButton>
          <View style={{ flexShrink: 0 }}>
            <Shape shape={meta.badgeShape} size={28} containerColor="tertiaryContainer" contentColor="onTertiaryContainer">
              <Icon source={meta.iconFilled} size={14} />
            </Shape>
          </View>
          <Text class="text-[17px] font-bold truncate" style={{ color: theme().colors.onSurface, flexShrink: 1, minWidth: 0 }}>{meta.headerTitle}</Text>
        </View>
        <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
          <Icon source={KEYBOARD_ARROW_DOWN} size={15} color={theme().colors.onSurfaceVariant} />
          {renderSectionSwitcher(false)}
        </View>
      </View>
    );
  };

  // Filter & Organize Chip Strip (`nsh-m3` Chip + Button)
  const renderFilterChipStrip = () => {
    const compact = isCompact();
    const selCount = selectedIds().length;
    return (
      <View class="flex-row flex-wrap items-center" style={{ paddingHorizontal: padH(), marginBottom: 6, gap: 6 }}>
        <Chip
          testID="lib-site-lock-pill"
          variant="filter"
          label={compact ? siteName() : `仅看 ${siteName()}`}
          accessibilityLabel={lockToActiveSite() ? `已锁定仅看 ${siteName()} 站点` : `切换为仅看 ${siteName()} 站点`}
          accessibilityState={{ selected: lockToActiveSite() }}
          selected={lockToActiveSite()}
          leadingIcon={<Icon source={FILTER_LIST} size={14} />}
          onPress={() => lockToActiveSite.set(!lockToActiveSite())}
        />
        <Chip
          testID="lib-tags-chip"
          variant="filter"
          label="筛选"
          accessibilityLabel={showTagFilterBar() ? "收起标签筛选栏" : "展开标签筛选栏"}
          accessibilityState={{ selected: showTagFilterBar(), expanded: showTagFilterBar() }}
          selected={showTagFilterBar()}
          leadingIcon={<Icon source={TUNE} size={14} />}
          onPress={() => showTagFilterBar.set(!showTagFilterBar())}
        />
        <Chip
          testID="lib-sort-chip"
          variant="assist"
          label="排序"
          accessibilityLabel={`切换作品排序方式，当前为${SORT_LABELS[sortKey()]}`}
          leadingIcon={<Icon source={SORT} size={14} />}
          trailingIcon={<Icon source={KEYBOARD_ARROW_DOWN} size={14} />}
          onPress={cycleSort}
        />
        <Chip
          testID="lib-select-mode-btn"
          variant="filter"
          label={selecting() ? `已选 ${selCount}` : "多选作品"}
          accessibilityLabel={selecting() ? `退出多选模式，当前已选 ${selCount} 件作品` : "进入多选作品模式"}
          accessibilityState={{ selected: selecting() }}
          selected={selecting()}
          leadingIcon={<Icon source={CHECK} size={14} />}
          onPress={() => { selecting.set(!selecting()); selectedIds.set([]); }}
        />
        <Button
          testID="lib-organize-btn"
          variant="tonal"
          size="extraSmall"
          label="整理收藏与标签"
          accessibilityLabel={showOrganizeDrawer() ? "收起整理收藏与标签工具" : "打开整理收藏与标签工具"}
          accessibilityState={{ selected: showOrganizeDrawer(), expanded: showOrganizeDrawer() }}
          leadingIcon={<Icon source={AUTO_AWESOME_FILLED} size={14} />}
          onPress={() => { showOrganizeDrawer.set(!showOrganizeDrawer()); props.onBatchOrganize?.(selectedIds()); }}
        />
      </View>
    );
  };

  // Collapsible Tag Filter Bar (`nsh-m3` Card + Chip)
  const renderTagFilterBar = () => {
    if (!showTagFilterBar()) return null;
    const tags = allTags();
    return (
      <Card
        testID="lib-tag-filter-bar"
        variant="outlined"
        radius={16}
        containerColor="surfaceContainerLow"
        accessibilityLabel={`按标签筛选，共 ${tags.length} 个高频标签`}
        style={{ marginHorizontal: padH(), marginBottom: 8, borderColor: theme().colors.outlineVariant }}
      >
        <View style={{ padding: 12, gap: 8 }}>
          <View class="flex-row items-center justify-between">
            <Text class="text-[12px] font-bold" style={{ color: theme().colors.primary }}>按标签筛选（共 {tags.length} 个高频标签）</Text>
            {selectedTag() ? (
              <Button variant="text" size="extraSmall" label="清除筛选" accessibilityLabel="清除当前标签筛选" onPress={() => selectedTag.set(null)} />
            ) : null}
          </View>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            <Chip
              variant="filter"
              label={`全部 (${sourceBookmarks().length})`}
              accessibilityLabel={`显示全部作品，共 ${sourceBookmarks().length} 件`}
              accessibilityState={{ selected: selectedTag() === null }}
              selected={selectedTag() === null}
              onPress={() => selectedTag.set(null)}
            />
            {tags.map(([tag, count]) => {
              const active = selectedTag() === tag;
              return (
                <Chip
                  variant="filter"
                  label={`#${tag} (${count})`}
                  accessibilityLabel={`筛选标签 #${tag}，共 ${count} 件${active ? "（当前选中）" : ""}`}
                  accessibilityState={{ selected: active }}
                  selected={active}
                  onPress={() => selectedTag.set(active ? null : tag)}
                />
              );
            })}
          </View>
        </View>
      </Card>
    );
  };

  // Batch Selection & Organize Toolbar (`nsh-m3` Card + Button)
  const renderBatchToolbar = () => {
    if (!selecting() && !showOrganizeDrawer()) return null;
    const count = selectedIds().length;
    const totalCount = filteredBookmarks().length;
    const allSelected = totalCount > 0 && count === totalCount;
    return (
      <Card
        testID="lib-batch-toolbar"
        variant="filled"
        radius={16}
        containerColor="secondaryContainer"
        accessibilityLabel={selecting() ? `批量操作栏，已选择 ${count} 件作品` : "整理收藏与标签快捷工具栏"}
        style={{
          marginHorizontal: padH(),
          marginBottom: 8,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
        }}
      >
        <View class="flex-row flex-wrap items-center justify-between" style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}>
          <View class="flex-row items-center" style={{ gap: 8 }}>
            <Text class="text-[13px] font-bold" style={{ color: theme().colors.onSecondaryContainer }}>{selecting() ? `已选择 ${count} 件作品` : "整理收藏与标签快捷工具"}</Text>
            <Button
              variant="outlined"
              size="extraSmall"
              label="全选 / 反选"
              accessibilityLabel={allSelected ? `取消全选当前列表的 ${totalCount} 件作品` : `全选当前列表的 ${totalCount} 件作品`}
              accessibilityState={{ selected: allSelected }}
              onPress={toggleSelectAll}
            />
          </View>
          <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
            <Button
              variant="tonal"
              size="extraSmall"
              label="移入策展夹"
              accessibilityLabel={count > 0 ? `将选中的 ${count} 件作品移入策展夹` : "将选中作品移入策展夹"}
              accessibilityState={{ disabled: count === 0 }}
              onPress={() => handleBatchMove(customFolders()[0]?.id ?? "cf-1")}
            />
            <Button
              variant="tonal"
              size="extraSmall"
              label="加入 Keep"
              accessibilityLabel={count > 0 ? `将选中的 ${count} 件作品加入本地 Keep` : "将选中作品加入本地 Keep"}
              accessibilityState={{ disabled: count === 0 }}
              onPress={handleBatchKeep}
            />
            <Button
              variant="filled"
              size="extraSmall"
              label="取消收藏"
              accessibilityLabel={count > 0 ? `取消收藏选中的 ${count} 件作品` : "取消收藏选中作品"}
              accessibilityState={{ disabled: count === 0 }}
              onPress={handleBatchRemoveBookmarks}
            />
            <Button
              variant="text"
              size="extraSmall"
              label="完成"
              accessibilityLabel="完成并关闭批量操作栏"
              onPress={() => { showOrganizeDrawer.set(false); clearSelection(); }}
            />
          </View>
        </View>
      </Card>
    );
  };

  // Multi-column masonry grid builder (domain layout preserved — nsh-m3 has no Masonry container)
  const renderMasonryGrid = (
    items: readonly LibraryArtworkItem[],
    emptyTitle: string,
    opts?: { allowRemoveKeep?: boolean },
  ) => {
    if (items.length === 0) {
      const hasFilter = searchQuery().trim().length > 0 || selectedTag() !== null;
      return (
        <Card
          testID="lib-bookmarks-empty-card"
          variant="outlined"
          radius={20}
          containerColor="surfaceContainerLow"
          accessibilityLabel={hasFilter ? `${emptyTitle}，当前存在筛选条件` : `${emptyTitle}，暂无数据`}
          style={{
            marginHorizontal: padH(),
            marginBottom: contentPadBottom(),
            borderColor: theme().colors.outlineVariant,
          }}
        >
          <View class="items-center justify-center" style={{ paddingHorizontal: isCompact() ? 16 : 24, paddingVertical: isCompact() ? 48 : 64, gap: isCompact() ? 10 : 8 }}>
            <Shape shape="circle" size={56} containerColor="surfaceContainerHigh" contentColor="onSurfaceVariant">
              <Icon source={BOOKMARK} size={28} color={theme().colors.onSurfaceVariant} />
            </Shape>
            <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface, textAlign: "center" }}>{emptyTitle}</Text>
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant, textAlign: "center" }}>{hasFilter ? "可尝试清除搜索或切换标签筛选" : "当前分区暂无数据，点击刷新或稍后再试"}</Text>
            {hasFilter ? (
              <View style={{ marginTop: 4, flexShrink: 0 }}>
                <Button testID="lib-empty-reset-btn" variant="tonal" size="extraSmall" label="清除筛选" accessibilityLabel="清除搜索与标签筛选" onPress={() => { searchQuery.set(""); selectedTag.set(null); }} />
              </View>
            ) : props.onRefresh ? (
              <View style={{ marginTop: 4, flexShrink: 0 }}>
                <Button testID="lib-empty-refresh-btn" variant="outlined" size="extraSmall" label="刷新" accessibilityLabel="刷新当前书库分区" onPress={() => props.onRefresh?.(activeSection())} />
              </View>
            ) : null}
          </View>
        </Card>
      );
    }

    const columns = chunkMeIntoColumns(items, cols());
    const gap = gridGap();
    const selSet = new Set(selectedIds());
    const keptSet = new Set(localKeptIds());

    return (
      <View class="flex-row items-start" style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap }}>
        {columns.map((colItems) => (
          <View style={{ flex: 1, minWidth: 0, overflow: "hidden", gap }}>
            {colItems.map((art, localIdx) => (
              <LibraryArtworkCard
                artwork={art}
                index={items.indexOf(art) >= 0 ? items.indexOf(art) : localIdx}
                radius={cardRadius()}
                isSelected={selSet.has(art.id)}
                isHighlighted={highlightedId() === art.id && !selecting()}
                selecting={selecting()}
                isKept={keptSet.has(art.id)}
                isBookmarked={!localRemovedBookmarkIds().includes(art.id)}
                isCompact={isCompact()}
                onPress={() => {
                  if (selecting()) toggleSelectId(art.id);
                  else {
                    highlightedId.set(art.id);
                    props.onOpenDetail?.(art);
                  }
                }}
                onToggleBookmark={() => toggleBookmarkItem(art)}
                onRemoveKeep={opts?.allowRemoveKeep ? () => toggleKeepItem(art) : undefined}
              />
            ))}
          </View>
        ))}
      </View>
    );
  };

  const {
    renderBackendStateCard,
    renderMirrorControlCard,
    renderCurationSection,
    renderKeepSection,
    renderHistorySection,
    renderCacheSection,
  } = createLibraryExtractedSections({
    props, theme, isDark, isCompact, padH, contentPadBottom, cardRadius,
    mirrorStats, mirrorStatusText, siteName, activeSection, useLocalMirror,
    restrictMode, sortKey, selectedTag, showTagFilterBar, selecting,
    selectedIds, searchQuery, curationSearch, selectedGroupKey, customFolders,
    keepSort, historySearch, historyTimeFilter, historyViewMode, localHistory, tagPanelMode,
    tagPanelSite, tagInput, allowRegexMode, statusBanner, filteredFolders,
    keepWorks, filteredHistory, filteredSiteTags, cycleSort, handleAddTag,
    handleRemoveTag, renderMasonryGrid,
  });
  const backendState = () => props.loadState;
  return (
    <View testID="ptilo-library-page" accessibilityLabel={`书库页面，${activeMeta().headerTitle}`} class="w-full h-full flex-row" style={{ backgroundColor: theme().colors.surface }}>
      {props.showStandaloneShell && !isCompact() ? renderLeftRail() : null}
      <View style={{ flex: 1, minWidth: 0, height: "100%" }}>
        {renderHeader()}
        {statusBanner().length > 0 ? (
          <Card
            variant="filled"
            radius={12}
            containerColor="secondaryContainer"
            accessibilityLabel={`操作提示：${statusBanner()}`}
            style={{
              marginHorizontal: padH(),
              marginBottom: 8,
              borderWidth: 1,
              borderColor: theme().colors.outlineVariant,
            }}
          >
            <View style={{ paddingHorizontal: 12, paddingVertical: 7 }}>
              <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSecondaryContainer }}>{statusBanner()}</Text>
            </View>
          </Card>
        ) : null}
        <Scroll style={{ flex: 1 }}>
          {backendState() === "loading" ? renderBackendStateCard("loading") : backendState() === "error" ? renderBackendStateCard("error") : (
            <>
              {activeSection() === "bookmarks" ? (
                <View>
                  {renderMirrorControlCard()}
                  {renderFilterChipStrip()}
                  {renderTagFilterBar()}
                  {renderBatchToolbar()}
                  {renderMasonryGrid(filteredBookmarks(), "暂无收藏作品")}
                </View>
              ) : null}
              {activeSection() === "curation" ? renderCurationSection() : null}
              {activeSection() === "keep" ? renderKeepSection() : null}
              {activeSection() === "history" ? renderHistorySection() : null}
              {activeSection() === "cache" ? renderCacheSection() : null}
            </>
          )}
        </Scroll>
      </View>
    </View>
  );
}

export function PtiloLibraryPage(props: PtiloLibraryPageProps) {
  if (!hasLibraryThemeOverride(props)) {
    return <PtiloLibraryPageInner {...props} />;
  }
  const dark = () => props.isDark ?? (props.sharedStore ? props.sharedStore.isDark() : true);
  const themeCfg = () => props.sharedStore?.resolveThemeSeedConfig?.() ?? null;
  const resolvedPreset = (): VenirePalettePreset =>
    props.themePreset ?? ((themeCfg()?.preset as VenirePalettePreset | undefined) ?? "system");
  const resolvedCustomSeed = () =>
    props.customSeedColor !== undefined ? props.customSeedColor : (themeCfg()?.customSeedColor ?? null);
  const resolvedAmoled = () => props.amoledBlack ?? themeCfg()?.amoledBlack ?? false;
  return (
    <VenireExpressiveThemeProvider
      preset={resolvedPreset()}
      customSeedColor={resolvedCustomSeed()}
      amoledBlack={resolvedAmoled()}
      scheme="tonalSpot"
      appearanceOverride={dark() ? "dark" : "light"}
      containerColor="surface"
    >
      <PtiloLibraryPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}

export default PtiloLibraryPage;
