// vendor/ptilo/flutter/lib/features/x/ui/x_post_detail_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, ScrollView, Text, View } from "nsh";
import { Avatar, Button, Card, Chip, Divider, LinearProgressIndicator } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";
import type { XPollChoice } from "./x_post_card";

export interface XCompactPost {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  createdAt?: string;
}

export interface XPostDetailViewProps {
  focalPost?: XCompactPost;
  articleTitle?: string;
  articleBody?: string;
  spaceTitle?: string;
  pollChoices?: readonly XPollChoice[];
  replies?: readonly XCompactPost[];
  replySort?: "relevance" | "latest" | "likes";
  errorCode?: string;
  onReplySortChange?: (sort: "relevance" | "latest" | "likes") => void;
  onRefresh?: () => void;
  onLoadMoreReplies?: () => void;
  onVote?: (index: number) => void;
}

export function Tree__XPostDetailViewState__buildCompactPost(props: { post: XCompactPost }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
      <View class="p-[12px] gap-[4px]">
        <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {`${props.post.authorName} · @${props.post.authorHandle}`}
        </Text>
        <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
          {props.post.text}
        </Text>
      </View>
    </Card>
  );
}

export function Tree__XPostDetailViewState__buildFocalCard(props: { post: XCompactPost }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
      <View class="p-[16px] gap-[8px]">
        <View class="flex-row items-center gap-[10px]">
          <Avatar name={props.post.authorName} size={40} />
          <View class="flex-1">
            <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
              {props.post.authorName}
            </Text>
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {`@${props.post.authorHandle}`}
            </Text>
          </View>
        </View>
        <Text class="text-[15px]" style={{ color: theme().colors.onSurface }}>
          {props.post.text}
        </Text>
      </View>
    </Card>
  );
}

export function Tree__XPostDetailViewState__buildPollBox(props: {
  choices: readonly XPollChoice[];
  onVote?: (idx: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={12} containerColor="surfaceContainer">
      <View class="p-[12px] gap-[6px]">
        <Each items={() => props.choices} key={(c, i) => `${i}-${c.label}`}>
          {(choice, idx) => (
            <View class="gap-[4px]">
              <View class="flex-row justify-between">
                <Text class="text-[12px]" style={{ color: theme().colors.onSurface }}>
                  {choice().label}
                </Text>
                <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {`${choice().percent}%`}
                </Text>
              </View>
              <LinearProgressIndicator progress={Math.max(0, Math.min(1, choice().percent / 100))} />
            </View>
          )}
        </Each>
      </View>
    </Card>
  );
}

export function Tree__XPostDetailViewState__buildArticleCard(props: {
  title: string;
  body?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" radius={12} containerColor="surfaceContainer">
      <View class="p-[12px] gap-[6px]">
        <Chip label="X 长文章" selected={false} />
        <Text class="text-[15px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {props.title}
        </Text>
        <If when={() => Boolean(props.body)}>
          <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {props.body}
          </Text>
        </If>
      </View>
    </Card>
  );
}

export function Tree__XPostDetailViewState__buildSpaceCard(props: { title: string }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="filled" radius={12} containerColor="secondaryContainer">
      <View class="p-[12px] gap-[4px]">
        <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSecondaryContainer }}>
          语音空间
        </Text>
        <Text class="text-[13px]" style={{ color: theme().colors.onSecondaryContainer }}>
          {props.title}
        </Text>
      </View>
    </Card>
  );
}

export function Tree__XPostDetailViewState_build(props: XPostDetailViewProps) {
  const theme = useVenireExpressiveTheme();
  const sort = props.replySort ?? "relevance";
  const replies = props.replies ?? [];

  return (
    <View class="flex-1" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-row items-center justify-between px-[16px] py-[10px]">
        <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
          帖子详情
        </Text>
        <Button variant="text" label="刷新" onPress={() => props.onRefresh?.()} />
      </View>
      <Divider />
      <ScrollView class="flex-1">
        <View class="p-[16px] gap-[12px]">
          <If when={() => Boolean(props.errorCode)}>
            <Text class="text-[12px]" style={{ color: theme().colors.error }}>
              {`加载失败：${props.errorCode}`}
            </Text>
          </If>
          <If when={() => Boolean(props.focalPost)}>
            <Tree__XPostDetailViewState__buildFocalCard
              post={props.focalPost ?? { id: "", authorName: "", authorHandle: "", text: "" }}
            />
          </If>
          <If when={() => Boolean(props.articleTitle)}>
            <Tree__XPostDetailViewState__buildArticleCard
              title={props.articleTitle ?? ""}
              body={props.articleBody}
            />
          </If>
          <If when={() => Boolean(props.spaceTitle)}>
            <Tree__XPostDetailViewState__buildSpaceCard title={props.spaceTitle ?? ""} />
          </If>
          <If when={() => Boolean(props.pollChoices && props.pollChoices.length > 0)}>
            <Tree__XPostDetailViewState__buildPollBox
              choices={props.pollChoices ?? []}
              onVote={props.onVote}
            />
          </If>
          <View class="flex-row items-center gap-[8px]">
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              回复排序
            </Text>
            <Chip
              label="按相关度"
              selected={sort === "relevance"}
              onPress={() => props.onReplySortChange?.("relevance")}
            />
            <Chip
              label="按最新"
              selected={sort === "latest"}
              onPress={() => props.onReplySortChange?.("latest")}
            />
            <Chip
              label="按点赞"
              selected={sort === "likes"}
              onPress={() => props.onReplySortChange?.("likes")}
            />
          </View>
          <Each items={() => replies} key={(r) => r.id}>
            {(reply) => <Tree__XPostDetailViewState__buildCompactPost post={reply()} />}
          </Each>
          <If when={() => Boolean(props.onLoadMoreReplies)}>
            <Button variant="text" label="加载更多回复" onPress={() => props.onLoadMoreReplies?.()} />
          </If>
        </View>
      </ScrollView>
    </View>
  );
}
