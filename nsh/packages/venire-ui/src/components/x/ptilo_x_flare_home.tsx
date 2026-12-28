// Rewrite of vendor/ptilo/flutter/lib/features/x/ptilo_x_flare_home.dart
import { Each, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__PtiloXFeedViews__buildFlarePostCard,
  Tree__PtiloXFeedViews__buildTimelineTab,
  type XFeedPostItem,
  type XTimelineTabProps,
} from "./ptilo_x_feed";
import { Tree__XArticleReaderSheetState_build, type XArticleReaderSheetProps } from "./ui/x_article_sheet";
import { Tree__XComposeSheetState_build, type XComposeSheetProps } from "./ui/x_compose_sheet";
import {
  Tree_XDiscoverPanel_build,
  Tree_XPinnableTabsSheet_build,
  type XDiscoverPanelProps,
  type XHomeTabDescriptor,
  type XPinnableTabsSheetProps,
} from "./ui/x_discover_and_tabs_sheet";
import type { XPollChoice } from "./ui/x_post_card";
import {
  Tree__XPostDetailViewState_build,
  type XCompactPost,
} from "./ui/x_post_detail_view";
import { Tree__XUserProfileViewState_build } from "./ui/x_user_profile_view";
import {
  Tree__XRecommendHistorySheetState_build,
  type XRecommendHistorySheetProps,
} from "./presenter/x_recommend_history_store";

export interface XBubbleStageWrapperProps {
  readonly body?: VNode;
  readonly bubbleStage?: VNode;
  readonly bubbleFocused?: boolean;
}

export interface XTimelineMediaEntry {
  readonly kind?: string;
  readonly previewUrl?: string;
  readonly playbackUrl?: string;
  readonly width?: number;
  readonly height?: number;
}

export interface XUnifiedTopBarProps {
  readonly title?: string;
  readonly tabs?: readonly XHomeTabDescriptor[];
  readonly selectedTabId?: string;
  readonly showHomeTabs?: boolean;
  readonly authenticated?: boolean;
  readonly available?: boolean;
  readonly busy?: boolean;
  readonly onSelectTab?: (tabId: string) => void;
  readonly onToggleLayout?: () => void;
  readonly onOpenHistory?: () => void;
  readonly onOpenDiscover?: () => void;
  readonly onOpenCompose?: () => void;
  readonly onOpenManageTabs?: () => void;
  readonly onRefresh?: () => void;
}

export interface XMobileSectionSwitchProps {
  readonly activeSection?: string;
  readonly notificationsUnread?: number;
  readonly dmUnread?: number;
  readonly onSelectSection?: (section: string) => void;
}

export interface XFlareHomeSectionProps extends XTimelineTabProps {
  readonly activeTabKind?: string;
  readonly extendedItems?: readonly XFeedPostItem[];
  readonly extendedLoading?: boolean;
  readonly extendedError?: string | null;
  readonly extendedHasMore?: boolean;
  readonly onExtendedRefresh?: () => void;
  readonly onExtendedLoadMore?: () => void;
}

export interface XExtendedTimelineTabProps {
  readonly items?: readonly XFeedPostItem[];
  readonly loading?: boolean;
  readonly errorCode?: string | null;
  readonly hasMore?: boolean;
  readonly onRefresh?: () => void;
  readonly onLoadMore?: () => void;
  readonly onOpenPost?: (post: XFeedPostItem) => void;
  readonly onOpenAuthor?: (post: XFeedPostItem) => void;
  readonly onToggleLike?: (post: XFeedPostItem) => void;
  readonly onToggleRetweet?: (post: XFeedPostItem) => void;
  readonly onToggleBookmark?: (post: XFeedPostItem) => void;
  readonly onReply?: (post: XFeedPostItem) => void;
  readonly onQuote?: (post: XFeedPostItem) => void;
}

export interface XPostDetailOpenProps {
  readonly postId?: string;
  readonly title?: string;
  readonly body?: string;
  readonly post?: XFeedPostItem;
  readonly authorId?: string;
  readonly authorName?: string;
  readonly authorHandle?: string;
  readonly createdAt?: string;
  readonly articleTitle?: string;
  readonly articleBody?: string;
  readonly spaceTitle?: string;
  readonly pollChoices?: readonly XPollChoice[];
  readonly replies?: readonly XCompactPost[];
  readonly replySort?: "relevance" | "latest" | "likes";
  readonly errorCode?: string | null;
  readonly onReplySortChange?: (sort: "relevance" | "latest" | "likes") => void;
  readonly onRefresh?: () => void;
  readonly onLoadMoreReplies?: () => void;
  readonly onVote?: (index: number) => void;
  readonly onOpenUser?: (userId: string, handle: string) => void;
  readonly onOpenPost?: (post: XFeedPostItem) => void;
  readonly onReply?: (post: XFeedPostItem) => void;
  readonly onQuote?: (post: XFeedPostItem) => void;
  readonly onClose?: () => void;
}

export interface XUserProfileOpenProps {
  readonly userId?: string;
  readonly handle?: string;
  readonly displayName?: string;
  readonly bio?: string;
  readonly avatarUrl?: string;
  readonly followingCount?: number;
  readonly followersCount?: number;
  readonly statusesCount?: number;
  readonly isFollowing?: boolean;
  readonly isMuted?: boolean;
  readonly isBlocked?: boolean;
  readonly errorMessage?: string | null;
  readonly posts?: readonly XFeedPostItem[];
  readonly onRefresh?: () => void;
  readonly onToggleFollow?: (nextFollowing: boolean) => void;
  readonly onSendDm?: (userId: string, handle: string) => void;
  readonly onToggleMute?: (nextMuted: boolean) => void;
  readonly onToggleBlock?: (nextBlocked: boolean) => void;
  readonly onOpenPost?: (post: XFeedPostItem) => void;
  readonly onHandoffPosts?: (profileId: string, title: string, posts: readonly XFeedPostItem[]) => void;
  readonly onClose?: () => void;
}

/**
 * Retains main body and optional bubble stage without losing state.
 */
export function Tree__PtiloXFlareHome__wrapWithBubbleStage(
  props: XBubbleStageWrapperProps = {},
): VNode {
  if (!props.bubbleStage) {
    return <View style={{ flex: 1, width: "100%" }}>{props.body ?? null}</View>;
  }
  return (
    <View testID="x_bubble_stage_host" style={{ flex: 1, width: "100%" }}>
      {props.bubbleFocused ? props.bubbleStage : props.body ?? null}
    </View>
  );
}

/**
 * Opens the X compose sheet view.
 */
export function Tree__PtiloXFlareHome__openCompose(
  props: XComposeSheetProps = {},
): VNode {
  return <Tree__XComposeSheetState_build {...props} />;
}

/**
 * Opens the X post detail view using nsh-m3 semantic layout and XPostDetailView.
 */
export function Tree__PtiloXFlareHome__openPostDetail(
  props: XPostDetailOpenProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const resolvedPostId = (props.postId ?? props.post?.id ?? "").trim();
  const rawHandle = (props.authorHandle ?? props.post?.authorHandle ?? "").trim().replace(/^@+/, "");
  const resolvedAuthorId = (props.authorId ?? props.post?.authorId ?? rawHandle).trim();
  const resolvedAuthorName = (props.authorName ?? props.post?.authorName ?? "").trim() || (rawHandle ? `@${rawHandle}` : "未知作者");
  const resolvedBody = props.body ?? props.post?.text;
  const hasContent = Boolean(resolvedPostId || resolvedBody || props.post || props.articleTitle || props.spaceTitle);

  const localSort = signal<"relevance" | "latest" | "likes">(props.replySort ?? "relevance");
  const currentSort = () => props.replySort ?? localSort();
  const handleSortChange = (next: "relevance" | "latest" | "likes") => {
    localSort.set(next);
    props.onReplySortChange?.(next);
  };

  const postPayload: XFeedPostItem = props.post ?? {
    id: resolvedPostId || "default",
    authorId: resolvedAuthorId || undefined,
    authorName: resolvedAuthorName,
    authorHandle: rawHandle || undefined,
    text: resolvedBody,
    createdAt: props.createdAt,
  };

  const focalPost: XCompactPost | undefined = hasContent
    ? {
        id: postPayload.id,
        authorName: resolvedAuthorName,
        authorHandle: rawHandle || "x",
        text: resolvedBody ?? (resolvedPostId ? `正在查看帖子 ${resolvedPostId}` : ""),
        createdAt: props.createdAt ?? props.post?.createdAt,
      }
    : undefined;

  return (
    <Card
      testID={`x_post_detail_modal_${resolvedPostId || "default"}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`帖子详情 ${resolvedPostId}`}
      style={{ flex: 1, width: "100%", padding: 14, rowGap: 10 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
          rowGap: 6,
          flexWrap: "wrap",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flexWrap: "wrap" }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
            {props.title ?? "帖子详情"}
          </Text>
          {resolvedPostId ? (
            <Badge
              inline
              testID="x_post_detail_id_badge"
              label={`#${resolvedPostId}`}
              accessibilityLabel={`帖子编号 ${resolvedPostId}`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          ) : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6, flexWrap: "wrap" }}>
          {props.onOpenUser && (resolvedAuthorId || rawHandle) ? (
            <Button
              testID="x_post_detail_open_author_btn"
              variant="tonal"
              size="extraSmall"
              label="查看作者"
              accessibilityLabel={`查看作者 ${resolvedAuthorName}`}
              onPress={() => props.onOpenUser?.(resolvedAuthorId, rawHandle)}
            />
          ) : null}
          {props.onReply && hasContent ? (
            <Button
              testID="x_post_detail_reply_btn"
              variant="tonal"
              size="extraSmall"
              label="回复"
              accessibilityLabel="回复当前帖子"
              onPress={() => props.onReply?.(postPayload)}
            />
          ) : null}
          {props.onQuote && hasContent ? (
            <Button
              testID="x_post_detail_quote_btn"
              variant="outlined"
              size="extraSmall"
              label="引用"
              accessibilityLabel="引用当前帖子"
              onPress={() => props.onQuote?.(postPayload)}
            />
          ) : null}
          {props.onClose ? (
            <Button
              testID="x_post_detail_close_btn"
              variant="text"
              size="extraSmall"
              label="关闭"
              accessibilityLabel="关闭帖子详情"
              onPress={props.onClose}
            />
          ) : null}
        </View>
      </View>

      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

      {!hasContent ? (
        <View
          testID="x_post_detail_empty"
          style={{ paddingVertical: 20, alignItems: "center", rowGap: 8 }}
        >
          <Text style={{ fontSize: 13.5, color: scheme().onSurfaceVariant }}>
            未选择帖子
          </Text>
          {props.onRefresh ? (
            <Button
              variant="tonal"
              size="small"
              label="刷新"
              accessibilityLabel="刷新帖子详情"
              onPress={props.onRefresh}
            />
          ) : null}
        </View>
      ) : (
        <Tree__XPostDetailViewState_build
          focalPost={focalPost}
          articleTitle={props.articleTitle}
          articleBody={props.articleBody}
          spaceTitle={props.spaceTitle}
          pollChoices={props.pollChoices}
          replies={props.replies}
          replySort={currentSort()}
          errorCode={props.errorCode ?? undefined}
          onReplySortChange={handleSortChange}
          onRefresh={props.onRefresh}
          onLoadMoreReplies={props.onLoadMoreReplies}
          onVote={props.onVote}
        />
      )}
    </Card>
  );
}

/**
 * Opens the X long-form article reader sheet.
 */
export function Tree__PtiloXFlareHome__openArticleReader(
  props: XArticleReaderSheetProps = {},
): VNode {
  return <Tree__XArticleReaderSheetState_build {...props} />;
}

/**
 * Opens the X user profile view using nsh-m3 semantic layout and XUserProfileView.
 */
export function Tree__PtiloXFlareHome__openUserProfile(
  props: XUserProfileOpenProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const handle = (props.handle ?? "").trim().replace(/^@+/, "");
  const resolvedUserId = (props.userId ?? handle).trim();
  const name = (props.displayName ?? "").trim() || (handle ? `@${handle}` : props.userId ?? "用户主页");
  const profilePosts = props.posts ?? [];

  const localFollowing = signal<boolean>(props.isFollowing ?? false);
  const localMuted = signal<boolean>(props.isMuted ?? false);
  const localBlocked = signal<boolean>(props.isBlocked ?? false);

  const isFollowing = () => props.isFollowing ?? localFollowing();
  const isMuted = () => props.isMuted ?? localMuted();
  const isBlocked = () => props.isBlocked ?? localBlocked();

  const toggleFollow = () => {
    const next = !isFollowing();
    localFollowing.set(next);
    props.onToggleFollow?.(next);
  };
  const toggleMute = () => {
    const next = !isMuted();
    localMuted.set(next);
    props.onToggleMute?.(next);
  };
  const toggleBlock = () => {
    const next = !isBlocked();
    localBlocked.set(next);
    props.onToggleBlock?.(next);
  };

  return (
    <Card
      testID={`x_user_profile_modal_${resolvedUserId || "default"}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`用户主页 ${name}`}
      style={{ flex: 1, width: "100%", padding: 14, rowGap: 10 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
          rowGap: 6,
          flexWrap: "wrap",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flexWrap: "wrap" }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
            {name}
          </Text>
          {handle ? (
            <Badge
              inline
              testID="x_user_profile_handle_badge"
              label={`@${handle}`}
              accessibilityLabel={`用户名 @${handle}`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          ) : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6, flexWrap: "wrap" }}>
          {props.onHandoffPosts && profilePosts.length > 0 ? (
            <Button
              testID="x_user_profile_handoff_btn"
              variant="tonal"
              size="extraSmall"
              label="作品接力"
              accessibilityLabel={`交接 ${name} 的 ${profilePosts.length} 条帖子至阅读器`}
              onPress={() => props.onHandoffPosts?.(resolvedUserId, name, profilePosts)}
            />
          ) : null}
          {props.onClose ? (
            <Button
              testID="x_user_profile_close_btn"
              variant="text"
              size="extraSmall"
              label="关闭"
              accessibilityLabel="关闭用户主页"
              onPress={props.onClose}
            />
          ) : null}
        </View>
      </View>

      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

      <Tree__XUserProfileViewState_build
        name={name}
        handle={handle || "user"}
        bio={props.bio}
        avatarUrl={props.avatarUrl}
        followingCount={props.followingCount}
        followersCount={props.followersCount}
        statusesCount={props.statusesCount ?? profilePosts.length}
        isFollowing={isFollowing()}
        isMuted={isMuted()}
        isBlocked={isBlocked()}
        errorMessage={props.errorMessage ?? undefined}
        posts={profilePosts.map((p) => ({ id: p.id, text: p.text ?? "" }))}
        onRefresh={props.onRefresh}
        onToggleFollow={toggleFollow}
        onSendDm={props.onSendDm ? () => props.onSendDm?.(resolvedUserId, handle) : undefined}
        onToggleMute={toggleMute}
        onToggleBlock={toggleBlock}
      />

      {props.onOpenPost && profilePosts.length > 0 ? (
        <View testID="x_user_profile_post_actions" style={{ rowGap: 6 }}>
          <Each items={profilePosts} key={(p) => p.id}>
            {(post) => (
              <Button
                testID={`x_user_profile_open_post_${post.id}`}
                variant="text"
                size="extraSmall"
                label={`查看帖子 #${post.id}`}
                accessibilityLabel={`打开帖子 ${post.id}`}
                onPress={() => props.onOpenPost?.(post)}
              />
            )}
          </Each>
        </View>
      ) : null}
    </Card>
  );
}

/**
 * Opens the pinnable home tabs management sheet.
 */
export function Tree__PtiloXFlareHome__openPinnableTabsSheet(
  props: XPinnableTabsSheetProps = {},
): VNode {
  return <Tree_XPinnableTabsSheet_build {...props} />;
}

/**
 * Opens the recommendation history sheet.
 */
export function Tree__PtiloXFlareHome__openRecommendHistorySheet(
  props: XRecommendHistorySheetProps = {},
): VNode {
  return <Tree__XRecommendHistorySheetState_build {...props} />;
}

/**
 * Opens the discover & trends sheet.
 */
export function Tree__PtiloXFlareHome__openDiscoverSheet(
  props: XDiscoverPanelProps = {},
): VNode {
  return <Tree_XDiscoverPanel_build {...props} />;
}

/**
 * Unified top bar matching `_PtiloXFlareHome._buildUnifiedTopBar`.
 */
export function Tree__PtiloXFlareHome__buildUnifiedTopBar(
  props: XUnifiedTopBarProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const tabs = props.tabs ?? [];
  const showTabs = (props.showHomeTabs ?? true) && tabs.length > 0;
  const authed = props.authenticated ?? true;
  const available = props.available ?? true;
  const busy = props.busy ?? false;

  return (
    <View
      testID="x_unified_top_bar"
      style={{
        width: "100%",
        paddingHorizontal: 14,
        paddingVertical: 10,
        rowGap: 8,
        backgroundColor: scheme().surface,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "800", color: scheme().onSurface }}>
          {props.title ?? "X"}
        </Text>

        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
          {props.onToggleLayout ? (
            <Button
              variant="tonal"
              size="extraSmall"
              label="布局"
              accessibilityLabel="切换信息流与瀑布流布局"
              onPress={props.onToggleLayout}
            />
          ) : null}
          {authed && available ? (
            <>
              <Button
                testID="x_recommend_history_btn"
                variant="tonal"
                size="extraSmall"
                label="推荐历史"
                accessibilityLabel="打开推荐历史"
                onPress={() => props.onOpenHistory?.()}
              />
              <Button
                testID="x_discover_btn"
                variant="tonal"
                size="extraSmall"
                label="发现与趋势"
                accessibilityLabel="打开发现与趋势"
                onPress={() => props.onOpenDiscover?.()}
              />
              <Button
                testID="x_compose_btn"
                variant="filled"
                size="extraSmall"
                label="发帖"
                accessibilityLabel="发布新帖子"
                onPress={() => props.onOpenCompose?.()}
              />
              {showTabs ? (
                <Button
                  testID="x_manage_tabs_btn"
                  variant="text"
                  size="extraSmall"
                  label="管理标签"
                  accessibilityLabel="管理主页时间线标签"
                  onPress={() => props.onOpenManageTabs?.()}
                />
              ) : null}
            </>
          ) : null}
          <Button
            testID="x_refresh_capabilities_btn"
            variant="outlined"
            size="extraSmall"
            label={busy ? "刷新中…" : "刷新"}
            accessibilityLabel="刷新当前上下文"
            disabled={busy}
            onPress={() => props.onRefresh?.()}
          />
        </View>
      </View>

      {showTabs ? (
        <Scroll horizontal style={{ width: "100%" }}>
          <View style={{ flexDirection: "row", columnGap: 6 }}>
            <Each items={tabs} key={(t) => t.id}>
              {(tab) => (
                <Chip
                  testID={`x_home_subtab_${tab.id}`}
                  variant="filter"
                  label={tab.title}
                  selected={props.selectedTabId === tab.id}
                  accessibilityLabel={`切换到 ${tab.title}`}
                  onPress={() => props.onSelectTab?.(tab.id)}
                />
              )}
            </Each>
          </View>
        </Scroll>
      ) : null}
    </View>
  );
}

/**
 * Compact horizontal section switch matching `_PtiloXFlareHome._buildMobileSectionSwitch`.
 */
export function Tree__PtiloXFlareHome__buildMobileSectionSwitch(
  props: XMobileSectionSwitchProps = {},
): VNode {
  const active = props.activeSection ?? "home";
  const notifUnread = props.notificationsUnread ?? 0;
  const dmUnread = props.dmUnread ?? 0;
  const options = [
    { id: "home", label: "主页" },
    { id: "following", label: "关注" },
    { id: "search", label: "搜索" },
    { id: "notifications", label: notifUnread > 0 ? `通知 (${notifUnread})` : "通知" },
    { id: "lists", label: "列表" },
    { id: "dm", label: dmUnread > 0 ? `私信 (${dmUnread})` : "私信" },
    { id: "account", label: "账号" },
  ];

  return (
    <Scroll horizontal style={{ width: "100%" }}>
      <View
        testID="x_mobile_section_switch"
        style={{
          flexDirection: "row",
          columnGap: 6,
          paddingHorizontal: 14,
          paddingBottom: 8,
        }}
      >
        <Each items={options} key={(o) => o.id}>
          {(opt) => (
            <Chip
              testID={`x_mobile_section_${opt.id}`}
              variant="filter"
              label={opt.label}
              selected={active === opt.id}
              accessibilityLabel={`切换到${opt.label}`}
              onPress={() => props.onSelectSection?.(opt.id)}
            />
          )}
        </Each>
      </View>
    </Scroll>
  );
}

/**
 * Single timeline media tile matching `_PtiloXFlareHome._buildTimelineMediaTile`.
 */
export function Tree__PtiloXFlareHome__buildTimelineMediaTile(
  props: {
    readonly media?: XTimelineMediaEntry;
    readonly index?: number;
    readonly postId?: string;
    readonly onPress?: () => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const kind = (props.media?.kind ?? "photo").toLowerCase();
  const isVideo = kind === "video" || kind === "animated_gif";
  const url = (props.media?.previewUrl ?? props.media?.playbackUrl ?? "").trim();

  return (
    <Card
      testID={`x_timeline_media_${props.postId ?? "post"}_${props.index ?? 0}`}
      variant="filled"
      shape="large"
      containerColor="surfaceContainerHighest"
      accessibilityLabel={isVideo ? "视频媒体缩略图" : "图片媒体缩略图"}
      style={{ padding: 14, rowGap: 6 }}
    >
      <View
        role="button"
        accessibilityLabel={isVideo ? "播放视频媒体" : "预览图片媒体"}
        onPress={() => props.onPress?.()}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Badge
          inline
          label={kind === "animated_gif" ? "GIF" : isVideo ? "VIDEO" : "PHOTO"}
          accessibilityLabel={`媒体类型 ${kind}`}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant, flex: 1 }}>
          {url ? url.slice(0, 48) : "无可用媒体地址"}
        </Text>
      </View>
    </Card>
  );
}

/**
 * Stacked timeline media list matching `_PtiloXFlareHome._buildTimelineMedia`.
 */
export function Tree__PtiloXFlareHome__buildTimelineMedia(
  props: {
    readonly postId?: string;
    readonly mediaEntries?: readonly XTimelineMediaEntry[];
    readonly onPressTile?: (index: number) => void;
  } = {},
): VNode {
  const entries = props.mediaEntries ?? [];
  return (
    <View style={{ width: "100%", rowGap: 8 }}>
      <Each items={entries} key={(entry, idx) => `${props.postId ?? "p"}-${entry.previewUrl ?? entry.playbackUrl ?? idx}`}>
        {(entry, idx) => (
          <Tree__PtiloXFlareHome__buildTimelineMediaTile
            media={entry}
            index={idx}
            postId={props.postId}
            onPress={() => props.onPressTile?.(idx)}
          />
        )}
      </Each>
    </View>
  );
}

/**
 * Extended timeline list view matching `_PtiloXFlareHome._buildExtendedTimelineTab`.
 */
export function Tree__PtiloXFlareHome__buildExtendedTimelineTab(
  props: XExtendedTimelineTabProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const items = props.items ?? [];
  const loading = props.loading ?? false;

  if (loading && items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Badge
          inline
          label="加载中"
          accessibilityLabel="扩展时间线加载中"
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
      </View>
    );
  }

  if (props.errorCode && items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, rowGap: 10 }}>
        <Text style={{ fontSize: 13.5, color: scheme().error }}>
          {`加载失败：${props.errorCode}`}
        </Text>
        <Button variant="tonal" size="small" label="重试" accessibilityLabel="重试加载扩展时间线" onPress={() => props.onRefresh?.()} />
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, rowGap: 10 }}>
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>暂无内容</Text>
        <Button variant="tonal" size="small" label="拉取内容" accessibilityLabel="拉取扩展时间线内容" onPress={() => props.onRefresh?.()} />
      </View>
    );
  }

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View style={{ padding: 14, rowGap: 10, paddingBottom: 28 }}>
        <Each items={items} key={(item) => item.id}>
          {(item) => (
            <Tree__PtiloXFeedViews__buildFlarePostCard
              post={item}
              sourcePrefix="x_extended"
              onOpenPost={props.onOpenPost}
              onOpenAuthor={props.onOpenAuthor}
              onToggleLike={props.onToggleLike}
              onToggleRetweet={props.onToggleRetweet}
              onToggleBookmark={props.onToggleBookmark}
              onReply={props.onReply}
              onQuote={props.onQuote}
            />
          )}
        </Each>
        {props.hasMore ? (
          <Button
            variant="outlined"
            size="small"
            label={loading ? "加载中…" : "加载更多"}
            accessibilityLabel="加载更多扩展时间线动态"
            disabled={loading}
            onPress={() => props.onLoadMore?.()}
          />
        ) : null}
      </View>
    </Scroll>
  );
}

/**
 * Switches between standard home/following timelines and extended timeline tabs.
 */
export function Tree__PtiloXFlareHome__buildFlareHomeSection(
  props: XFlareHomeSectionProps = {},
): VNode {
  const kind = props.activeTabKind ?? "forYou";
  if (kind === "forYou") {
    return <Tree__PtiloXFeedViews__buildTimelineTab {...props} feedName="home" />;
  }
  if (kind === "following") {
    return <Tree__PtiloXFeedViews__buildTimelineTab {...props} feedName="following" />;
  }
  return (
    <Tree__PtiloXFlareHome__buildExtendedTimelineTab
      items={props.extendedItems}
      loading={props.extendedLoading}
      errorCode={props.extendedError}
      hasMore={props.extendedHasMore}
      onRefresh={props.onExtendedRefresh}
      onLoadMore={props.onExtendedLoadMore}
      onOpenPost={props.onOpenPost}
      onOpenAuthor={props.onOpenAuthor}
      onToggleLike={props.onToggleLike}
      onToggleRetweet={props.onToggleRetweet}
      onToggleBookmark={props.onToggleBookmark}
      onReply={props.onReply}
      onQuote={props.onQuote}
    />
  );
}
