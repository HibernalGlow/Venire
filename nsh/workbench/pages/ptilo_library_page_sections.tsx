/**
 * Extracted secondary sections & mirror control card for `PtiloLibraryPage`.
 * Keeps `PtiloLibraryPage.tsx` strictly <= 1,000 lines ([V28-IMPL-NSH9-ME-DECOMPOSE-R43]).
 * History & Cache/Site Tag panel extracted to `ptilo_library_page_sections_parts.tsx`
 * ([V29-R176-HEL-SPLIT-LIB-SEC]) to keep both modules well below 600 lines.
 */

import { Text, View } from "nsh";
import {
  Button,
  Card,
  Chip,
  CircularProgressIndicator,
  Icon,
  IconButton,
  SearchBar,
} from "nsh-m3";
import {
  AUTO_AWESOME as ADD,
  CLOSE,
  LAYERS as FOLDER,
  REFRESH,
} from "nsh-m3/icons/rounded";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipseButtons";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  resolveMeFallbackGradients,
  truncateMeLabel,
} from "../../packages/venire-ui/src/components/me";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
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

export function createLibraryExtractedSections(ctx: LibrarySectionCtx) {
  const {
    props,
    theme,
    isCompact,
    padH,
    contentPadBottom,
    mirrorStats,
    mirrorStatusText,
    mirrorBusy,
    onMirrorRefresh,
    liveCurationGroups,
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
    const busy = Boolean(mirrorBusy?.() || st.status === "SYNCING");
    const isPublic = restrictMode() === "public";
    const handleRefresh = () => {
      if (onMirrorRefresh) onMirrorRefresh();
      else props.onRefresh?.(activeSection());
    };
    return (
      <Card
        variant="filled"
        radius={18}
        containerColor="surfaceContainerLow"
        style={{ marginHorizontal: padH(), marginBottom: compact ? 6 : 8 }}
      >
        <View
          style={{
            paddingHorizontal: compact ? 10 : 12,
            paddingVertical: compact ? 8 : 10,
            gap: compact ? 6 : 8,
          }}
        >
          {/* Row 1: Superellipse [公开收藏 | 私密收藏] + status + 在线列表 + 30x30 tonal refresh */}
          <View class="flex-row items-center justify-between" style={{ gap: compact ? 6 : 10 }}>
            <View class="flex-row items-center" style={{ gap: compact ? 8 : 10, flex: 1, minWidth: 0 }}>
              <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
                <VenireSuperellipseConnectedItem
                  testID="lib-restrict-public"
                  index={0}
                  count={2}
                  size={compact ? 30 : 32}
                  outerRadius={16}
                  innerRadius={6}
                  selectedRadius={14}
                  selected={isPublic}
                  label={compact ? tr("library.restrict_public_short") : tr("library.restrict_public")}
                  accessibilityLabel={tr("library.restrict_public")}
                  fillColor={isPublic ? theme().colors.primaryContainer : theme().colors.surfaceContainerHigh}
                  textColor={isPublic ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant}
                  onPress={() => {
                    restrictMode.set("public");
                    selecting.set(false);
                    selectedIds.set([]);
                  }}
                />
                <VenireSuperellipseConnectedItem
                  testID="lib-restrict-private"
                  index={1}
                  count={2}
                  size={compact ? 30 : 32}
                  outerRadius={16}
                  innerRadius={6}
                  selectedRadius={14}
                  selected={!isPublic}
                  label={compact ? tr("library.restrict_private_short") : tr("library.restrict_private")}
                  accessibilityLabel={tr("library.restrict_private")}
                  fillColor={!isPublic ? theme().colors.primaryContainer : theme().colors.surfaceContainerHigh}
                  textColor={!isPublic ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant}
                  onPress={() => {
                    restrictMode.set("private");
                    selecting.set(false);
                    selectedIds.set([]);
                  }}
                />
              </VenireSuperellipseConnectedGroup>
              {!compact ? (
                <Text
                  class="text-[12px] font-semibold truncate"
                  style={{ color: theme().colors.onSurfaceVariant, flex: 1, minWidth: 0 }}
                >
                  {mirrorStatusText()}
                </Text>
              ) : null}
            </View>

            <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
              {compact ? (
                <IconButton
                  testID="lib-toggle-local"
                  accessibilityLabel={useLocalMirror() ? tr("library.switch_to_online_a11y") : tr("library.switch_to_local_a11y")}
                  accessibilityState={{ selected: useLocalMirror() }}
                  variant="text"
                  size="extraSmall"
                  onPress={() => useLocalMirror.set(!useLocalMirror())}
                >
                  <VenireGlyph
                    name={useLocalMirror() ? "cloudDone" : "cloud"}
                    size={16}
                    color={() => theme().colors.onSurfaceVariant}
                  />
                </IconButton>
              ) : (
                <Button
                  testID="lib-toggle-local"
                  accessibilityLabel={useLocalMirror() ? tr("library.switch_to_online_a11y") : tr("library.switch_to_local_a11y")}
                  accessibilityState={{ selected: useLocalMirror() }}
                  variant="text"
                  size="extraSmall"
                  label={useLocalMirror() ? tr("library.online_list") : tr("library.local_mirror")}
                  onPress={() => useLocalMirror.set(!useLocalMirror())}
                />
              )}
              <IconButton
                testID="lib-refresh-btn"
                accessibilityLabel={tr("library.refresh_a11y")}
                variant="tonal"
                size="extraSmall"
                style={{ width: 30, height: 30, borderRadius: 15 }}
                onPress={handleRefresh}
              >
                <VenireGlyph
                  name="refresh"
                  size={15}
                  color={() => theme().colors.onSecondaryContainer}
                />
              </IconButton>
            </View>
          </View>

          {/* Row 2: Last synced caption + 2px progress bar when syncing */}
          <View style={{ gap: 4 }}>
            {compact ? (
              <Text class="text-[11.5px] font-semibold truncate" style={{ color: theme().colors.onSurfaceVariant }}>
                {mirrorStatusText()}
              </Text>
            ) : null}
            <Text class="text-[10.5px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {tr("library.last_synced", { time: st.lastSyncedText })}
            </Text>
            {busy ? (
              <View
                style={{
                  height: 2,
                  borderRadius: 1,
                  backgroundColor: theme().colors.surfaceContainerHighest,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    width: "45%",
                    height: 2,
                    borderRadius: 1,
                    backgroundColor: theme().colors.primary,
                  }}
                />
              </View>
            ) : null}
          </View>

          {/* Row 3: Search bar + Outlined sort pill + Tonal tag filter button */}
          <View class="flex-row items-center" style={{ gap: compact ? 6 : 8 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <SearchBar
                testID="lib-search-input"
                accessibilityLabel={tr("library.search_bookmarks_a11y")}
                size="compact"
                value={searchQuery()}
                placeholder={compact ? tr("library.search_bookmarks_placeholder_compact") : tr("library.search_bookmarks_placeholder")}
                onChange={(e) => searchQuery.set(e.value)}
                onClear={() => searchQuery.set("")}
              />
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button
                testID="lib-sort-pill"
                accessibilityLabel={tr("library.sort_toggle_a11y", { sort: SORT_LABELS[sortKey()] })}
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
                    ? tr("library.tag_filter_selected_a11y", { tag: selectedTag()! })
                    : tr("library.tag_filter_toggle_a11y")
                }
                accessibilityState={{
                  expanded: showTagFilterBar(),
                  selected: selectedTag() !== null,
                }}
                variant={showTagFilterBar() ? "filled" : "tonal"}
                size="extraSmall"
                label={selectedTag() ? `#${truncateMeLabel(selectedTag()!, compact ? 8 : 12)}` : tr("common.all")}
                leadingIcon={
                  compact ? undefined : (
                    <VenireGlyph
                      name="sliders"
                      size={14}
                      color={() =>
                        showTagFilterBar()
                          ? theme().colors.onPrimary
                          : theme().colors.onSecondaryContainer
                      }
                    />
                  )
                }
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
    const onRetry = props.onRetry ?? onMirrorRefresh ?? props.onRefresh;
    return (
      <Card
        testID={isLoading ? "lib-state-loading" : "lib-state-error"}
        variant="filled"
        radius={20}
        containerColor="surfaceContainerLow"
        accessibilityLabel={isLoading ? tr("library.loading_a11y") : tr("library.load_error_title")}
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
            <CircularProgressIndicator size={28} accessibilityLabel={tr("library.loading_indicator_a11y")} />
          ) : (
            <Icon source={CLOSE} size={32} color={theme().colors.error} />
          )}
          <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
            {isLoading ? tr("library.loading_title") : tr("library.load_error_title")}
          </Text>
          <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {isLoading
              ? tr("library.loading_subtitle")
              : (props.errorMessage?.trim() || tr("library.load_error_subtitle"))}
          </Text>
          {!isLoading && onRetry ? (
            <View style={{ marginTop: 4, flexShrink: 0 }}>
              <Button
                testID="lib-state-retry-btn"
                variant="filled"
                size="extraSmall"
                label={tr("common.retry")}
                accessibilityLabel={tr("library.retry_a11y")}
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
    const liveGroups = liveCurationGroups?.();
    const groups =
      props.curationGroups ??
      (liveGroups && liveGroups.length > 0 ? liveGroups : null) ??
      (props.useFixtures === true ? DEFAULT_GROUPS : []);
    const folders = filteredFolders();
    const trimmedSearch = curationSearch().trim();
    const activeGroup = selectedGroupKey();
    const hasCurationFilter = trimmedSearch.length > 0 || activeGroup !== null;
    const activeGroupName =
      activeGroup === ""
        ? tr("library.curation_ungrouped")
        : groups.find((g) => g.groupKey === activeGroup)?.name;
    const handleCreateFolder = () => {
      const name = tr("library.curation_new_folder_name", { index: customFolders().length + 1 });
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
                  ? tr("library.curation_search_active_a11y", { query: trimmedSearch })
                  : tr("library.curation_search_a11y")
              }
              size="compact"
              value={curationSearch()}
              placeholder={isCompact() ? tr("library.curation_search_placeholder_compact") : tr("library.curation_search_placeholder")}
              onChange={(e) => curationSearch.set(e.value)}
              onClear={() => curationSearch.set("")}
            />
          </View>
          <Button
            testID="lib-curation-add-btn"
            accessibilityLabel={
              activeGroupName ? tr("library.curation_new_in_group_a11y", { group: activeGroupName }) : tr("library.curation_new_folder_a11y")
            }
            variant="filled"
            size="small"
            label={tr("library.curation_new_folder")}
            leadingIcon={<Icon source={ADD} size={16} />}
            onPress={handleCreateFolder}
          />
        </View>

        <View class="flex-row flex-wrap" style={{ gap: 6 }}>
          <Chip
            variant="filter"
            label={tr("common.all")}
            accessibilityLabel={tr("library.curation_group_all_a11y")}
            accessibilityState={{ selected: activeGroup === null }}
            selected={activeGroup === null}
            onPress={() => selectedGroupKey.set(null)}
          />
          <Chip
            variant="filter"
            label={tr("library.curation_ungrouped")}
            accessibilityLabel={tr("library.curation_group_ungrouped_a11y")}
            accessibilityState={{ selected: activeGroup === "" }}
            selected={activeGroup === ""}
            onPress={() => selectedGroupKey.set("")}
          />
          {groups.map((g) => (
            <Chip
              variant="filter"
              label={`${g.name} (${g.folderCount})`}
              accessibilityLabel={tr("library.curation_group_filter_a11y", { name: g.name, count: g.folderCount })}
              accessibilityState={{ selected: activeGroup === g.groupKey }}
              selected={activeGroup === g.groupKey}
              onPress={() => selectedGroupKey.set(g.groupKey)}
            />
          ))}
        </View>

        {folders.length === 0 ? (
          <Card
            testID="lib-curation-empty-card"
            variant="filled"
            radius={24}
            containerColor="surfaceContainerLow"
            accessibilityLabel={hasCurationFilter ? tr("library.curation_empty_filtered_title") : tr("library.curation_empty_title")}
          >
            <View
              class="items-center justify-center"
              style={{
                paddingHorizontal: isCompact() ? 16 : 24,
                paddingVertical: isCompact() ? 44 : 52,
                gap: isCompact() ? 10 : 8,
              }}
            >
              <VenireGlyph name="folder" size={32} color={() => theme().colors.onSurfaceVariant} />
              <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                {hasCurationFilter ? tr("library.curation_empty_filtered_title") : tr("library.curation_empty_title")}
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {hasCurationFilter
                  ? tr("library.curation_empty_filtered_hint")
                  : tr("library.curation_empty_hint")}
              </Text>
              <View style={{ marginTop: 4, flexShrink: 0 }}>
                {hasCurationFilter ? (
                  <Button
                    testID="lib-curation-empty-reset-btn"
                    variant="tonal"
                    size="extraSmall"
                    label={tr("library.curation_clear_filters")}
                    accessibilityLabel={tr("library.curation_clear_filters_a11y")}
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
                    label={tr("library.curation_new_folder")}
                    accessibilityLabel={
                      activeGroupName ? tr("library.curation_new_in_group_a11y", { group: activeGroupName }) : tr("library.curation_new_first_a11y")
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
                  accessibilityLabel={folder.isPinned ? tr("library.curation_folder_card_pinned_a11y", { name: folder.name, count: folder.itemCount }) : tr("library.curation_folder_card_a11y", { name: folder.name, count: folder.itemCount })}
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
                      {folder.isPinned ? tr("library.curation_folder_count_pinned", { count: folder.itemCount }) : tr("library.curation_folder_count", { count: folder.itemCount })}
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
    const sortOptions: readonly { readonly id: "recent" | "oldest" | "bookmarks"; readonly label: string; readonly a11y: string }[] = [
      { id: "recent", label: tr("library.keep_sort_recent"), a11y: tr("library.keep_sort_recent_a11y") },
      { id: "oldest", label: tr("library.keep_sort_oldest"), a11y: tr("library.keep_sort_oldest_a11y") },
      { id: "bookmarks", label: tr("library.keep_sort_bookmarks"), a11y: tr("library.keep_sort_bookmarks_a11y") },
    ];
    return (
      <View style={{ gap: 10 }}>
        <Card
          variant="filled"
          radius={18}
          containerColor="surfaceContainerLow"
          style={{ marginHorizontal: padH() }}
        >
          <View style={{ padding: 12, gap: 8 }}>
            <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <VenireGlyph name="box" size={18} color={() => theme().colors.primary} />
                <Text class="text-[15px] font-bold" style={{ color: theme().colors.onSurface }}>
                  {tr("library.keep_title_count", { count: items.length })}
                </Text>
              </View>
              <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
                {sortOptions.map((opt, idx) => {
                  const sel = keepSort() === opt.id;
                  return (
                    <VenireSuperellipseConnectedItem
                      index={idx}
                      count={sortOptions.length}
                      size={30}
                      outerRadius={15}
                      innerRadius={6}
                      selectedRadius={13}
                      selected={sel}
                      label={opt.label}
                      accessibilityLabel={opt.a11y}
                      fillColor={sel ? theme().colors.primaryContainer : theme().colors.surfaceContainerHigh}
                      textColor={sel ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant}
                      onPress={() => keepSort.set(opt.id)}
                    />
                  );
                })}
              </VenireSuperellipseConnectedGroup>
            </View>
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {tr("library.keep_description")}
            </Text>
          </View>
        </Card>
        {renderMasonryGrid(items, tr("library.keep_empty"), { allowRemoveKeep: true })}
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
