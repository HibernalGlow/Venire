/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_board_widgets.dart`.
 *
 * Search workspace board cards: card shell, search bar card, active filter chips bar,
 * preset chips/card, history pills/card, and favorite tag pills/card.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloBoardChipEntry {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
  readonly pinned?: boolean;
  readonly selected?: boolean;
}

export interface PtiloSearchWidgetCardShellProps {
  readonly title: string;
  readonly subtitle?: string | null;
  readonly trailing?: JSX.Element;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export interface PtiloSearchBarWidgetCardProps {
  readonly title?: string;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export interface PtiloActiveFilterChipsBarProps {
  readonly chips: readonly PtiloBoardChipEntry[];
  readonly onRemoveChip: (id: string) => void;
  readonly onClearAll?: () => void;
  readonly testID?: string;
}

export interface PtiloBoardChipCardProps {
  readonly title?: string;
  readonly items: readonly PtiloBoardChipEntry[];
  readonly onSelectItem: (item: PtiloBoardChipEntry) => void;
  readonly onRemoveItem?: (id: string) => void;
  readonly onClearAll?: () => void;
  readonly onAdd?: () => void;
  readonly testID?: string;
}

/** Shared rounded container shell for search dashboard widget cards. */
export function Tree_PtiloSearchWidgetCardShell_build(
  props: PtiloSearchWidgetCardShellProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_search_widget_card_shell"}
      style={{
        padding: 14,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            {props.title}
          </Text>
          {props.subtitle ? (
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {props.subtitle}
            </Text>
          ) : null}
        </View>
        {props.trailing ?? null}
      </View>

      {props.children ?? null}
    </View>
  );
}

/** Dashboard card wrapping the primary search bar. */
export function Tree_PtiloSearchBarWidgetCard_build(
  props: PtiloSearchBarWidgetCardProps,
): JSX.Element {
  return (
    <Tree_PtiloSearchWidgetCardShell_build
      title={props.title ?? "快捷搜索"}
      testID={props.testID ?? "ptilo_search_bar_widget_card"}
    >
      {props.children ?? null}
    </Tree_PtiloSearchWidgetCardShell_build>
  );
}

/** Horizontal row of active filter chips with remove/clear actions. */
export function Tree_PtiloActiveFilterChipsBar_build(
  props: PtiloActiveFilterChipsBarProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (props.chips.length === 0) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_active_filter_chips_bar"}
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}
    >
      <Each
        items={props.chips}
        key={(chip, idx) => `active_chip_${chip.id}_${idx}`}
      >
        {(chip) => (
          <View
            role="button"
            accessibilityLabel={`移除筛选：${chip.label}`}
            onPress={() => props.onRemoveChip(chip.id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: theme().colors.primaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: theme().colors.onPrimaryContainer,
              }}
            >
              {chip.label}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: theme().colors.onPrimaryContainer,
              }}
            >
              ×
            </Text>
          </View>
        )}
      </Each>

      {props.onClearAll ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="清空全部筛选"
          onPress={() => props.onClearAll?.()}
        >
          清空
        </Button>
      ) : null}
    </View>
  );
}

/** Expressive pill chip used for saved search presets. */
export function Tree__ExpressivePresetChip_build(props: {
  readonly item: PtiloBoardChipEntry;
  readonly onPress: (item: PtiloBoardChipEntry) => void;
}): JSX.Element {
  return (
    <Button
      variant={props.item.selected ? "filled" : "tonal"}
      size="extraSmall"
      shape="round"
      accessibilityLabel={props.item.label}
      onPress={() => props.onPress(props.item)}
    >
      {props.item.count != null
        ? `${props.item.label} (${props.item.count})`
        : props.item.label}
    </Button>
  );
}

/** Single preset chip wrapper inside the preset widget card. */
export function Tree__PtiloSearchPresetWidgetCardState__buildPresetChip(props: {
  readonly item: PtiloBoardChipEntry;
  readonly onSelect: (item: PtiloBoardChipEntry) => void;
}): JSX.Element {
  return (
    <Tree__ExpressivePresetChip_build item={props.item} onPress={props.onSelect} />
  );
}

/** Saved search presets widget card. */
export function Tree__PtiloSearchPresetWidgetCardState_build(
  props: PtiloBoardChipCardProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <Tree_PtiloSearchWidgetCardShell_build
      title={props.title ?? "搜索预设"}
      testID={props.testID ?? "ptilo_search_preset_widget_card"}
      trailing={
        props.onAdd ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="新增预设"
            onPress={() => props.onAdd?.()}
          >
            + 新增
          </Button>
        ) : undefined
      }
    >
      {props.items.length === 0 ? (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无搜索预设
        </Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each
            items={props.items}
            key={(item, idx) => `preset_card_${item.id}_${idx}`}
          >
            {(item) => (
              <Tree__PtiloSearchPresetWidgetCardState__buildPresetChip
                item={item}
                onSelect={props.onSelectItem}
              />
            )}
          </Each>
        </View>
      )}
    </Tree_PtiloSearchWidgetCardShell_build>
  );
}

/** Single search history pill with optional delete button. */
export function Tree__PtiloSearchHistoryWidgetCardState__buildHistoryPill(props: {
  readonly item: PtiloBoardChipEntry;
  readonly onSelect: (item: PtiloBoardChipEntry) => void;
  readonly onRemove?: (id: string) => void;
}): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        columnGap: 6,
      }}
    >
      <View
        role="button"
        accessibilityLabel={`搜索历史：${props.item.label}`}
        onPress={() => props.onSelect(props.item)}
      >
        <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
          {props.item.pinned ? `● ${props.item.label}` : props.item.label}
        </Text>
      </View>

      {props.onRemove ? (
        <View
          role="button"
          accessibilityLabel={`删除历史：${props.item.label}`}
          onPress={() => props.onRemove?.(props.item.id)}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
            ×
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Search history widget card. */
export function Tree__PtiloSearchHistoryWidgetCardState_build(
  props: PtiloBoardChipCardProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <Tree_PtiloSearchWidgetCardShell_build
      title={props.title ?? "搜索历史"}
      testID={props.testID ?? "ptilo_search_history_widget_card"}
      trailing={
        props.onClearAll ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="清空搜索历史"
            onPress={() => props.onClearAll?.()}
          >
            清空
          </Button>
        ) : undefined
      }
    >
      {props.items.length === 0 ? (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无搜索历史
        </Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each
            items={props.items}
            key={(item, idx) => `hist_card_${item.id}_${idx}`}
          >
            {(item) => (
              <Tree__PtiloSearchHistoryWidgetCardState__buildHistoryPill
                item={item}
                onSelect={props.onSelectItem}
                onRemove={props.onRemoveItem}
              />
            )}
          </Each>
        </View>
      )}
    </Tree_PtiloSearchWidgetCardShell_build>
  );
}

/** Single favorite tag pill. */
export function Tree__PtiloSearchFavoriteTagsWidgetCardState__buildTagPill(props: {
  readonly item: PtiloBoardChipEntry;
  readonly onSelect: (item: PtiloBoardChipEntry) => void;
}): JSX.Element {
  return (
    <Button
      variant="outlined"
      size="extraSmall"
      shape="round"
      accessibilityLabel={`收藏标签：${props.item.label}`}
      onPress={() => props.onSelect(props.item)}
    >
      {`# ${props.item.label}`}
    </Button>
  );
}

/** Favorite tags widget card. */
export function Tree__PtiloSearchFavoriteTagsWidgetCardState_build(
  props: PtiloBoardChipCardProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <Tree_PtiloSearchWidgetCardShell_build
      title={props.title ?? "常用标签"}
      testID={props.testID ?? "ptilo_search_favorite_tags_widget_card"}
    >
      {props.items.length === 0 ? (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无收藏标签
        </Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each
            items={props.items}
            key={(item, idx) => `fav_tag_${item.id}_${idx}`}
          >
            {(item) => (
              <Tree__PtiloSearchFavoriteTagsWidgetCardState__buildTagPill
                item={item}
                onSelect={props.onSelectItem}
              />
            )}
          </Each>
        </View>
      )}
    </Tree_PtiloSearchWidgetCardShell_build>
  );
}
