/**
 * Extracted chrome & bookmark view builders for `PtiloLibraryPage`
 * ([V29-R178-HEL-SPLIT-PG-LIB]).
 * Keeps `PtiloLibraryPage.tsx` strictly < 450 lines with zero API/export changes.
 */

import { computed, List, Scroll, Text, View } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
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
  ARROW_BACK as CHEVRON_LEFT,
  AUTO_AWESOME,
  BOOKMARK,
  CHECK,
  CHEVRON_RIGHT as KEYBOARD_ARROW_DOWN,
  EXPLORE as LEFT_PANEL_OPEN,
  REFRESH,
  SETTINGS,
  TUNE as SORT,
  TUNE,
  TUNE as FILTER_LIST,
} from "nsh-m3/icons/rounded";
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

// `nsh-m3/icons/rounded-filled` is avoided to keep icon imports consistent
// with `nsh-m3/icons/rounded` across all workbench pages and prevent TS2307.
const AUTO_AWESOME_FILLED = AUTO_AWESOME;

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

  // Connected 5-section switcher using `nsh-m3` ButtonGroup + ButtonGroupItem
  const renderSectionSwitcher = (compact: boolean) => (
    <View
      accessibilityLabel={tr("library.section_switcher_a11y")}
      style={{
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderRadius: 999,
        padding: 2,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
        {SECTION_META.map((sec) => {
          const isSel = activeSection() === sec.id;
          return (
            <ButtonGroupItem
              testID={`lib-sec-${sec.id}`}
              label=""
              accessibilityLabel={tr(isSel ? "library.section_tab_selected_a11y" : "library.section_tab_a11y", { label: sec.shortLabel })}
              accessibilityState={{ selected: isSel }}
              selected={isSel}
              leadingIcon={
                <Icon
                  source={isSel ? sec.iconFilled : sec.icon}
                  size={compact ? 14 : 16}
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
  const chrome = SiteChrome();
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
    actions.push({
      id: "settings",
      testID: "lib-header-settings-btn",
      label: tr("common.settings"),
      defaultPlacement: "visible",
      onPress: canOpenSettings ? handleOpenSettings : undefined,
      renderIcon: () => <Icon source={SETTINGS} size={15} />,
    });
    if (props.onRefresh) {
      actions.push({
        id: "refresh",
        label: tr("common.refresh"),
        defaultPlacement: "hidden",
        onPress: () => props.onRefresh?.(activeSection()),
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
        showCustomizeInOverflow={false}
        actions={actions}
      />
    );
  };

  const renderHeader = () => {
    const meta = activeMeta();
    if (isCompact()) {
      return (
        <View style={{ paddingHorizontal: padH(), paddingTop: contentPadTop(), paddingBottom: 4, gap: 4 }}>
          <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
            <View class="flex-row items-center" style={{ gap: 6, flex: 1, minWidth: 0 }}>
              {props.onBack ? (
                <IconButton accessibilityLabel={tr("common.back")} variant="tonal" size="extraSmall" onPress={props.onBack}>
                  <Icon source={CHEVRON_LEFT} size={15} />
                </IconButton>
              ) : null}
              <SiteTitleWorkspaceAnchor class="flex-row items-center" style={{ gap: 6, minWidth: 0, flexShrink: 1 }}>
                <Text class="text-[17px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
                  {tr("library.header_bookmarks")}
                </Text>
              </SiteTitleWorkspaceAnchor>
            </View>
            <View class="flex-row items-center" style={{ gap: 4, flexShrink: 0 }}>
              {renderCompactBrandTopBarActions()}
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
      <View class="flex-row items-center justify-between" style={{ paddingHorizontal: padH(), paddingTop: 14, paddingBottom: 14, gap: 8 }}>
        <View class="flex-row items-center" style={{ gap: 8, flexShrink: 1, minWidth: 0 }}>
          <IconButton accessibilityLabel={tr("common.back")} variant="tonal" size="extraSmall" onPress={props.onBack}>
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
      <View class="flex-row flex-wrap items-center" style={{ paddingHorizontal: padH(), marginTop: compact ? 2 : 4, marginBottom: compact ? 8 : 16, gap: compact ? 6 : 8 }}>
        <Chip
          testID="lib-site-lock-pill"
          variant="filter"
          label={compact ? siteName() : tr("library.only_site", { site: siteName() })}
          accessibilityLabel={tr(lockToActiveSite() ? "library.only_site_locked_a11y" : "library.only_site_toggle_a11y", { site: siteName() })}
          accessibilityState={{ selected: lockToActiveSite() }}
          selected={lockToActiveSite()}
          leadingIcon={<Icon source={FILTER_LIST} size={14} />}
          onPress={() => lockToActiveSite.set(!lockToActiveSite())}
        />
        <Chip
          testID="lib-tags-chip"
          variant="filter"
          label={tr("library.filter")}
          accessibilityLabel={tr(showTagFilterBar() ? "library.tag_filter_collapse_a11y" : "library.tag_filter_expand_a11y")}
          accessibilityState={{ selected: showTagFilterBar(), expanded: showTagFilterBar() }}
          selected={showTagFilterBar()}
          leadingIcon={<Icon source={TUNE} size={14} />}
          onPress={() => showTagFilterBar.set(!showTagFilterBar())}
        />
        <Chip
          testID="lib-sort-chip"
          variant="assist"
          label={tr("library.sort")}
          accessibilityLabel={tr("library.sort_toggle_a11y", { sort: SORT_LABELS[sortKey()] })}
          leadingIcon={<Icon source={SORT} size={14} />}
          trailingIcon={<Icon source={KEYBOARD_ARROW_DOWN} size={14} />}
          onPress={cycleSort}
        />
        <Chip
          testID="lib-select-mode-btn"
          variant="filter"
          label={selecting() ? tr("library.selected_short", { count: selCount }) : tr("library.multi_select")}
          accessibilityLabel={selecting() ? tr("library.multi_select_exit_a11y", { count: selCount }) : tr("library.multi_select_enter_a11y")}
          accessibilityState={{ selected: selecting() }}
          selected={selecting()}
          leadingIcon={<Icon source={CHECK} size={14} />}
          onPress={() => { selecting.set(!selecting()); selectedIds.set([]); }}
        />
        <Button
          testID="lib-organize-btn"
          variant="tonal"
          size="extraSmall"
          label={tr("library.organize_bookmarks_tags")}
          accessibilityLabel={tr(showOrganizeDrawer() ? "library.organize_collapse_a11y" : "library.organize_expand_a11y")}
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
        accessibilityLabel={tr("library.filter_by_tag_a11y", { count: tags.length })}
        style={{ marginHorizontal: padH(), marginBottom: 8, borderColor: theme().colors.outlineVariant }}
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
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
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
          accessibilityLabel={tr(hasFilter ? "library.empty_filtered_a11y" : "library.empty_no_data_a11y", { title: emptyTitle })}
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
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant, textAlign: "center" }}>{tr(hasFilter ? "library.empty_filtered_hint" : "library.empty_no_data_hint")}</Text>
            {hasFilter ? (
              <View style={{ marginTop: 4, flexShrink: 0 }}>
                <Button testID="lib-empty-reset-btn" variant="tonal" size="extraSmall" label={tr("library.curation_clear_filters")} accessibilityLabel={tr("library.clear_search_tag_a11y")} onPress={() => { searchQuery.set(""); selectedTag.set(null); }} />
              </View>
            ) : props.onRefresh ? (
              <View style={{ marginTop: 4, flexShrink: 0 }}>
                <Button testID="lib-empty-refresh-btn" variant="outlined" size="extraSmall" label={tr("common.refresh")} accessibilityLabel={tr("library.refresh_section_a11y")} onPress={() => props.onRefresh?.(activeSection())} />
              </View>
            ) : null}
          </View>
        </Card>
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
      const computed = Math.round(baseWidth / ratio);
      const minH = isCompact() ? 148 : 188;
      const maxH = isCompact() ? 320 : 340;
      return Math.max(minH, Math.min(maxH, computed));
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
    const renderCard = ({ art, index, height }: typeof columns[number][number]) => (
      <LibraryArtworkCard
        artwork={art}
        index={index}
        radius={cardRadius()}
        heightOverride={height}
        isSelected={selectedSet().has(art.id)}
        isHighlighted={highlightedId() === art.id && !selecting()}
        selecting={selecting()}
        isKept={keptSet().has(art.id)}
        isBookmarked={!removedSet().has(art.id)}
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

    return (
      <View class="flex-row items-start" style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap }}>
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
