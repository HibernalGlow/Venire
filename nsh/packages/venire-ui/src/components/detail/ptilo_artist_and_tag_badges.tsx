// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_artist_and_tag_badges.dart
import { Image, Text, View, type ImageAsset } from "nsh";
import { Button, Chip } from "nsh-m3";
import { DetailGlyph, type DetailGlyphName } from "./DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type VenireDetailScheme,
  type VenireDetailTagTone,
} from "./detail_tokens";

export interface PtiloArtistIdentityRowProps {
  readonly artistName?: string;
  readonly artistInitial?: string;
  readonly avatar?: string | ImageAsset;
  readonly isFollowing?: boolean;
  readonly isPrivateFollow?: boolean;
  readonly stateIcon?: DetailGlyphName;
  readonly compact?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onPress?: () => void;
}

export interface PtiloFollowDecorationProps {
  readonly label?: string;
  readonly isFollowing?: boolean;
  readonly isPrivateFollow?: boolean;
  readonly overlay?: boolean;
  readonly scheme?: VenireDetailScheme;
}

export interface PtiloFollowMarkProps {
  readonly isPrivateFollow?: boolean;
  readonly tooltip?: string;
  readonly size?: number;
  readonly scheme?: VenireDetailScheme;
}

export interface ArtistStateMicroBadgeProps {
  readonly icon?: DetailGlyphName;
  readonly tone?: "primary" | "secondary" | "error";
  readonly accessibilityLabel?: string;
  readonly scheme?: VenireDetailScheme;
}

export interface PtiloTagPillProps {
  readonly label?: string;
  readonly translatedLabel?: string;
  readonly tone?: VenireDetailTagTone;
  readonly selected?: boolean;
  readonly prefixText?: string;
  readonly draggable?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onPress?: () => void;
}

export function Tree_PtiloFollowMark_build(props: PtiloFollowMarkProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const sz = Math.max(12, Math.min(24, props.size ?? 16));
  const bg = () => (props.isPrivateFollow ? s().tertiaryContainer : s().primaryContainer);
  const fg = () => (props.isPrivateFollow ? s().onTertiaryContainer : s().onPrimaryContainer);

  return (
    <View
      testID="ptilo_follow_mark"
      accessibilityLabel={props.tooltip ?? (props.isPrivateFollow ? "悄悄关注" : "已关注")}
      class="items-center justify-center rounded-full"
      style={{
        width: sz,
        height: sz,
        backgroundColor: bg(),
        borderWidth: 1,
        borderColor: detailHexAlpha(fg(), 0.25),
      }}
    >
      <DetailGlyph
        name={props.isPrivateFollow ? "bookmarkFilled" : "check"}
        size={Math.max(8, sz - 6)}
        color={fg()}
      />
    </View>
  );
}

export function Tree__ArtistStateMicroBadge_build(props: ArtistStateMicroBadgeProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const bg = () =>
    props.tone === "error"
      ? s().errorContainer
      : props.tone === "secondary"
        ? s().secondaryContainer
        : s().primaryContainer;
  const fg = () =>
    props.tone === "error"
      ? s().onErrorContainer
      : props.tone === "secondary"
        ? s().onSecondaryContainer
        : s().onPrimaryContainer;

  return (
    <View
      testID="artist_state_micro_badge"
      accessibilityLabel={props.accessibilityLabel ?? "画师状态"}
      class="items-center justify-center rounded-full"
      style={{
        width: 14,
        height: 14,
        backgroundColor: bg(),
        borderWidth: 1,
        borderColor: detailHexAlpha(fg(), 0.22),
      }}
    >
      <DetailGlyph name={props.icon ?? "sparkle"} size={9} color={fg()} />
    </View>
  );
}

export function Tree_PtiloArtistIdentityRow_build(props: PtiloArtistIdentityRowProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const displayName = () => props.artistName?.trim() || "未知画师";
  const initial = () =>
    (props.artistInitial?.trim()[0] ?? displayName()[0] ?? "?").toUpperCase();
  const avatarSize = props.compact ? 22 : 28;

  const content = (
    <View class="flex-row items-center" style={{ columnGap: 6, minWidth: 0 }}>
      <View class="relative" style={{ width: avatarSize, height: avatarSize }}>
        <View
          class="items-center justify-center rounded-full overflow-hidden"
          style={{
            width: avatarSize,
            height: avatarSize,
            backgroundColor: s().primaryContainer,
          }}
        >
          <If
            when={props.avatar}
            else={
              <Text
                style={{
                  fontSize: props.compact ? 10 : 12,
                  fontWeight: "bold",
                  color: s().onPrimaryContainer,
                }}
              >
                {initial()}
              </Text>
            }
          >
            {(src) => <Image src={src()} class="w-full h-full object-cover" />}
          </If>
        </View>
        <If when={props.isFollowing || props.stateIcon}>
          <View class="absolute" style={{ right: -2, bottom: -2 }}>
            <If
              when={props.isFollowing}
              else={
                <Tree__ArtistStateMicroBadge_build
                  icon={props.stateIcon}
                  scheme={s()}
                />
              }
            >
              <Tree_PtiloFollowMark_build
                size={12}
                isPrivateFollow={props.isPrivateFollow}
                scheme={s()}
              />
            </If>
          </View>
        </If>
      </View>

      <Text
        class="flex-1 overflow-hidden"
        style={{
          fontSize: props.compact ? 12 : 13,
          fontWeight: "bold",
          color: s().onSurface,
        }}
      >
        {displayName()}
      </Text>
    </View>
  );

  if (props.onPress) {
    return (
      <Button
        testID="ptilo_artist_identity_row"
        variant="text"
        size="small"
        accessibilityLabel={`查看画师 ${displayName()}`}
        onPress={props.onPress}
      >
        {content}
      </Button>
    );
  }

  return (
    <View testID="ptilo_artist_identity_row" class="flex-row items-center">
      {content}
    </View>
  );
}

export function Tree_PtiloFollowDecoration_build(props: PtiloFollowDecorationProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  if (!props.isFollowing) {
    return (
      <View testID="ptilo_follow_decoration" class="flex-row items-center">
        <If when={props.label}>
          <Text style={{ fontSize: 12, color: s().onSurfaceVariant }}>{props.label}</Text>
        </If>
      </View>
    );
  }

  return (
    <View
      testID="ptilo_follow_decoration"
      class="flex-row items-center rounded-full"
      style={{
        paddingVertical: 2,
        paddingHorizontal: 6,
        columnGap: 4,
        backgroundColor: props.overlay
          ? detailHexAlpha(s().surfaceContainerLowest, 0.72)
          : s().secondaryContainer,
      }}
    >
      <If when={props.label}>
        <Text style={{ fontSize: 12, color: s().onSecondaryContainer }}>{props.label}</Text>
      </If>
      <Tree_PtiloFollowMark_build
        size={14}
        isPrivateFollow={props.isPrivateFollow}
        scheme={s()}
      />
    </View>
  );
}

export function Tree_PtiloTagPill_build(props: PtiloTagPillProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const raw = props.label?.trim() || "标签";
  const displayText = props.translatedLabel?.trim()
    ? `${props.prefixText ?? "#"}${raw} · ${props.translatedLabel.trim()}`
    : `${props.prefixText ?? "#"}${raw}`;
  const isBlocked = props.tone === "blocked";
  const isFavorite = props.tone === "favorite";

  return (
    <Chip
      testID="ptilo_tag_pill"
      variant="filter"
      selected={Boolean(props.selected || isFavorite)}
      label={displayText}
      accessibilityLabel={displayText}
      style={
        isBlocked
          ? {
              backgroundColor: s().errorContainer,
              borderColor: detailHexAlpha(s().error, 0.4),
            }
          : undefined
      }
      onPress={props.onPress}
    />
  );
}

export function Tree_PtiloTagPill_build_draggable(props: PtiloTagPillProps) {
  return (
    <View
      testID="ptilo_tag_pill_draggable"
      accessibilityLabel={props.label ?? "可拖拽标签"}
      class="flex-row items-center"
    >
      <Tree_PtiloTagPill_build {...props} draggable={true} />
    </View>
  );
}
