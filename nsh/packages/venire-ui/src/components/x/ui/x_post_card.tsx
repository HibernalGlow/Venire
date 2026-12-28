// vendor/ptilo/flutter/lib/features/x/ui/x_post_card.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, Pressable, Text, View } from "nsh";
import { Avatar, Card, Chip, LinearProgressIndicator } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XPollChoice {
  label: string;
  votes: number;
  percent: number;
}

export interface XPostCardProps {
  id?: string;
  authorName: string;
  authorHandle: string;
  avatarUrl?: string;
  text: string;
  createdAt?: string;
  retweetedBy?: string;
  inReplyToHandle?: string;
  articleTitle?: string;
  articleSummary?: string;
  audioSpaceId?: string;
  pollChoices?: readonly XPollChoice[];
  quotedAuthor?: string;
  quotedText?: string;
  birdwatchNote?: string;
  replyCount?: number;
  retweetCount?: number;
  likeCount?: number;
  isLiked?: boolean;
  isRetweeted?: boolean;
  onPress?: () => void;
  onReply?: () => void;
  onRetweet?: () => void;
  onQuote?: () => void;
  onLike?: () => void;
  onVote?: (choiceIndex: number) => void;
}

export function Tree__ActionButton_build(props: {
  label: string;
  count?: number;
  active?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Pressable
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={() => props.onPress?.()}
    >
      <View class="flex-row items-center gap-[4px] px-[8px] py-[4px]">
        <Text
          class="text-[12px] font-medium"
          style={{ color: props.active ? theme().colors.primary : theme().colors.onSurfaceVariant }}
        >
          {props.count !== undefined && props.count > 0 ? `${props.label} ${props.count}` : props.label}
        </Text>
      </View>
    </Pressable>
  );
}

export function Tree_XPostCard__buildArticleCard(props: { title: string; summary?: string }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={12} containerColor="surfaceContainer">
      <View class="p-[12px] gap-[4px]">
        <Chip label="X 长文章" selected={false} />
        <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {props.title}
        </Text>
        <If when={() => Boolean(props.summary)}>
          <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {props.summary}
          </Text>
        </If>
      </View>
    </Card>
  );
}

export function Tree_XPostCard__buildPollChoiceRow(props: {
  choice: XPollChoice;
  index: number;
  onVote?: (idx: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Pressable
      accessibilityLabel={`${props.choice.label} ${props.choice.percent}%`}
      onPress={() => props.onVote?.(props.index)}
    >
      <View class="gap-[4px] py-[4px]">
        <View class="flex-row items-center justify-between">
          <Text class="text-[12px]" style={{ color: theme().colors.onSurface }}>
            {props.choice.label}
          </Text>
          <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {`${props.choice.percent}%`}
          </Text>
        </View>
        <LinearProgressIndicator progress={Math.max(0, Math.min(1, props.choice.percent / 100))} />
      </View>
    </Pressable>
  );
}

export function Tree_XPostCard__buildPollCard(props: {
  choices: readonly XPollChoice[];
  onVote?: (idx: number) => void;
}) {
  return (
    <Card variant="outlined" radius={12} containerColor="surfaceContainer">
      <View class="p-[10px] gap-[6px]">
        <Each items={() => props.choices} key={(c, i) => `${i}-${c.label}`}>
          {(choice, idx) => (
            <Tree_XPostCard__buildPollChoiceRow
              choice={choice()}
              index={idx()}
              onVote={props.onVote}
            />
          )}
        </Each>
      </View>
    </Card>
  );
}

export function Tree_XPostCard__buildQuotedCard(props: { author: string; text: string }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
      <View class="p-[10px] gap-[4px]">
        <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {props.author}
        </Text>
        <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
          {props.text}
        </Text>
      </View>
    </Card>
  );
}

export function Tree_XPostCard__buildBirdwatchCard(props: { note: string }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="filled" radius={12} containerColor="tertiaryContainer">
      <View class="p-[10px] gap-[4px]">
        <Text class="text-[11px] font-semibold" style={{ color: theme().colors.onTertiaryContainer }}>
          社区注释
        </Text>
        <Text class="text-[12px]" style={{ color: theme().colors.onTertiaryContainer }}>
          {props.note}
        </Text>
      </View>
    </Card>
  );
}

export function Tree_XPostCard_build(props: XPostCardProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <Pressable onPress={() => props.onPress?.()}>
      <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
        <View class="p-[14px] gap-[8px]">
          <If when={() => Boolean(props.retweetedBy)}>
            <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {`${props.retweetedBy} 转推了`}
            </Text>
          </If>
          <View class="flex-row items-center gap-[10px]">
            <Avatar name={props.authorName} src={props.avatarUrl} size={36} />
            <View class="flex-1">
              <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
                {props.authorName}
              </Text>
              <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {`@${props.authorHandle}${props.createdAt ? ` · ${props.createdAt}` : ""}`}
              </Text>
            </View>
          </View>
          <If when={() => Boolean(props.inReplyToHandle)}>
            <Text class="text-[11px]" style={{ color: theme().colors.primary }}>
              {`回复 @${props.inReplyToHandle}`}
            </Text>
          </If>
          <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
            {props.text}
          </Text>
          <If when={() => Boolean(props.articleTitle)}>
            <Tree_XPostCard__buildArticleCard
              title={props.articleTitle ?? ""}
              summary={props.articleSummary}
            />
          </If>
          <If when={() => Boolean(props.audioSpaceId)}>
            <Chip label={`语音空间 · ${props.audioSpaceId}`} selected={false} />
          </If>
          <If when={() => Boolean(props.pollChoices && props.pollChoices.length > 0)}>
            <Tree_XPostCard__buildPollCard
              choices={props.pollChoices ?? []}
              onVote={props.onVote}
            />
          </If>
          <If when={() => Boolean(props.quotedAuthor && props.quotedText)}>
            <Tree_XPostCard__buildQuotedCard
              author={props.quotedAuthor ?? ""}
              text={props.quotedText ?? ""}
            />
          </If>
          <If when={() => Boolean(props.birdwatchNote)}>
            <Tree_XPostCard__buildBirdwatchCard note={props.birdwatchNote ?? ""} />
          </If>
          <View class="flex-row items-center justify-between pt-[4px]">
            <Tree__ActionButton_build label="回复" count={props.replyCount} onPress={props.onReply} />
            <Tree__ActionButton_build
              label={props.isRetweeted ? "取消转推" : "转推"}
              count={props.retweetCount}
              active={props.isRetweeted}
              accessibilityLabel={props.isRetweeted ? "取消转推或引用" : "转推或引用"}
              onPress={props.onRetweet}
            />
            <Tree__ActionButton_build
              label="引用帖子"
              onPress={props.onQuote}
            />
            <Tree__ActionButton_build
              label={props.isLiked ? "取消喜欢" : "喜欢"}
              count={props.likeCount}
              active={props.isLiked}
              onPress={props.onLike}
            />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
