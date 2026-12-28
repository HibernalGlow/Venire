/**
 * Real NSH TSX port of `ptilo_following_quick_filter_strip.dart`.
 * Horizontal quick filter strip supporting mode switching (grouped artists,
 * avatars only, restrict tabs, quick toggles) and a customize action button.
 */

import { Image, ScrollView, Text, View } from "nsh";
import { IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type FollowingQuickBarMode =
  | "groupAndArtists"
  | "artistsOnly"
  | "restrictTabs"
  | "quickToggles"
  | "none";

export type FollowingRestrictFilter = "all" | "public" | "private";

export interface FollowingQuickArtistItem {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl?: string;
  readonly count?: number;
}

export interface FollowingQuickToggleChipProps {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly testID?: string;
}

export interface FollowingQuickCustomizeButtonProps {
  readonly onPress: () => void;
  readonly tooltip?: string;
}

export interface FollowingQuickArtistAvatarProps {
  readonly artist: FollowingQuickArtistItem;
  readonly selected: boolean;
  readonly onPress: () => void;
}

export interface FollowingQuickFilterStripProps {
  readonly mode: FollowingQuickBarMode;
  readonly groupByArtist: boolean;
  readonly hideBookmarked?: boolean;
  readonly hideAi?: boolean;
  readonly restrictFilter?: FollowingRestrictFilter;
  readonly selectedArtistId?: string | null;
  readonly artists?: readonly FollowingQuickArtistItem[];
  readonly showCustomizeButton?: boolean;
  readonly onToggleGroupByArtist?: () => void;
  readonly onToggleHideBookmarked?: () => void;
  readonly onToggleHideAi?: () => void;
  readonly onSelectRestrict?: (filter: FollowingRestrictFilter) => void;
  readonly onSelectArtist?: (artistId: string | null) => void;
  readonly onCustomize?: () => void;
}

const RESTRICT_OPTIONS: readonly { readonly value: FollowingRestrictFilter; readonly label: string }[] = [
  { value: "all", label: "全部" },
  { value: "public", label: "公开" },
  { value: "private", label: "悄悄" },
];

export function Tree__PtiloFollowingQuickFilterStripState__buildToggleChip(
  props: FollowingQuickToggleChipProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;

  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <View
        testID={props.testID}
        role="button"
        accessibilityLabel={props.label}
        onPress={props.onPress}
        style={{
          paddingHorizontal: 12,
          paddingVertical: 7,
          borderRadius: 999,
          backgroundColor: props.selected
            ? colors.secondaryContainer
            : colors.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: props.selected ? colors.primary : colors.outlineVariant,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: props.selected ? "700" : "500",
            color: props.selected ? colors.onSecondaryContainer : colors.onSurfaceVariant,
          }}
        >
          {props.label}
        </Text>
      </View>
    </View>
  );
}

export function Tree__PtiloFollowingQuickFilterStripState__buildCustomizeButton(
  props: FollowingQuickCustomizeButtonProps,
) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <IconButton
        testID="following_quick_filter_customize_btn"
        variant="tonal"
        size="small"
        accessibilityLabel={props.tooltip ?? "自定义快捷筛选栏"}
        onPress={props.onPress}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: theme().colors.onSecondaryContainer,
          }}
        >
          ⚙
        </Text>
      </IconButton>
    </View>
  );
}

export function Tree__FollowingQuickArtistAvatar_build(
  props: FollowingQuickArtistAvatarProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = theme().colors;
  const count = props.artist.count ?? 0;
  const initial = props.artist.name.slice(0, 1).toUpperCase() || "?";

  return (
    <View
      testID={`following_quick_artist_${props.artist.id}`}
      role="button"
      accessibilityLabel={props.artist.name}
      onPress={props.onPress}
      style={{
        width: 38,
        height: 38,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          padding: 2,
          borderRadius: 999,
          borderWidth: props.selected ? 2 : 1,
          borderColor: props.selected ? colors.primary : colors.outlineVariant,
          backgroundColor: colors.surfaceContainerHigh,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <If when={Boolean(props.artist.avatarUrl)}>
          <Image
            source={{ uri: props.artist.avatarUrl ?? "" }}
            style={{ width: 28, height: 28, borderRadius: 999 }}
            resizeMode="cover"
          />
        </If>
        <If when={!props.artist.avatarUrl}>
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: colors.onSurfaceVariant,
            }}
          >
            {initial}
          </Text>
        </If>
      </View>

      <If when={count > 1}>
        <View
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            height: 15,
            minWidth: 15,
            paddingHorizontal: 4,
            borderRadius: 999,
            backgroundColor: props.selected ? colors.primary : colors.secondaryContainer,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              fontSize: 9,
              fontWeight: "700",
              color: props.selected ? colors.onPrimary : colors.onSecondaryContainer,
            }}
          >
            {count > 99 ? "99+" : `${count}`}
          </Text>
        </View>
      </If>
    </View>
  );
}

export function Tree__PtiloFollowingQuickFilterStripState_build(
  props: FollowingQuickFilterStripProps,
) {
  if (props.mode === "none") {
    return <View style={{ width: 0, height: 0 }} />;
  }

  const artists = props.artists ?? [];
  const restrictFilter = props.restrictFilter ?? "all";
  const showGroupChip = props.mode === "groupAndArtists" || props.mode === "quickToggles";
  const showArtists = props.mode === "groupAndArtists" || props.mode === "artistsOnly";
  const showRestrict = props.mode === "restrictTabs";
  const showQuickToggles = props.mode === "quickToggles";

  return (
    <View style={{ height: 44, justifyContent: "center" }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 2,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        }}
      >
        <If when={showGroupChip && Boolean(props.onToggleGroupByArtist)}>
          <Tree__PtiloFollowingQuickFilterStripState__buildToggleChip
            testID="following_quick_group_toggle"
            label="按画师分组"
            selected={props.groupByArtist}
            onPress={() => props.onToggleGroupByArtist?.()}
          />
        </If>

        <If when={showArtists && artists.length > 0}>
          <Each of={artists} key={(item) => item.id}>
            {(item) => (
              <View style={{ alignItems: "center", justifyContent: "center" }}>
                <Tree__FollowingQuickArtistAvatar_build
                  artist={item()}
                  selected={props.selectedArtistId === item().id}
                  onPress={() => {
                    const id = item().id;
                    props.onSelectArtist?.(props.selectedArtistId === id ? null : id);
                  }}
                />
              </View>
            )}
          </Each>
        </If>

        <If when={showRestrict}>
          <Each of={RESTRICT_OPTIONS} key={(opt) => opt.value}>
            {(opt) => (
              <Tree__PtiloFollowingQuickFilterStripState__buildToggleChip
                testID={`following_quick_restrict_${opt().value}`}
                label={opt().label}
                selected={restrictFilter === opt().value}
                onPress={() => props.onSelectRestrict?.(opt().value)}
              />
            )}
          </Each>
        </If>

        <If when={showQuickToggles && Boolean(props.onToggleHideBookmarked)}>
          <Tree__PtiloFollowingQuickFilterStripState__buildToggleChip
            testID="following_quick_hide_bookmarked"
            label="仅看未收藏"
            selected={Boolean(props.hideBookmarked)}
            onPress={() => props.onToggleHideBookmarked?.()}
          />
        </If>

        <If when={showQuickToggles && Boolean(props.onToggleHideAi)}>
          <Tree__PtiloFollowingQuickFilterStripState__buildToggleChip
            testID="following_quick_hide_ai"
            label="隐藏 AI"
            selected={Boolean(props.hideAi)}
            onPress={() => props.onToggleHideAi?.()}
          />
        </If>

        <If when={Boolean(props.showCustomizeButton && props.onCustomize)}>
          <Tree__PtiloFollowingQuickFilterStripState__buildCustomizeButton
            onPress={() => props.onCustomize?.()}
          />
        </If>
      </ScrollView>
    </View>
  );
}
