/**
 * Extracted secondary section parts (History & Cache/Site Tag panel) and shared
 * context types for `ptilo_library_page_sections.tsx`.
 * Keeps both modules cohesive and well below the 600-line ceiling.
 */

import { Text, View } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Icon,
  SearchBar,
} from "nsh-m3";
import {
  APPS as GRID_VIEW,
  CHEVRON_RIGHT,
  MORE_VERT as MENU,
  SCHEDULE as HISTORY,
} from "nsh-m3/icons/rounded";
import { resolveMeFallbackGradients } from "../../packages/venire-ui/src/components/me";
import {
  HISTORY_TIME_FILTERS,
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

export interface Sig<T> {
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
  mirrorBusy?: () => boolean;
  onMirrorRefresh?: () => void;
  liveCurationGroups?: () => readonly import("./PtiloLibraryPage").LibraryCurationGroup[];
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

export function createLibrarySecondarySectionParts(ctx: LibrarySectionCtx) {
  const {
    props,
    theme,
    isCompact,
    padH,
    contentPadBottom,
    mirrorStats,
    historySearch,
    historyTimeFilter,
    historyViewMode,
    localHistory,
    tagPanelMode,
    tagPanelSite,
    tagInput,
    allowRegexMode,
    filteredHistory,
    filteredSiteTags,
    handleAddTag,
    handleRemoveTag,
  } = ctx;

  // Section 4: History
  const renderHistorySection = () => {
    const items = filteredHistory();
    const trimmedHistorySearch = historySearch().trim();
    const activeTimeFilter = historyTimeFilter();
    const hasHistoryFilter = activeTimeFilter !== "all" || trimmedHistorySearch.length > 0;
    const isHistoryEmpty = items.length === 0 && !hasHistoryFilter;
    const clearHistoryLabel = isHistoryEmpty
      ? tr("library.history_clear_empty_a11y")
      : hasHistoryFilter
        ? tr("library.history_clear_filtered_a11y", { count: items.length })
        : tr("library.history_clear_all_a11y", { count: items.length });
    const emptyHistoryTitle =
      trimmedHistorySearch.length > 0
        ? tr("library.history_empty_search_title")
        : activeTimeFilter !== "all"
          ? tr("library.history_empty_time_title")
          : tr("library.history_empty_title");
    const emptyHistoryDesc =
      trimmedHistorySearch.length > 0
        ? tr("library.history_empty_search_desc")
        : activeTimeFilter !== "all"
          ? tr("library.history_empty_time_desc")
          : tr("library.history_empty_desc");
    const resetHistoryLabel =
      trimmedHistorySearch.length > 0 && activeTimeFilter !== "all"
        ? tr("library.curation_clear_filters")
        : trimmedHistorySearch.length > 0
          ? tr("library.history_clear_search")
          : tr("library.history_view_all_time");
    return (
      <View style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap: 10 }}>
        <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
          <View style={{ flex: 1, minWidth: 160 }}>
            <SearchBar
              testID="lib-history-search-input"
              accessibilityLabel={
                trimmedHistorySearch.length > 0
                  ? tr("library.history_search_active_a11y", { query: trimmedHistorySearch })
                  : tr("library.history_search_a11y")
              }
              size="compact"
              value={historySearch()}
              placeholder={tr(isCompact() ? "library.history_search_placeholder_compact" : "library.history_search_placeholder")}
              onChange={(e) => historySearch.set(e.value)}
              onClear={() => historySearch.set("")}
            />
          </View>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              label={tr("library.view_gallery")}
              accessibilityLabel={tr("library.view_gallery_a11y")}
              accessibilityState={{ selected: historyViewMode() === "grid" }}
              selected={historyViewMode() === "grid"}
              leadingIcon={<Icon source={GRID_VIEW} size={14} />}
              onPress={() => historyViewMode.set("grid")}
            />
            <ButtonGroupItem
              label={tr("library.view_list")}
              accessibilityLabel={tr("library.view_list_a11y")}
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
            label={tr("library.history_clear_btn")}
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
              accessibilityLabel={tr("library.history_time_filter_a11y", { label: tf.label })}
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
                    accessibilityLabel={tr("library.history_reset_filters_a11y")}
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
                    accessibilityLabel={tr("library.history_item_pages_a11y", { title: h.title, artist: h.authorName, pages: h.pageCount, time: formatVisitedLabel(h.visitedAtMs) })}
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
                  accessibilityLabel={tr("library.history_item_a11y", { title: h.title, artist: h.authorName, time: formatVisitedLabel(h.visitedAtMs) })}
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
            { label: tr("library.cache_stat_local_mirror"), value: tr("library.cache_count_unit", { count: st.totalCount }), sub: tr("library.cache_status_sub", { status: mirrorStatusLabel }) },
            { label: tr("library.cache_stat_cross_source"), value: tr("library.cache_count_unit", { count: st.crossSourceCount }), sub: "Danbooru / Gelbooru" },
            { label: tr("library.cache_stat_last_sync"), value: st.lastSyncedText, sub: tr("library.cache_sqlite_sub") },
          ].map((card) => (
            <Card
              variant="outlined"
              radius={16}
              containerColor="surfaceContainerLow"
              accessibilityLabel={tr("library.cache_card_a11y", { label: card.label, value: card.value, sub: card.sub })}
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
                  label={tr("library.tag_mode_favorite")}
                  accessibilityLabel={tr("library.tag_mode_favorite")}
                  accessibilityState={{ selected: tagPanelMode() === "favorite" }}
                  selected={tagPanelMode() === "favorite"}
                  onPress={() => tagPanelMode.set("favorite")}
                />
                <ButtonGroupItem
                  label={tr("library.tag_mode_muted")}
                  accessibilityLabel={tr("library.tag_mode_muted")}
                  accessibilityState={{ selected: tagPanelMode() === "muted" }}
                  selected={tagPanelMode() === "muted"}
                  onPress={() => tagPanelMode.set("muted")}
                />
                <ButtonGroupItem
                  label={tr("library.tag_mode_allowlist")}
                  accessibilityLabel={tr("library.tag_mode_allowlist")}
                  accessibilityState={{ selected: tagPanelMode() === "allowlist" }}
                  selected={tagPanelMode() === "allowlist"}
                  onPress={() => tagPanelMode.set("allowlist")}
                />
              </ButtonGroup>
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  label="Pixiv"
                  accessibilityLabel={tr("library.tag_site_pixiv_a11y")}
                  accessibilityState={{ selected: tagPanelSite() === "pixiv" }}
                  selected={tagPanelSite() === "pixiv"}
                  onPress={() => tagPanelSite.set("pixiv")}
                />
                <ButtonGroupItem
                  label="Danbooru"
                  accessibilityLabel={tr("library.tag_site_danbooru_a11y")}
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
                        ? tr("library.tag_input_regex_a11y")
                        : tr("library.tag_input_allow_a11y")
                      : tr("library.tag_input_default_a11y")
                  }
                  size="compact"
                  value={tagInput()}
                  placeholder={
                    tagPanelMode() === "allowlist"
                      ? allowRegexMode()
                        ? tr("library.tag_input_regex_ph")
                        : tr("library.tag_input_allow_ph")
                      : tr("library.tag_input_default_ph")
                  }
                  onChange={(e) => tagInput.set(e.value)}
                  onClear={() => tagInput.set("")}
                />
              </View>
              {tagPanelMode() === "allowlist" ? (
                <Chip
                  variant="filter"
                  label=".*"
                  accessibilityLabel={tr("library.tag_regex_toggle_a11y")}
                  accessibilityState={{ selected: allowRegexMode() }}
                  selected={allowRegexMode()}
                  onPress={() => allowRegexMode.set(!allowRegexMode())}
                />
              ) : null}
              <Button
                variant="filled"
                size="small"
                label={tr("library.tag_add")}
                accessibilityLabel={tr("library.tag_add_a11y")}
                onPress={handleAddTag}
              />
            </View>

            <View class="flex-row flex-wrap" style={{ gap: 6 }}>
              {tags.length === 0 ? (
                <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {tr("library.tag_empty_category")}
                </Text>
              ) : (
                tags.map((entry) => (
                  <Chip
                    variant="input"
                    label={entry.isRegex ? `/${entry.tag}/` : entry.tag}
                    accessibilityLabel={tr(entry.isRegex ? "library.tag_regex_chip_a11y" : "library.tag_chip_a11y", { tag: entry.tag })}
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
    renderHistorySection,
    renderCacheSection,
  };
}
