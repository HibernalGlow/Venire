// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_social_post_flare_actions.dart
import { Each, View, type VNode } from "nsh";
import { Button } from "nsh-m3";

export interface PtiloFlareActionsProps {
  readonly replyCount?: number;
  readonly repostCount?: number;
  readonly retweeted?: boolean;
  readonly bookmarked?: boolean;
  readonly onReply?: () => void;
  readonly onRetweet?: () => void;
  readonly onQuote?: () => void;
  readonly onBookmark?: () => void;
  readonly onOpenConversation?: () => void;
  readonly onOpenArticle?: () => void;
}

export function Tree__FlareActionPill_build(
  props: {
    readonly label?: string;
    readonly active?: boolean;
    readonly onPress?: () => void;
  } = {},
): VNode {
  return (
    <Button
      variant={props.active ? "tonal" : "text"}
      size="extraSmall"
      label={props.label ?? "操作"}
      accessibilityLabel={props.label ?? "互动操作"}
      onPress={() => props.onPress?.()}
    />
  );
}

export function Tree__FlareActionBar_build(
  props: PtiloFlareActionsProps = {},
): VNode {
  const replyLabel = props.replyCount ? `回复 ${props.replyCount}` : "回复";
  const repostLabel = props.repostCount
    ? `${props.retweeted ? "取消转推" : "转推"} ${props.repostCount}`
    : props.retweeted
      ? "取消转推"
      : "转推";

  return (
    <View
      testID="flare_action_bar"
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}
    >
      <Tree__FlareActionPill_build label={replyLabel} onPress={props.onReply} />
      <Tree__FlareActionPill_build label={repostLabel} active={props.retweeted} onPress={props.onRetweet} />
      <Tree__FlareActionPill_build label="引用" onPress={props.onQuote} />
      <Tree__FlareActionPill_build
        label={props.bookmarked ? "取消书签" : "书签"}
        active={props.bookmarked}
        onPress={props.onBookmark}
      />
    </View>
  );
}

export function Tree__PtiloFlareActionWheelButtonState__buildItems(
  props: PtiloFlareActionsProps = {},
): VNode {
  const items = [
    { id: "reply", label: "回复", onPress: props.onReply },
    { id: "repost", label: props.retweeted ? "取消转推" : "转推", onPress: props.onRetweet },
    { id: "quote", label: "引用", onPress: props.onQuote },
    { id: "bookmark", label: props.bookmarked ? "已书签" : "书签", onPress: props.onBookmark },
    { id: "detail", label: "对话详情", onPress: props.onOpenConversation },
    { id: "article", label: "长文章", onPress: props.onOpenArticle },
  ];
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
      <Each items={items} key={(it) => it.id}>
        {(it) => <Tree__FlareActionPill_build label={it.label} onPress={it.onPress} />}
      </Each>
    </View>
  );
}

export function Tree__PtiloFlareActionWheelButtonState_build(
  props: PtiloFlareActionsProps = {},
): VNode {
  return (
    <View testID="flare_action_wheel" accessibilityLabel="互动轮盘（点击或长按拖动）">
      <Tree__PtiloFlareActionWheelButtonState__buildItems {...props} />
    </View>
  );
}
