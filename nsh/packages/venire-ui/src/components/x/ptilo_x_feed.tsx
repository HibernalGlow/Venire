// Rewrite of vendor/ptilo/flutter/lib/features/x/ptilo_x_feed.dart
import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type XFeedLayoutMode = "stream" | "masonry";

export interface XFeedQuotedPost {
  readonly id?: string;
  readonly authorName?: string;
  readonly authorHandle?: string;
  readonly text?: string;
}

export interface XFeedBirdwatchNote {
  readonly title?: string;
  readonly subtitle?: string;
}

export interface XFeedPostItem {
  readonly id: string;
  readonly authorId?: string;
  readonly authorName?: string;
  readonly authorHandle?: string;
  readonly authorAvatarUrl?: string;
  readonly authorVerified?: boolean;
  readonly retweetedBy?: string;
  readonly inReplyToHandle?: string;
  readonly text?: string;
  readonly createdAt?: string;
  readonly isArticle?: boolean;
  readonly articleTitle?: string;
  readonly articlePreview?: string;
  readonly audioSpaceId?: string;
  readonly favorited?: boolean;
  readonly retweeted?: boolean;
  readonly bookmarked?: boolean;
  readonly following?: boolean;
  readonly mediaCount?: number;
  readonly media?: readonly {
    readonly id?: string;
    readonly url?: string;
    readonly alt?: string;
    readonly isVideo?: boolean;
  }[];
  readonly mediaUrls?: readonly string[];
  readonly hasVideo?: boolean;
  readonly isAnimatedGif?: boolean;
  readonly mediaDurationLabel?: string;
  readonly replyCount?: number;
  readonly retweetCount?: number;
  readonly quoteCount?: number;
  readonly favoriteCount?: number;
  readonly bookmarkCount?: number;
  readonly viewCount?: number;
  readonly poll?: {
    readonly choices: readonly {
      readonly label: string;
      readonly votes?: number;
      readonly fraction?: number;
    }[];
  } | null;
  readonly quotedPost?: XFeedQuotedPost | null;
  readonly birdwatchNote?: XFeedBirdwatchNote | null;
}

export interface XViewModeBarProps {
  readonly layoutMode?: XFeedLayoutMode;
  readonly busy?: boolean;
  readonly canRefresh?: boolean;
  readonly showLayoutButton?: boolean;
  readonly onChangeMode?: (mode: XFeedLayoutMode) => void;
  readonly onOpenLayoutPopover?: () => void;
  readonly onRefresh?: () => void;
}

export interface XTimelineTabProps {
  readonly feedName?: "home" | "following";
  readonly items?: readonly XFeedPostItem[];
  readonly accountHandle?: string | null;
  readonly batchTimeLabel?: string | null;
  readonly hasSession?: boolean;
  readonly canLoad?: boolean;
  readonly available?: boolean;
  readonly busy?: boolean;
  readonly hasMore?: boolean;
  readonly layoutMode?: XFeedLayoutMode;
  readonly errorCode?: string | null;
  readonly notice?: string | null;
  readonly onChangeMode?: (mode: XFeedLayoutMode) => void;
  readonly onRefresh?: () => void;
  readonly onLoadMore?: () => void;
  readonly onOpenHistory?: () => void;
  readonly onOpenPost?: (post: XFeedPostItem) => void;
  readonly onOpenArticle?: (post: XFeedPostItem) => void;
  readonly onOpenAuthor?: (post: XFeedPostItem) => void;
  readonly onToggleLike?: (post: XFeedPostItem) => void;
  readonly onToggleRetweet?: (post: XFeedPostItem) => void;
  readonly onToggleBookmark?: (post: XFeedPostItem) => void;
  readonly onToggleFollow?: (post: XFeedPostItem) => void;
  readonly onReply?: (post: XFeedPostItem) => void;
  readonly onQuote?: (post: XFeedPostItem) => void;
}

export interface XEmbeddedPostsCollectionProps {
  readonly items?: readonly XFeedPostItem[];
  readonly layoutMode?: XFeedLayoutMode;
  readonly sourcePrefix?: string;
  readonly onOpenPost?: (post: XFeedPostItem) => void;
  readonly onOpenArticle?: (post: XFeedPostItem) => void;
  readonly onOpenAuthor?: (post: XFeedPostItem) => void;
  readonly onToggleLike?: (post: XFeedPostItem) => void;
  readonly onToggleRetweet?: (post: XFeedPostItem) => void;
  readonly onToggleBookmark?: (post: XFeedPostItem) => void;
  readonly onToggleFollow?: (post: XFeedPostItem) => void;
  readonly onReply?: (post: XFeedPostItem) => void;
  readonly onQuote?: (post: XFeedPostItem) => void;
}

export interface XFeedPostCardProps {
  readonly post?: XFeedPostItem;
  readonly sourcePrefix?: string;
  readonly actionsEnabled?: boolean;
  readonly onOpenPost?: (post: XFeedPostItem) => void;
  readonly onOpenArticle?: (post: XFeedPostItem) => void;
  readonly onOpenAuthor?: (post: XFeedPostItem) => void;
  readonly onToggleLike?: (post: XFeedPostItem) => void;
  readonly onToggleRetweet?: (post: XFeedPostItem) => void;
  readonly onToggleBookmark?: (post: XFeedPostItem) => void;
  readonly onToggleFollow?: (post: XFeedPostItem) => void;
  readonly onReply?: (post: XFeedPostItem) => void;
  readonly onQuote?: (post: XFeedPostItem) => void;
}

function cleanHandleText(raw?: string): string {
  return (raw ?? "").trim().replace(/^@+/, "");
}

/**
 * View mode switcher + optional density/refresh buttons matching `_PtiloXFeedViews._buildViewModeBar`.
 */
export function Tree__PtiloXFeedViews__buildViewModeBar(
  props: XViewModeBarProps = {},
): JSX.Element {
  const localMode = signal<XFeedLayoutMode>(props.layoutMode ?? "stream");
  const mode = () => props.layoutMode ?? localMode();
  const busy = props.busy ?? false;
  const canRefresh = props.canRefresh ?? true;

  const setMode = (next: XFeedLayoutMode) => {
    localMode.set(next);
    props.onChangeMode?.(next);
  };

  return (
    <View
      testID="x_view_mode_switch"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 6,
        rowGap: 6,
      }}
    >
      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
        <ButtonGroupItem
          testID="x_mode_stream_chip"
          selected={mode() === "stream"}
          accessibilityLabel="切换到信息流视图"
          onPress={() => setMode("stream")}
        >
          信息流
        </ButtonGroupItem>
        <ButtonGroupItem
          testID="x_mode_masonry_chip"
          selected={mode() === "masonry"}
          accessibilityLabel="切换到瀑布流视图"
          onPress={() => setMode("masonry")}
        >
          瀑布流
        </ButtonGroupItem>
      </ButtonGroup>
      {props.showLayoutButton && props.onOpenLayoutPopover && props.onRefresh ? (
        <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
          <ButtonGroupItem
            testID="x_layout_density_btn"
            accessibilityLabel="打开形态与显示样式"
            onPress={props.onOpenLayoutPopover}
          >
            密度
          </ButtonGroupItem>
          <ButtonGroupItem
            testID="x_view_mode_refresh_btn"
            accessibilityLabel="刷新时间线"
            disabled={busy || !canRefresh}
            onPress={props.onRefresh}
          >
            {busy ? "刷新中…" : "刷新"}
          </ButtonGroupItem>
        </ButtonGroup>
      ) : (
        <>
          {props.showLayoutButton && props.onOpenLayoutPopover ? (
            <Button
              testID="x_layout_density_btn"
              variant="tonal"
              size="extraSmall"
              label="密度"
              accessibilityLabel="打开形态与显示样式"
              onPress={props.onOpenLayoutPopover}
            />
          ) : null}
          {props.onRefresh ? (
            <Button
              testID="x_view_mode_refresh_btn"
              variant="tonal"
              size="extraSmall"
              label={busy ? "刷新中…" : "刷新"}
              accessibilityLabel="刷新时间线"
              disabled={busy || !canRefresh}
              onPress={props.onRefresh}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

/**
 * Flare-style stream post card matching `_PtiloXFeedViews._buildFlarePostCard`.
 */
export function Tree__PtiloXFeedViews__buildFlarePostCard(
  props: XFeedPostCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const post = props.post;
  if (!post) {
    return (
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="空帖子卡片"
        style={{ padding: 14 }}
      >
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
          暂无帖子数据
        </Text>
      </Card>
    );
  }

  const handle = cleanHandleText(post.authorHandle);
  const authorName = (post.authorName ?? "").trim() || (handle ? `@${handle}` : "未知作者");
  const enabled = props.actionsEnabled ?? true;

  return (
    <Card
      testID={`x_social_post_${post.id}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`帖子来自 ${authorName}`}
      style={{ padding: 14, rowGap: 8 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View
          role="button"
          accessibilityLabel={`查看 ${authorName} 主页`}
          onPress={() => props.onOpenAuthor?.(post)}
          style={{ flex: 1, minWidth: 0, rowGap: 1 }}
        >
          <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
            {authorName}
          </Text>
          {handle || post.createdAt ? (
            <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
              {[handle ? `@${handle}` : "", post.createdAt ?? ""].filter(Boolean).join(" · ")}
            </Text>
          ) : null}
        </View>
        {post.authorId && props.onToggleFollow ? (
          <Button
            testID={`x_feed_follow_${post.authorId}`}
            variant={post.following ? "outlined" : "tonal"}
            size="extraSmall"
            label={post.following ? "已关注" : "关注"}
            accessibilityLabel={post.following ? `取消关注 ${authorName}` : `关注 ${authorName}`}
            disabled={!enabled}
            onPress={() => props.onToggleFollow?.(post)}
          />
        ) : null}
      </View>

      {post.text ? (
        <View
          role="button"
          accessibilityLabel={`打开帖子详情：${post.text.slice(0, 60)}`}
          onPress={() => props.onOpenPost?.(post)}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: scheme().onSurface }}>
            {post.text}
          </Text>
        </View>
      ) : null}

      {post.mediaCount && post.mediaCount > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          <Badge
            inline
            label={
              post.isAnimatedGif
                ? "GIF"
                : post.hasVideo
                  ? post.mediaDurationLabel ?? "VIDEO"
                  : `${post.mediaCount} 图`
            }
            accessibilityLabel={`包含 ${post.mediaCount} 项媒体`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
        </View>
      ) : null}

      {post.isArticle ? (
        <View style={{ alignItems: "flex-start" }}>
          <Chip
            variant="assist"
            label="阅读长文章"
            accessibilityLabel="打开长文章阅读器"
            onPress={() => props.onOpenArticle?.(post)}
          />
        </View>
      ) : null}

      {post.quotedPost ? (
        <Card
          variant="outlined"
          shape="medium"
          containerColor="surfaceContainerHigh"
          accessibilityLabel={`引用帖子 @${cleanHandleText(post.quotedPost.authorHandle)}`}
          style={{ padding: 10, rowGap: 2 }}
        >
          <Text style={{ fontSize: 11.5, fontWeight: "700", color: scheme().primary }}>
            {`引用 · ${post.quotedPost.authorName ?? `@${cleanHandleText(post.quotedPost.authorHandle)}`}`}
          </Text>
          <Text style={{ fontSize: 12.5, color: scheme().onSurface }}>
            {(post.quotedPost.text ?? "").slice(0, 180)}
          </Text>
        </Card>
      ) : null}

      {post.birdwatchNote ? (
        <Card
          variant="filled"
          shape="medium"
          containerColor="tertiaryContainer"
          accessibilityLabel="社区注释"
          style={{ padding: 10 }}
        >
          <Text style={{ fontSize: 12, color: scheme().onTertiaryContainer }}>
            {`${post.birdwatchNote.title ?? "社区注释"}：${post.birdwatchNote.subtitle ?? ""}`}
          </Text>
        </Card>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 6,
          rowGap: 6,
        }}
      >
        <Button
          variant="text"
          size="extraSmall"
          label={post.replyCount ? `回复 ${post.replyCount}` : "回复"}
          accessibilityLabel="回复帖子"
          disabled={!enabled}
          onPress={() => props.onReply?.(post)}
        />
        <Button
          variant={post.retweeted ? "tonal" : "text"}
          size="extraSmall"
          label={post.retweetCount ? `转推 ${post.retweetCount}` : "转推"}
          accessibilityLabel={post.retweeted ? "取消转推" : "转推帖子"}
          disabled={!enabled}
          onPress={() => props.onToggleRetweet?.(post)}
        />
        <Button
          testID={`x_like_btn_${post.id}`}
          variant={post.favorited ? "tonal" : "text"}
          size="extraSmall"
          label={post.favoriteCount ? `${post.favorited ? "已赞" : "赞"} ${post.favoriteCount}` : post.favorited ? "已赞" : "赞"}
          accessibilityLabel={post.favorited ? "取消点赞" : "点赞帖子"}
          disabled={!enabled}
          onPress={() => props.onToggleLike?.(post)}
        />
        <Button
          variant="text"
          size="extraSmall"
          label="引用"
          accessibilityLabel="引用帖子"
          disabled={!enabled}
          onPress={() => props.onQuote?.(post)}
        />
        <Button
          variant={post.bookmarked ? "tonal" : "text"}
          size="extraSmall"
          label={post.bookmarked ? "已收藏" : "收藏"}
          accessibilityLabel={post.bookmarked ? "取消收藏" : "收藏帖子"}
          disabled={!enabled}
          onPress={() => props.onToggleBookmark?.(post)}
        />
      </View>
    </Card>
  );
}

/**
 * Compact waterfall/masonry post card matching `_PtiloXFeedViews._buildWaterfallPostCard`.
 */
export function Tree__PtiloXFeedViews__buildWaterfallPostCard(
  props: XFeedPostCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const post = props.post;
  if (!post) {
    return (
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="空瀑布流卡片"
        style={{ padding: 10 }}
      >
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
          暂无内容
        </Text>
      </Card>
    );
  }

  const handle = cleanHandleText(post.authorHandle);
  const label = handle ? `@${handle}` : (post.authorName ?? "未知作者");
  const enabled = props.actionsEnabled ?? true;

  return (
    <Card
      testID={`x_waterfall_card_${post.id}`}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`瀑布流帖子 ${label}`}
      style={{ padding: 10, rowGap: 6 }}
    >
      {post.mediaCount && post.mediaCount > 0 ? (
        <View
          role="button"
          accessibilityLabel={`打开帖子媒体，共 ${post.mediaCount} 项`}
          onPress={() => props.onOpenPost?.(post)}
          style={{
            borderRadius: 12,
            padding: 12,
            backgroundColor: scheme().surfaceContainerHighest,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Badge
            inline
            label={
              post.isAnimatedGif
                ? "GIF"
                : post.hasVideo
                  ? post.mediaDurationLabel ?? "VIDEO"
                  : `${post.mediaCount}P`
            }
            accessibilityLabel={`媒体类型`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
            查看媒体
          </Text>
        </View>
      ) : null}

      {post.text ? (
        <View
          role="button"
          accessibilityLabel={`打开帖子 ${label}`}
          onPress={() => props.onOpenPost?.(post)}
        >
          <Text style={{ fontSize: 12.5, lineHeight: 17, color: scheme().onSurface }}>
            {post.text.length > 100 ? `${post.text.slice(0, 99)}…` : post.text}
          </Text>
        </View>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 6,
        }}
      >
        <View
          role="button"
          accessibilityLabel={`查看作者 ${label}`}
          onPress={() => props.onOpenAuthor?.(post)}
          style={{ flex: 1, minWidth: 0 }}
        >
          <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
            {label}
          </Text>
        </View>
        <Button
          testID={`x_waterfall_like_${post.id}`}
          variant={post.favorited ? "tonal" : "text"}
          size="extraSmall"
          label={post.favorited ? "已赞" : "赞"}
          accessibilityLabel={post.favorited ? "取消点赞" : "点赞"}
          disabled={!enabled}
          onPress={() => props.onToggleLike?.(post)}
        />
      </View>
    </Card>
  );
}

/**
 * Embedded posts collection switching between stream and two-column masonry layout.
 */
export function Tree__PtiloXFeedViews__buildEmbeddedPostsCollection(
  props: XEmbeddedPostsCollectionProps = {},
): JSX.Element {
  const items = props.items ?? [];
  const mode = props.layoutMode ?? "stream";
  const prefix = props.sourcePrefix ?? "x_embedded";

  if (mode === "stream") {
    return (
      <View testID={`${prefix}_stream`} style={{ width: "100%", rowGap: 10 }}>
        {items.map((post) => (
          <Tree__PtiloXFeedViews__buildFlarePostCard
            post={post}
            sourcePrefix={prefix}
            onOpenPost={props.onOpenPost}
            onOpenArticle={props.onOpenArticle}
            onOpenAuthor={props.onOpenAuthor}
            onToggleLike={props.onToggleLike}
            onToggleRetweet={props.onToggleRetweet}
            onToggleBookmark={props.onToggleBookmark}
            onToggleFollow={props.onToggleFollow}
            onReply={props.onReply}
            onQuote={props.onQuote}
          />
        ))}
      </View>
    );
  }

  const leftItems = items.filter((_, i) => i % 2 === 0);
  const rightItems = items.filter((_, i) => i % 2 === 1);

  return (
    <View
      testID={`x_embedded_waterfall_${prefix}`}
      style={{ flexDirection: "row", alignItems: "flex-start", columnGap: 10, width: "100%" }}
    >
      <View style={{ flex: 1, minWidth: 0, rowGap: 10 }}>
        {leftItems.map((post) => (
          <Tree__PtiloXFeedViews__buildWaterfallPostCard
            post={post}
            sourcePrefix={prefix}
            onOpenPost={props.onOpenPost}
            onOpenAuthor={props.onOpenAuthor}
            onToggleLike={props.onToggleLike}
          />
        ))}
      </View>
      <View style={{ flex: 1, minWidth: 0, rowGap: 10 }}>
        {rightItems.map((post) => (
          <Tree__PtiloXFeedViews__buildWaterfallPostCard
            post={post}
            sourcePrefix={prefix}
            onOpenPost={props.onOpenPost}
            onOpenAuthor={props.onOpenAuthor}
            onToggleLike={props.onToggleLike}
          />
        ))}
      </View>
    </View>
  );
}

/**
 * Full timeline tab matching `_PtiloXFeedViews._buildTimelineTab`.
 */
export function Tree__PtiloXFeedViews__buildTimelineTab(
  props: XTimelineTabProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const feedName = props.feedName ?? "home";
  const rows = props.items ?? [];
  const hasSession = props.hasSession ?? true;
  const canLoad = props.canLoad ?? true;
  const busy = props.busy ?? false;

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View
        testID={`x_feed_${feedName}`}
        accessibilityLabel={feedName === "following" ? "正在关注时间线" : "推荐时间线"}
        style={{ padding: 14, rowGap: 10, paddingBottom: 28 }}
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
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6, flexWrap: "wrap" }}>
            {props.accountHandle ? (
              <Badge
                inline
                testID="x_auth_status_chip"
                label={`@${cleanHandleText(props.accountHandle)}`}
                accessibilityLabel={`已登录账号 @${cleanHandleText(props.accountHandle)}`}
                containerColor="secondaryContainer"
                contentColor="onSecondaryContainer"
              />
            ) : null}
            {props.batchTimeLabel ? (
              <Chip
                variant="assist"
                label={`快照 ${props.batchTimeLabel}`}
                accessibilityLabel={`查看推荐历史快照 ${props.batchTimeLabel}`}
                onPress={() => props.onOpenHistory?.()}
              />
            ) : null}
          </View>
          <Tree__PtiloXFeedViews__buildViewModeBar
            layoutMode={props.layoutMode}
            busy={busy}
            canRefresh={canLoad}
            onChangeMode={props.onChangeMode}
            onRefresh={props.onRefresh}
          />
        </View>

        {props.available === false ? (
          <Card
            testID="x_degraded_banner"
            variant="filled"
            shape="large"
            containerColor="secondaryContainer"
            accessibilityLabel="X 服务当前降级"
            style={{ padding: 12 }}
          >
            <Text style={{ fontSize: 12.5, color: scheme().onSecondaryContainer }}>
              X 在线通道当前处于降级模式，已保留本地快照供浏览。
            </Text>
          </Card>
        ) : null}

        {props.errorCode || props.notice ? (
          <Card
            variant="filled"
            shape="large"
            containerColor={props.errorCode ? "surfaceContainer" : "primaryContainer"}
            accessibilityLabel={props.errorCode ? `错误 ${props.errorCode}` : props.notice ?? ""}
            style={{
              padding: 12,
              borderWidth: props.errorCode ? 1 : 0,
              borderColor: props.errorCode ? scheme().error : "transparent",
            }}
          >
            <Text
              style={{
                fontSize: 12.5,
                color: props.errorCode ? scheme().error : scheme().onPrimaryContainer,
              }}
            >
              {props.errorCode ? `错误：${props.errorCode}` : props.notice ?? ""}
            </Text>
          </Card>
        ) : null}

        {!hasSession ? (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel="需要登录"
            style={{ padding: 18 }}
          >
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
              请先登录 X 账号以加载时间线动态。
            </Text>
          </Card>
        ) : !canLoad ? (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel="当前能力不可用"
            style={{ padding: 18 }}
          >
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
              当前账号会话暂不支持加载该时间线。
            </Text>
          </Card>
        ) : rows.length === 0 && !busy ? (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel="暂无动态"
            style={{ padding: 20, alignItems: "center", rowGap: 10 }}
          >
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant, textAlign: "center" }}>
              打开时不自动刷新，点击下方按钮拉取最新动态或从推荐历史恢复
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
              <Button
                testID={`x_feed_refresh_${feedName}`}
                variant="tonal"
                size="small"
                label="拉取最新动态"
                accessibilityLabel="拉取最新时间线动态"
                disabled={busy || !canLoad}
                onPress={() => props.onRefresh?.()}
              />
              <Button
                variant="outlined"
                size="small"
                label="推荐历史"
                accessibilityLabel="打开推荐历史"
                onPress={() => props.onOpenHistory?.()}
              />
            </View>
          </Card>
        ) : (
          <Tree__PtiloXFeedViews__buildEmbeddedPostsCollection
            items={rows}
            layoutMode={props.layoutMode}
            sourcePrefix={`x_${feedName}`}
            onOpenPost={props.onOpenPost}
            onOpenArticle={props.onOpenArticle}
            onOpenAuthor={props.onOpenAuthor}
            onToggleLike={props.onToggleLike}
            onToggleRetweet={props.onToggleRetweet}
            onToggleBookmark={props.onToggleBookmark}
            onToggleFollow={props.onToggleFollow}
            onReply={props.onReply}
            onQuote={props.onQuote}
          />
        )}

        {props.hasMore ? (
          <Button
            testID={`x_feed_more_${feedName}`}
            variant="outlined"
            size="small"
            label={busy ? "加载中…" : "加载更多"}
            accessibilityLabel="加载更多时间线动态"
            disabled={busy}
            onPress={() => props.onLoadMore?.()}
          />
        ) : null}
      </View>
    </Scroll>
  );
}
