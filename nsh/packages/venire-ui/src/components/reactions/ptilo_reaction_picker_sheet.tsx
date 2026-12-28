/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_picker_sheet.dart`.
 *
 * Interactive reaction picker sheet with recent strip, grouped emoji catalog,
 * search filtering, optional rating cookie button, and custom emoji manager entry.
 */

import { Each, Scroll, Text, TextInput, View, computed, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloReactionSubject } from "./ptilo_reaction_models";
import {
  Tree_PtiloReactionStore_buildEmojiVisual,
  type PtiloReactionCatalogItem,
} from "./ptilo_reaction_store";
import { Tree__PtiloScoreCookiePopoverButtonState_build } from "./ptilo_reaction_rating_widgets";

export interface PtiloReactionPickerEmojiChipProps {
  readonly emoji: PtiloReactionCatalogItem;
  readonly selected: boolean;
  readonly useTwitterEmojiFont?: boolean;
  readonly disabled?: boolean;
  readonly onToggle: (emojiId: string) => void;
  readonly testID?: string;
}

export interface PtiloReactionPickerBodyProps {
  readonly subject: PtiloReactionSubject;
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly activeEmojiIds: readonly string[];
  readonly recentEmojis?: readonly PtiloReactionCatalogItem[];
  readonly rating?: number | null;
  readonly showRating?: boolean;
  readonly useTwitterEmojiFont?: boolean;
  readonly title?: string;
  readonly onToggleEmoji: (emojiId: string) => void;
  readonly onChangeRating?: (rating: number | null) => void;
  readonly onOpenManageCatalog?: () => void;
  readonly onOpenWheelSettings?: () => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

export interface PtiloReactionPickerSheetProps extends PtiloReactionPickerBodyProps {
  readonly open: boolean;
}

/** Single selectable emoji chip inside the reaction picker sheet. */
export function Tree__PtiloReactionPickerBodyState__buildEmojiChip(
  props: PtiloReactionPickerEmojiChipProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const disabled = () => Boolean(props.disabled);

  return (
    <View
      role="button"
      testID={props.testID ?? `ptilo_picker_chip_${props.emoji.emojiId}`}
      accessibilityLabel={props.emoji.label}
      accessibilityState={{ selected: props.selected, disabled: disabled() }}
      onPress={() => {
        if (disabled()) return;
        props.onToggle(props.emoji.emojiId);
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: props.selected
          ? theme().colors.primary
          : theme().colors.outlineVariant,
        backgroundColor: props.selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
        opacity: disabled() ? 0.45 : 1,
      }}
    >
      <Tree_PtiloReactionStore_buildEmojiVisual
        emoji={props.emoji}
        size={16}
        useTwitterEmojiFont={props.useTwitterEmojiFont ?? true}
      />
      <Text
        style={{
          fontSize: 13,
          lineHeight: 18,
          fontWeight: "600",
          color: props.selected
            ? theme().colors.onPrimaryContainer
            : theme().colors.onSurface,
        }}
      >
        {props.emoji.label}
      </Text>
    </View>
  );
}

/** Main body of the reaction picker sheet with search, recents, and grouped catalog. */
export function Tree__PtiloReactionPickerBodyState_build(
  props: PtiloReactionPickerBodyProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [query, setQuery] = signal("");

  const filteredCatalog = computed(() => {
    const q = query().trim().toLowerCase();
    return props.catalog.filter((item) => {
      if (item.isDeleted) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.glyph.toLowerCase().includes(q) ||
        item.emojiId.toLowerCase().includes(q) ||
        (item.equivalentTag ?? "").toLowerCase().includes(q)
      );
    });
  });

  const groupedEntries = computed(() => {
    const map = new Map<string, PtiloReactionCatalogItem[]>();
    for (const item of filteredCatalog()) {
      const key = (item.groupKey ?? "常用").trim() || "常用";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([groupKey, items]) => ({ groupKey, items }));
  });

  const recentItems = computed(() =>
    (props.recentEmojis ?? []).filter((item) => !item.isDeleted),
  );

  return (
    <View
      testID={props.testID ?? `ptilo_reaction_picker_body_${props.subject}`}
      style={{
        rowGap: 12,
        padding: 16,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title ?? (props.subject === "artist" ? "画师反应" : "作品反应")}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          {props.onOpenWheelSettings ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="轮盘设置"
              onPress={() => props.onOpenWheelSettings?.()}
            >
              轮盘
            </Button>
          ) : null}
          {props.onOpenManageCatalog ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="管理表情目录"
              onPress={() => props.onOpenManageCatalog?.()}
            >
              管理
            </Button>
          ) : null}
          {props.onClose ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="关闭反应选择器"
              onPress={() => props.onClose?.()}
            >
              完成
            </Button>
          ) : null}
        </View>
      </View>

      <TextInput
        value={query()}
        placeholder="搜索反应标签或表情"
        accessibilityLabel="搜索反应表情"
        onChange={setQuery}
        style={{
          height: 38,
          paddingHorizontal: 12,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          backgroundColor: theme().colors.surfaceContainerLowest,
          color: theme().colors.onSurface,
          fontSize: 13,
        }}
      />

      {props.showRating && props.onChangeRating ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
            评分
          </Text>
          <Tree__PtiloScoreCookiePopoverButtonState_build
            rating={props.rating ?? null}
            onChangeRating={props.onChangeRating}
          />
        </View>
      ) : null}

      {recentItems().length > 0 && !query().trim() ? (
        <View style={{ rowGap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
            最近使用
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Each
              items={recentItems()}
              key={(item, idx) => `recent_${item.emojiId}_${idx}`}
            >
              {(emoji) => (
                <Tree__PtiloReactionPickerBodyState__buildEmojiChip
                  emoji={emoji}
                  selected={props.activeEmojiIds.includes(emoji.emojiId)}
                  useTwitterEmojiFont={props.useTwitterEmojiFont}
                  onToggle={props.onToggleEmoji}
                />
              )}
            </Each>
          </View>
          <Divider />
        </View>
      ) : null}

      <Scroll style={{ maxHeight: 320 }}>
        <View style={{ rowGap: 12 }}>
          {groupedEntries().length === 0 ? (
            <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
              未找到匹配的反应表情
            </Text>
          ) : (
            <Each
              items={groupedEntries()}
              key={(group, idx) => `group_${group.groupKey}_${idx}`}
            >
              {(group) => (
                <View style={{ rowGap: 6 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: theme().colors.onSurfaceVariant,
                    }}
                  >
                    {group.groupKey}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <Each
                      items={group.items}
                      key={(emoji, idx) => `cat_${group.groupKey}_${emoji.emojiId}_${idx}`}
                    >
                      {(emoji) => (
                        <Tree__PtiloReactionPickerBodyState__buildEmojiChip
                          emoji={emoji}
                          selected={props.activeEmojiIds.includes(emoji.emojiId)}
                          useTwitterEmojiFont={props.useTwitterEmojiFont}
                          onToggle={props.onToggleEmoji}
                        />
                      )}
                    </Each>
                  </View>
                </View>
              )}
            </Each>
          )}
        </View>
      </Scroll>
    </View>
  );
}

/** Conditional modal sheet wrapper for the reaction picker. */
export function Tree_showPtiloReactionPickerSheet(
  props: PtiloReactionPickerSheetProps,
): JSX.Element | null {
  if (!props.open) return null;
  return <Tree__PtiloReactionPickerBodyState_build {...props} />;
}
