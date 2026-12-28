/**
 * Real NSH TSX port of `ptilo_bookmark_mirror_panel.dart`.
 * Local bookmark mirror & cross-source bookmark shelf with facet chips, search, and delete/open actions.
 */

import { Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, SearchBar } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface BookmarkMirrorFacet {
  readonly tag: string;
  readonly count: number;
}

export interface BookmarkMirrorItem {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly sourceId: string;
  readonly canonicalKey?: string;
}

export interface PtiloBookmarkMirrorSheetProps {
  readonly activeTab: 0 | 1;
  readonly query: string;
  readonly loading?: boolean;
  readonly mirrorCount: number;
  readonly activeFacetTag?: string | null;
  readonly facets: readonly BookmarkMirrorFacet[];
  readonly mirrorItems: readonly BookmarkMirrorItem[];
  readonly sourceBookmarks: readonly BookmarkMirrorItem[];
  readonly onSelectTab?: (tab: 0 | 1) => void;
  readonly onQueryChange?: (q: string) => void;
  readonly onSubmitQuery?: (q: string) => void;
  readonly onSelectFacet?: (tag: string | null) => void;
  readonly onRefresh?: () => void;
  readonly onOpenDetail?: (item: BookmarkMirrorItem) => void;
  readonly onRemoveSourceBookmark?: (item: BookmarkMirrorItem) => void;
  readonly onClose?: () => void;
}

export function Tree__PtiloBookmarkMirrorSheetState_build(
  props: PtiloBookmarkMirrorSheetProps,
) {
  const theme = useVenireExpressiveTheme();
  const activeItems =
    props.activeTab === 0 ? props.mirrorItems : props.sourceBookmarks;

  return (
    <View
      testID="ptilo_bookmark_mirror_sheet"
      style={{
        padding: 16,
        rowGap: 12,
        backgroundColor: theme().colors.surface,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "800",
              color: theme().colors.onSurface,
              textOverflow: "ellipsis",
            }}
          >
            本地书签镜像与跨源书架
          </Text>
          <Text
            style={{
              fontSize: 11.5,
              color: theme().colors.onSurfaceVariant,
              textOverflow: "ellipsis",
            }}
          >
            镜像索引 {props.mirrorCount} 件 · 跨源本地书签 {props.sourceBookmarks.length} 件
          </Text>
        </View>
        <View style={{ flexDirection: "row", columnGap: 6 }}>
          {props.onRefresh ? (
            <Button
              variant="tonal"
              size="extraSmall"
              label={props.loading ? "同步中..." : "刷新"}
              accessibilityLabel="刷新本地书签镜像"
              disabled={props.loading}
              onPress={props.onRefresh}
            />
          ) : null}
          {props.onClose ? (
            <Button
              variant="text"
              size="extraSmall"
              label="关闭"
              accessibilityLabel="关闭书签镜像面板"
              onPress={props.onClose}
            />
          ) : null}
        </View>
      </View>

      <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="书签镜像来源切换">
        <ButtonGroupItem
          label={`Pixiv 镜像 (${props.mirrorCount})`}
          selected={props.activeTab === 0}
          accessibilityLabel="查看 Pixiv 书签镜像"
          onPress={() => props.onSelectTab?.(0)}
        />
        <ButtonGroupItem
          label={`跨源书签 (${props.sourceBookmarks.length})`}
          selected={props.activeTab === 1}
          accessibilityLabel="查看跨源本地书签"
          onPress={() => props.onSelectTab?.(1)}
        />
      </ButtonGroup>

      <SearchBar
        value={props.query}
        size="compact"
        placeholder="在本地书签镜像中按标题 / 标签秒搜..."
        clearable={true}
        onChange={(e) => props.onQueryChange?.(e.value)}
        onSubmit={(e) => props.onSubmitQuery?.(e.value)}
        onClear={() => {
          props.onQueryChange?.("");
          props.onSubmitQuery?.("");
        }}
      />

      {props.activeTab === 0 && props.facets.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {props.facets.map((facet) => {
            const selected = props.activeFacetTag === facet.tag;
            return (
              <Chip
                key={facet.tag}
                variant="filter"
                selected={selected}
                label={`#${facet.tag} (${facet.count})`}
                accessibilityLabel={`筛选标签 ${facet.tag}`}
                onPress={() => props.onSelectFacet?.(selected ? null : facet.tag)}
              />
            );
          })}
        </View>
      ) : null}

      {activeItems.length === 0 ? (
        <Card
          variant="outlined"
          style={{
            padding: 20,
            borderRadius: 16,
            backgroundColor: theme().colors.surfaceContainerLow,
            borderColor: theme().colors.outlineVariant,
            alignItems: "center",
          }}
        >
          <Text style={{ fontSize: 12.5, color: theme().colors.onSurfaceVariant }}>
            {props.activeTab === 0
              ? "当前本地书签镜像为空或无匹配项"
              : "暂无跨源（Booru / Prisma）本地收藏"}
          </Text>
        </Card>
      ) : (
        <View style={{ flexDirection: "column", rowGap: 8 }}>
          {activeItems.map((item) => (
            <Card
              key={item.canonicalKey ?? `${item.sourceId}:${item.id}`}
              variant="outlined"
              onPress={() => props.onOpenDetail?.(item)}
              accessibilityLabel={`打开作品 ${item.title}`}
              style={{
                padding: 12,
                borderRadius: 14,
                backgroundColor: theme().colors.surfaceContainerLow,
                borderColor: theme().colors.outlineVariant,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                columnGap: 10,
              }}
            >
              <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.title}
                </Text>
                <Text
                  style={{
                    fontSize: 11.5,
                    color: theme().colors.onSurfaceVariant,
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.artistName} · {item.sourceId.toUpperCase()}
                </Text>
              </View>
              {props.activeTab === 1 && props.onRemoveSourceBookmark ? (
                <Button
                  variant="tonal"
                  size="extraSmall"
                  label="移除"
                  accessibilityLabel={`移除本地书签 ${item.title}`}
                  onPress={() => props.onRemoveSourceBookmark?.(item)}
                />
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </View>
  );
}

export function Tree_showPtiloBookmarkMirrorSheet(
  props: PtiloBookmarkMirrorSheetProps,
) {
  return <Tree__PtiloBookmarkMirrorSheetState_build {...props} />;
}
