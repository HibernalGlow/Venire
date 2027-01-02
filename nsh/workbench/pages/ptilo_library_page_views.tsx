/**
 * Extracted chrome & bookmark view builders for `PtiloLibraryPage`
 * ([V29-R178-HEL-SPLIT-PG-LIB]).
 * Keeps `PtiloLibraryPage.tsx` strictly < 450 lines with zero API/export changes.
 */

import { computed, List, Scroll, signal, Text, View } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  Button,
  Card,
  Chip,
  Icon,
  IconButton,
  Shape,
} from "nsh-m3";
import {
  EXPLORE as LEFT_PANEL_OPEN,
  REFRESH,
  SETTINGS,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipseButtons";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { ConfiguredArtworkCard } from "../src/ConfiguredArtworkCard";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import {
  TopBarConfiguredActions,
  type TopBarConfiguredActionSpec,
} from "../src/topBarZoneAdapter";
import {
  SiteChrome,
  SiteTitleWorkspaceAnchor,
  createSiteTopBarSyncActionSpec,
} from "../src/MobileSiteChrome";
import type { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  packGridSlots,
  type ResponsiveWidgetBoardMetrics,
} from "../src/flutter_parity/venire_widget_grid/grid_and_metrics";
import {
  LibraryArtworkCard,
  SECTION_META,
  SORT_LABELS,
} from "./ptilo_library_page_fixtures";
import {
  LIBRARY_RAIL_ITEMS,
  resolveLibraryActiveMeta,
  type LibraryArtworkItem,
  type LibraryCurationFolder,
  type LibrarySectionId,
  type LibrarySortKey,
  type PtiloLibraryPageProps,
} from "./ptilo_library_page_shared";

interface LibraryWritable<T> {
  (): T;
  set(value: T): void;
}

export interface LibraryPageViewsCtx {
  props: PtiloLibraryPageProps;
  theme: ReturnType<typeof useVenireExpressiveTheme>;
  isCompact: () => boolean;
  padH: () => number;
  contentPadTop: () => number;
  contentPadBottom: () => number;
  cardRadius: () => number;
  gridGap: () => number;
  cols: () => number;
  boardMetrics?: () => ResponsiveWidgetBoardMetrics;
  siteName: () => string;
  activeMeta: () => ReturnType<typeof resolveLibraryActiveMeta>;
  activeSection: () => LibrarySectionId;
  lockToActiveSite: LibraryWritable<boolean>;
  showTagFilterBar: LibraryWritable<boolean>;
  showOrganizeDrawer: LibraryWritable<boolean>;
  selecting: LibraryWritable<boolean>;
  selectedIds: LibraryWritable<string[]>;
  highlightedId: LibraryWritable<string | null>;
  searchQuery: LibraryWritable<string>;
  selectedTag: LibraryWritable<string | null>;
  sortKey: () => LibrarySortKey;
  allTags: () => [string, number][];
  sourceBookmarks: () => readonly LibraryArtworkItem[];
  filteredBookmarks: () => readonly LibraryArtworkItem[];
  customFolders: () => readonly LibraryCurationFolder[];
  localKeptIds: () => readonly string[];
  localRemovedBookmarkIds: () => readonly string[];
  hasMore?: () => boolean;
  loadingMore?: () => boolean;
  onLoadMore?: () => void;
  onMirrorRefresh?: () => void;
  canOpenSettings: boolean;
  canOpenQuickSettings: boolean;
  handleOpenSettings: () => void;
  handleQuickSettings: (() => void) | undefined;
  switchSection: (next: LibrarySectionId) => void;
  cycleSort: () => void;
  clearSelection: () => void;
  toggleSelectId: (id: string) => void;
  toggleSelectAll: () => void;
  toggleBookmarkItem: (art: LibraryArtworkItem) => void;
  toggleKeepItem: (art: LibraryArtworkItem) => void;
  handleBatchKeep: () => void;
  handleBatchMove: (folderId: string) => void;
  handleBatchRemoveBookmarks: () => void;
}

export function createLibraryPageViews(ctx: LibraryPageViewsCtx) {
  const {
    props,
    theme,
    isCompact,
    padH,
    contentPadTop,
    contentPadBottom,
    cardRadius,
    gridGap,
    cols,
    boardMetrics,
    siteName,
    activeMeta,
    activeSection,
    lockToActiveSite,
    showTagFilterBar,
    showOrganizeDrawer,
    selecting,
    selectedIds,
    highlightedId,
    searchQuery,
    selectedTag,
    sortKey,
    allTags,
    sourceBookmarks,
    filteredBookmarks,
    customFolders,
    localKeptIds,
    localRemovedBookmarkIds,
    hasMore,
    loadingMore,
    onLoadMore,
    onMirrorRefresh,
    canOpenSettings,
    canOpenQuickSettings,
    handleOpenSettings,
    handleQuickSettings,
    switchSection,
    cycleSort,
    clearSelection,
    toggleSelectId,
    toggleSelectAll,
    toggleBookmarkItem,
    toggleKeepItem,
    handleBatchKeep,
    handleBatchMove,
    handleBatchRemoveBookmarks,
  } = ctx;

  const sectionMenuOpen = signal(false);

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
        <IconButton testID="lib-rail-quick-settings" accessibilityLabel={tr("library.quick_settings_a11y")} accessibilityState={{ disabled: !canOpenQuickSettings }} variant="text" size="extraSmall" disabled={!canOpenQuickSettings} onPress={handleQuickSettings}>
          <Icon source={TUNE} size={18} />
        </IconButton>
        <IconButton testID="lib-rail-expand-sidebar" accessibilityLabel={tr("library.expand_sidebar_a11y")} accessibilityState={{ disabled: !props.onToggleSidebarExpanded }} variant="text" size="extraSmall" disabled={!props.onToggleSidebarExpanded} onPress={props.onToggleSidebarExpanded}>
          <Icon source={LEFT_PANEL_OPEN} size={18} />
        </IconButton>
      </View>
    </View>
  );

  // Connected 5-section switcher using superellipse perItemContours + exact AppGlyphs
  const renderSectionSwitcher = (compact: boolean) => (
    <VenireSuperellipseConnectedGroup
      perItemContours
      spacing={2}
      testID="lib-section-switcher"
    >
      {SECTION_META.map((sec, idx) => {
        const isSel = activeSection() === sec.id;
        return (
          <VenireSuperellipseConnectedItem
            testID={`lib-sec-${sec.id}`}
            index={idx}
            count={SECTION_META.length}
            size={compact ? 32 : 34}
            outerRadius={compact ? 16 : 17}
            innerRadius={6}
            selectedRadius={13}
            selected={isSel}
            accessibilityLabel={tr(isSel ? "library.section_tab_selected_a11y" : "library.section_tab_a11y", { label: sec.shortLabel })}
            fillColor={isSel ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh}
            leadingIcon={
              <VenireGlyph
                name={sec.glyph}
                size={compact ? 15 : 16}
                filled={isSel}
                color={() =>
                  isSel ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant
                }
              />
            }
            onPress={() => {
              sectionMenuOpen.set(false);
              switchSection(sec.id);
            }}
          />
        );
      })}
    </VenireSuperellipseConnectedGroup>
  );

  // Top Header Row (Desktop single-row / Mobile 2-row)
  const chrome = SiteChrome();
  const renderCompactBrandTopBarActions = (includeMultiWindow = false) => {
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
    if (includeMultiWindow) {
      actions.push({
        id: "multiwindow",
        testID: "lib-header-multiwindow-btn",
        label: "多窗口",
        defaultPlacement: "visible",
        onPress: props.onOpenMultiWindow,
        renderIcon: () => (
          <VenireGlyph
            name="workspaces"
            size={15}
            color={() => theme().colors.onSurfaceVariant}
          />
        ),
      });
    }
    actions.push({
      id: "settings",
      testID: "lib-header-settings-btn",
      label: tr("common.settings"),
      defaultPlacement: "visible",
      onPress: canOpenSettings ? handleOpenSettings : undefined,
      renderIcon: () => <Icon source={SETTINGS} size={15} />,
    });
    if (props.onRefresh || onMirrorRefresh) {
      actions.push({
        id: "refresh",
        label: tr("common.refresh"),
        defaultPlacement: "hidden",
        onPress: () => {
          if (onMirrorRefresh) onMirrorRefresh();
          else props.onRefresh?.(activeSection());
        },
        renderIcon: () => <Icon source={REFRESH} size={15} />,
      });
    }
    return (
      <TopBarConfiguredActions
        testID="library-compact-action-group"
        zoneConfig={() => props.sharedStore?.resolveTopBarConfigForPage?.("library")}
        ruleSource="topBarActions"
        size={() => 32}
        spacing={2}
        showCustomizeInOverflow={Boolean(handleQuickSettings)}
        onOpenCustomize={handleQuickSettings}
        actions={actions}
      />
    );
  };

  const renderSectionDropdownMenu = () => {
    if (!sectionMenuOpen()) return null;
    return (
      <Card
        testID="lib-section-dropdown"
        variant="elevated"
        radius={16}
        containerColor="surfaceContainerHigh"
        style={{
          marginHorizontal: padH(),
          marginBottom: 8,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
        }}
      >
        <View style={{ padding: 6, gap: 2 }}>
          {SECTION_META.map((sec) => {
            const isSel = activeSection() === sec.id;
            return (
              <View
                role="button"
                accessibilityLabel={sec.headerTitle}
                accessibilityState={{ selected: isSel }}
                onPress={() => {
                  sectionMenuOpen.set(false);
                  switchSection(sec.id);
                }}
                class="flex-row items-center justify-between"
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: isSel ? theme().colors.secondaryContainer : "transparent",
                }}
              >
                <View class="flex-row items-center" style={{ gap: 10 }}>
                  <VenireGlyph
                    name={sec.glyph}
                    size={16}
                    filled={isSel}
                    color={() =>
                      isSel ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant
                    }
                  />
                  <Text
                    class="text-[13px] font-semibold"
                    style={{
                      color: isSel ? theme().colors.onSecondaryContainer : theme().colors.onSurface,
                    }}
                  >
                    {sec.headerTitle}
                  </Text>
                </View>
                {isSel ? (
                  <VenireGlyph
                    name="check"
                    size={14}
                    color={() => theme().colors.onSecondaryContainer}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      </Card>
    );
  };

  const renderHeader = () => {
    const meta = activeMeta();
    if (isCompact()) {
      return (
        <View style={{ paddingHorizontal: padH(), paddingTop: contentPadTop(), paddingBottom: 4, gap: 6 }}>
          <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
            <View class="flex-row items-center" style={{ gap: 6, flex: 1, minWidth: 0 }}>
              {props.onBack ? (
                <IconButton accessibilityLabel={tr("common.back")} variant="tonal" size="extraSmall" onPress={props.onBack}>
                  <VenireGlyph name="arrowBack" size={15} color={() => theme().colors.onSecondaryContainer} />
                </IconButton>
              ) : null}
              <SiteTitleWorkspaceAnchor class="flex-row items-center" style={{ gap: 6, minWidth: 0, flexShrink: 1 }}>
                <Text class="text-[17px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
                  {tr("library.header_bookmarks")}
                </Text>
              </SiteTitleWorkspaceAnchor>
            </View>
            <View class="flex-row items-center" style={{ gap: 4, flexShrink: 0 }}>
              {renderCompactBrandTopBarActions(true)}
            </View>
          </View>
          <View class="flex-row items-center justify-between" style={{ gap: 6 }}>
            <View
              role="button"
              accessibilityLabel={meta.headerTitle}
              onPress={() => sectionMenuOpen.set(!sectionMenuOpen())}
              class="flex-row items-center"
              style={{ gap: 6, flexShrink: 1, minWidth: 0, overflow: "hidden" }}
            >
              <View style={{ flexShrink: 0 }}>
                <Shape shape={meta.badgeShape} size={26} containerColor="primaryContainer" contentColor="onPrimaryContainer">
                  <VenireGlyph name={meta.badgeGlyph} size={13} filled={true} color={() => theme().colors.onPrimaryContainer} />
                </Shape>
              </View>
              <Text class="text-[13.5px] font-bold truncate" style={{ color: theme().colors.onSurface, flexShrink: 1, minWidth: 0 }}>{meta.headerTitle}</Text>
              <VenireGlyph name="caretDown" size={13} color={() => theme().colors.onSurfaceVariant} />
            </View>
            <Scroll horizontal style={{ maxWidth: "68%", flexShrink: 0 }}>{renderSectionSwitcher(true)}</Scroll>
          </View>
          {renderSectionDropdownMenu()}
        </View>
      );
    }
    return (
      <View>
        <View class="flex-row items-center justify-between" style={{ paddingHorizontal: padH(), paddingTop: 12, paddingBottom: 10, gap: 10 }}>
          <View class="flex-row items-center" style={{ gap: 8, flexShrink: 1, minWidth: 0 }}>
            {props.onBack ? (
              <IconButton accessibilityLabel={tr("common.back")} variant="tonal" size="extraSmall" onPress={props.onBack}>
                <VenireGlyph name="arrowBack" size={15} color={() => theme().colors.onSecondaryContainer} />
              </IconButton>
            ) : null}
            <View
              role="button"
              testID="lib-header-section-trigger"
              accessibilityLabel={meta.headerTitle}
              onPress={() => sectionMenuOpen.set(!sectionMenuOpen())}
              class="flex-row items-center"
              style={{ gap: 8, flexShrink: 1, minWidth: 0 }}
            >
              <View style={{ flexShrink: 0 }}>
                <Shape shape={meta.badgeShape} size={28} containerColor="primaryContainer" contentColor="onPrimaryContainer">
                  <VenireGlyph name={meta.badgeGlyph} size={15} filled={true} color={() => theme().colors.onPrimaryContainer} />
                </Shape>
              </View>
              <Text class="text-[17px] font-bold truncate" style={{ color: theme().colors.onSurface, flexShrink: 1, minWidth: 0 }}>{meta.headerTitle}</Text>
              <VenireGlyph name="caretDown" size={14} color={() => theme().colors.onSurfaceVariant} />
            </View>
          </View>
          <View class="flex-row items-center" style={{ gap: 8, flexShrink: 0 }}>
            {renderSectionSwitcher(false)}
            {renderCompactBrandTopBarActions(false)}
          </View>
        </View>
        {renderSectionDropdownMenu()}
      </View>
    );
  };

  // Filter & Organize Chip Strip (1:1 Flutter icons via VenireGlyph)
  const renderFilterChipStrip = () => {
    const compact = isCompact();
    const selCount = selectedIds().length;
    return (
      <View class="flex-row flex-wrap items-center" style={{ paddingHorizontal: padH(), marginTop: compact ? 2 : 4, marginBottom: compact ? 8 : 12, gap: compact ? 6 : 8 }}>
        <Chip
          testID="lib-site-lock-pill"
          variant="filter"
          label={compact ? siteName() : tr("library.only_site", { site: siteName() })}
          accessibilityLabel={tr(lockToActiveSite() ? "library.only_site_locked_a11y" : "library.only_site_toggle_a11y", { site: siteName() })}
          accessibilityState={{ selected: lockToActiveSite() }}
          selected={lockToActiveSite()}
          leadingIcon={
            <VenireGlyph
              name="filter"
              size={14}
              color={() =>
                lockToActiveSite() ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant
              }
            />
          }
          onPress={() => lockToActiveSite.set(!lockToActiveSite())}
        />
        <Chip
          testID="lib-tags-chip"
          variant="filter"
          label={tr("library.filter")}
          accessibilityLabel={tr(showTagFilterBar() ? "library.tag_filter_collapse_a11y" : "library.tag_filter_expand_a11y")}
          accessibilityState={{ selected: showTagFilterBar(), expanded: showTagFilterBar() }}
          selected={showTagFilterBar()}
          leadingIcon={
            <VenireGlyph
              name="sliders"
              size={14}
              color={() =>
                showTagFilterBar() ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant
              }
            />
          }
          onPress={() => showTagFilterBar.set(!showTagFilterBar())}
        />
        <Chip
          testID="lib-sort-chip"
          variant="assist"
          label={tr("library.sort")}
          accessibilityLabel={tr("library.sort_toggle_a11y", { sort: SORT_LABELS[sortKey()] })}
          leadingIcon={
            <VenireGlyph name="sort" size={14} color={() => theme().colors.onSurfaceVariant} />
          }
          trailingIcon={
            <VenireGlyph name="chevronDown" size={14} color={() => theme().colors.onSurfaceVariant} />
          }
          onPress={cycleSort}
        />
        <Chip
          testID="lib-select-mode-btn"
          variant="filter"
          label={selecting() ? tr("library.selected_short", { count: selCount }) : tr("library.multi_select")}
          accessibilityLabel={selecting() ? tr("library.multi_select_exit_a11y", { count: selCount }) : tr("library.multi_select_enter_a11y")}
          accessibilityState={{ selected: selecting() }}
          selected={selecting()}
          leadingIcon={
            <VenireGlyph
              name="checklist"
              size={14}
              color={() =>
                selecting() ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant
              }
            />
          }
          onPress={() => { selecting.set(!selecting()); selectedIds.set([]); }}
        />
        <Button
          testID="lib-organize-btn"
          variant="tonal"
          size="extraSmall"
          label={tr("library.organize_bookmarks_tags")}
          accessibilityLabel={tr(showOrganizeDrawer() ? "library.organize_collapse_a11y" : "library.organize_expand_a11y")}
          accessibilityState={{ selected: showOrganizeDrawer(), expanded: showOrganizeDrawer() }}
          leadingIcon={
            <VenireGlyph name="wand" size={14} color={() => theme().colors.onSecondaryContainer} />
          }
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
        variant="filled"
        radius={16}
        containerColor="surfaceContainerLow"
        accessibilityLabel={tr("library.filter_by_tag_a11y", { count: tags.length })}
        style={{ marginHorizontal: padH(), marginBottom: 8 }}
      >
        <View style={{ padding: 12, gap: 8 }}>
          <View class="flex-row items-center justify-between">
            <Text class="text-[12px] font-bold" style={{ color: theme().colors.primary }}>{tr("library.filter_by_tag_heading", { count: tags.length })}</Text>
            {selectedTag() ? (
              <Button variant="text" size="extraSmall" label={tr("library.curation_clear_filters")} accessibilityLabel={tr("library.clear_tag_filter_a11y")} onPress={() => selectedTag.set(null)} />
            ) : null}
          </View>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            <Chip
              variant="filter"
              label={tr("library.all_count", { count: sourceBookmarks().length })}
              accessibilityLabel={tr("library.show_all_works_a11y", { count: sourceBookmarks().length })}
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
                  accessibilityLabel={tr(active ? "library.filter_tag_selected_a11y" : "library.filter_tag_count_a11y", { tag, count })}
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
        accessibilityLabel={selecting() ? tr("library.batch_bar_a11y", { count }) : tr("library.organize_toolbar_a11y")}
        style={{
          marginHorizontal: padH(),
          marginBottom: 8,
        }}
      >
        <View class="flex-row flex-wrap items-center justify-between" style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}>
          <View class="flex-row items-center" style={{ gap: 8 }}>
            <Text class="text-[13px] font-bold" style={{ color: theme().colors.onSecondaryContainer }}>{selecting() ? tr("library.batch_selected_count", { count }) : tr("library.organize_toolbar_title")}</Text>
            <Button
              variant="outlined"
              size="extraSmall"
              label={tr("library.select_all_toggle")}
              accessibilityLabel={tr(allSelected ? "library.deselect_all_a11y" : "library.select_all_a11y", { count: totalCount })}
              accessibilityState={{ selected: allSelected }}
              onPress={toggleSelectAll}
            />
          </View>
          <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
            <Button
              variant="tonal"
              size="extraSmall"
              label={tr("library.move_to_folder")}
              accessibilityLabel={count > 0 ? tr("library.move_selected_count_a11y", { count }) : tr("library.move_selected_a11y")}
              accessibilityState={{ disabled: count === 0 }}
              onPress={() => handleBatchMove(customFolders()[0]?.id ?? "cf-1")}
            />
            <Button
              variant="tonal"
              size="extraSmall"
              label={tr("library.add_to_keep")}
              accessibilityLabel={count > 0 ? tr("library.keep_selected_count_a11y", { count }) : tr("library.keep_selected_a11y")}
              accessibilityState={{ disabled: count === 0 }}
              onPress={handleBatchKeep}
            />
            <Button
              variant="filled"
              size="extraSmall"
              label={tr("library.remove_bookmark")}
              accessibilityLabel={count > 0 ? tr("library.remove_selected_count_a11y", { count }) : tr("library.remove_selected_a11y")}
              accessibilityState={{ disabled: count === 0 }}
              onPress={handleBatchRemoveBookmarks}
            />
            <Button
              variant="text"
              size="extraSmall"
              label={tr("common.done")}
              accessibilityLabel={tr("library.batch_done_a11y")}
              onPress={() => { showOrganizeDrawer.set(false); clearSelection(); }}
            />
          </View>
        </View>
      </Card>
    );
  };

  const selectedSet = computed(() => new Set(selectedIds()));
  const keptSet = computed(() => new Set(localKeptIds()));
  const removedSet = computed(() => new Set(localRemovedBookmarkIds()));
  const sharedBookmarkedSet = computed(() =>
    props.bookmarkedIds ? new Set(props.bookmarkedIds()) : null,
  );

  // Multi-column masonry grid builder
  const renderMasonryGrid = (
    items: readonly LibraryArtworkItem[],
    emptyTitle: string,
    opts?: { allowRemoveKeep?: boolean },
  ) => {
    if (items.length === 0) {
      const hasFilter = searchQuery().trim().length > 0 || selectedTag() !== null;
      const handleRefresh = onMirrorRefresh ?? (props.onRefresh ? () => props.onRefresh?.(activeSection()) : undefined);
      return (
        <View
          class="items-center justify-center"
          style={{
            paddingHorizontal: padH(),
            paddingTop: isCompact() ? 24 : 44,
            paddingBottom: contentPadBottom(),
          }}
        >
          <Card
            testID="lib-bookmarks-empty-card"
            variant="filled"
            radius={24}
            containerColor="surfaceContainerLow"
            accessibilityLabel={tr(hasFilter ? "library.empty_filtered_a11y" : "library.empty_no_data_a11y", { title: emptyTitle })}
            style={{ width: "100%", maxWidth: 340 }}
          >
            <View
              class="items-center justify-center"
              style={{
                paddingHorizontal: 24,
                paddingVertical: 32,
                gap: 10,
              }}
            >
              <Shape shape="clover4Leaf" size={48} containerColor="primaryContainer" contentColor="onPrimaryContainer">
                <VenireGlyph name="bookmark" size={22} color={() => theme().colors.onPrimaryContainer} />
              </Shape>
              <Text class="text-[15px] font-bold" style={{ color: theme().colors.onSurface, textAlign: "center" }}>
                {emptyTitle}
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant, textAlign: "center" }}>
                {tr(hasFilter ? "library.empty_filtered_hint" : "library.empty_no_data_hint")}
              </Text>
              {hasFilter ? (
                <View style={{ marginTop: 4, flexShrink: 0 }}>
                  <Button
                    testID="lib-empty-reset-btn"
                    variant="filled"
                    size="small"
                    label={tr("library.curation_clear_filters")}
                    accessibilityLabel={tr("library.clear_search_tag_a11y")}
                    onPress={() => { searchQuery.set(""); selectedTag.set(null); }}
                  />
                </View>
              ) : handleRefresh ? (
                <View style={{ marginTop: 4, flexShrink: 0 }}>
                  <Button
                    testID="lib-empty-refresh-btn"
                    variant="filled"
                    size="small"
                    label={tr("common.refresh")}
                    accessibilityLabel={tr("library.refresh_section_a11y")}
                    onPress={handleRefresh}
                  />
                </View>
              ) : null}
            </View>
          </Card>
        </View>
      );
    }

    const gap = gridGap();
    const metrics = boardMetrics?.();
    const colCount = Math.max(1, metrics?.columns ?? cols());
    const baseWidth = metrics && metrics.cellWidth > 0 ? metrics.cellWidth : isCompact() ? 150 : 186;
    const itemHeights = items.map((art) => {
      const ratio =
        art.width > 0 && art.height > 0
          ? Math.max(0.62, Math.min(0.88, art.width / art.height))
          : 0.72;
      const computedH = Math.round(baseWidth / ratio);
      const minH = isCompact() ? 148 : 188;
      const maxH = isCompact() ? 320 : 340;
      return Math.max(minH, Math.min(maxH, computedH));
    });
    const crossAxisExtent =
      metrics && metrics.cellWidth > 0
        ? metrics.cellWidth * colCount + gap * (colCount - 1)
        : baseWidth * colCount + gap * (colCount - 1);
    const packed = packGridSlots({
      crossAxisCellCounts: items.map(() => 1),
      mainAxisExtents: itemHeights,
      crossAxisCount: colCount,
      crossAxisExtent,
      crossAxisSpacing: gap,
      mainAxisSpacing: gap,
    });
    const columns: {
      readonly art: LibraryArtworkItem;
      readonly index: number;
      readonly height: number;
      readonly offset: number;
    }[][] = Array.from({ length: colCount }, () => []);
    for (let i = 0; i < items.length; i++) {
      const slot = packed.slots[i];
      const colIdx = Math.max(0, Math.min(colCount - 1, slot?.crossAxisIndex ?? i % colCount));
      columns[colIdx].push({
        art: items[i],
        index: i,
        height: itemHeights[i],
        offset: slot?.mainAxisOffset ?? 0,
      });
    }
    for (const col of columns) col.sort((a, b) => a.offset - b.offset);

    const storeForCard = props.sharedStore as FreyaSharedStore | undefined;
    const canUseConfiguredCard = Boolean(
      storeForCard &&
        typeof (storeForCard as Partial<FreyaSharedStore>).boolValue === "function" &&
        !selecting() &&
        !opts?.allowRemoveKeep,
    );

    const renderCard = ({ art, index, height }: typeof columns[number][number]) => {
      const bookmarkedNow = sharedBookmarkedSet()
        ? sharedBookmarkedSet()!.has(art.id) || (art.isBookmarked && !removedSet().has(art.id))
        : !removedSet().has(art.id);
      if (canUseConfiguredCard && storeForCard) {
        return (
          <View testID={`lib-card-${art.id}`}>
            <ConfiguredArtworkCard
              store={storeForCard}
              artwork={{
                id: art.id,
                illustId: art.illustId,
                title: art.title,
                artistName: art.artistName,
                authorId: art.authorId,
                artistRelation: art.artistRelation === "followed" || art.authorFollowed ? "followed" : "neutral",
                bookmarkCount: art.bookmarkCount,
                cover: art.cover,
                previewUrl: art.previewUrl,
                pageCount: art.pageCount,
                hasSeries: art.hasSeries,
                isR18: art.isR18,
                isAi: art.isAi,
                tags: art.tags,
                width: art.width,
                height: art.height,
                sourceLabel: art.sourceLabel,
              }}
              width={baseWidth}
              height={height}
              bookmarked={() =>
                sharedBookmarkedSet()
                  ? sharedBookmarkedSet()!.has(art.id) || (art.isBookmarked && !removedSet().has(art.id))
                  : !removedSet().has(art.id)
              }
              onToggleBookmark={() => toggleBookmarkItem(art)}
              onOpenDetail={() => {
                highlightedId.set(art.id);
                props.onOpenDetail?.(art);
              }}
              onOpenReader={props.onOpenReader ? (page) => props.onOpenReader?.(art, page) : undefined}
              showHoverReaderButton={Boolean(props.onOpenReader)}
              onOpenArtist={
                props.onOpenArtist
                  ? () => props.onOpenArtist?.(art.authorId, art.artistName)
                  : undefined
              }
              onTagPress={props.onOpenTagSearch}
            />
          </View>
        );
      }
      return (
        <LibraryArtworkCard
          artwork={art}
          index={index}
          radius={cardRadius()}
          heightOverride={height}
          isSelected={selectedSet().has(art.id)}
          isHighlighted={highlightedId() === art.id && !selecting()}
          selecting={selecting()}
          isKept={keptSet().has(art.id)}
          isBookmarked={bookmarkedNow}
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
      );
    };

    return (
      <View style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap: 12 }}>
        <View class="flex-row items-start" style={{ gap }}>
          {columns.map((colItems) => (
            <List
              viewport="parent"
              each={colItems}
              keyExtractor={(slot) => slot.art.id}
              estimatedItemSize={colItems.length
                ? Math.round(colItems.reduce((sum, slot) => sum + slot.height, 0) / colItems.length)
                : baseWidth}
              style={{ flex: 1, minWidth: 0 }}
              contentStyle={{ gap }}
            >
              {(slot) => <View>{renderCard(slot())}</View>}
            </List>
          ))}
        </View>
        {hasMore?.() && onLoadMore ? (
          <View class="items-center" style={{ paddingTop: 4 }}>
            <Button
              testID="ptilo_mirror_more"
              variant="tonal"
              size="small"
              label={loadingMore?.() ? "加载中..." : "加载更多"}
              disabled={Boolean(loadingMore?.())}
              onPress={onLoadMore}
            />
          </View>
        ) : null}
      </View>
    );
  };

  return {
    renderLeftRail,
    renderSectionSwitcher,
    renderHeader,
    renderFilterChipStrip,
    renderTagFilterBar,
    renderBatchToolbar,
    renderMasonryGrid,
  };
}
