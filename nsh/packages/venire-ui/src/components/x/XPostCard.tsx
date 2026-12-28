// Standalone adapter for XPostCard (`x_post_card.dart`), built on `nsh-m3@0.3.3`
// `Card`, `Badge`, `Chip`, plus `XPostMediaGalleryPlaceholder` and `XActionButton`.
// Pure theme tokens, line-clamp truncation, and Canvas/M3 icons only.
import { Text, View } from "nsh";
import { Badge, Card, Chip } from "nsh-m3";
import { XActionButton } from "./XActionButton";
import { XPostMediaGalleryPlaceholder } from "./XPostMediaGalleryPlaceholder";
import { formatXBatchTime, formatXPollSummary, type XPostLike } from "./x_formatters";
import type { XUiScheme } from "./x_tokens";

export interface XQuotedPost {
  readonly id: string;
  readonly authorName: string;
  readonly handle: string;
  readonly text: string;
}

export interface XPollSummary {
  readonly totalVotes: number;
  readonly votingEnded: boolean;
}

export interface XPostCardItem extends XPostLike {
  readonly id: string;
  readonly authorName: string;
  readonly handle: string;
  readonly verified?: boolean;
  readonly retweetedBy?: string;
  readonly inReplyToHandle?: string;
  readonly createdAtMs?: number;
  readonly text: string;
  readonly isArticle?: boolean;
  readonly articleTitle?: string;
  readonly birdwatchNote?: string;
  readonly audioSpaceId?: string;
  readonly poll?: XPollSummary;
  readonly quotedPost?: XQuotedPost;
  readonly replyCount?: number;
  readonly retweetCount?: number;
  readonly likeCount?: number;
  readonly liked?: boolean;
  readonly retweeted?: boolean;
  readonly bookmarked?: boolean;
}

export interface XPostCardProps {
  readonly post: XPostCardItem;
  readonly scheme: () => XUiScheme;
  readonly onToggleLike?: (postId: string) => void;
  readonly onToggleRetweet?: (postId: string) => void;
  readonly onToggleBookmark?: (postId: string) => void;
  readonly onReply?: (postId: string) => void;
  readonly onTapMedia?: (postId: string, index: number) => void;
  readonly onOpenPost?: (postId: string) => void;
}

export function XPostCard(props: XPostCardProps) {
  const timeLabel = () => formatXBatchTime(props.post.createdAtMs);
  const avatarInitial = () => {
    const trimmed = props.post.authorName.trim();
    return trimmed.length > 0 ? trimmed.slice(0, 1).toUpperCase() : "X";
  };

  return (
    <Card
      testID={`x_post_card_${props.post.id}`}
      accessibilityLabel={`${props.post.authorName} ${props.post.handle} 的推文：${props.post.text}`}
      variant="outlined"
      shape="large"
      style={{
        padding: 14,
        gap: 10,
        minWidth: 0,
      }}
    >
      <If when={(props.post.retweetedBy ?? "").trim().length > 0}>
        <Text
          class="line-clamp-1"
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: props.scheme().onSurfaceVariant,
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {`${props.post.retweetedBy} 已转推`}
        </Text>
      </If>

      {/* Author Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          minWidth: 0,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            flex: 1,
            minWidth: 0,
          }}
        >
          <View
            accessibilityLabel={`${props.post.authorName} 头像`}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: props.scheme().primaryContainer,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: props.scheme().onPrimaryContainer,
              }}
            >
              {avatarInitial()}
            </Text>
          </View>
          <View style={{ flex: 1, flexDirection: "column", gap: 1, minWidth: 0 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}>
              <Text
                class="line-clamp-1"
                style={{
                  fontSize: 13.5,
                  fontWeight: "700",
                  color: props.scheme().onSurface,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {props.post.authorName}
              </Text>
              <If when={!!props.post.verified}>
                <Badge
                  inline
                  accessibilityLabel="已认证账号"
                  label="认证"
                  containerColor="primaryContainer"
                  contentColor="onPrimaryContainer"
                />
              </If>
            </View>
            <Text
              class="line-clamp-1"
              style={{
                fontSize: 11.5,
                color: props.scheme().onSurfaceVariant,
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {timeLabel().length > 0
                ? `${props.post.handle} · ${timeLabel()}`
                : props.post.handle}
            </Text>
          </View>
        </View>
      </View>

      <If when={(props.post.inReplyToHandle ?? "").trim().length > 0}>
        <Text
          class="line-clamp-1"
          style={{
            fontSize: 11.5,
            color: props.scheme().onSurfaceVariant,
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {`回复 ${props.post.inReplyToHandle}`}
        </Text>
      </If>

      {/* Post Body with long-text clamping */}
      <View
        role={props.onOpenPost ? "button" : undefined}
        accessibilityLabel={props.onOpenPost ? "打开推文详情" : undefined}
        onPress={props.onOpenPost ? () => props.onOpenPost?.(props.post.id) : undefined}
        style={{ minWidth: 0 }}
      >
        <Text
          testID={`x_post_text_${props.post.id}`}
          class="line-clamp-4"
          style={{
            fontSize: 13,
            lineHeight: 19,
            color: props.scheme().onSurface,
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {props.post.text}
        </Text>
      </View>

      {/* Optional Article / Audio Space Chips */}
      <If when={!!props.post.isArticle || (props.post.audioSpaceId ?? "").length > 0}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <If when={!!props.post.isArticle}>
            <Chip
              variant="assist"
              accessibilityLabel={`长文章：${props.post.articleTitle ?? "X 长文章"}`}
              label={props.post.articleTitle ?? "X 长文章"}
            />
          </If>
          <If when={(props.post.audioSpaceId ?? "").length > 0}>
            <Chip
              variant="suggestion"
              accessibilityLabel="语音空间进行中"
              label="语音空间"
            />
          </If>
        </View>
      </If>

      {/* Media Gallery */}
      <XPostMediaGalleryPlaceholder
        post={props.post}
        scheme={props.scheme}
        onTapMedia={
          props.onTapMedia ? (idx) => props.onTapMedia?.(props.post.id, idx) : undefined
        }
      />

      {/* Poll Summary */}
      <If when={props.post.poll != null}>
        <Card
          variant="filled"
          shape="medium"
          style={{ paddingHorizontal: 10, paddingVertical: 8 }}
        >
          <Text
            style={{
              fontSize: 11.5,
              fontWeight: "600",
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {formatXPollSummary(
              props.post.poll?.totalVotes ?? 0,
              props.post.poll?.votingEnded ?? false,
            )}
          </Text>
        </Card>
      </If>

      {/* Quoted Post */}
      <If when={props.post.quotedPost != null}>
        <Card
          testID={`x_quoted_post_${props.post.quotedPost?.id ?? "quote"}`}
          accessibilityLabel={`引用推文：${props.post.quotedPost?.authorName ?? ""}`}
          variant="outlined"
          shape="medium"
          style={{ padding: 10, gap: 4, minWidth: 0 }}
        >
          <Text
            class="line-clamp-1"
            style={{
              fontSize: 11.5,
              fontWeight: "700",
              color: props.scheme().onSurface,
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {`${props.post.quotedPost?.authorName ?? ""} ${props.post.quotedPost?.handle ?? ""}`}
          </Text>
          <Text
            class="line-clamp-2"
            style={{
              fontSize: 12,
              color: props.scheme().onSurfaceVariant,
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {props.post.quotedPost?.text ?? ""}
          </Text>
        </Card>
      </If>

      {/* Birdwatch / Community Note */}
      <If when={(props.post.birdwatchNote ?? "").trim().length > 0}>
        <Card
          variant="filled"
          shape="medium"
          containerColor="secondaryContainer"
          style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 2 }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: props.scheme().onSecondaryContainer,
            }}
          >
            社区注释
          </Text>
          <Text
            class="line-clamp-2"
            style={{
              fontSize: 11.5,
              color: props.scheme().onSecondaryContainer,
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {props.post.birdwatchNote ?? ""}
          </Text>
        </Card>
      </If>

      {/* 4-Action Footer */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 2,
        }}
      >
        <XActionButton
          testID={`x_action_reply_${props.post.id}`}
          icon="reply"
          tooltip="回复"
          count={props.post.replyCount}
          scheme={props.scheme}
          onPress={() => props.onReply?.(props.post.id)}
        />
        <XActionButton
          testID={`x_action_retweet_${props.post.id}`}
          icon="retweet"
          tooltip="转推"
          count={props.post.retweetCount}
          active={props.post.retweeted}
          scheme={props.scheme}
          onPress={() => props.onToggleRetweet?.(props.post.id)}
        />
        <XActionButton
          testID={`x_action_like_${props.post.id}`}
          icon="like"
          tooltip="喜欢"
          count={props.post.likeCount}
          active={props.post.liked}
          scheme={props.scheme}
          onPress={() => props.onToggleLike?.(props.post.id)}
        />
        <XActionButton
          testID={`x_action_bookmark_${props.post.id}`}
          icon="bookmark"
          tooltip="书签"
          active={props.post.bookmarked}
          scheme={props.scheme}
          onPress={() => props.onToggleBookmark?.(props.post.id)}
        />
      </View>
    </Card>
  );
}
