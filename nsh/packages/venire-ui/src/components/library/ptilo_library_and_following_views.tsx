/**
 * Real NSH TSX port of `ptilo_library_and_following_views.dart`.
 * Main Library workspace supporting section switching (0..9), layout toggle,
 * search bar, sort selector, tag filter chips, select mode, and masonry/stream grid.
 */

import { ScrollView, Text, TextInput, View } from "nsh";
import { Button, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloFeedLayoutMode } from "../discover/ptilo_masonry_grid";
import type { PtiloFeedArtworkItem } from "../discover/ptilo_artwork_feed";
import {
  Tree__PtiloLibraryFilterAndGrid__buildLibrarySelectionBar,
  Tree__PtiloLibraryFilterAndGrid__buildLibrarySelectToggleButton,
  Tree__PtiloLibraryFilterAndGrid__buildMasonrySliverSection,
} from "./ptilo_library_filter_and_grid.gen";

export type LibrarySectionId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type LibrarySortOrder = "recent" | "popularity" | "name";

export interface LibrarySectionOption {
  readonly id: LibrarySectionId;
  readonly label: string;
}

export interface LibraryLayoutButtonProps {
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly onToggle: () => void;
}

export interface PtiloLibraryViewProps {
  readonly activeSection: LibrarySectionId;
  readonly sections?: readonly LibrarySectionOption[];
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly containerWidth?: number;
  readonly searchQuery: string;
  readonly sortOrder: LibrarySortOrder;
  readonly tags?: readonly string[];
  readonly selectedTag?: string | null;
  readonly selectMode?: boolean;
  readonly selectedIds?: readonly string[];
  readonly countLabel?: string;
  readonly mirrorActionLabel?: string;
  readonly loadMoreLabel?: string;
  readonly hasMore?: boolean;
  readonly items: readonly PtiloFeedArtworkItem[];
  readonly onSelectSection: (section: LibrarySectionId) => void;
  readonly onToggleLayoutMode: () => void;
  readonly onChangeSearch: (query: string) => void;
  readonly onChangeSort: (sort: LibrarySortOrder) => void;
  readonly onSelectTag?: (tag: string | null) => void;
  readonly onToggleSelectMode?: () => void;
  readonly onSelectAll?: () => void;
  readonly onClearSelection?: () => void;
  readonly onDownloadAll?: () => void;
  readonly onMirrorAction?: () => void;
  readonly onOpenFilter?: () => void;
  readonly onResetFilters?: () => void;
  readonly onOpenArtwork: (id: string) => void;
  readonly onToggleSelectArtwork?: (id: string) => void;
  readonly onRemoveArtwork?: (id: string) => void;
  readonly onLoadMore?: () => void;
}

const DEFAULT_SECTIONS: readonly LibrarySectionOption[] = [
  { id: 0, label: "云端书签" },
  { id: 1, label: "本地留存" },
  { id: 2, label: "稍后再看" },
  { id: 3, label: "浏览历史" },
  { id: 4, label: "屏蔽管理" },
  { id: 5, label: "官方收藏" },
  { id: 6, label: "小说书库" },
  { id: 7, label: "推荐池" },
  { id: 8, label: "R-18" },
  { id: 9, label: "本地镜像" },
];

const SORT_OPTIONS: readonly { readonly value: LibrarySortOrder; readonly label: string }[] = [
  { value: "recent", label: "最新" },
  { value: "popularity", label: "热度" },
  { value: "name", label: "名称" },
];

export function Tree__PtiloLibraryViewState__buildLayoutButton(
  props: LibraryLayoutButtonProps,
) {
  const theme = useVenireExpressiveTheme();
  const isMasonry = props.layoutMode === "masonry";
  return (
    <IconButton
      testID="library_layout_mode_toggle"
      variant="tonal"
      size="small"
      accessibilityLabel={isMasonry ? "切换为信息流" : "切换为瀑布流"}
      onPress={props.onToggle}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "700",
          color: theme().colors.onSecondaryContainer,
        }}
      >
        {isMasonry ? "≡" : "⊞"}
      </Text>
    </IconButton>
  );
}

export function Tree__PtiloLibraryViewState__buildContent(
  props: PtiloLibraryViewProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const sections = props.sections ?? DEFAULT_SECTIONS;
  const activeOption = sections.find((s) => s.id === props.activeSection) ?? DEFAULT_SECTIONS[0];
  const tags = props.tags ?? [];
  const selectedIds = props.selectedIds ?? [];
  const countText = props.countLabel ?? `${props.items.length}`;

  return (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 96,
        gap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ fontSize: 20, fontWeight: "700", color: colors.onSurface }}>
          {activeOption.label}
        </Text>
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 999,
            backgroundColor: colors.secondaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: colors.onSecondaryContainer,
            }}
          >
            {countText}
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        <If when={Boolean(props.onOpenFilter)}>
          <Button
            variant="tonal"
            size="small"
            label="筛选"
            onPress={() => props.onOpenFilter?.()}
          />
        </If>
        <If when={Boolean(props.onDownloadAll && props.items.length > 0)}>
          <Button
            variant="tonal"
            size="small"
            label="全部下载"
            onPress={() => props.onDownloadAll?.()}
          />
        </If>
        <Tree__PtiloLibraryViewState__buildLayoutButton
          layoutMode={props.layoutMode}
          onToggle={props.onToggleLayoutMode}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ flexDirection: "row", alignItems: "center", gap: 6 }}
      >
        <Each of={sections} key={(section) => `${section.id}`}>
          {(section) => {
            const active = props.activeSection === section().id;
            return (
              <View
                role="button"
                accessibilityLabel={section().label}
                onPress={() => props.onSelectSection(section().id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: active
                    ? colors.primaryContainer
                    : colors.surfaceContainerHigh,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.outlineVariant,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: active ? "700" : "500",
                    color: active ? colors.onPrimaryContainer : colors.onSurfaceVariant,
                  }}
                >
                  {section().label}
                </Text>
              </View>
            );
          }}
        </Each>
      </ScrollView>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <Tree__PtiloLibraryFilterAndGrid__buildLibrarySelectToggleButton
          visible={Boolean(props.onToggleSelectMode)}
          selected={Boolean(props.selectMode)}
          onToggle={() => props.onToggleSelectMode?.()}
        />

        <If when={Boolean(props.onMirrorAction)}>
          <Button
            variant="tonal"
            size="small"
            label={props.mirrorActionLabel ?? "镜像同步"}
            onPress={() => props.onMirrorAction?.()}
          />
        </If>

        <Each of={SORT_OPTIONS} key={(opt) => opt.value}>
          {(opt) => {
            const active = props.sortOrder === opt().value;
            return (
              <View
                role="button"
                accessibilityLabel={opt().label}
                onPress={() => props.onChangeSort(opt().value)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: active
                    ? colors.secondaryContainer
                    : colors.surfaceContainerHigh,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: active ? "700" : "500",
                    color: active ? colors.onSecondaryContainer : colors.onSurfaceVariant,
                  }}
                >
                  {opt().label}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>

      <If when={Boolean(props.selectMode)}>
        <Tree__PtiloLibraryFilterAndGrid__buildLibrarySelectionBar
          selectedCount={selectedIds.length}
          totalCount={props.items.length}
          onSelectAll={props.onSelectAll}
          onClearSelection={props.onClearSelection}
          onExit={() => props.onToggleSelectMode?.()}
        />
      </If>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderRadius: 999,
          paddingHorizontal: 12,
          backgroundColor: colors.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        }}
      >
        <TextInput
          value={props.searchQuery}
          placeholder={`搜索${activeOption.label}`}
          onChangeText={props.onChangeSearch}
          style={{
            flex: 1,
            height: 36,
            fontSize: 13,
            color: colors.onSurface,
          }}
        />
      </View>

      <If when={tags.length > 0}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            flexWrap: "wrap",
            columnGap: 6,
            rowGap: 6,
          }}
        >
          <View
            role="button"
            accessibilityLabel="全部标签"
            onPress={() => props.onSelectTag?.(null)}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor:
                props.selectedTag == null
                  ? colors.secondaryContainer
                  : colors.surfaceContainerHigh,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: props.selectedTag == null ? "700" : "500",
                color:
                  props.selectedTag == null
                    ? colors.onSecondaryContainer
                    : colors.onSurfaceVariant,
              }}
            >
              全部
            </Text>
          </View>
          <Each of={tags} key={(tag) => tag}>
            {(tag) => {
              const active = props.selectedTag === tag();
              return (
                <View
                  role="button"
                  accessibilityLabel={tag()}
                  onPress={() => props.onSelectTag?.(active ? null : tag())}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: active
                      ? colors.secondaryContainer
                      : colors.surfaceContainerHigh,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: active ? "700" : "500",
                      color: active ? colors.onSecondaryContainer : colors.onSurfaceVariant,
                    }}
                  >
                    {tag()}
                  </Text>
                </View>
              );
            }}
          </Each>
        </View>
      </If>

      <Tree__PtiloLibraryFilterAndGrid__buildMasonrySliverSection
        items={props.items}
        layoutMode={props.layoutMode}
        containerWidth={props.containerWidth}
        selectMode={props.selectMode}
        selectedIds={selectedIds}
        emptyTitle={`${activeOption.label}暂无内容`}
        emptySubtitle="调整筛选条件或刷新同步"
        onResetFilters={props.onResetFilters}
        onOpenArtwork={props.onOpenArtwork}
        onToggleSelectArtwork={props.onToggleSelectArtwork}
        onRemoveArtwork={props.onRemoveArtwork}
      />

      <If when={Boolean(props.hasMore && props.onLoadMore)}>
        <View style={{ alignItems: "center", justifyContent: "center", paddingTop: 8 }}>
          <Button
            variant="outlined"
            size="medium"
            label={props.loadMoreLabel ?? "加载更多"}
            onPress={() => props.onLoadMore?.()}
          />
        </View>
      </If>
    </ScrollView>
  );
}

export function Tree__PtiloLibraryViewState_build(props: PtiloLibraryViewProps) {
  return <Tree__PtiloLibraryViewState__buildContent {...props} />;
}
