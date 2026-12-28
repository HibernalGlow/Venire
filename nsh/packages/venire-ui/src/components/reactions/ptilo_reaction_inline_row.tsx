/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_inline_row.dart`.
 *
 * Inline reaction chip list and row container supporting emoji toggle pills,
 * rating cookie button, and picker trigger button.
 */

import { Each, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloReactionSubject } from "./ptilo_reaction_models";
import {
  Tree_PtiloReactionStore_buildEmojiVisual,
  type PtiloReactionCatalogItem,
} from "./ptilo_reaction_store";
import { Tree__PtiloScoreCookiePopoverButtonState_build } from "./ptilo_reaction_rating_widgets";
import { Text } from "nsh";

export interface PtiloInlineReactionChipsProps {
  readonly subject: PtiloReactionSubject;
  readonly activeEmojis: readonly PtiloReactionCatalogItem[];
  readonly useTwitterEmojiFont?: boolean;
  readonly disabled?: boolean;
  readonly onToggleEmoji: (emojiId: string) => void;
  readonly testID?: string;
}

export interface PtiloReactionInlineRowProps {
  readonly subject: PtiloReactionSubject;
  readonly activeEmojis: readonly PtiloReactionCatalogItem[];
  readonly rating?: number | null;
  readonly showRatingButton?: boolean;
  readonly addLabel?: string;
  readonly disabled?: boolean;
  readonly useTwitterEmojiFont?: boolean;
  readonly onToggleEmoji: (emojiId: string) => void;
  readonly onChangeRating?: (rating: number | null) => void;
  readonly onOpenPicker: () => void;
  readonly testID?: string;
}

/** Builds the inline list of active reaction emoji pills for an artwork or artist. */
export function Tree_ptiloBuildInlineReactionChipWidgets(
  props: PtiloInlineReactionChipsProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const disabled = () => Boolean(props.disabled);

  return (
    <View
      testID={props.testID ?? `ptilo_inline_reaction_chips_${props.subject}`}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
      }}
    >
      <Each
        items={props.activeEmojis}
        key={(item, idx) => `${props.subject}_${item.emojiId}_${idx}`}
      >
        {(emoji) => (
          <View
            role="button"
            testID={`ptilo_inline_chip_${props.subject}_${emoji.emojiId}`}
            accessibilityLabel={emoji.label}
            accessibilityState={{ selected: true, disabled: disabled() }}
            onPress={() => {
              if (disabled()) return;
              props.onToggleEmoji(emoji.emojiId);
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 5,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: theme().colors.secondaryContainer,
              opacity: disabled() ? 0.45 : 1,
            }}
          >
            <Tree_PtiloReactionStore_buildEmojiVisual
              emoji={emoji}
              size={14}
              useTwitterEmojiFont={props.useTwitterEmojiFont ?? true}
            />
            <Text
              style={{
                fontSize: 12,
                lineHeight: 16,
                fontWeight: "600",
                color: theme().colors.onSecondaryContainer,
              }}
            >
              {emoji.label}
            </Text>
          </View>
        )}
      </Each>
    </View>
  );
}

/** Full inline reaction row with active emoji chips, optional score cookie, and add trigger. */
export function Tree__PtiloReactionInlineRowState_build(
  props: PtiloReactionInlineRowProps,
): JSX.Element {
  const disabled = () => Boolean(props.disabled);

  return (
    <View
      testID={props.testID ?? `ptilo_reaction_inline_row_${props.subject}`}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
      }}
    >
      {props.activeEmojis.length > 0 ? (
        <Tree_ptiloBuildInlineReactionChipWidgets
          subject={props.subject}
          activeEmojis={props.activeEmojis}
          useTwitterEmojiFont={props.useTwitterEmojiFont}
          disabled={disabled()}
          onToggleEmoji={props.onToggleEmoji}
        />
      ) : null}

      {props.showRatingButton && props.onChangeRating ? (
        <Tree__PtiloScoreCookiePopoverButtonState_build
          rating={props.rating ?? null}
          onChangeRating={props.onChangeRating}
          disabled={disabled()}
        />
      ) : null}

      <Button
        variant="tonal"
        size="extraSmall"
        shape="round"
        disabled={disabled()}
        accessibilityLabel={props.addLabel ?? "添加反应"}
        onPress={() => {
          if (disabled()) return;
          props.onOpenPicker();
        }}
      >
        {props.addLabel ?? "+ 反应"}
      </Button>
    </View>
  );
}
