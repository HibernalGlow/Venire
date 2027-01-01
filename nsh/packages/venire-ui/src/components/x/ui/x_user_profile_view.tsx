// vendor/ptilo/flutter/lib/features/x/ui/x_user_profile_view.dart
// Shared PtiloArtistHeroBanner + connected tab bar + embedded zero-top-inset parity.

import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Divider, Icon, IconButton } from "nsh-m3";
import { CHAT_BUBBLE } from "nsh-m3/icons/rounded";
import {
  PtiloArtistHeroBanner,
  type ArtistHeroMetric,
} from "../../detail/ptilo_artist_hero_banner";
import { DetailGlyph } from "../../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export type XUserProfileTab =
  | "posts"
  | "replies"
  | "media"
  | "likes"
  | "highlights"
  | "articles"
  | "reposts";

export interface XUserProfileViewProps {
  name?: string;
  handle?: string;
  bio?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  verified?: boolean;
  followingCount?: number;
  followersCount?: number;
  statusesCount?: number;
  isFollowing?: boolean;
  isMuted?: boolean;
  isBlocked?: boolean;
  wide?: boolean;
  embedded?: boolean;
  showTopBar?: boolean;
  activeTab?: XUserProfileTab;
  errorMessage?: string;
  posts?: readonly { id: string; text: string }[];
  mediaSlot?: JSX.Element;
  onSelectTab?: (tab: XUserProfileTab) => void;
  onBack?: () => void;
  onRefresh?: () => void;
  onToggleFollow?: () => void;
  onSendDm?: () => void;
  onHandoffMedia?: () => void;
  onOpenExternal?: () => void;
  onToggleMute?: () => void;
  onToggleBlock?: () => void;
}

const PROFILE_TABS: readonly {
  readonly id: XUserProfileTab;
  readonly label: string;
}[] = [
  { id: "posts", label: "帖子" },
  { id: "replies", label: "回复" },
  { id: "media", label: "媒体" },
  { id: "likes", label: "喜欢" },
  { id: "highlights", label: "精选" },
  { id: "articles", label: "长文" },
  { id: "reposts", label: "转发" },
];

export function Tree__XUserProfileViewState__buildErrorBanner(props: {
  message: string;
  onRetry?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="filled" radius={12} containerColor="surfaceContainer">
      <View
        class="flex-row items-center justify-between p-[12px] gap-[8px]"
        style={{
          borderWidth: 1,
          borderColor: theme().colors.error,
          borderRadius: 12,
        }}
      >
        <Text class="text-[12px] flex-1" style={{ color: theme().colors.error }}>
          {props.message}
        </Text>
        {props.onRetry ? (
          <Button variant="text" label="刷新" onPress={() => props.onRetry?.()} />
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__XUserProfileViewState_build(props: XUserProfileViewProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const localTab = signal<XUserProfileTab>(props.activeTab ?? "posts");
  const activeTab = () => props.activeTab ?? localTab();
  const embedded = () => Boolean(props.embedded);
  const wide = () => props.wide ?? true;
  const showTopBar = () => props.showTopBar ?? !embedded();
  const posts = () => props.posts ?? [];
  const displayName = () => props.name?.trim() || "用户";
  const handleText = () => `@${(props.handle ?? "user").replace(/^@+/, "")}`;

  const metrics = (): readonly ArtistHeroMetric[] => [
    { label: "正在关注", count: props.followingCount ?? 0 },
    {
      label: "关注者",
      count: props.followersCount ?? 0,
      highlighted: (props.followersCount ?? 0) > 0,
    },
    { label: "帖子", count: props.statusesCount ?? 0 },
  ];

  const heroActions = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {props.onHandoffMedia ? (
        <IconButton
          testID="x_profile_handoff_media_btn"
          accessibilityLabel="转交媒体查看"
          variant="tonal"
          size="small"
          onPress={props.onHandoffMedia}
        >
          <DetailGlyph name="book" size={16} color={() => colors().onSecondaryContainer} />
        </IconButton>
      ) : null}
      {props.onSendDm ? (
        <IconButton
          testID="x_profile_dm_btn"
          accessibilityLabel="发送私信"
          variant="tonal"
          size="small"
          onPress={props.onSendDm}
        >
          <Icon source={CHAT_BUBBLE} size={16} color="onSecondaryContainer" />
        </IconButton>
      ) : null}
    </View>
  );

  const verifiedBadge = props.verified ? (
    <View
      style={{
        width: 18,
        height: 18,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors().primaryContainer,
      }}
    >
      <DetailGlyph name="check" size={11} color={() => colors().onPrimaryContainer} />
    </View>
  ) : undefined;

  return (
    <Scroll
      testID="x_user_profile_view"
      class="flex-1"
      style={{ backgroundColor: colors().surface }}
    >
      <View
        style={{
          paddingTop: embedded() ? 0 : 8,
          paddingBottom: 16,
          gap: 8,
        }}
      >
        {showTopBar() ? (
          <View
            testID="x_profile_top_bar"
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 12,
              paddingVertical: 4,
              gap: 8,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                flex: 1,
                minWidth: 0,
              }}
            >
              {props.onBack ? (
                <IconButton
                  testID="x_profile_back_btn"
                  accessibilityLabel="返回"
                  variant="tonal"
                  size="small"
                  onPress={props.onBack}
                >
                  <DetailGlyph name="back" size={18} color={() => colors().onSurface} />
                </IconButton>
              ) : null}
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: colors().onSurface,
                  maxLines: 1,
                  textOverflow: "ellipsis",
                  flexShrink: 1,
                }}
              >
                {`${displayName()} · ${handleText()}`}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              {props.onRefresh ? (
                <Button
                  testID="x_profile_refresh_btn"
                  variant="text"
                  size="extraSmall"
                  label="刷新"
                  onPress={() => props.onRefresh?.()}
                />
              ) : null}
              {props.onToggleMute ? (
                <Button
                  variant="text"
                  size="extraSmall"
                  label={props.isMuted ? "取消屏蔽" : "屏蔽"}
                  onPress={() => props.onToggleMute?.()}
                />
              ) : null}
              {props.onToggleBlock ? (
                <Button
                  variant="text"
                  size="extraSmall"
                  label={props.isBlocked ? "取消拉黑" : "拉黑"}
                  onPress={() => props.onToggleBlock?.()}
                />
              ) : null}
            </View>
          </View>
        ) : null}

        {props.errorMessage ? (
          <View style={{ paddingHorizontal: 12 }}>
            <Tree__XUserProfileViewState__buildErrorBanner
              message={props.errorMessage}
              onRetry={props.onRefresh}
            />
          </View>
        ) : null}

        <PtiloArtistHeroBanner
          artistName={displayName()}
          artistSubtitle={handleText()}
          bio={props.bio}
          avatar={props.avatarUrl}
          backgroundImage={props.bannerUrl}
          isFollowing={props.isFollowing}
          metrics={metrics()}
          wide={wide()}
          embedded={embedded()}
          badge={verifiedBadge}
          actions={heroActions}
          onOpenExternal={props.onOpenExternal}
          onToggleFollow={props.onToggleFollow}
        />

        <View style={{ paddingHorizontal: 12 }}>
          <Scroll horizontal scrollbar={false}>
            <ButtonGroup
              testID="x_profile_tabs"
              variant="connected"
              size={wide() ? "small" : "extraSmall"}
              spacing={2}
            >
              {PROFILE_TABS.map((tab) => (
                <ButtonGroupItem
                  testID={`x_profile_tab_${tab.id}`}
                  selected={activeTab() === tab.id}
                  accessibilityLabel={tab.label}
                  onPress={() => {
                    localTab.set(tab.id);
                    props.onSelectTab?.(tab.id);
                  }}
                >
                  {tab.label}
                </ButtonGroupItem>
              ))}
            </ButtonGroup>
          </Scroll>
        </View>

        <Divider />

        <View style={{ paddingHorizontal: 12, gap: 10 }}>
          {activeTab() === "media" && props.mediaSlot ? (
            props.mediaSlot
          ) : (
            posts().map((post) => (
              <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
                <View class="p-[12px]">
                  <Text class="text-[13px]" style={{ color: colors().onSurface }}>
                    {post.text}
                  </Text>
                </View>
              </Card>
            ))
          )}
        </View>
      </View>
    </Scroll>
  );
}
