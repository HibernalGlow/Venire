/**
 * Real NSH TSX port of `ptilo_keep_view.dart`.
 * Standalone Local Keep gallery with search bar, sort selector, site-scope lock,
 * multi-select mode, batch download action, and masonry/stream artwork feed.
 */

import { ScrollView, Text, TextInput, View } from "nsh";
import { Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloFeedLayoutMode } from "../discover/ptilo_masonry_grid";
import {
  Tree_buildPtiloArtworkFeedSliver,
  type PtiloFeedArtworkItem,
} from "../discover/ptilo_artwork_feed";

export type KeepSortOrder = "recent" | "oldest" | "bookmarks" | "rating";

export interface PtiloKeepViewProps {
  readonly title?: string;
  readonly countLabel?: string;
  readonly searchQuery: string;
  readonly sortOrder: KeepSortOrder;
  readonly siteScopeLabel?: string;
  readonly layoutMode?: PtiloFeedLayoutMode;
  readonly containerWidth?: number;
  readonly selectMode?: boolean;
  readonly selectedIds?: readonly string[];
  readonly items: readonly PtiloFeedArtworkItem[];
  readonly statusMessage?: string;
  readonly onChangeSearch: (query: string) => void;
  readonly onClearSearch?: () => void;
  readonly onChangeSort: (sort: KeepSortOrder) => void;
  readonly onToggleSelectMode?: () => void;
  readonly onSelectAll?: () => void;
  readonly onClearSelection?: () => void;
  readonly onDownloadAll?: () => void;
  readonly onOpenArtwork: (id: string) => void;
  readonly onToggleSelectArtwork?: (id: string) => void;
}

const KEEP_SORT_OPTIONS: readonly { readonly value: KeepSortOrder; readonly label: string }[] = [
  { value: "recent", label: "最新留存" },
  { value: "oldest", label: "最早留存" },
  { value: "bookmarks", label: "按热度" },
  { value: "rating", label: "评分" },
];

export function Tree__PtiloKeepViewState__buildContent(props: PtiloKeepViewProps) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const selectedIds = props.selectedIds ?? [];
  const hasSelection = selectedIds.length > 0;
  const countText = props.countLabel ?? `${props.items.length} 项`;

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
        <Text style={{ flex: 1, fontSize: 20, fontWeight: "700", color: colors.onSurface }}>
          {props.title ?? "本地留存"}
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
        <If when={Boolean(props.onDownloadAll && props.items.length > 0)}>
          <Button
            variant="tonal"
            size="small"
            label="全部下载"
            onPress={() => props.onDownloadAll?.()}
          />
        </If>
      </View>

      <If when={Boolean(props.statusMessage)}>
        <Card
          variant="filled"
          style={{
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: colors.primaryContainer,
          }}
        >
          <Text style={{ fontSize: 12, color: colors.onPrimaryContainer }}>
            {props.statusMessage ?? ""}
          </Text>
        </Card>
      </If>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={{
            flex: 1,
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
            placeholder="搜索留存标题、画师或标签"
            onChangeText={props.onChangeSearch}
            style={{
              flex: 1,
              height: 36,
              fontSize: 13,
              color: colors.onSurface,
            }}
          />
          <If when={props.searchQuery.length > 0}>
            <IconButton
              variant="standard"
              size="small"
              accessibilityLabel="清空搜索"
              onPress={() => {
                props.onClearSearch?.();
                props.onChangeSearch("");
              }}
            >
              <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>×</Text>
            </IconButton>
          </If>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <If when={Boolean(props.siteScopeLabel)}>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: colors.tertiaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: colors.onTertiaryContainer,
              }}
            >
              {props.siteScopeLabel ?? ""}
            </Text>
          </View>
        </If>

        <Each of={KEEP_SORT_OPTIONS} key={(opt) => opt.value}>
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
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.outlineVariant,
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

        <If when={Boolean(props.onToggleSelectMode)}>
          <View
            role="button"
            accessibilityLabel={props.selectMode ? "退出多选" : "批量选择"}
            onPress={() => props.onToggleSelectMode?.()}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: props.selectMode
                ? colors.primaryContainer
                : colors.surfaceContainerHigh,
              borderWidth: 1,
              borderColor: props.selectMode ? colors.primary : colors.outlineVariant,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: props.selectMode ? "700" : "500",
                color: props.selectMode ? colors.onPrimaryContainer : colors.onSurfaceVariant,
              }}
            >
              {props.selectMode ? "退出多选" : "多选"}
            </Text>
          </View>
        </If>
      </View>

      <If when={Boolean(props.selectMode)}>
        <Card
          variant="filled"
          style={{
            padding: 10,
            borderRadius: 12,
            backgroundColor: colors.secondaryContainer,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: colors.onSecondaryContainer }}>
            {hasSelection ? `已选择 ${selectedIds.length} 项` : "请选择作品"}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <If when={Boolean(props.onSelectAll)}>
              <Button
                variant="text"
                size="small"
                label="全选"
                onPress={() => props.onSelectAll?.()}
              />
            </If>
            <If when={Boolean(props.onClearSelection && hasSelection)}>
              <Button
                variant="text"
                size="small"
                label="清空"
                onPress={() => props.onClearSelection?.()}
              />
            </If>
          </View>
        </Card>
      </If>

      <If when={props.items.length === 0}>
        <Card
          variant="outlined"
          style={{
            padding: 28,
            borderRadius: 18,
            backgroundColor: colors.surfaceContainerLow,
            borderColor: colors.outlineVariant,
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: "700", color: colors.onSurface }}>
            {props.searchQuery.length > 0 ? "未找到匹配的留存作品" : "本地留存库为空"}
          </Text>
          <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>
            {props.searchQuery.length > 0
              ? "尝试更换关键词或清除搜索条件"
              : "在浏览作品时点击留存即可离线保存"}
          </Text>
          <If when={props.searchQuery.length > 0}>
            <Button
              variant="tonal"
              size="small"
              label="清除搜索"
              onPress={() => {
                props.onClearSearch?.();
                props.onChangeSearch("");
              }}
            />
          </If>
        </Card>
      </If>

      <If when={props.items.length > 0}>
        <Tree_buildPtiloArtworkFeedSliver
          items={props.items}
          layoutMode={props.layoutMode ?? "masonry"}
          width={props.containerWidth ?? 960}
          onOpenArtwork={(item) => {
            if (props.selectMode && props.onToggleSelectArtwork) {
              props.onToggleSelectArtwork(item.id);
              return;
            }
            props.onOpenArtwork(item.id);
          }}
        />
      </If>
    </ScrollView>
  );
}

export function Tree__PtiloKeepViewState_build(props: PtiloKeepViewProps) {
  return <Tree__PtiloKeepViewState__buildContent {...props} />;
}
