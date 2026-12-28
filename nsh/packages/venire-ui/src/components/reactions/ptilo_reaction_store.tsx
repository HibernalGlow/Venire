/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_store.dart`.
 *
 * Pure reaction slot builders, emoji visual helpers, and store item converters
 * built for NSH TSX with dynamic `useVenireExpressiveTheme()` tokens.
 */

import { Each, Image, Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloReactionEmojiSpec } from "./ptilo_reaction_models";

export interface PtiloReactionCatalogItem extends PtiloReactionEmojiSpec {
  readonly imageRef?: string | null;
  readonly groupKey?: string;
  readonly equivalentTag?: string | null;
  readonly sortOrder?: number;
}

export interface VenireReactionSlotItem {
  readonly id: string;
  readonly glyph: string;
  readonly label: string;
  readonly selected: boolean;
  readonly imageRef?: string | null;
  readonly size: number;
  readonly useTwitterEmojiFont: boolean;
}

export interface PtiloReactionToPillItemsProps {
  readonly emojis: readonly PtiloReactionCatalogItem[];
  readonly imageSize?: number;
  readonly useTwitterEmojiFont?: boolean;
  readonly onPressItem?: (item: VenireReactionSlotItem) => void;
  readonly testID?: string;
}

export interface PtiloReactionWheelSlotsProps {
  readonly slotIds: readonly string[];
  readonly catalogById: Readonly<Record<string, PtiloReactionCatalogItem>>;
  readonly activeEmojiIds: readonly string[] | ReadonlySet<string>;
  readonly imageSize?: number;
  readonly useTwitterEmojiFont?: boolean;
  readonly onPressSlot?: (item: VenireReactionSlotItem) => void;
  readonly testID?: string;
}

export interface PtiloReactionEmojiVisualProps {
  readonly emoji: PtiloReactionCatalogItem;
  readonly size?: number;
  readonly useTwitterEmojiFont?: boolean;
  readonly testID?: string;
}

export interface PtiloReactionImageWidgetProps {
  readonly emoji: PtiloReactionCatalogItem;
  readonly size: number;
  readonly useTwitterEmojiFont?: boolean;
  readonly testID?: string;
}

function hasActiveId(
  activeEmojiIds: readonly string[] | ReadonlySet<string>,
  emojiId: string,
): boolean {
  if (activeEmojiIds instanceof Set) {
    return activeEmojiIds.has(emojiId);
  }
  return activeEmojiIds.includes(emojiId);
}

/** Converts active emoji items into display slot models for pills or wheels. */
export function buildReactionPillSlotItems(
  emojis: readonly PtiloReactionCatalogItem[],
  imageSize = 14,
  useTwitterEmojiFont = true,
): VenireReactionSlotItem[] {
  return emojis
    .filter((emoji) => !emoji.isDeleted)
    .map((emoji) => ({
      id: emoji.emojiId,
      glyph: emoji.glyph,
      label: emoji.label,
      selected: true,
      imageRef: emoji.imageRef ?? null,
      size: imageSize,
      useTwitterEmojiFont,
    }));
}

/** Builds fixed-order radial wheel slots without reordering by recent picks. */
export function buildReactionWheelSlotItems(
  slotIds: readonly string[],
  catalogById: Readonly<Record<string, PtiloReactionCatalogItem>>,
  activeEmojiIds: readonly string[] | ReadonlySet<string>,
  imageSize = 20,
  useTwitterEmojiFont = true,
): VenireReactionSlotItem[] {
  const out: VenireReactionSlotItem[] = [];
  for (const id of slotIds) {
    const emoji = catalogById[id];
    if (!emoji || emoji.isDeleted) continue;
    out.push({
      id: emoji.emojiId,
      glyph: emoji.glyph,
      label: emoji.label,
      selected: hasActiveId(activeEmojiIds, emoji.emojiId),
      imageRef: emoji.imageRef ?? null,
      size: imageSize,
      useTwitterEmojiFont,
    });
  }
  return out;
}

/** Renders a circular custom emoji image when `imageRef` is present, falling back to glyph text. */
export function Tree_PtiloReactionStore__buildImageWidget(
  props: PtiloReactionImageWidgetProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const ref = () => (props.emoji.imageRef ?? "").trim();
  const size = () => (Number.isFinite(props.size) && props.size > 0 ? props.size : 16);

  if (ref().length === 0) {
    return (
      <Text
        testID={props.testID ?? `ptilo_emoji_glyph_${props.emoji.emojiId}`}
        style={{
          fontSize: size() * 0.85,
          lineHeight: size(),
          color: theme().colors.onSurface,
        }}
      >
        {props.emoji.glyph}
      </Text>
    );
  }

  return (
    <View
      testID={props.testID ?? `ptilo_emoji_image_${props.emoji.emojiId}`}
      style={{
        width: size(),
        height: size(),
        borderRadius: size() / 2,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme().colors.surfaceContainerHighest,
      }}
    >
      <Image
        src={ref()}
        style={{
          width: size(),
          height: size(),
        }}
      />
    </View>
  );
}

/** Renders an emoji visual using either its custom image or glyph text. */
export function Tree_PtiloReactionStore_buildEmojiVisual(
  props: PtiloReactionEmojiVisualProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const size = () => (Number.isFinite(props.size ?? 16) && (props.size ?? 16) > 0 ? (props.size ?? 16) : 16);
  const ref = () => (props.emoji.imageRef ?? "").trim();

  if (ref().length > 0) {
    return (
      <Tree_PtiloReactionStore__buildImageWidget
        emoji={props.emoji}
        size={size()}
        useTwitterEmojiFont={props.useTwitterEmojiFont ?? true}
        testID={props.testID}
      />
    );
  }

  return (
    <Text
      testID={props.testID ?? `ptilo_emoji_visual_${props.emoji.emojiId}`}
      accessibilityLabel={props.emoji.label}
      style={{
        fontSize: size(),
        lineHeight: size(),
        color: theme().colors.onSurface,
      }}
    >
      {props.emoji.glyph}
    </Text>
  );
}

/** Renders a horizontal list of selected reaction pill items. */
export function Tree_PtiloReactionStore_toPillItems(
  props: PtiloReactionToPillItemsProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const items = () =>
    buildReactionPillSlotItems(
      props.emojis,
      props.imageSize ?? 14,
      props.useTwitterEmojiFont ?? true,
    );

  return (
    <View
      testID={props.testID ?? "ptilo_reaction_pill_items"}
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}
    >
      <Each
        items={items()}
        key={(item, idx) => `${item.id}_${idx}`}
      >
        {(item) => (
          <View
            role={props.onPressItem ? "button" : undefined}
            accessibilityLabel={item.label}
            onPress={() => props.onPressItem?.(item)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            <Tree_PtiloReactionStore_buildEmojiVisual
              emoji={{
                emojiId: item.id,
                glyph: item.glyph,
                label: item.label,
                imageRef: item.imageRef,
              }}
              size={item.size}
              useTwitterEmojiFont={item.useTwitterEmojiFont}
            />
            <Text
              style={{
                fontSize: 12,
                lineHeight: 16,
                fontWeight: "600",
                color: theme().colors.onSecondaryContainer,
              }}
            >
              {item.label}
            </Text>
          </View>
        )}
      </Each>
    </View>
  );
}

/** Renders fixed-order radial wheel slots reflecting active selection state. */
export function Tree_PtiloReactionStore_buildWheelSlots(
  props: PtiloReactionWheelSlotsProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const slots = () =>
    buildReactionWheelSlotItems(
      props.slotIds,
      props.catalogById,
      props.activeEmojiIds,
      props.imageSize ?? 20,
      props.useTwitterEmojiFont ?? true,
    );

  return (
    <View
      testID={props.testID ?? "ptilo_reaction_wheel_slots"}
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}
    >
      <Each
        items={slots()}
        key={(item, idx) => `${item.id}_${idx}`}
      >
        {(item) => (
          <View
            role={props.onPressSlot ? "button" : undefined}
            accessibilityLabel={item.label}
            accessibilityState={{ selected: item.selected }}
            onPress={() => props.onPressSlot?.(item)}
            style={{
              width: item.size + 20,
              height: item.size + 20,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: item.selected ? 2 : 1,
              borderColor: item.selected
                ? theme().colors.primary
                : theme().colors.outlineVariant,
              backgroundColor: item.selected
                ? theme().colors.primaryContainer
                : theme().colors.surfaceContainerHigh,
            }}
          >
            <Tree_PtiloReactionStore_buildEmojiVisual
              emoji={{
                emojiId: item.id,
                glyph: item.glyph,
                label: item.label,
                imageRef: item.imageRef,
              }}
              size={item.size}
              useTwitterEmojiFont={item.useTwitterEmojiFont}
            />
          </View>
        )}
      </Each>
    </View>
  );
}
