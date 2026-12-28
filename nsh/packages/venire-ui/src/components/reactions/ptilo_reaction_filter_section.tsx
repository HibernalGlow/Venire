/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_filter_section.dart`.
 *
 * Reaction filter section with Keep scope, Rating scope, artwork/artist emoji
 * multi-select chips, and match-mode selectors (`any` / `all` / `exclude`).
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  toggleReactionEmojiId,
  type PtiloReactionKeepScope,
  type PtiloReactionMatchMode,
  type PtiloReactionRatingScope,
  type PtiloReactionSubject,
} from "./ptilo_reaction_models";
import {
  Tree_PtiloReactionStore_buildEmojiVisual,
  type PtiloReactionCatalogItem,
} from "./ptilo_reaction_store";

export interface PtiloReactionFilterScopeBlockProps {
  readonly scope: PtiloReactionSubject;
  readonly title: string;
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly selectedIds: readonly string[];
  readonly matchMode: PtiloReactionMatchMode;
  readonly onChangeSelectedIds: (nextIds: readonly string[]) => void;
  readonly onChangeMatchMode: (mode: PtiloReactionMatchMode) => void;
  readonly disabled?: boolean;
  readonly testID?: string;
}

export interface PtiloReactionFilterSectionProps {
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly keepScope: PtiloReactionKeepScope;
  readonly ratingScope: PtiloReactionRatingScope;
  readonly artworkEmojiIds: readonly string[];
  readonly artworkMatchMode: PtiloReactionMatchMode;
  readonly artistEmojiIds: readonly string[];
  readonly artistMatchMode: PtiloReactionMatchMode;
  readonly onChangeKeepScope: (scope: PtiloReactionKeepScope) => void;
  readonly onChangeRatingScope: (scope: PtiloReactionRatingScope) => void;
  readonly onChangeArtworkEmojiIds: (nextIds: readonly string[]) => void;
  readonly onChangeArtworkMatchMode: (mode: PtiloReactionMatchMode) => void;
  readonly onChangeArtistEmojiIds: (nextIds: readonly string[]) => void;
  readonly onChangeArtistMatchMode: (mode: PtiloReactionMatchMode) => void;
  readonly onReset?: () => void;
  readonly disabled?: boolean;
  readonly testID?: string;
}

const MATCH_MODE_OPTIONS: readonly { readonly id: PtiloReactionMatchMode; readonly label: string }[] = [
  { id: "any", label: "任一" },
  { id: "all", label: "全部" },
  { id: "exclude", label: "排除" },
];

const KEEP_SCOPE_OPTIONS: readonly { readonly id: PtiloReactionKeepScope; readonly label: string }[] = [
  { id: "all", label: "全部" },
  { id: "plain_keep_only", label: "仅纯收藏" },
  { id: "reacted_only", label: "仅已表态" },
];

const RATING_SCOPE_OPTIONS: readonly { readonly id: PtiloReactionRatingScope; readonly label: string }[] = [
  { id: "all", label: "全部" },
  { id: "rated_only", label: "已评分" },
  { id: "unrated_only", label: "未评分" },
];

/** Filter block for either artwork or artist reactions with match-mode selector. */
export function Tree__PtiloReactionFilterSectionState__buildScopeBlock(
  props: PtiloReactionFilterScopeBlockProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const disabled = () => Boolean(props.disabled);
  const activeCatalog = () => props.catalog.filter((item) => !item.isDeleted);

  return (
    <View
      testID={props.testID ?? `ptilo_reaction_filter_scope_${props.scope}`}
      style={{ rowGap: 8 }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: theme().colors.onSurface,
          }}
        >
          {props.title}
        </Text>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Each
            items={MATCH_MODE_OPTIONS}
            key={(mode, idx) => `${props.scope}_mode_${mode.id}_${idx}`}
          >
            {(mode) => {
              const selected = () => props.matchMode === mode.id;
              return (
                <Button
                  variant={selected() ? "tonal" : "outlined"}
                  size="extraSmall"
                  shape="round"
                  disabled={disabled()}
                  accessibilityLabel={`${props.title}匹配模式：${mode.label}`}
                  onPress={() => props.onChangeMatchMode(mode.id)}
                >
                  {mode.label}
                </Button>
              );
            }}
          </Each>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each
          items={activeCatalog()}
          key={(emoji, idx) => `${props.scope}_emoji_${emoji.emojiId}_${idx}`}
        >
          {(emoji) => {
            const selected = () => props.selectedIds.includes(emoji.emojiId);
            return (
              <View
                role="button"
                accessibilityLabel={emoji.label}
                accessibilityState={{ selected: selected(), disabled: disabled() }}
                onPress={() => {
                  if (disabled()) return;
                  props.onChangeSelectedIds(
                    toggleReactionEmojiId(props.selectedIds, emoji.emojiId),
                  );
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: selected()
                    ? theme().colors.primary
                    : theme().colors.outlineVariant,
                  backgroundColor: selected()
                    ? theme().colors.primaryContainer
                    : theme().colors.surfaceContainerLow,
                  opacity: disabled() ? 0.45 : 1,
                }}
              >
                <Tree_PtiloReactionStore_buildEmojiVisual emoji={emoji} size={14} />
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 16,
                    fontWeight: "600",
                    color: selected()
                      ? theme().colors.onPrimaryContainer
                      : theme().colors.onSurface,
                  }}
                >
                  {emoji.label}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>
    </View>
  );
}

/** Complete reaction filter panel for Keep scope, Rating scope, artwork, and artist reactions. */
export function Tree__PtiloReactionFilterSectionState_build(
  props: PtiloReactionFilterSectionProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const disabled = () => Boolean(props.disabled);

  return (
    <View
      testID={props.testID ?? "ptilo_reaction_filter_section"}
      style={{
        rowGap: 14,
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
          反应筛选
        </Text>
        {props.onReset ? (
          <Button
            variant="text"
            size="extraSmall"
            disabled={disabled()}
            accessibilityLabel="重置反应筛选"
            onPress={() => props.onReset?.()}
          >
            重置
          </Button>
        ) : null}
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
          收藏范围
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each
            items={KEEP_SCOPE_OPTIONS}
            key={(opt, idx) => `keep_scope_${opt.id}_${idx}`}
          >
            {(opt) => (
              <Button
                variant={props.keepScope === opt.id ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                disabled={disabled()}
                accessibilityLabel={`收藏范围：${opt.label}`}
                onPress={() => props.onChangeKeepScope(opt.id)}
              >
                {opt.label}
              </Button>
            )}
          </Each>
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
          评分范围
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each
            items={RATING_SCOPE_OPTIONS}
            key={(opt, idx) => `rating_scope_${opt.id}_${idx}`}
          >
            {(opt) => (
              <Button
                variant={props.ratingScope === opt.id ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                disabled={disabled()}
                accessibilityLabel={`评分范围：${opt.label}`}
                onPress={() => props.onChangeRatingScope(opt.id)}
              >
                {opt.label}
              </Button>
            )}
          </Each>
        </View>
      </View>

      <Divider />

      <Tree__PtiloReactionFilterSectionState__buildScopeBlock
        scope="artwork"
        title="作品反应"
        catalog={props.catalog}
        selectedIds={props.artworkEmojiIds}
        matchMode={props.artworkMatchMode}
        onChangeSelectedIds={props.onChangeArtworkEmojiIds}
        onChangeMatchMode={props.onChangeArtworkMatchMode}
        disabled={disabled()}
      />

      <Divider />

      <Tree__PtiloReactionFilterSectionState__buildScopeBlock
        scope="artist"
        title="画师反应"
        catalog={props.catalog}
        selectedIds={props.artistEmojiIds}
        matchMode={props.artistMatchMode}
        onChangeSelectedIds={props.onChangeArtistEmojiIds}
        onChangeMatchMode={props.onChangeArtistMatchMode}
        disabled={disabled()}
      />
    </View>
  );
}
