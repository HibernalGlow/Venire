// Domain card adapter for Telegram chat/channel rows (`telegram_chats.dart`).
// Reuses `nsh-m3@0.3.3` `Avatar`, `Badge`, and `Card` with dynamic semantic theme tokens.
import { Text, View } from "nsh";
import { Avatar, Badge, Card } from "nsh-m3";
import { truncateTelegramText } from "./telegram_formatters";
import type { TelegramUiScheme } from "./telegram_tokens";

export type TelegramChannelKind = "channel" | "saved" | "group" | "user";

export interface TelegramChannelItem {
  readonly id: number;
  readonly title: string;
  readonly kind: TelegramChannelKind;
  readonly subtitle: string;
  readonly preview: string;
  readonly time: string;
  readonly unread: number;
  readonly pinned?: boolean;
  readonly online?: boolean;
}

export interface TelegramChannelCardProps {
  readonly item: TelegramChannelItem;
  readonly selected?: boolean;
  readonly scheme: () => TelegramUiScheme;
  readonly maxPreviewChars?: number;
  readonly onSelect?: (item: TelegramChannelItem) => void;
}

export function TelegramChannelCard(props: TelegramChannelCardProps) {
  const titleText = () => truncateTelegramText(props.item.title, 28);
  const previewText = () =>
    truncateTelegramText(props.item.preview, props.maxPreviewChars ?? 36);
  const kindLabel = () => {
    switch (props.item.kind) {
      case "channel":
        return "频道";
      case "group":
        return "群组";
      case "saved":
        return "收藏夹";
      default:
        return "私聊";
    }
  };
  const a11yLabel = () => {
    const unreadPart = props.item.unread > 0 ? `，${props.item.unread} 条未读` : "";
    const pinPart = props.item.pinned ? "，已置顶" : "";
    return `${kindLabel()} ${props.item.title}${pinPart}${unreadPart}，${props.item.time}`;
  };

  return (
    <Card
      testID={`telegram-channel-card-${props.item.id}`}
      variant="filled"
      radius={16}
      containerColor={props.selected ? props.scheme().secondaryContainer : props.scheme().surfaceContainer}
      accessibilityLabel={a11yLabel()}
    >
      <View
        role="button"
        accessibilityLabel={a11yLabel()}
        onPress={() => props.onSelect?.(props.item)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          padding: 10,
          columnGap: 10,
        }}
      >
        <Avatar
          name={props.item.title}
          size={40}
          tone={props.selected ? "secondary" : "primary"}
          accessibilityLabel={`${props.item.title} 头像`}
        />
        <View style={{ flex: 1, flexDirection: "column", rowGap: 2 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              columnGap: 6,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: props.selected
                  ? props.scheme().onSecondaryContainer
                  : props.scheme().onSurface,
              }}
            >
              {titleText()}
            </Text>
            <Text style={{ fontSize: 10.5, color: props.scheme().onSurfaceVariant }}>
              {props.item.time}
            </Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              columnGap: 6,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 11.5,
                color: props.scheme().onSurfaceVariant,
              }}
            >
              {previewText()}
            </Text>
            {props.item.unread > 0 ? (
              <Badge
                testID={`telegram-channel-unread-${props.item.id}`}
                inline
                count={props.item.unread}
                maxCount={99}
                containerColor={props.scheme().primary}
                contentColor={props.scheme().onPrimary}
                accessibilityLabel={`${props.item.unread} 条未读消息`}
              />
            ) : null}
          </View>
        </View>
      </View>
    </Card>
  );
}
