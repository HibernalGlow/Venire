/**
 * Additional Group F leaf adapters for reaction inline chips, filter chips,
 * and match-mode selectors (`any` / `all` / `exclude`).
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_inline_row.dart`
 * - `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_batch_dialogs.dart`
 * - `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_filter_section.dart`
 */

import { Text, View } from "nsh";
import {
  detailHexAlpha,
  type VenireDetailScheme,
} from "../detail/detail_tokens";
import type {
  PtiloReactionEmojiSpec,
  PtiloReactionMatchMode,
  PtiloReactionSubject,
} from "./ptilo_reaction_models";

export interface PtiloReactionEmojiPillProps {
  readonly emoji: PtiloReactionEmojiSpec;
  readonly subject: PtiloReactionSubject;
  readonly scheme: () => VenireDetailScheme;
  readonly disabled?: () => boolean;
  readonly onToggle: (emojiId: string) => void;
  readonly testID?: string;
}

/** 1:1 port of the `[🔥 强烈]` pill in `ptilo_reaction_inline_row.dart#L70-L115`. */
export function PtiloReactionEmojiPill(props: PtiloReactionEmojiPillProps) {
  const isDisabled = () => Boolean(props.disabled?.());
  return (
    <View
      role="button"
      testID={
        props.testID ??
        `ptilo_inline_reaction_${props.subject}_${props.emoji.emojiId}`
      }
      accessibilityLabel={props.emoji.label}
      accessibilityState={{ disabled: isDisabled(), selected: true }}
      onPress={() => {
        if (isDisabled()) return;
        props.onToggle(props.emoji.emojiId);
      }}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: isDisabled()
          ? detailHexAlpha(props.scheme().secondaryContainer, 0.45)
          : props.scheme().secondaryContainer,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 5,
        flexShrink: 0,
        cursor: isDisabled() ? "default" : "pointer",
      }}
      hoverStyle={isDisabled() ? {} : { opacity: 0.92 }}
      activeStyle={isDisabled() ? {} : { opacity: 0.84 }}
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 15,
          lineHeight: 18,
          color: props.scheme().onSecondaryContainer,
        }}
      >
        {props.emoji.glyph}
      </Text>
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 12,
          lineHeight: 16,
          fontWeight: "600",
          color: isDisabled()
            ? detailHexAlpha(props.scheme().onSecondaryContainer, 0.38)
            : props.scheme().onSecondaryContainer,
          numberOfLines: 1,
        }}
      >
        {props.emoji.label}
      </Text>
    </View>
  );
}

export interface PtiloReactionFilterChipProps {
  readonly emoji: PtiloReactionEmojiSpec;
  readonly selected: () => boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly disabled?: () => boolean;
  readonly onToggle: (emojiId: string) => void;
  readonly testID?: string;
}

/**
 * 1:1 port of the `FilterChip` used in `ptilo_reaction_batch_dialogs.dart#L186-L202`
 * and `ptilo_reaction_filter_section.dart#L92-L104`.
 */
export function PtiloReactionFilterChip(props: PtiloReactionFilterChipProps) {
  const isDisabled = () => Boolean(props.disabled?.());
  const bg = () => {
    if (isDisabled()) return detailHexAlpha(props.scheme().onSurface, 0.08);
    return props.selected()
      ? props.scheme().primaryContainer
      : props.scheme().surfaceContainerLow;
  };
  const fg = () => {
    if (isDisabled()) return detailHexAlpha(props.scheme().onSurface, 0.38);
    return props.selected()
      ? props.scheme().onPrimaryContainer
      : props.scheme().onSurface;
  };

  return (
    <View
      role="button"
      testID={props.testID ?? `ptilo_reaction_filter_chip_${props.emoji.emojiId}`}
      accessibilityLabel={props.emoji.label}
      accessibilityState={{
        selected: props.selected(),
        disabled: isDisabled(),
      }}
      onPress={() => {
        if (isDisabled()) return;
        props.onToggle(props.emoji.emojiId);
      }}
      style={{
        height: 32,
        paddingHorizontal: 10,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: props.selected()
          ? "rgba(0, 0, 0, 0)"
          : props.scheme().outlineVariant,
        backgroundColor: bg(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 5,
        flexShrink: 0,
        cursor: isDisabled() ? "default" : "pointer",
      }}
      hoverStyle={isDisabled() ? {} : { opacity: 0.92 }}
      activeStyle={isDisabled() ? {} : { opacity: 0.84 }}
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 14,
          lineHeight: 16,
          color: fg(),
        }}
      >
        {props.emoji.glyph}
      </Text>
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 13,
          lineHeight: 18,
          fontWeight: "600",
          color: fg(),
          numberOfLines: 1,
        }}
      >
        {props.emoji.label}
      </Text>
    </View>
  );
}

export interface PtiloReactionMatchModeRowProps {
  readonly scopeName: PtiloReactionSubject;
  readonly mode: () => PtiloReactionMatchMode;
  readonly scheme: () => VenireDetailScheme;
  readonly disabled?: () => boolean;
  readonly onChangeMode: (mode: PtiloReactionMatchMode) => void;
}

const MATCH_MODES: readonly { id: PtiloReactionMatchMode; label: string }[] = [
  { id: "any", label: "任一" },
  { id: "all", label: "全部" },
  { id: "exclude", label: "排除" },
];

/** 1:1 port of the `ChoiceChip` match-mode trio in `ptilo_reaction_filter_section.dart#L68-L83`. */
export function PtiloReactionMatchModeRow(
  props: PtiloReactionMatchModeRowProps,
) {
  const isDisabled = () => Boolean(props.disabled?.());
  return (
    <View
      testID={`ptilo_reaction_filter_${props.scopeName}_modes`}
      style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}
    >
      {MATCH_MODES.map((m) => {
        const selected = () => props.mode() === m.id;
        return (
          <View
            role="button"
            testID={`ptilo_reaction_filter_${props.scopeName}_mode_${m.id}`}
            accessibilityLabel={m.label}
            accessibilityState={{
              selected: selected(),
              disabled: isDisabled(),
            }}
            onPress={() => {
              if (isDisabled()) return;
              props.onChangeMode(m.id);
            }}
            style={{
              height: 28,
              paddingHorizontal: 10,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: selected()
                ? "rgba(0, 0, 0, 0)"
                : props.scheme().outlineVariant,
              backgroundColor: selected()
                ? props.scheme().secondaryContainer
                : props.scheme().surfaceContainerLow,
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              cursor: isDisabled() ? "default" : "pointer",
            }}
          >
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 12,
                lineHeight: 16,
                fontWeight: "600",
                color: selected()
                  ? props.scheme().onSecondaryContainer
                  : props.scheme().onSurfaceVariant,
              }}
            >
              {m.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
