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
        containerColor={theme().colors.surfaceContainerLow}
        style={{ marginHorizontal: padH(), marginBottom: compact ? 6 : 6 }}
      >
        <View style={{ paddingHorizontal: compact ? 8 : 12, paddingVertical: compact ? 8 : 8, gap: compact ? 5 : 6 }}>
          <View class="flex-row items-center justify-between" style={{ gap: compact ? 6 : 8 }}>
            <View class="flex-row items-center" style={{ gap: compact ? 6 : 8, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  testID="lib-restrict-public"
                  label={compact ? tr("library.restrict_public_short") : tr("library.restrict_public")}
                  accessibilityLabel={tr("library.restrict_public")}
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
                  label={compact ? tr("library.restrict_private_short") : tr("library.restrict_private")}
                  accessibilityLabel={tr("library.restrict_private")}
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
                  accessibilityLabel={useLocalMirror() ? tr("library.switch_to_online_a11y") : tr("library.switch_to_local_a11y")}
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
              {tr("library.last_synced", { time: st.lastSyncedText })}
            </Text>
          </View>

          <Divider />

          <View class="flex-row items-center" style={{ gap: compact ? 4 : 6 }}>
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
        containerColor={theme().colors.surfaceContainerLow}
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
    const groups = props.curationGroups ?? (props.useFixtures === true ? DEFAULT_GROUPS : []);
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
            variant="outlined"
            radius={18}
            containerColor={theme().colors.surfaceContainerLow}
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
              <Icon source={FOLDER_FILLED} size={32} color={theme().colors.onSurfaceVariant} />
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
                  containerColor={theme().colors.surfaceContainerLow}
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
    return (
      <View style={{ gap: 10 }}>
        <Card
          variant="outlined"
          radius={16}
          containerColor={theme().colors.surfaceContainerLow}
          style={{ marginHorizontal: padH() }}
        >
          <View style={{ padding: 12, gap: 8 }}>
            <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Icon source={BOX_FILLED} size={18} color={theme().colors.primary} />
                <Text class="text-[15px] font-bold" style={{ color: theme().colors.onSurface }}>
                  {tr("library.keep_title_count", { count: items.length })}
                </Text>
              </View>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  label={tr("library.keep_sort_recent")}
                  accessibilityLabel={tr("library.keep_sort_recent_a11y")}
                  accessibilityState={{ selected: keepSort() === "recent" }}
                  selected={keepSort() === "recent"}
                  onPress={() => keepSort.set("recent")}
                />
                <ButtonGroupItem
                  label={tr("library.keep_sort_oldest")}
                  accessibilityLabel={tr("library.keep_sort_oldest_a11y")}
                  accessibilityState={{ selected: keepSort() === "oldest" }}
                  selected={keepSort() === "oldest"}
                  onPress={() => keepSort.set("oldest")}
                />
                <ButtonGroupItem
                  label={tr("library.keep_sort_bookmarks")}
                  accessibilityLabel={tr("library.keep_sort_bookmarks_a11y")}
                  accessibilityState={{ selected: keepSort() === "bookmarks" }}
                  selected={keepSort() === "bookmarks"}
                  onPress={() => keepSort.set("bookmarks")}
                />
              </ButtonGroup>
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
