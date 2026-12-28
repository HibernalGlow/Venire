/**
 * Real NSH TSX port of `ptilo_library_filter_and_grid.dart`.
 * Library select-mode toggle button, batch selection bar, and masonry/stream grid section
 * with empty state reset action and optional item removal overlay callback.
 */

import { Text, View } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_PtiloSliverMasonryGrid_build,
  type PtiloFeedLayoutMode,
} from "../discover/ptilo_masonry_grid";
import {
  Tree_buildPtiloArtworkFeedSliver,
  type PtiloFeedArtworkItem,
} from "../discover/ptilo_artwork_feed";

export interface LibrarySelectToggleButtonProps {
  readonly visible?: boolean;
  readonly selected: boolean;
  readonly label?: string;
  readonly onToggle: () => void;
}

export interface LibrarySelectionBarProps {
  readonly selectedCount: number;
  readonly totalCount: number;
  readonly onSelectAll?: () => void;
  readonly onClearSelection?: () => void;
  readonly onExit?: () => void;
}

export interface LibraryMasonrySliverSectionProps {
  readonly items: readonly PtiloFeedArtworkItem[];
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly containerWidth?: number;
  readonly selectMode?: boolean;
  readonly selectedIds?: readonly string[];
  readonly emptyTitle?: string;
  readonly emptySubtitle?: string;
  readonly resetLabel?: string;
  readonly onResetFilters?: () => void;
  readonly onOpenArtwork: (id: string) => void;
  readonly onToggleSelectArtwork?: (id: string) => void;
  readonly onRemoveArtwork?: (id: string) => void;
}

export function Tree__PtiloLibraryFilterAndGrid__buildLibrarySelectToggleButton(
  props: LibrarySelectToggleButtonProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;

  if (props.visible === false) {
    return <View style={{ width: 0, height: 0 }} />;
  }

  const label = props.label ?? (props.selected ? "退出多选" : "批量选择");

  return (
    <View
      testID="library_select_mode_toggle"
      role="button"
      accessibilityLabel={label}
      onPress={props.onToggle}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: props.selected
          ? colors.primaryContainer
          : colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: props.selected ? colors.primary : colors.outlineVariant,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected ? colors.onPrimaryContainer : colors.onSurfaceVariant,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function Tree__PtiloLibraryFilterAndGrid__buildLibrarySelectionBar(
  props: LibrarySelectionBarProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;

  return (
    <Card
      variant="filled"
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: colors.secondaryContainer,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: "600",
          color: colors.onSecondaryContainer,
        }}
      >
        {`已选择 ${props.selectedCount} / ${props.totalCount}`}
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
        <If when={Boolean(props.onClearSelection && props.selectedCount > 0)}>
          <Button
            variant="text"
            size="small"
            label="清空"
            onPress={() => props.onClearSelection?.()}
          />
        </If>
        <If when={Boolean(props.onExit)}>
          <Button
            variant="tonal"
            size="small"
            label="完成"
            onPress={() => props.onExit?.()}
          />
        </If>
      </View>
    </Card>
  );
}

export function Tree__PtiloLibraryFilterAndGrid__buildMasonrySliverSection(
  props: LibraryMasonrySliverSectionProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;

  if (props.items.length === 0) {
    return (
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
          {props.emptyTitle ?? "暂无符合条件的作品"}
        </Text>
        <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>
          {props.emptySubtitle ?? "请尝试重置筛选或更换关键词"}
        </Text>
        <If when={Boolean(props.onResetFilters)}>
          <Button
            variant="tonal"
            size="small"
            label={props.resetLabel ?? "重置筛选"}
            onPress={() => props.onResetFilters?.()}
          />
        </If>
      </Card>
    );
  }

  const selectedSet = new Set(props.selectedIds ?? []);

  if (props.layoutMode === "masonry") {
    return (
      <Tree_PtiloSliverMasonryGrid_build
        items={props.items}
        width={props.containerWidth ?? 960}
        keyExtractor={(item) => item.id}
        renderItem={(item) => {
          const isSelected = selectedSet.has(item.id);
          return (
            <View style={{ position: "relative" }}>
              <Card
                variant="outlined"
                style={{
                  borderRadius: 14,
                  borderWidth: isSelected ? 2 : 1,
                  borderColor: isSelected ? colors.primary : colors.outlineVariant,
                  backgroundColor: colors.surfaceContainerLow,
                  padding: 10,
                  gap: 4,
                }}
              >
                <View
                  role="button"
                  accessibilityLabel={item.title}
                  onPress={() => {
                    if (props.selectMode && props.onToggleSelectArtwork) {
                      props.onToggleSelectArtwork(item.id);
                      return;
                    }
                    props.onOpenArtwork(item.id);
                  }}
                  style={{ gap: 2 }}
                >
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.onSurface }}>
                    {item.title}
                  </Text>
                  <If when={Boolean(item.authorName)}>
                    <Text style={{ fontSize: 11, color: colors.onSurfaceVariant }}>
                      {item.authorName ?? ""}
                    </Text>
                  </If>
                </View>
              </Card>

              <If when={Boolean(props.onRemoveArtwork)}>
                <View style={{ position: "absolute", top: 6, right: 6 }}>
                  <View
                    role="button"
                    accessibilityLabel={`移除 ${item.title}`}
                    onPress={() => props.onRemoveArtwork?.(item.id)}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      backgroundColor: colors.surfaceContainerHighest,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: colors.onSurface }}>
                      ×
                    </Text>
                  </View>
                </View>
              </If>
            </View>
          );
        }}
      />
    );
  }

  return (
    <Tree_buildPtiloArtworkFeedSliver
      items={props.items}
      layoutMode={props.layoutMode}
      width={props.containerWidth ?? 960}
      onOpenArtwork={(item) => {
        if (props.selectMode && props.onToggleSelectArtwork) {
          props.onToggleSelectArtwork(item.id);
          return;
        }
        props.onOpenArtwork(item.id);
      }}
    />
  );
}
