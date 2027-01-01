// Full NSH TSX replica of vendor/ptilo/flutter/lib/features/x/ui/x_user_profile_view.dart
// Reuses PtiloArtistHeroBanner + connected ButtonGroup tabs + overflow Menu +
// 4-state handling (loading / error / empty / pagination) + interactive X feed post cards.

import { Scroll, signal, Text, View, type JSX } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Divider,
  Icon,
  IconButton,
  Menu,
  MenuItem,
} from "nsh-m3";
import {
  ARTICLE,
  BLOCK,
  CHAT_BUBBLE,
  FAVORITE,
  MORE_VERT,
  PHOTO_LIBRARY,
  REFRESH,
  STAR,
  VIEW_AGENDA,
  VOLUME_OFF,
  VOLUME_UP,
} from "nsh-m3/icons/rounded";
import {
  PtiloArtistHeroBanner,
  type ArtistHeroMetric,
} from "../../detail/ptilo_artist_hero_banner";
import { DetailGlyph } from "../../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";
import {
  Tree__PtiloXFeedViews__buildFlarePostCard,
  type XFeedPostItem,
} from "../ptilo_x_feed";

export type XUserProfileTab =
  | "posts"
  | "replies"
  | "media"
  | "likes"
  | "highlights"
  | "articles"
  | "reposts";

export interface XUserProfilePostItem extends XFeedPostItem {
  readonly media?: readonly unknown[];
  readonly mediaUrls?: readonly string[];
}

export interface XUserProfileViewProps {
  readonly userId?: string;
  readonly name?: string;
  readonly handle?: string;
  readonly bio?: string;
  readonly avatarUrl?: string;
  readonly bannerUrl?: string;
  readonly verified?: boolean;
  readonly followingCount?: number;
  readonly followersCount?: number;
  readonly statusesCount?: number;
  readonly isFollowing?: boolean;
  readonly isMuted?: boolean;
  readonly isBlocked?: boolean;
  readonly wide?: boolean;
  readonly embedded?: boolean;
  readonly showTopBar?: boolean;
  readonly activeTab?: XUserProfileTab;
  readonly loading?: boolean;
  readonly loadingMore?: boolean;
  readonly hasMore?: boolean;
  readonly errorCode?: string | null;
  readonly errorMessage?: string | null;
  readonly posts?: readonly (XUserProfilePostItem | { id: string; text: string })[];
  readonly mediaSlot?: JSX.Element;
  readonly onSelectTab?: (tab: XUserProfileTab) => void;
  readonly onBack?: () => void;
  readonly onRefresh?: () => void;
  readonly onLoadMore?: () => void;
  readonly onToggleFollow?: () => void;
  readonly onSendDm?: () => void;
  readonly onHandoffMedia?: () => void;
  readonly onHandoffPosts?: (
    userId: string,
    title: string,
    posts: readonly XUserProfilePostItem[],
  ) => void;
  readonly onOpenExternal?: () => void;
  readonly onOpenPost?: (post: XFeedPostItem) => void;
  readonly onOpenAuthor?: (post: XFeedPostItem) => void;
  readonly onToggleLike?: (post: XFeedPostItem) => void;
  readonly onToggleRetweet?: (post: XFeedPostItem) => void;
  readonly onToggleBookmark?: (post: XFeedPostItem) => void;
  readonly onReply?: (post: XFeedPostItem) => void;
  readonly onQuote?: (post: XFeedPostItem) => void;
  readonly onToggleMute?: () => void;
  readonly onToggleBlock?: () => void;
}

const PROFILE_TABS: readonly {
  readonly id: XUserProfileTab;
  readonly label: string;
  readonly icon: string;
}[] = [
  { id: "posts", label: "帖子", icon: VIEW_AGENDA },
  { id: "replies", label: "回复", icon: CHAT_BUBBLE },
  { id: "media", label: "媒体", icon: PHOTO_LIBRARY },
  { id: "likes", label: "喜欢", icon: FAVORITE },
  { id: "highlights", label: "精选", icon: STAR },
  { id: "articles", label: "长文", icon: ARTICLE },
  { id: "reposts", label: "转发", icon: REFRESH },
];

function hasMedia(post: XUserProfilePostItem | { id: string; text: string }): boolean {
  const candidate = post as XUserProfilePostItem;
  if ((candidate.mediaCount ?? 0) > 0 || candidate.hasVideo || candidate.isAnimatedGif) {
    return true;
  }
  if (Array.isArray(candidate.media) && candidate.media.length > 0) return true;
  if (
    Array.isArray(candidate.mediaUrls) &&
    candidate.mediaUrls.some((url) => typeof url === "string" && url.trim().length > 0)
  ) {
    return true;
  }
  return false;
}

function asFeedPost(
  post: XUserProfilePostItem | { id: string; text: string },
  fallbackName: string,
  fallbackHandle: string,
): XFeedPostItem {
  const candidate = post as XUserProfilePostItem;
  return {
    ...candidate,
    id: post.id,
    text: candidate.text ?? post.text,
    authorName: candidate.authorName ?? fallbackName,
    authorHandle: candidate.authorHandle ?? fallbackHandle,
  };
}

export function Tree__XUserProfileViewState__buildErrorBanner(props: {
  message: string;
  onRetry?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card
      testID="x_user_profile_error_banner"
      variant="filled"
      radius={12}
      containerColor="surfaceContainer"
    >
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
          <Button variant="text" label="重试" onPress={() => props.onRetry?.()} />
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__XUserProfileViewState_build(props: XUserProfileViewProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const localTab = signal<XUserProfileTab>(props.activeTab ?? "posts");
  const overflowOpen = signal(false);
  const activeTab = () => props.activeTab ?? localTab();
  const embedded = () => Boolean(props.embedded);
  const wide = () => props.wide ?? true;
  const showTopBar = () => props.showTopBar ?? !embedded();
  const posts = () => props.posts ?? [];
  const displayName = () => props.name?.trim() || "用户主页";
  const rawHandle = () => (props.handle ?? "").replace(/^@+/, "");
  const handleText = () => (rawHandle() ? `@${rawHandle()}` : "");
  const errorText = () =>
    props.errorMessage?.trim() ||
    (props.errorCode ? `错误代码：${props.errorCode}` : "");

  const mediaPosts = () =>
    posts().filter((p) => hasMedia(p)) as readonly XUserProfilePostItem[];
  const showHandoff = () =>
    Boolean(props.onHandoffMedia) ||
    (activeTab() === "media" && Boolean(props.onHandoffPosts) && mediaPosts().length > 0);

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
      {showHandoff() ? (
        <IconButton
          testID="x_profile_handoff_media"
          accessibilityLabel="转交媒体查看"
          variant="tonal"
          size="small"
          onPress={() => {
            if (props.onHandoffMedia) {
              props.onHandoffMedia();
            } else if (props.onHandoffPosts) {
              props.onHandoffPosts(
                props.userId ?? rawHandle(),
                displayName(),
                mediaPosts(),
              );
            }
          }}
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
      testID="x_profile_verified_badge"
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

  const hasOverflow = Boolean(props.onToggleMute || props.onToggleBlock);

  return (
    <Scroll
      testID="x_user_profile_view"
      class="flex-1"
      style={{ backgroundColor: colors().surface }}
    >
      <View
        style={{
          paddingTop: embedded() ? 0 : 6,
          paddingBottom: 24,
          gap: 8,
        }}
      >
        {showTopBar() ? (
          <View
            testID="x_user_profile_top_bar_host"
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
                  fontWeight: "800",
                  color: colors().onSurface,
                  maxLines: 1,
                  textOverflow: "ellipsis",
                  flexShrink: 1,
                }}
              >
                {handleText() ? `${displayName()} · ${handleText()}` : displayName()}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 }}>
              {props.onRefresh ? (
                <IconButton
                  testID="x_user_refresh_btn"
                  accessibilityLabel="刷新资料与动态"
                  variant="tonal"
                  size="small"
                  onPress={() => props.onRefresh?.()}
                >
                  <DetailGlyph
                    name="refresh"
                    size={16}
                    color={() => colors().onSecondaryContainer}
                  />
                </IconButton>
              ) : null}
              {hasOverflow ? (
                <Menu
                  open={overflowOpen()}
                  presentation="popover"
                  placement="bottom"
                  align="end"
                  onOpenChange={(e) => overflowOpen.set(e.open)}
                  trigger={
                    <IconButton
                      testID="x_user_overflow_btn"
                      accessibilityLabel="更多操作"
                      variant={overflowOpen() ? "filled" : "tonal"}
                      size="small"
                      selected={overflowOpen()}
                    >
                      <Icon
                        source={MORE_VERT}
                        size={17}
                        color={overflowOpen() ? "onPrimary" : "onSecondaryContainer"}
                      />
                    </IconButton>
                  }
                >
                  {props.onToggleMute ? (
                    <MenuItem
                      label={props.isMuted ? "取消屏蔽" : "屏蔽该用户"}
                      leadingIcon={
                        <Icon
                          source={props.isMuted ? VOLUME_UP : VOLUME_OFF}
                          size={16}
                          color="onSurfaceVariant"
                        />
                      }
                      onSelect={() => {
                        overflowOpen.set(false);
                        props.onToggleMute?.();
                      }}
                    />
                  ) : null}
                  {props.onToggleBlock ? (
                    <MenuItem
                      label={props.isBlocked ? "取消拉黑" : "拉黑该用户"}
                      leadingIcon={<Icon source={BLOCK} size={16} color="onSurfaceVariant" />}
                      onSelect={() => {
                        overflowOpen.set(false);
                        props.onToggleBlock?.();
                      }}
                    />
                  ) : null}
                </Menu>
              ) : null}
            </View>
          </View>
        ) : null}

        {errorText() && posts().length > 0 ? (
          <View style={{ paddingHorizontal: embedded() ? 0 : 12 }}>
            <Tree__XUserProfileViewState__buildErrorBanner
              message={errorText()}
              onRetry={props.onRefresh}
            />
          </View>
        ) : null}

        <PtiloArtistHeroBanner
          artistName={displayName()}
          artistSubtitle={handleText() || undefined}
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

        <View style={{ paddingHorizontal: embedded() ? 0 : 12 }}>
          <Scroll horizontal scrollbar={false}>
            <ButtonGroup
              testID="x_profile_tabs"
              variant="connected"
              size={wide() ? "small" : "extraSmall"}
              spacing={2}
            >
              {PROFILE_TABS.map((tab) => {
                const selected = activeTab() === tab.id;
                return (
                  <ButtonGroupItem
                    testID={`x_user_tab_${tab.id}`}
                    selected={selected}
                    label={tab.label}
                    leadingIcon={
                      <Icon
                        source={tab.icon}
                        size={15}
                        color={selected ? "onSecondaryContainer" : "onSurfaceVariant"}
                      />
                    }
                    accessibilityLabel={tab.label}
                    onPress={() => {
                      localTab.set(tab.id);
                      props.onSelectTab?.(tab.id);
                    }}
                  />
                );
              })}
            </ButtonGroup>
          </Scroll>
        </View>

        <Divider />

        <View style={{ paddingHorizontal: embedded() ? 0 : 12, gap: 10 }}>
          {activeTab() === "media" && props.mediaSlot ? (
            props.mediaSlot
          ) : props.loading && posts().length === 0 ? (
            <Card
              testID="x_user_profile_loading"
              variant="filled"
              radius={14}
              containerColor="surfaceContainerLow"
            >
              <View class="items-center justify-center p-[24px] gap-[8px]">
                <Text style={{ fontSize: 13, color: colors().onSurfaceVariant }}>
                  正在加载用户动态…
                </Text>
              </View>
            </Card>
          ) : errorText() && posts().length === 0 ? (
            <Card
              testID="x_user_profile_error"
              variant="filled"
              radius={14}
              containerColor="surfaceContainer"
            >
              <View
                class="items-center justify-center p-[24px] gap-[10px]"
                style={{ borderWidth: 1, borderColor: colors().error, borderRadius: 14 }}
              >
                <Text style={{ fontSize: 13, color: colors().error, textAlign: "center" }}>
                  {errorText()}
                </Text>
                {props.onRefresh ? (
                  <Button
                    testID="x_user_profile_retry"
                    variant="tonal"
                    size="small"
                    label="重试"
                    onPress={() => props.onRefresh?.()}
                  />
                ) : null}
              </View>
            </Card>
          ) : posts().length === 0 ? (
            <Card
              testID="x_user_profile_empty"
              variant="outlined"
              radius={14}
              containerColor="surfaceContainerLow"
            >
              <View class="items-center justify-center p-[24px]">
                <Text style={{ fontSize: 13, color: colors().onSurfaceVariant }}>
                  该栏目暂无帖子
                </Text>
              </View>
            </Card>
          ) : (
            <>
              {posts().map((post) => (
                <Tree__PtiloXFeedViews__buildFlarePostCard
                  post={asFeedPost(post, displayName(), rawHandle())}
                  sourcePrefix="x_user_profile"
                  onOpenPost={props.onOpenPost}
                  onOpenAuthor={props.onOpenAuthor}
                  onToggleLike={props.onToggleLike}
                  onToggleRetweet={props.onToggleRetweet}
                  onToggleBookmark={props.onToggleBookmark}
                  onReply={props.onReply}
                  onQuote={props.onQuote}
                />
              ))}
              {props.hasMore ? (
                <View style={{ alignItems: "center", paddingTop: 4 }}>
                  <Button
                    testID="x_user_profile_load_more"
                    variant="outlined"
                    size="small"
                    label={props.loadingMore ? "加载中..." : "加载更多"}
                    disabled={props.loadingMore}
                    onPress={() => props.onLoadMore?.()}
                  />
                </View>
              ) : null}
            </>
          )}
        </View>
      </View>
    </Scroll>
  );
}
