/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_card_reaction_controls.dart`.
 *
 * Card overlay reaction slot and plain Keep badge using dynamic semantic theme colors.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { formatVenireRating } from "./ptilo_reaction_models";
import {
  Tree_PtiloReactionStore_toPillItems,
  type PtiloReactionCatalogItem,
} from "./ptilo_reaction_store";

export interface PtiloCardReactionOverlaySlotProps {
  readonly isKept: boolean;
  readonly activeEmojis: readonly PtiloReactionCatalogItem[];
  readonly rating?: number | null;
  readonly keepLabel?: string;
  readonly maxVisibleEmojis?: number;
  readonly showRatingBadge?: boolean;
  readonly onPress?: () => void;
  readonly onToggleKeep?: () => void;
  readonly onPressEmoji?: (emojiId: string) => void;
  readonly testID?: string;
}

export interface PtiloPlainKeepBadgeProps {
  readonly label?: string;
  readonly active?: boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

/** Minimal badge shown on cards that are kept without any emoji or rating reaction. */
export function Tree__PlainKeepBadge_build(
  props: PtiloPlainKeepBadgeProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const active = () => props.active !== false;
  const label = () => props.label ?? "已收藏";

  return (
    <View
      role={props.onPress ? "button" : undefined}
      testID={props.testID ?? "ptilo_plain_keep_badge"}
      accessibilityLabel={label()}
      accessibilityState={{ selected: active() }}
      onPress={() => props.onPress?.()}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: active()
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          lineHeight: 14,
          color: active()
            ? theme().colors.onSecondaryContainer
            : theme().colors.onSurfaceVariant,
        }}
      >
        {active() ? "●" : "○"}
      </Text>
      <Text
        style={{
          fontSize: 11,
          lineHeight: 14,
          fontWeight: "600",
          color: active()
            ? theme().colors.onSecondaryContainer
            : theme().colors.onSurfaceVariant,
        }}
      >
        {label()}
      </Text>
    </View>
  );
}

/** Overlay slot anchored on artwork cards to display reaction pills, rating, or plain Keep badge. */
export function Tree_PtiloCardReactionOverlaySlot_build(
  props: PtiloCardReactionOverlaySlotProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  const maxVisible = () => Math.max(1, props.maxVisibleEmojis ?? 3);
  const visibleEmojis = () => props.activeEmojis.slice(0, maxVisible());
  const overflowCount = () => Math.max(0, props.activeEmojis.length - maxVisible());
  const formattedRating = () =>
    props.showRatingBadge === false ? null : formatVenireRating(props.rating);
  const hasRichReaction = () => visibleEmojis().length > 0 || formattedRating() != null;

  if (!props.isKept && !hasRichReaction()) {
    return null;
  }

  return (
    <View
      testID={props.testID ?? "ptilo_card_reaction_overlay_slot"}
      onPress={() => props.onPress?.()}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
      }}
    >
      {visibleEmojis().length > 0 ? (
        <Tree_PtiloReactionStore_toPillItems
          emojis={visibleEmojis()}
          imageSize={13}
          onPressItem={(item) => props.onPressEmoji?.(item.id)}
        />
      ) : null}

      {overflowCount() > 0 ? (
        <View
          style={{
            paddingHorizontal: 7,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: theme().colors.surfaceContainerHighest,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              lineHeight: 14,
              fontWeight: "600",
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {`+${overflowCount()}`}
          </Text>
        </View>
      ) : null}

      {formattedRating() ? (
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: theme().colors.primaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              lineHeight: 14,
              fontWeight: "700",
              color: theme().colors.onPrimaryContainer,
            }}
          >
            {`★ ${formattedRating()}`}
          </Text>
        </View>
      ) : null}

      {!hasRichReaction() && props.isKept ? (
        <Tree__PlainKeepBadge_build
          label={props.keepLabel ?? "已收藏"}
          active={true}
          onPress={props.onToggleKeep ?? props.onPress}
        />
      ) : null}
    </View>
  );
}
